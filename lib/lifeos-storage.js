/* Life OS storage adapter — the ONE persistence pattern for every module (decided Nov 2026).
 *
 * Production (the published Life OS artifact) persists to the artifact's `db` capability, per user:
 *   useDoc(name, fallback)            → doc  data/users/{uid}/{name}            whole-doc writes; small modules
 *   useCollection(name, parent="inv") → coll data/users/{uid}/{parent}/{name}   one doc per record (has `id`)
 * Inside the Life OS bundle these are the existing hooks `hu(name, fallback)` and `SA(name, parent)`;
 * modules in lifeos/src call those directly.
 *
 * This file gives a module the SAME API outside the artifact (standalone dev, tests, design previews),
 * backed by window.storage when present, else localStorage. Swap imports, not code, when porting in.
 *
 * Return shapes (identical to the live hooks):
 *   useDoc        → [value, setValue(next), syncState]             syncState: "local" | "synced" | "error"
 *   useCollection → [rows, upsert(row) → row, remove(id), syncState, upsertMany(rows)]
 */
import { useEffect, useState, useCallback } from "react";

const PREFIX_DOC = "los.life.";   // matches the live app's on-device cache keys
const PREFIX_COLL = "los.coll.";

async function rawGet(key) {
  try {
    if (typeof window !== "undefined" && window.storage) { const r = await window.storage.get(key, false); return r && r.value ? JSON.parse(r.value) : null; }
    const v = localStorage.getItem(key); return v ? JSON.parse(v) : null;
  } catch { return null; }
}
async function rawSet(key, value) {
  try {
    if (typeof window !== "undefined" && window.storage) return !!(await window.storage.set(key, JSON.stringify(value), false));
    localStorage.setItem(key, JSON.stringify(value)); return true;
  } catch { return false; }
}
const uid = () => Math.random().toString(36).slice(2, 10);

export function useDoc(name, fallback) {
  const key = PREFIX_DOC + name;
  const [value, setVal] = useState(fallback);
  const [state, setState] = useState("local");
  useEffect(() => { let live = true; rawGet(key).then((v) => { if (live && v != null) setVal(v); }); return () => { live = false; }; }, [key]);
  const set = useCallback((next) => { setVal(next); rawSet(key, next).then((ok) => setState(ok ? "local" : "error")); }, [key]);
  return [value, set, state];
}

export function useCollection(name, parent = "inv") {
  const key = PREFIX_COLL + (parent === "inv" ? "" : parent + ".") + name;
  const [rows, setRows] = useState([]);
  const [state, setState] = useState("local");
  useEffect(() => { let live = true; rawGet(key).then((v) => { if (live && Array.isArray(v)) setRows(v); }); return () => { live = false; }; }, [key]);
  const write = (next) => { setRows(next); rawSet(key, next).then((ok) => setState(ok ? "local" : "error")); };
  const upsert = (row) => { const r = { ...row, id: row.id || uid(), updated: new Date().toISOString() }; write([...rows.filter((x) => x.id !== r.id), r]); return r; };
  const remove = (id) => write(rows.filter((x) => x.id !== id));
  const upsertMany = (list) => { const now = new Date().toISOString(); const m = list.map((r) => ({ ...r, id: r.id || uid(), updated: now })); const ids = new Set(m.map((r) => r.id)); write([...rows.filter((x) => !ids.has(x.id)), ...m]); };
  return [rows, upsert, remove, state, upsertMany];
}

/* Files (photos, PDFs): production uploads to the artifact asset store — claude.use("assets").upload(blob) →
 * { id, url } — and stores only { id, url, name, type, bytes } in the record. Never put base64 in a doc. */
