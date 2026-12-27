// שולח ההתראות. רץ כ־Supabase Edge Function בשם physics-push, עם verify_jwt כבוי, כי הכניסה היא של Firebase.
// אין כאן שום מפתח של Firebase: כל קריאה מהאתר מגיעה עם אסימון הכניסה של המשתמש, והנתונים נקראים
// בעזרתו, כך שכללי האבטחה של Firestore הם שקובעים מה מותר. התוכן נלקח רק ממה שכבר נשמר שם.
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import postgres from 'npm:postgres@3'
import webpush from 'npm:web-push@3'
import { chatNote, decodeFields, dueReminder, isDone, isTagged, isId, isPushEndpoint, KINDS, newNote, reminderNote, tagNote, type Fields, type Item, type Note } from './logic.ts'

const PROJECT = 'learning-physics-553f7'
// אותו מזהה כמו ב־src/shared/owner.ts
const OWNER_UID = 'dsNEizPqjicg4XM1rO87buVsMOH3'
const SITE = 'https://f-equals-ma.web.app'
// הכתובת הישנה נשארת מותרת כל עוד היא באוויר
const ORIGINS = [SITE, 'https://ymalka82810.github.io']
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`
const HOUR = 3_600_000
const google = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3 })

const cors = {
  'Access-Control-Allow-Headers': 'content-type, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

class Refused extends Error {}
function must(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Refused(why)
}
const fresh = (at: unknown) => typeof at === 'number' && at > Date.now() - HOUR

async function config() {
  let [row] = await sql`select * from physics_push.config`
  if (!row) {
    const keys = webpush.generateVAPIDKeys()
    await sql`insert into physics_push.config (public_key, private_key) values (${keys.publicKey}, ${keys.privateKey}) on conflict do nothing`
    ;[row] = await sql`select * from physics_push.config`
  }
  return row!
}

interface Caller {
  uid: string
  /** כתובת הדואר המאומתת, באותיות קטנות */
  email: string | null
  /** מסמך של Firestore כפי שהמשתמש עצמו רואה אותו. null כשאין */
  read: (path: string) => Promise<Fields | null>
}

async function caller(req: Request): Promise<Caller> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  const { payload } = await jwtVerify(token, google, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT }).catch(() => {
    throw new Refused('token')
  })
  must(payload.sub, 'token')
  return {
    uid: payload.sub,
    email: payload.email_verified === true && typeof payload.email === 'string' ? payload.email.toLowerCase() : null,
    async read(path) {
      const res = await fetch(`${DOCS}/${path}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 404) return null
      must(res.ok, 'firestore')
      return decodeFields((await res.json()).fields ?? {})
    },
  }
}

interface Rights {
  head: boolean
  classIds: string[]
}
const rightsOf = (role: Fields | null): Rights => ({
  head: false,
  classIds: role?.role === 'class' ? (role.classIds ?? (role.classId ? [role.classId] : [])) : [],
})
// head: מנהל אתר, הראשי או מהרשימה. זה לא עושה אותו מורה של שום כיתה
const rights = async (me: Caller): Promise<Rights> => ({ ...rightsOf(await me.read(`roles/${me.uid}`)), head: me.uid === OWNER_UID || (!!me.email && !!(await me.read(`siteAdmins/${encodeURIComponent(me.email)}`))) })
async function mustTeach(me: Caller, classId: string) {
  const { head, classIds } = await rights(me)
  // 'demo' היא הכיתה לדוגמה של מנהלי האתר
  must(classIds.includes(classId) || (head && classId === 'demo'), 'teacher')
}

/** true רק בפעם הראשונה */
const once = async (uid: string, key: string) => (await sql`insert into physics_push.sent (key, uid) values (${key}, ${uid}) on conflict do nothing returning 1`).length > 0

async function send(rows: any[], note: Note) {
  if (rows.length === 0) return
  const keys = await config()
  await Promise.all(
    rows.map(async (row) => {
      try {
        const { endpoint, method, headers, body } = webpush.generateRequestDetails(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          JSON.stringify(note),
          // בלי urgency גבוה, אנדרואיד מעכב את ההתראה עד שמדליקים את המסך
          { vapidDetails: { subject: SITE, publicKey: keys.public_key, privateKey: keys.private_key }, TTL: 24 * 3600, urgency: 'high' },
        )
        const res = await fetch(endpoint, { method, headers: headers as Record<string, string>, body, signal: AbortSignal.timeout(10_000) })
        await res.body?.cancel()
        // המכשיר ביטל את ההרשמה
        if (res.status === 404 || res.status === 410) await sql`delete from physics_push.devices where endpoint = ${row.endpoint}`
        else if (!res.ok) console.error('push', res.status, new URL(endpoint).hostname)
      } catch (e) {
        console.error('push', (e as Error).name)
      }
    }),
  )
}

