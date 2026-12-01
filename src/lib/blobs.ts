// Uploaded documents/photos: file bytes live in this browser's IndexedDB; metadata lives in app state.
const DB = 'sfh-files'
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
}
export async function putBlob(id: string, b: Blob) { try { const db = await open(); await new Promise<void>((res, rej) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(b, id); t.oncomplete = () => res(); t.onerror = () => rej(t.error) }) } catch { /* ignore */ } }
export async function getBlob(id: string): Promise<Blob | undefined> { try { const db = await open(); return await new Promise(res => { const r = db.transaction('f').objectStore('f').get(id); r.onsuccess = () => res(r.result as Blob | undefined); r.onerror = () => res(undefined) }) } catch { return undefined } }
