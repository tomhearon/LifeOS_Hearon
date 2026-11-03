# Life OS storage contract (Nov 2026)

**One pattern for every module:** the published Life OS artifact's `db` capability, per user, under
`data/users/{uid}/…`. Each device keeps a cache (`los.life.*` / `los.coll.*` in browser storage) and syncs live.
`window.storage` keys (`lifeos.v1.*`, `homeinv:v1:*`) are **retired** for new work.

| Use | Pattern | Live hook | Path |
|---|---|---|---|
| Small module state (settings, one list) | one document, whole-doc writes | `hu(name, fallback)` | `data/users/{uid}/{name}` |
| Many records edited independently | one document per record (`id`) | `SA(name, parent)` | `data/users/{uid}/{parent}/{name}/{id}` |
| Health log (large, edited constantly) | sharded doc + per-field edit stamps (`_ts`, newest wins) | built in | `data/users/{uid}/health/shards/*` |
| Photos, PDFs, book files | artifact asset store; records keep `{id,url,name,type,bytes}` | `claude.use("assets")` | — |

For standalone development use `lib/lifeos-storage.js` (`useDoc`, `useCollection`): same signatures and return
shapes as the live hooks, backed by `window.storage` or `localStorage`, so a module drops into `lifeos/src` unchanged.

## Current documents and collections

| Module | Path(s) | Shape |
|---|---|---|
| Health, training, Learn | `health/shards` | `{ days, lifts, measures, tests, la, ro, deV, deG, … , _ts }` |
| Money | `money` · `money/expenses` | `{ accounts[{…, type, hist[{d,b}]}], budgets, bills, goals }` · expense rows |
| Medical claims | `claimscfg` · `claims/medbills` · `claims/claims` | `{ v, members, settings }` · bill rows (`docs[]` = asset refs) · claim rows |
| Household | `household` | `{ bins[{…, dates[]}], chores, shopping, tasks }` |
| Admin | `admin` | `{ items[{title, cat, due, lead, years, notes}] }` |
| Inventory | `invplaces` · `inv/items` | `{ places[] }` (cases have `kind:"case"`, shelves are children) · item rows (books carry `color`) |
| Cellar | `cellar` | `{ v, settings{rackRows,rackSlots}, items[], location }` — same contract as `life-os-cellar.jsx` |
| Settings / setup | `settings` · `setup` | theme, currency, FX rate · onboarding ticks |

## Rules
1. Never rename a document or collection, and never change a record's `id`: that orphans data.
2. Keep a `v` field on module documents; migrate on read, never by rewriting history.
3. Whole-doc modules: write the full object (last writer wins); use a collection when two devices may edit different records at once.
4. Secrets never go in the database. Claude calls use the artifact's `sample` capability, not direct API calls.
5. Legacy `window.storage` data moves once via each module's **Import** (paste the old export JSON). The Cellar's 66 bottles were written straight into the `cellar` document on 26 Oct 2026.
