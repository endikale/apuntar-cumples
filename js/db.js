// Persistencia 100% local en IndexedDB. Sin servidor ni sincronización.
const NOMBRE = 'apuntar-cumples';
const VERSION = 1;

let dbPromise;

function abrir() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(NOMBRE, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('personas')) db.createObjectStore('personas', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('fotos')) {
        const f = db.createObjectStore('fotos', { keyPath: 'id' });
        f.createIndex('persona', 'personaId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(store, modo, fn) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, modo);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listarPersonas() {
  const todos = await tx('personas', 'readonly', s => s.getAll());
  return todos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export async function guardarPersona(persona) {
  return tx('personas', 'readwrite', s => s.put(persona));
}

export async function borrarPersona(id) {
  await tx('personas', 'readwrite', s => s.delete(id));
  const fotos = await tx('fotos', 'readonly', s => s.index('persona').getAllKeys(id));
  await Promise.all(fotos.map(f => tx('fotos', 'readwrite', s => s.delete(f))));
}

export async function guardarFoto(foto) {
  return tx('fotos', 'readwrite', s => s.put(foto));
}

export async function fotosDe(personaId) {
  const fotos = await tx('fotos', 'readonly', s => s.index('persona').getAll(personaId));
  return fotos.sort((a, b) => a.creado - b.creado);
}

export async function borrarFoto(id) {
  return tx('fotos', 'readwrite', s => s.delete(id));
}

export async function reemplazarTodo(personas, fotos) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const t = db.transaction(['personas', 'fotos'], 'readwrite');
    const p = t.objectStore('personas'), f = t.objectStore('fotos');
    p.clear(); f.clear();
    personas.forEach(x => p.put(x));
    fotos.forEach(x => f.put(x));
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}
