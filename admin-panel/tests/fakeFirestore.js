// Minimal in-memory Firestore covering only the calls the server code makes.
// Transactions run one at a time and only commit if the callback succeeds.
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

function store(value) {
  if (value instanceof FieldValue) return Timestamp.now();
  if (value instanceof Date) return Timestamp.fromDate(value);
  if (value instanceof Timestamp) return value;
  if (Array.isArray(value)) return value.map(store);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, store(v)]));
  if (value === undefined) throw new Error('Firestore rejects undefined values');
  return value;
}

export function fakeFirestore(seed = {}) {
  const data = new Map(Object.entries(seed).map(([path, value]) => [path, store(value)]));
  let queue = Promise.resolve();
  let nextId = 1;

  const snapshot = (ref) => ({
    ref, id: ref.id, exists: data.has(ref.path),
    data: () => (data.has(ref.path) ? { ...data.get(ref.path) } : undefined),
  });
  const update = (path, changes) => {
    if (!data.has(path)) throw new Error(`No document to update: ${path}`);
    const next = structuredCloneSafe(data.get(path));
    for (const [key, value] of Object.entries(changes)) {
      const parts = key.split('.');
      let target = next;
      for (const part of parts.slice(0, -1)) target = target[part] ??= {};
      target[parts.at(-1)] = store(value);
    }
    data.set(path, next);
  };
  const structuredCloneSafe = (value) => {
    if (value instanceof Timestamp || value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(structuredCloneSafe);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, structuredCloneSafe(v)]));
  };

  const doc = (path) => {
    const ref = {
      path, id: path.split('/').at(-1),
      get: async () => snapshot(ref),
      set: async (value) => { data.set(path, store(value)); },
      update: async (changes) => update(path, changes),
      delete: async () => { data.delete(path); },
      collection: (name) => collection(`${path}/${name}`),
    };
    return ref;
  };
  const collection = (path) => ({
    doc: (id) => doc(`${path}/${id}`),
    add: async (value) => doc(`${path}/auto${nextId++}`).set(value),
    get: async () => {
      const depth = path.split('/').length + 1;
      const docs = [...data.keys()]
        .filter((key) => key.startsWith(`${path}/`) && key.split('/').length === depth)
        .map((key) => snapshot(doc(key)));
      return { docs, empty: docs.length === 0, size: docs.length };
    },
  });

  return {
    collection,
    read: (path) => data.get(path),
    count: (prefix) => [...data.keys()].filter((key) => key.startsWith(prefix)).length,
    runTransaction(callback) {
      const run = queue.then(async () => {
        const writes = [];
        const readGuard = () => {
          if (writes.length) throw new Error('Firestore requires all reads before writes');
        };
        const result = await callback({
          get: async (ref) => { readGuard(); return snapshot(ref); },
          getAll: async (...refs) => { readGuard(); return refs.map(snapshot); },
          set: (ref, value) => writes.push(() => data.set(ref.path, store(value))),
          update: (ref, changes) => writes.push(() => update(ref.path, changes)),
        });
        writes.forEach((write) => write());
        return result;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
}
