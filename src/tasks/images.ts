import { Bytes, collection, doc, setDoc } from 'firebase/firestore'
import { keepFile, shrinkImage } from '../chat/files'
import { auth, db } from '../shared/firebase'

/** מקטין ושומר תמונה, ומחזיר את המזהה שלה */
export async function addImage(source: Blob) {
  const { file } = await shrinkImage(source)
  const ref = doc(collection(db, 'taskImages'))
  await setDoc(ref, { uid: auth.currentUser!.uid, type: file.type, data: Bytes.fromUint8Array(file.data) })
  keepFile(ref.path, file)
  return ref.id
}