const teachersOf = (classId: string, not: string, kind: string) =>
  sql`select * from physics_push.devices where ${classId} = any(teaches) and uid <> ${not} and ${kind} = any(kinds)`
const devicesOf = (uid: string, kind: string) => sql`select * from physics_push.devices where uid = ${uid} and ${kind} = any(kinds)`
/** תלמידי הכיתה שעוד לא הגישו */
const waitingFor = (classId: string, itemId: string) => sql`
  select * from physics_push.devices d where class_id = ${classId} and 'tasks' = any(kinds)
  and not exists (select 1 from physics_push.done x where x.class_id = ${classId} and x.item_id = ${itemId} and x.uid = d.uid)`

const itemOf = (row: any): Item => ({ kind: row.kind, id: row.id, title: row.title, opens: row.opens?.getTime() ?? null, due: row.due?.getTime() ?? null })

/** מודיע על מטלה או מבחן שנפתחו, פעם אחת */
async function announce(classId: string, id: string) {
  const [row] = await sql`
    update physics_push.items set announced = true
    where class_id = ${classId} and id = ${id} and not announced and (opens is null or opens <= now()) returning *`
  if (row) await send(await waitingFor(classId, id), newNote(itemOf(row)))
}

/** רץ כל חמש דקות מ־pg_cron */
async function remind() {
  const now = Date.now()
  await sql`delete from physics_push.items where due <= now()`
  await sql`delete from physics_push.sent where at < now() - interval '60 days'`
  await sql`delete from physics_push.done where at < now() - interval '1 year'`
  for (const row of await sql`select class_id, id from physics_push.items where not announced and opens <= now()`) await announce(row.class_id, row.id)
  for (const row of await sql`select * from physics_push.items where announced and due is not null`) {
    const reminder = dueReminder(row.due.getTime(), row.sent, now)
    if (reminder === null) continue
    const claimed = await sql`update physics_push.items set sent = ${reminder} where class_id = ${row.class_id} and id = ${row.id} and sent < ${reminder} returning 1`
    if (claimed.length > 0) await send(await waitingFor(row.class_id, row.id), reminderNote(itemOf(row), now))
  }
}

/** מטלה או מבחן שנשלחו, השתנו או נמחקו */
async function sync(me: Caller, classId: string, kind: 'tasks' | 'exams', id: string) {
  await mustTeach(me, classId)
  const found = await me.read(`classes/${classId}/${kind}/${id}`)
  if (!found) {
    await sql`delete from physics_push.items where class_id = ${classId} and id = ${id}`
    return
  }
  const now = Date.now()
  const opens: number | null = found.opens ?? null
  const due: number | null = found.due ?? null
  const [before] = await sql`select * from physics_push.items where class_id = ${classId} and id = ${id}`
  // נשלחה לפני שהיו התראות: לא יודעים מי כבר הגיש, ולכן לא מודיעים עליה
  if (!before && !fresh(found.createdAt) && !(opens && opens > now)) return
  // תזכורת שזמנה כבר עבר לא נשלחת: מטלה לעוד שעה לא מתחילה ב״נשארו 24 שעות״
  const sent = before && (before.due?.getTime() ?? null) === due ? before.sent : due ? (dueReminder(due, -1, Math.max(now, opens ?? 0)) ?? -1) : -1
  await sql`
    insert into physics_push.items (class_id, kind, id, title, opens, due, sent)
    values (${classId}, ${kind}, ${id}, ${found.title}, ${opens && new Date(opens)}, ${due && new Date(due)}, ${sent})
    on conflict (class_id, id) do update set title = excluded.title, opens = excluded.opens, due = excluded.due, sent = excluded.sent`
  await announce(classId, id)
}

