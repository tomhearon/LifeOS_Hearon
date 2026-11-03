# LifeOS_Hearon
Work in Progress OS for Life Admin

## Layout (Nov 2026)
| Path | What |
|---|---|
| `lifeos/` | **Source of truth for the live Life OS artifact.** `npm install && bash lifeos/build.sh` → `lifeos/dist/life-os.html`. Modules live in `lifeos/src/*.jsx`. |
| `docs/STORAGE.md` | The one persistence pattern (artifact database) and every document/collection in use |
| `lib/lifeos-storage.js` | `useDoc` / `useCollection` with the live hooks' API, for developing a module outside the artifact |
| `life-os-cellar.jsx`, `life-os-claims.jsx` | Earlier standalone modules, superseded by `lifeos/src/cellar.jsx` and `claims.jsx` (kept for reference) |
| `retired/` | Standalone Home Inventory, replaced by Life OS Inventory + Cellar |
| `design/`, `DESIGN-HANDOFF.md` | Design round-trip material |
