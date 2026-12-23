// שולח ההתראות לטלפון. רץ כ־Supabase Edge Function בשם physics-push, עם verify_jwt כבוי.
// אין כאן שום מפתח של Firebase: כל קריאה מהאתר מגיעה עם אסימון הכניסה של המשתמש, והנתונים נקראים
// בעזרתו, כך שכללי האבטחה של Firestore הם שקובעים מה מותר.
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5'
import postgres from 'npm:postgres@3'
import webpush from 'npm:web-push@3'
import { decodeFields, dueReminder, isId, isPushEndpoint } from './logic.ts'

const PROJECT = 'learning-physics-553f7'
// אותו מזהה כמו ב־src/shared/owner.ts
const OWNER_UID = 'dsNEizPqjicg4XM1rO87buVsMOH3'
const SITE = 'https://ymalka82810.github.io'
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`
const google = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false })

const cors = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Headers': 'content-type, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

class Refused extends Error {}
function must(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Refused(why)
}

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
  /** מסמך של Firestore כפי שהמשתמש עצמו רואה אותו. null כשאין */
  read: (path: string) => Promise<Record<string, any> | null>
}

async function caller(req: Request): Promise<Caller> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  const { payload } = await jwtVerify(token, google, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT }).catch(() => {
    throw new Refused('token')
  })
  return {
    uid: payload.sub!,
    async read(path) {
      const res = await fetch(`${DOCS}/${path}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 404) return null
      must(res.ok, 'firestore')
      return decodeFields((await res.json()).fields ?? {})
    },
  }
}

async function teaches(me: Caller, classId: string) {
  if (me.uid === OWNER_UID) return true
  const role = await me.read(`roles/${me.uid}`)
  return role?.role === 'head' || (role?.role === 'class' && (role.classIds ?? [role.classId]).includes(classId))
}

interface Note {
  title: string
  body: string
  /** המסך שנפתח בלחיצה, מה שאחרי # בכתובת */
  path: string
  tag: string
}

async function send(rows: any[], note: Note) {
  const keys = await config()
  await Promise.all(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify(note), {
          vapidDetails: { subject: SITE, publicKey: keys.public_key, privateKey: keys.private_key },
          TTL: 24 * 3600,
        })
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode
        // המכשיר ביטל את ההרשמה
        if (status === 404 || status === 410) await sql`delete from physics_push.devices where endpoint = ${row.endpoint}`
        else console.error('push', status)
      }
    }),
  )
}

/** רץ כל חמש דקות מ־pg_cron */
async function remind() {
  const now = Date.now()
  await sql`delete from physics_push.tasks where due <= now()`
  for (const task of await sql`select * from physics_push.tasks`) {
    const reminder = dueReminder(task.due.getTime(), task.sent, now)
    if (reminder === null) continue
    await sql`update physics_push.tasks set sent = ${reminder} where class_id = ${task.class_id} and task_id = ${task.task_id}`
    const rows = await sql`
      select * from physics_push.devices d where d.class_id = ${task.class_id}
      and not exists (select 1 from physics_push.done x where x.class_id = ${task.class_id} and x.task_id = ${task.task_id} and x.uid = d.uid)`
    const hours = Math.round((task.due.getTime() - now) / 3_600_000)
    await send(rows, {
      title: hours >= 2 ? `נשארו ${hours} שעות להגשה` : hours === 1 ? 'נשארה שעה להגשה' : 'נשארה פחות משעה להגשה',
      body: task.title,
      path: `tasks/${task.task_id}`,
      tag: task.task_id,
    })
  }
}

async function handle(me: Caller, body: any) {
  const { action, classId, taskId, endpoint } = body
  if (action === 'device') {
    const { p256dh, auth } = body
    must(isPushEndpoint(endpoint) && typeof p256dh === 'string' && typeof auth === 'string', 'device')
    const profile = await me.read(`users/${me.uid}`)
    const asked: string[] = Array.isArray(body.teaches) ? body.teaches.filter(isId).slice(0, 30) : []
    const teaching: string[] = []
    for (const id of asked) if (await teaches(me, id)) teaching.push(id)
    // מורה ששייך לכיתה שלו לא מקבל את התזכורות שלה
    const studentOf = isId(profile?.classId) && !teaching.includes(profile!.classId) ? profile!.classId : null
    await sql`
      insert into physics_push.devices (endpoint, uid, p256dh, auth, class_id, teaches)
      values (${endpoint}, ${me.uid}, ${p256dh}, ${auth}, ${studentOf}, ${teaching})
      on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth,
        class_id = excluded.class_id, teaches = excluded.teaches`
  } else if (action === 'off') {
    await sql`delete from physics_push.devices where endpoint = ${endpoint} and uid = ${me.uid}`
  } else if (action === 'forget') {
    await sql`delete from physics_push.devices where uid = ${me.uid}`
    await sql`delete from physics_push.done where uid = ${me.uid}`
    await sql`delete from physics_push.misses where uid = ${me.uid}`
  } else {
    must(isId(classId) && isId(taskId), 'ids')
    if (action === 'task') {
      must(await teaches(me, classId), 'teacher')
      const task = await me.read(`classes/${classId}/tasks/${taskId}`)
      if (!task?.due) await sql`delete from physics_push.tasks where class_id = ${classId} and task_id = ${taskId}`
      else {
        // תזכורת שזמנה כבר עבר בשעת השליחה לא נשלחת: מטלה לעוד שעה לא מתחילה ב״נשארה יממה״
        const sent = dueReminder(Date.parse(task.due), -1, Date.now()) ?? -1
        await sql`
          insert into physics_push.tasks (class_id, task_id, title, due, sent) values (${classId}, ${taskId}, ${task.title}, ${task.due}, ${sent})
          on conflict (class_id, task_id) do nothing`
      }
    } else {
      const work = (await me.read(`classes/${classId}/taskResults/${me.uid}`))?.tasks?.[taskId]
      must(work, 'work')
      const task = await me.read(`classes/${classId}/tasks/${taskId}`)
      must(task, 'task')
      if (action === 'done') {
        must(work.results.length >= task.items.length, 'unfinished')
        await sql`insert into physics_push.done values (${classId}, ${taskId}, ${me.uid}) on conflict do nothing`
      } else {
        must(action === 'miss', 'action')
        // כל טעות מודיעים פעם אחת
        const newest = Math.max(0, ...work.misses.map((m: { at: number }) => m.at))
        const fresh = await sql`
          insert into physics_push.misses (class_id, task_id, uid, at) values (${classId}, ${taskId}, ${me.uid}, ${newest})
          on conflict (class_id, task_id, uid) do update set at = excluded.at where physics_push.misses.at < excluded.at
          returning 1`
        if (newest === 0 || fresh.length === 0) return
        const profile = await me.read(`users/${me.uid}`)
        const rows = await sql`select * from physics_push.devices where ${classId} = any(teaches) and uid <> ${me.uid}`
        await send(rows, {
          title: `${profile?.name ?? 'תלמיד'}: תשובה לא נכונה`,
          body: task.title,
          path: `tasks/class/${classId}`,
          tag: `${taskId}-${me.uid}`,
        })
      }
    }
  }
}

Deno.serve(async (req) => {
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
})