/** מה חדש בעבודה של תלמיד במטלה: הגשה, תשובה לא נכונה, או בקשה לתקן */
async function work(me: Caller, classId: string, id: string) {
  const mine = (await me.read(`classes/${classId}/taskResults/${me.uid}`))?.tasks?.[id]
  const task = await me.read(`classes/${classId}/tasks/${id}`)
  must(mine && task, 'work')
  if (isDone(task, mine)) await sql`insert into physics_push.done values (${classId}, ${id}, ${me.uid}) on conflict do nothing`
  const asked = mine.asked ?? 0
  const newest = Math.max(0, ...(mine.misses ?? []).map((m: Fields) => m.at))
  const isAsk = asked > 0 && (await once(me.uid, `ask/${classId}/${id}/${me.uid}/${asked}`))
  const isMiss = !isAsk && newest > 0 && (await once(me.uid, `miss/${classId}/${id}/${me.uid}/${newest}`))
  if (!isAsk && !isMiss) return
  const name = (await me.read(`users/${me.uid}`))?.name ?? 'תלמיד'
  await send(await teachersOf(classId, me.uid, 'tasks'), {
    title: isAsk ? `${name}: בקשה לתקן` : `${name}: תשובה לא נכונה`,
    body: task.title,
    view: 'teacher',
    path: `tasks/class/${classId}`,
    // כמה טעויות ברצף של אותו תלמיד הן התראה אחת שמתעדכנת
    ...(isAsk ? { tag: `ask-${id}-${me.uid}` } : { tag: `miss-${id}-${me.uid}`, quiet: true as const }),
  })
}

