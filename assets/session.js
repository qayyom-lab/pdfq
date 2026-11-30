// Keeps the current unsaved work in this browser (IndexedDB) so it can be restored after an accidental close.
const DB = 'qpdf-session', STORE = 'work', KEY = 'last', META = 'qpdf-session-meta';
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function transact(mode, work) {
  return open().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = work(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(request?.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  }));
}
export async function saveSession(record, meta) {
  await transact('readwrite', store => store.put(record, KEY));
  try { localStorage.setItem(META, JSON.stringify(meta)); } catch { /* storage blocked */ }
}
export function sessionMeta() {
  try { return JSON.parse(localStorage.getItem(META) || 'null'); } catch { return null; }
}
export const loadSession = () => transact('readonly', store => store.get(KEY));
export function clearSession() {
  try { localStorage.removeItem(META); } catch { /* storage blocked */ }
  transact('readwrite', store => store.delete(KEY)).catch(() => {});
}