async function handle(me: Caller, body: Fields) {
  const { action, classId, id, uid, endpoint } = body
  for (const value of [classId, id, uid]) must(value === undefined || isId(value), 'ids')
  switch (action) {
    case 'device': {
      const { p256dh, auth } = body
      must(isPushEndpoint(endpoint) && typeof p256dh === 'string' && p256dh.length < 200 && typeof auth === 'string' && auth.length < 100, 'device')
      const kinds = KINDS.filter((k) => body.kinds?.includes?.(k))
      const { head, classIds } = await rights(me)
      const teaches = classIds
      const mine = (await me.read(`users/${me.uid}`))?.classId ?? null
      // מורה ששייך לכיתה שלו לא מקבל בה מטלות
      const studentOf = mine && !teaches.includes(mine) ? mine : null
      await sql`
        insert into physics_push.devices (endpoint, uid, p256dh, auth, class_id, teaches, head, kinds)
        values (${endpoint}, ${me.uid}, ${p256dh}, ${auth}, ${studentOf}, ${teaches}, ${head}, ${kinds})
        on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth,
          class_id = excluded.class_id, teaches = excluded.teaches, head = excluded.head, kinds = excluded.kinds`
      if (body.hello)
        await send(await sql`select * from physics_push.devices where endpoint = ${endpoint}`, {
          title: 'ההתראות פועלות',
          body: 'כך ייראו ההתראות מהאתר, גם כשהוא סגור.',
          view: head ? 'site' : teaches.length > 0 ? 'teacher' : 'student',
          path: '',
          tag: 'hello',
          always: true,
        })
      return
    }
    case 'off':
      await sql`delete from physics_push.devices where endpoint = ${String(endpoint)} and uid = ${me.uid}`
      return
    case 'forget':
      await sql`delete from physics_push.devices where uid = ${me.uid}`
      await sql`delete from physics_push.done where uid = ${me.uid}`
      await sql`delete from physics_push.sent where uid = ${me.uid}`
      return
    case 'chat': {
      must(classId && id, 'ids')
      const m = await me.read(`classes/${classId}/${uid ? `private/${uid}/chat` : 'chat'}/${id}`)
      must(m && m.uid === me.uid && fresh(m.at), 'message')
      if (!(await once(me.uid, `chat/${classId}/${id}`))) return
      if (uid) {
        const rows = m.fromAdmin ? (await devicesOf(uid, 'messages')).filter((r) => r.uid !== me.uid) : await teachersOf(classId, me.uid, 'messages')
        return send(rows, chatNote(m, classId, '', uid))
      }
      const className = (await me.read(`classes/${classId}`))?.name ?? 'הכיתה'
      const rows = await sql`
        select * from physics_push.devices where (class_id = ${classId} or ${classId} = any(teaches)) and uid <> ${me.uid} and 'messages' = any(kinds)`
      const note = chatNote(m, classId, className)
      // מי שתויג מקבל התראה אחרת, ושאר המכשירים את הרגילה
      for (const view of ['student', 'teacher'] as const) {
        const here = rows.filter((r) => (r.class_id === classId) === (view === 'student'))
        const tagged = here.filter((r) => isTagged(m, r as any, classId))
        await send(tagged, { ...tagNote(m, note, classId, className), view })
        await send(here.filter((r) => !tagged.includes(r)), { ...note, view })
      }
      return
    }
    case 'inquiry': {
      // פנייה לצוות האתר, או תשובה בתוכה
      must(id, 'ids')
      const inquiry = await me.read(`inquiries/${id}`)
      must(inquiry, 'inquiry')
      must(body.reply === undefined || isId(body.reply), 'ids')
      const m = body.reply ? await me.read(`inquiries/${id}/replies/${body.reply}`) : inquiry
      must(m && m.uid === me.uid && fresh(body.reply ? m.at : m.createdAt), 'message')
      if (!(await once(me.uid, `inquiry/${id}/${body.reply ?? ''}`))) return
      const text = String(m.text).slice(0, 200)
      if (body.reply && m.fromAdmin)
        return send((await devicesOf(inquiry.uid, 'messages')).filter((r) => r.uid !== me.uid), { title: 'תשובה מצוות האתר', body: text, view: 'student', path: 'messages/site', tag: 'site' })
      return send(await sql`select * from physics_push.devices where head and uid <> ${me.uid} and 'messages' = any(kinds)`, {
        title: `${m.name}, פנייה על האתר`,
        body: text,
        view: 'site',
        path: `inbox/${me.uid}`,
        tag: `inquiry-${me.uid}`,
      })
    }
    case 'tasks':
    case 'exams':
      must(classId && id, 'ids')
      return sync(me, classId, action, id)
    case 'work':
      must(classId && id, 'ids')
      return work(me, classId, id)
    case 'started':
      // מי שהתחיל מבחן כבר לא צריך תזכורת
      must(classId && id && (await me.read(`classes/${classId}/exams/${id}/sheets/${me.uid}`)), 'sheet')
      await sql`insert into physics_push.done values (${classId}, ${id}, ${me.uid}) on conflict do nothing`
      return
    case 'answered': {
      // המורה ענה לבקשה לתקן
      must(classId && id && uid, 'ids')
      await mustTeach(me, classId)
      const answer = (await me.read(`classes/${classId}/taskResults/${uid}`))?.replies?.[id]
      const task = await me.read(`classes/${classId}/tasks/${id}`)
      must(answer && task, 'answer')
      if (!(await once(me.uid, `answered/${classId}/${id}/${uid}/${answer.asked}`))) return
      return send(await devicesOf(uid, 'tasks'), {
        title: answer.ok ? 'המורה אישר לתקן' : 'המורה לא אישר לתקן',
        body: task.title,
        view: 'student',
        path: `tasks/${id}`,
        tag: `answered-${id}`,
      })
    }
    case 'join': {
      const request = await me.read(`joinRequests/${me.uid}`)
      must(request?.status === 'waiting' && fresh(request.at), 'request')
      if (!(await once(me.uid, `join/${me.uid}/${request.at}`))) return
      return send(await teachersOf(request.classId, me.uid, 'messages'), {
        title: 'בקשה להצטרף לכיתה',
        body: `${request.name}, ${request.className}`,
        view: 'teacher',
        path: `admin/${request.classId}/students`,
        tag: `join-${me.uid}`,
      })
    }
    case 'approved': {
      must(uid, 'ids')
      const joined = (await me.read(`users/${uid}`))?.classId
      must(joined, 'class')
      await mustTeach(me, joined)
      await sql`update physics_push.devices set class_id = ${joined} where uid = ${uid} and not (${joined} = any(teaches))`
      if (!(await once(me.uid, `approved/${uid}/${joined}/${new Date().toDateString()}`))) return
      const name = (await me.read(`classes/${joined}`))?.name ?? ''
      return send(await devicesOf(uid, 'messages'), { title: 'אושרתם לכיתה', body: name, view: 'student', path: '', tag: 'approved' })
    }
    case 'manager': {
      // מינוי או ביטול מינוי. בלי זה מי שהפסיק ללמד היה ממשיך לקבל עד הכניסה הבאה שלו
      must(uid && (await rights(me)).head, 'head')
      const role = rightsOf(await me.read(`roles/${uid}`))
      await sql`
        update physics_push.devices set teaches = ${role.classIds},
          class_id = case when class_id = any(${role.classIds}) then null else class_id end
        where uid = ${uid}`
      return
    }
    default:
      must(false, 'action')
  }
}

Deno.serve(async (req) => {
  const res = await answer(req)
  const origin = req.headers.get('origin') ?? ''
  res.headers.set('Access-Control-Allow-Origin', ORIGINS.includes(origin) ? origin : SITE)
  res.headers.set('Vary', 'Origin')
  return res
})

async function answer(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const body = await req.json()
    if (body.action === 'key') return reply({ key: (await config()).public_key })
    if (body.action === 'remind') {
      must(req.headers.get('authorization') === `Bearer ${(await config()).cron_secret}`, 'cron')
      await remind()
    } else await handle(await caller(req), body)
    return reply({})
  } catch (e) {
    if (e instanceof Refused) return reply({ refused: e.message }, 403)
    console.error(e)
    return reply({}, 500)
  }
}
