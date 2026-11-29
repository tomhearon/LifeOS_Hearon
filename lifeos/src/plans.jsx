// Train › Plans — your own workout plans: write them, import old ones, have Claude suggest tweaks, run one.
// Stored in the health log as data.plans = { list: { [id]: plan }, active: { id, from } | null }.
// The active plan replaces the built-in block from its start date (Vd → losPlanBlock, losKP → plan days).
// Injected into bundle scope: uses l, p, Q, li, fe, LCard, LLabel, Ce, We, Me, vo, losE1, LOS_MUSCLE_T, or.
var kPlans = null;
const LOS_PL_SLOTS = ["lowerA", "upperA", "lowerB", "upperB", "s5", "s6"];
const LOS_PL_COLORS = ["terra", "camel", "rose", "sage", "teal", "neon"];
const LOS_WDAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
const losPlId = () => "pl" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const losNorm = (s) => String(s || "").toLowerCase().replace(/dumbbell/g, "db").replace(/[^a-z0-9]+/g, "");

function losActivePlan(d) {
  const P = kPlans;
  if (!P || !P.active || !P.active.id || !d || d < P.active.from) return null;
  const pl = (P.list || {})[P.active.id];
  return pl && pl.sessions && pl.sessions.length ? pl : null;
}
function losPlanBlock(d) {
  const pl = losActivePlan(d);
  if (!pl) return null;
  const out = {};
  pl.sessions.forEach((s, i) => {
    out[s.slot] = {
      name: s.name || `Day ${i + 1}`,
      color: LOS_PL_COLORS[i % LOS_PL_COLORS.length],
      ex: (s.ex || []).filter((x) => x && x.k).map((x) => {
        const b = vo[x.k] || {};
        return { ...b, k: x.k, n: x.n || b.n || x.k, sets: Math.max(1, Number(x.sets) || 3), reps: x.reps || b.reps || "8–12", inc: x.inc != null ? x.inc : b.inc != null ? b.inc : 2.5, m: (x.m && x.m.length ? x.m : b.m) || [], tip: x.note || b.tip };
      }),
    };
  });
  return out;
}
// weekday → slot for the active plan (undefined when no plan is active)
function losPlanKey(d) {
  const pl = losActivePlan(d);
  if (!pl) return undefined;
  const slot = (pl.days || {})[We(d).getDay()];
  return slot && pl.sessions.some((s) => s.slot === slot) ? slot : null;
}

function losLib(data) {
  const seen = new Set(), out = [];
  const add = (k, x) => { if (!x || !x.n) return; const nk = losNorm(x.n); if (seen.has(nk)) return; seen.add(nk); out.push({ k, n: x.n, m: x.m || [], inc: x.inc != null ? x.inc : 2.5, eq: x.eq || "" }); };
  Object.keys(vo).forEach((k) => add(k, vo[k]));
  Object.keys(data.customEx || {}).forEach((k) => add(k, data.customEx[k]));
  return out.sort((a, b) => a.n.localeCompare(b.n));
}
const losToks = (s) => String(s || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/dumbbell/g, "db").split(/[^a-z0-9]+/).filter((t) => t && !["the", "and", "with", "a"].includes(t));
function losFindEx(lib, name) {
  const n = losNorm(name);
  if (!n) return null;
  const hit = lib.find((x) => losNorm(x.n) === n) || lib.find((x) => x.k === name);
  if (hit) return hit;
  // all typed words appear in a library name ("incline db press" → "DB incline bench press (30°)")
  const t = losToks(name);
  if (t.length < 2) return null;
  const c = lib.filter((x) => { const xt = losToks(x.n); return t.every((w) => xt.includes(w)) && xt.length - t.length <= 2; });
  return c.sort((a, b) => losToks(a.n).length - losToks(b.n).length)[0] || null;
}
// best-guess muscles for a custom exercise, so weekly volume still counts it
const LOS_MGUESS = [[/bench|chest|fly|pec|push-?up|dip/, ["chest", "triceps"]], [/leg curl|nordic|hamstring/, ["hamstrings"]], [/squat|leg press|lunge|split|step-?up|leg ext/, ["quads", "glutes"]], [/rdl|romanian|deadlift|good morning|hinge/, ["hamstrings", "glutes"]], [/curl/, ["biceps"]], [/tricep|pushdown|skull|extension|french/, ["triceps"]], [/face ?pull|rear/, ["rear delts", "upperback"]], [/raise|lateral/, ["shoulders"]], [/row|pull-?down|pull-?up|chin|\blat\b/, ["lats", "upperback"]], [/press|ohp|overhead|arnold/, ["shoulders", "triceps"]], [/calf/, ["calves"]], [/hip thrust|glute|bridge|kickback/, ["glutes"]], [/crunch|plank|\bab|core|leg raise|carry/, ["core"]], [/shrug/, ["traps"]]];
const losGuessM = (n) => { const s = String(n || "").toLowerCase(); const r = LOS_MGUESS.find(([re]) => re.test(s)); return r ? r[1] : []; };
// turn a name (+ sets/reps) into a plan exercise; unknown names become custom exercises
function losMkEx(lib, src, extraCustom) {
  const hit = losFindEx(lib, src.n);
  if (hit) return { k: hit.k, n: hit.n, sets: Number(src.sets) || 3, reps: String(src.reps || "8–12"), m: hit.m, inc: hit.inc, note: src.note || "" };
  const nm = String(src.n || "").trim();
  const k = "cu_" + nm.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24);
  const m = Array.isArray(src.m) && src.m.length ? src.m : losGuessM(nm);
  extraCustom[k] = { n: nm, eq: "Custom", inc: 2.5, m };
  return { k, n: nm, sets: Number(src.sets) || 3, reps: String(src.reps || "8–12"), m, inc: 2.5, note: src.note || "" };
}
function losParseJSON(text) {
  const clean = String(text || "").replace(/```(json)?/g, "");
  const a = clean.search(/[[{]/), b = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
  if (a < 0 || b < a) throw new Error("Claude's reply had no plan data in it.");
  return JSON.parse(clean.slice(a, b + 1));
}
async function losAsk(prompt, images) {
  const s = await or("sample");
  if (!s) throw new Error("Claude isn't available in this view — open Life OS in the Claude app.");
  const opts = { cache: false };
  if (images && images.length) opts.images = images;
  const r = await s(prompt, opts);
  if (!r || !String(r.text || "").trim()) throw new Error("Claude returned an empty reply.");
  return r.text;
}

// weekly working sets per muscle the plan prescribes
function losPlanVolume(plan) {
  const v = {};
  (plan.sessions || []).forEach((s) => {
    const times = Object.values(plan.days || {}).filter((x) => x === s.slot).length || 0;
    (s.ex || []).forEach((x) => (x.m || []).forEach((mu, i) => { v[mu] = (v[mu] || 0) + (Number(x.sets) || 0) * times * (i === 0 ? 1 : 0.5); }));
  });
  Object.keys(v).forEach((k) => (v[k] = Math.round(v[k] * 10) / 10));
  return v;
}
// how each plan exercise has been going: last 8 weeks
function losExHistory(data, k, today) {
  const from = Ce(today, -56), rows = [];
  Object.keys(data.lifts || {}).sort().forEach((d) => {
    if (d < from || d > today) return;
    const sets = (((data.lifts[d] || {})[k] || {}).sets || []).filter((s) => s && s.load != null && s.reps);
    if (!sets.length) return;
    const top = sets.reduce((b, s) => (losE1(s) > losE1(b) ? s : b), sets[0]);
    rows.push({ d, e1: Math.round(losE1(top) * 10) / 10, top: `${top.load}x${top.reps}`, n: sets.length });
  });
  if (!rows.length) return null;
  return { sessions: rows.length, firstE1: rows[0].e1, lastE1: rows[rows.length - 1].e1, lastTop: rows[rows.length - 1].top, lastDate: rows[rows.length - 1].d };
}
function losRunStats(data, plan, run, today) {
  const to = run.to || today, ks = new Set();
  (plan.sessions || []).forEach((s) => (s.ex || []).forEach((x) => ks.add(x.k)));
  let done = 0, planned = 0;
  for (let d = run.from; d <= to; d = Ce(d, 1)) {
    if ((plan.days || {})[We(d).getDay()]) planned++;
    const L = data.lifts[d] || {};
    if (Object.keys(L).some((k) => ks.has(k) && ((L[k] || {}).sets || []).some((s) => s && s.load != null))) done++;
  }
  return { done, planned };
}
function losPlanSummary(plan) {
  return (plan.sessions || []).map((s, i) => {
    const days = LOS_WDAYS.filter(([w]) => (plan.days || {})[w] === s.slot).map((x) => x[1]).join("/");
    return `Session ${i} "${s.name}"${days ? ` (${days})` : " (no day set)"}:\n` + (s.ex || []).map((x, j) => `  ${j}. ${x.n} — ${x.sets}×${x.reps}${x.note ? ` [${x.note}]` : ""}`).join("\n");
  }).join("\n");
}

function LOS_Plans({ data, save, today }) {
  const { useState } = l;
  const P = data.plans || { list: {}, active: null };
  const list = Object.values(P.list || {}).sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState(null); // "import"
  const lib = losLib(data);
  const act = P.active && P.list[P.active.id] ? P.active : null;
  const putPlans = (np, extra) => save({ ...data, ...(extra || {}), plans: np });
  const putPlan = (pl, extra) => putPlans({ ...P, list: { ...(P.list || {}), [pl.id]: { ...pl, updated: new Date().toISOString() } } }, extra);

  const blank = (name) => ({ id: losPlId(), name: name || "New plan", goal: "", notes: "", minutes: 60, created: today, updated: new Date().toISOString(), sessions: [], days: {}, hist: [], runs: [] });
  const fromCurrent = () => {
    const pl = blank("Copy of current block");
    const blk = Vd(today) || {};
    const keys = [];
    for (let i = 0; i < 7; i++) { const d = Ce(today, i); const c = Yr(d); const k = c ? (losKP(c, d) || {}).key : null; if (k && blk[k]) { pl.days[We(d).getDay()] = k; if (!keys.includes(k)) keys.push(k); } }
    pl.sessions = keys.map((k) => ({ slot: k, name: blk[k].name, ex: (blk[k].ex || []).map((x) => ({ k: x.k, n: x.n, sets: x.sets, reps: x.reps, m: x.m || [], inc: x.inc, note: "" })) }));
    pl.notes = "Started from the built-in block running on " + Me(today) + ".";
    putPlan(pl); setSel(pl.id);
  };
  const create = () => { const pl = blank(); putPlan(pl); setSel(pl.id); };

  if (sel && P.list[sel]) return <LOS_PlanEdit data={data} plan={P.list[sel]} P={P} lib={lib} today={today} putPlan={putPlan} putPlans={putPlans} back={() => setSel(null)} />;

  return (
    <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
      <LCard>
        <LLabel tip="Write your own plans, import ones that worked for you before (paste text or a photo), and ask Claude to review them against your logged lifts. Accept or reject each suggestion; every change is kept as a version you can roll back. The plan you start replaces the built-in block from its start date — sessions, gym mode, progression and your week all follow it.">My plans</LLabel>
        {act ? (
          <div style={{ marginTop: 8, padding: "10px 12px", borderRadius: 10, background: p.panel2, fontSize: 13, lineHeight: 1.5 }}>
            <b>Running:</b> {P.list[act.id].name} · since {Me(act.from)}
            <button onClick={() => setSel(act.id)} style={{ ...fe(false, true), marginLeft: 8 }}>Open</button>
          </div>
        ) : <div style={{ marginTop: 8, fontSize: 13, color: p.dim, lineHeight: 1.5 }}>No plan of yours is running — the built-in block is in use.</div>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button onClick={create} style={fe(true)}>+ New plan</button>
          <button onClick={() => setMode(mode === "import" ? null : "import")} aria-pressed={mode === "import"} style={fe(mode === "import")}>Import an old plan</button>
          <button onClick={fromCurrent} style={fe(false)}>Copy current block</button>
        </div>
        {mode === "import" ? <LOS_PlanImport data={data} lib={lib} today={today} onDone={(pl, extra) => { putPlan(pl, extra); setMode(null); setSel(pl.id); }} /> : null}
      </LCard>
      {list.length ? list.map((pl) => {
        const nEx = (pl.sessions || []).reduce((s, x) => s + (x.ex || []).length, 0);
        const nDays = Object.values(pl.days || {}).filter(Boolean).length;
        const isAct = act && act.id === pl.id;
        return (
          <button key={pl.id} onClick={() => setSel(pl.id)} style={{ textAlign: "left", background: p.panel, border: `1px solid ${isAct ? "var(--acc)" : p.rule}`, borderRadius: 14, padding: "12px 14px", cursor: "pointer", color: p.ink, font: "inherit" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{pl.name}</span>
              <span style={{ fontFamily: Q, fontSize: 10, color: isAct ? "var(--acc)" : p.dim }}>{isAct ? "RUNNING" : (pl.runs || []).length ? `RAN ${(pl.runs || []).length}×` : "DRAFT"}</span>
            </div>
            <div style={{ fontSize: 12, color: p.dim, marginTop: 4 }}>{(pl.sessions || []).length} sessions · {nDays} days/week · {nEx} exercises{pl.goal ? ` · ${pl.goal}` : ""}</div>
          </button>
        );
      }) : null}
    </div>
  );
}

function LOS_PlanImport({ data, lib, today, onDone }) {
  const { useState } = l;
  const [txt, setTxt] = useState("");
  const [img, setImg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const pickImg = async (f) => {
    if (!f) return;
    try {
      const url = URL.createObjectURL(f);
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("That image couldn't be opened — JPEG or PNG work best.")); i.src = url; });
      const sc = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement("canvas"); cv.width = Math.round(im.naturalWidth * sc); cv.height = Math.round(im.naturalHeight * sc);
      cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
      URL.revokeObjectURL(url); setImg(blob); setErr(null);
    } catch (e) { setErr(e.message); }
  };
  const go = async () => {
    setBusy(true); setErr(null);
    try {
      const names = lib.map((x) => x.n).join("; ");
      const prompt = `Turn this workout plan into JSON. Use exercise names from this library when one matches (same movement and equipment): ${names}. Otherwise keep the plan's own name.\nReturn ONLY JSON: {"name":"short plan name","goal":"one line, or empty","notes":"anything about results, how it felt, or context that was in the source","minutes":60,"sessions":[{"name":"Push","days":[1,4],"ex":[{"n":"exercise name","sets":3,"reps":"8–10","note":"tempo/RPE/rest if given","m":["primary muscle","secondary"]}]}]}. days are weekday numbers (Mon=1 … Sat=6, Sun=0); leave days empty if the source doesn't say. Muscles from: chest, back, lats, upperback, shoulders, side delts, rear delts, triceps, biceps, quads, hamstrings, glutes, calves, core, traps. Max 6 sessions.\n\nPLAN:\n${txt || "(see photo)"}`;
      const out = losParseJSON(await losAsk(prompt, img ? [img] : null));
      const extra = {};
      const pl = { id: losPlId(), name: out.name || "Imported plan", goal: out.goal || "", notes: out.notes || "", minutes: Number(out.minutes) || 60, created: today, updated: new Date().toISOString(), sessions: [], days: {}, hist: [], runs: [], source: "import" };
      (out.sessions || []).slice(0, 6).forEach((s, i) => {
        const slot = LOS_PL_SLOTS[i];
        pl.sessions.push({ slot, name: s.name || `Day ${i + 1}`, ex: (s.ex || []).filter((x) => x && x.n).map((x) => losMkEx(lib, x, extra)) });
        (s.days || []).forEach((w) => { if (w >= 0 && w <= 6 && !pl.days[w]) pl.days[w] = slot; });
      });
      if (!pl.sessions.length) throw new Error("Claude couldn't find any sessions in that — try pasting the exercises as a list.");
      pl.hist = [{ at: new Date().toISOString(), by: "import", note: "Imported" + (img ? " from a photo" : ""), snap: null }];
      onDone(pl, Object.keys(extra).length ? { customEx: { ...(data.customEx || {}), ...extra } } : null);
    } catch (e) { setErr(e.message || "Import failed."); }
    setBusy(false);
  };
  return (
    <div style={{ display: "grid", gap: 8, marginTop: 12, background: p.panel2, borderRadius: 12, padding: 12 }}>
      <div style={{ fontSize: 13, lineHeight: 1.5, color: p.dim }}>Paste a plan that worked for you — any format: a list, a spreadsheet copy, notes from a coach. Add what results you got and how it felt; Claude keeps that as the plan's notes. Or attach a photo or screenshot.</div>
      <textarea aria-label="Plan text" value={txt} onChange={(e) => setTxt(e.target.value)} rows={8} placeholder={"Push A (Mon/Thu)\nBench press 4x6-8\nIncline DB press 3x10\n…\n\nResults: bench 100→115 kg in 12 weeks"} style={{ width: "100%", boxSizing: "border-box", borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontFamily: Q, fontSize: 13, padding: 10, resize: "vertical" }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <label style={{ ...fe(false, true), display: "inline-flex", alignItems: "center", cursor: "pointer" }}>{img ? "Photo attached ✓" : "Attach photo"}<input type="file" accept="image/*" onChange={(e) => pickImg(e.target.files && e.target.files[0])} style={{ display: "none" }} /></label>
        <button disabled={busy || (!txt.trim() && !img)} onClick={go} style={fe(true)}>{busy ? "Reading…" : "Import with Claude"}</button>
      </div>
      {err ? <div style={{ fontSize: 12, color: p.behind }}>{err}</div> : null}
    </div>
  );
}

const LOS_PL_INP = { height: 40, borderRadius: 9, border: `1px solid var(--line)`, background: "var(--card)", color: "var(--ink)", fontSize: 14, padding: "0 9px", width: "100%", boxSizing: "border-box", fontFamily: "inherit" };

function LOS_PlanEdit({ data, plan, P, lib, today, putPlan, putPlans, back }) {
  const { useState } = l;
  const [rev, setRev] = useState(null); // { summary, changes:[{...,on}] }
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [startOpt, setStartOpt] = useState(null);
  const isAct = P.active && P.active.id === plan.id;
  const set = (patch) => putPlan({ ...plan, ...patch });
  const setSess = (i, patch) => set({ sessions: plan.sessions.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const setEx = (i, j, patch) => setSess(i, { ex: plan.sessions[i].ex.map((x, k) => (k === j ? { ...x, ...patch } : x)) });
  const snapshot = () => ({ sessions: plan.sessions, days: plan.days });
  const version = (by, note, next) => {
    const hist = [{ at: new Date().toISOString(), by, note, snap: snapshot() }, ...(plan.hist || [])].slice(0, 15);
    return { ...next, hist };
  };
  const addSession = () => {
    const used = new Set(plan.sessions.map((s) => s.slot));
    const slot = LOS_PL_SLOTS.find((s) => !used.has(s));
    if (!slot) return;
    set({ sessions: [...plan.sessions, { slot, name: `Day ${plan.sessions.length + 1}`, ex: [] }] });
  };
  const delSession = (i) => {
    const slot = plan.sessions[i].slot, days = { ...plan.days };
    Object.keys(days).forEach((w) => { if (days[w] === slot) delete days[w]; });
    set({ sessions: plan.sessions.filter((_, j) => j !== i), days });
  };
  const toggleDay = (slot, w) => { const days = { ...plan.days }; days[w] === slot ? delete days[w] : (days[w] = slot); set({ days }); };
  const addEx = (i, name) => {
    const extra = {};
    const x = losMkEx(lib, { n: name, sets: 3, reps: "8–12" }, extra);
    const sessions = plan.sessions.map((s, j) => (j === i ? { ...s, ex: [...s.ex, x] } : s));
    putPlan({ ...plan, sessions }, Object.keys(extra).length ? { customEx: { ...(data.customEx || {}), ...extra } } : null);
  };
  const moveEx = (i, j, d) => { const ex = [...plan.sessions[i].ex]; const t = j + d; if (t < 0 || t >= ex.length) return; [ex[j], ex[t]] = [ex[t], ex[j]]; setSess(i, { ex }); };
  const renameEx = (i, j, name) => {
    const hit = lib.find((x) => losNorm(x.n) === losNorm(name));
    setEx(i, j, hit ? { n: hit.n, k: hit.k, m: hit.m, inc: hit.inc } : { n: name });
  };
  // names typed freely become custom exercises when the field loses focus
  const commitEx = (i, j) => {
    const x = plan.sessions[i].ex[j];
    if (!x || !x.n || (vo[x.k] && vo[x.k].n === x.n) || ((data.customEx || {})[x.k] && data.customEx[x.k].n === x.n)) return;
    const hit = losFindEx(lib, x.n);
    if (hit) { setEx(i, j, { n: hit.n, k: hit.k, m: hit.m, inc: hit.inc }); return; }
    const extra = {};
    const nx = losMkEx(lib, { ...x }, extra);
    const sessions = plan.sessions.map((s, a) => (a === i ? { ...s, ex: s.ex.map((y, b) => (b === j ? { ...y, k: nx.k } : y)) } : s));
    putPlan({ ...plan, sessions }, { customEx: { ...(data.customEx || {}), ...extra } });
  };

  // ---- Claude review
  const review = async () => {
    setBusy(true); setErr(null); setRev(null);
    try {
      const days = data.days || {};
      const wDates = Object.keys(days).filter((d) => days[d] && days[d].w > 30).sort();
      const wNow = wDates.length ? days[wDates[wDates.length - 1]].w : null;
      const hist = {};
      plan.sessions.forEach((s) => s.ex.forEach((x) => { const h = losExHistory(data, x.k, today); if (h) hist[x.n] = h; }));
      const runs = (plan.runs || []).concat(isAct ? [{ from: P.active.from, to: null }] : []).map((r) => ({ ...r, ...losRunStats(data, plan, r, today) }));
      const vol = losPlanVolume(plan);
      const tgt = Object.fromEntries(Object.entries(LOS_MUSCLE_T).map(([k, v]) => [k, `${v[0]}–${v[1]}`]));
      const names = lib.map((x) => x.n).join("; ");
      const prompt = `You are an experienced strength coach reviewing a client's own workout plan. Suggest specific, conservative refinements — keep what is working, change only what the evidence or the request supports. Fewer, better changes beat many.

Client: man, 46, 183 cm, ${wNow ? wNow + " kg" : "about 112 kg"}, recomposition (lose fat, keep/build muscle), trains at a commercial gym, family and a demanding job, about ${plan.minutes || 60} min per session.
Plan name: ${plan.name}. Goal: ${plan.goal || "(not stated)"}.
Client's notes on this plan (what worked, results, how it felt): ${plan.notes || "(none)"}
${ask.trim() ? `Client's request for this review: ${ask.trim()}\n` : ""}
PLAN (session and exercise numbers are indexes):
${losPlanSummary(plan)}

Weekly working sets per muscle this plan gives (secondary muscles count half): ${JSON.stringify(vol)}
Reference weekly set ranges: ${JSON.stringify(tgt)}
Logged history for these exercises, last 8 weeks (e1RM = estimated 1-rep max in kg; top = best set load×reps): ${JSON.stringify(hist)}
Times this plan has been run (sessions done vs planned): ${JSON.stringify(runs)}
Exercise library to prefer for swaps or additions: ${names}

Return ONLY JSON:
{"summary":"2–3 sentences: what's good, the main issue, what the changes do","changes":[
 {"op":"set","si":0,"ei":1,"field":"sets|reps","to":"4","why":"…"},
 {"op":"swap","si":0,"ei":2,"to":{"n":"exercise name","sets":3,"reps":"10–12"},"why":"…"},
 {"op":"add","si":1,"ex":{"n":"exercise name","sets":3,"reps":"12–15","m":["muscle"]},"why":"…"},
 {"op":"remove","si":1,"ei":4,"why":"…"},
 {"op":"move","si":0,"ei":3,"to":1,"why":"…"},
 {"op":"days","si":2,"to":[3],"why":"weekday numbers Mon=1…Sun=0"},
 {"op":"note","si":0,"ei":0,"to":"short cue like tempo or RPE","why":"…"}
]}
Max 8 changes. Each "why" is one short sentence a busy person can scan. Use only indexes that exist in the plan above.`;
      const out = losParseJSON(await losAsk(prompt));
      const changes = (out.changes || []).filter((c) => c && c.op && plan.sessions[c.si] && (c.ei == null || plan.sessions[c.si].ex[c.ei] || c.op === "add")).slice(0, 8).map((c, i) => ({ ...c, id: i, on: true }));
      setRev({ summary: out.summary || "", changes, ask: ask.trim() });
    } catch (e) { setErr(e.message || "Review failed."); }
    setBusy(false);
  };
  const describe = (c) => {
    const s = plan.sessions[c.si], x = c.ei != null ? s.ex[c.ei] : null;
    const tag = s.name;
    if (c.op === "set") return `${tag} · ${x.n}: ${c.field} ${c.field === "sets" ? x.sets : x.reps} → ${c.to}`;
    if (c.op === "swap") return `${tag} · swap ${x.n} → ${c.to && c.to.n}${c.to && c.to.sets ? ` (${c.to.sets}×${c.to.reps || x.reps})` : ""}`;
    if (c.op === "add") return `${tag} · add ${c.ex && c.ex.n} (${(c.ex && c.ex.sets) || 3}×${(c.ex && c.ex.reps) || "8–12"})`;
    if (c.op === "remove") return `${tag} · remove ${x.n}`;
    if (c.op === "move") return `${tag} · move ${x.n} to position ${Number(c.to) + 1}`;
    if (c.op === "days") return `${tag} · train on ${(c.to || []).map((w) => (LOS_WDAYS.find((d) => d[0] === Number(w)) || [0, "?"])[1]).join(", ") || "no day"}`;
    if (c.op === "note") return `${tag} · ${x.n}: cue "${c.to}"`;
    return c.op;
  };
  const apply = () => {
    const on = rev.changes.filter((c) => c.on);
    if (!on.length) { setRev(null); return; }
    const extra = {};
    let sessions = plan.sessions.map((s) => ({ ...s, ex: s.ex.map((x) => ({ ...x })) }));
    const days = { ...plan.days };
    const removed = [];
    // apply edits by original index first, then structural changes
    on.forEach((c) => {
      const s = sessions[c.si]; if (!s) return;
      if (c.op === "set" && s.ex[c.ei]) s.ex[c.ei][c.field === "sets" ? "sets" : "reps"] = c.field === "sets" ? Number(c.to) || s.ex[c.ei].sets : String(c.to);
      if (c.op === "note" && s.ex[c.ei]) s.ex[c.ei].note = String(c.to || "");
      if (c.op === "swap" && s.ex[c.ei] && c.to && c.to.n) { const nx = losMkEx(lib, { n: c.to.n, sets: c.to.sets || s.ex[c.ei].sets, reps: c.to.reps || s.ex[c.ei].reps, m: c.to.m }, extra); s.ex[c.ei] = nx; }
      if (c.op === "remove" && s.ex[c.ei]) removed.push(s.ex[c.ei]);
      if (c.op === "days") { Object.keys(days).forEach((w) => { if (days[w] === s.slot) delete days[w]; }); (c.to || []).forEach((w) => { days[Number(w)] = s.slot; }); }
    });
    on.forEach((c) => {
      const s = sessions[c.si]; if (!s) return;
      if (c.op === "move") { const x = sessions[c.si].ex[c.ei]; if (x) { const ex = s.ex.filter((y) => y !== x); ex.splice(Math.max(0, Math.min(ex.length, Number(c.to) || 0)), 0, x); s.ex = ex; } }
      if (c.op === "add" && c.ex && c.ex.n) s.ex.push(losMkEx(lib, c.ex, extra));
    });
    sessions = sessions.map((s) => ({ ...s, ex: s.ex.filter((x) => !removed.includes(x)) }));
    const note = `Claude review: ${on.length} change${on.length > 1 ? "s" : ""} applied${rev.ask ? ` (asked: ${rev.ask})` : ""}. ${rev.summary}`.trim();
    putPlan(version("claude", note, { ...plan, sessions, days }), Object.keys(extra).length ? { customEx: { ...(data.customEx || {}), ...extra } } : null);
    setRev(null); setAsk("");
  };
  const undo = () => {
    const h = (plan.hist || []).find((x) => x.snap);
    if (!h) return;
    const rest = (plan.hist || []).filter((x) => x !== h);
    putPlan({ ...plan, sessions: h.snap.sessions, days: h.snap.days, hist: [{ at: new Date().toISOString(), by: "you", note: `Rolled back: ${h.note.slice(0, 80)}`, snap: null }, ...rest].slice(0, 15) });
  };
  const saveVersion = () => putPlan(version("you", "Saved a version", plan));

  // ---- run / stop
  const nextMon = (() => { const w = We(today).getDay(); return w === 1 ? today : Ce(today, (8 - w) % 7 || 7); })();
  const start = (from) => {
    const list = { ...P.list };
    if (P.active && P.active.id && list[P.active.id]) { const o = list[P.active.id]; list[o.id] = { ...o, runs: [...(o.runs || []), { from: P.active.from, to: Ce(from, -1) < P.active.from ? P.active.from : Ce(from, -1) }] }; }
    list[plan.id] = { ...list[plan.id], updated: new Date().toISOString() };
    putPlans({ ...P, list, active: { id: plan.id, from } });
    setStartOpt(null);
  };
  const stop = () => {
    const list = { ...P.list };
    list[plan.id] = { ...plan, runs: [...(plan.runs || []), { from: P.active.from, to: today }] };
    putPlans({ ...P, list, active: null });
  };
  const del = () => {
    if (isAct) return;
    const list = { ...P.list }; delete list[plan.id];
    putPlans({ ...P, list }); back();
  };

  const vol = losPlanVolume(plan);
  const daysSet = Object.values(plan.days || {}).filter(Boolean).length;
  const runs = (plan.runs || []).concat(isAct ? [{ from: P.active.from, to: null }] : []);
  const lab = { fontSize: 11, color: p.dim, display: "grid", gap: 4 };

  return (
    <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={back} style={fe(false, true)}>← Plans</button>
        {isAct ? <span style={{ fontFamily: Q, fontSize: 10, color: "var(--acc)" }}>RUNNING SINCE {Me(P.active.from).toUpperCase()}</span> : null}
      </div>
      <LCard>
        <div style={{ display: "grid", gap: 10 }}>
          <label style={lab}>Plan name<input aria-label="Plan name" value={plan.name} onChange={(e) => set({ name: e.target.value })} style={{ ...LOS_PL_INP, fontSize: 16, fontWeight: 700 }} /></label>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 110px", gap: 8 }}>
            <label style={lab}>Goal<input aria-label="Goal" value={plan.goal || ""} placeholder="e.g. keep strength while cutting" onChange={(e) => set({ goal: e.target.value })} style={LOS_PL_INP} /></label>
            <label style={lab}>Minutes/session<input aria-label="Minutes per session" inputMode="numeric" value={plan.minutes || ""} onChange={(e) => set({ minutes: Number(e.target.value) || null })} style={{ ...LOS_PL_INP, fontFamily: Q }} /></label>
          </div>
          <label style={lab}>What worked, results, how it felt<textarea aria-label="Plan notes" value={plan.notes || ""} rows={3} placeholder="e.g. Ran this in 2023: bench 95→110 kg, shoulders felt beat up by week 8" onChange={(e) => set({ notes: e.target.value })} style={{ ...LOS_PL_INP, height: "auto", padding: 9, resize: "vertical", lineHeight: 1.45 }} /></label>
        </div>
      </LCard>

      {plan.sessions.map((s, i) => (
        <LCard key={s.slot} style={{ borderLeft: `3px solid ${p[LOS_PL_COLORS[i % LOS_PL_COLORS.length]]}` }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input aria-label={`Session ${i + 1} name`} value={s.name} onChange={(e) => setSess(i, { name: e.target.value })} style={{ ...LOS_PL_INP, fontWeight: 700, flex: 1 }} />
            <button aria-label={`Delete session ${s.name}`} onClick={() => delSession(i)} style={{ ...fe(false, true), minHeight: 40 }}>✕</button>
          </div>
          <div role="group" aria-label={`${s.name} days`} style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
            {LOS_WDAYS.map(([w, n]) => {
              const on = plan.days[w] === s.slot, other = plan.days[w] && !on;
              return <button key={w} onClick={() => toggleDay(s.slot, w)} aria-pressed={on} title={other ? "Used by another session — tap to move it here" : ""} style={{ fontFamily: Q, fontSize: 11, padding: "6px 9px", minHeight: 32, borderRadius: 12, border: "none", cursor: "pointer", background: on ? "var(--acc)" : p.panel3, color: on ? "var(--accInk)" : other ? p.dimmer : p.dim, textDecoration: other ? "line-through" : "none" }}>{n}</button>;
            })}
          </div>
          <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
            {s.ex.map((x, j) => (
              <div key={j} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 46px 74px 30px 30px 30px", gap: 4, alignItems: "center" }}>
                <input aria-label={`Exercise ${j + 1}`} list="los-pl-lib" value={x.n} onChange={(e) => renameEx(i, j, e.target.value)} onBlur={() => commitEx(i, j)} style={{ ...LOS_PL_INP, height: 36, fontSize: 13 }} />
                <input aria-label={`${x.n} sets`} inputMode="numeric" value={x.sets} onChange={(e) => setEx(i, j, { sets: Number(e.target.value) || "" })} style={{ ...LOS_PL_INP, height: 36, fontFamily: Q, fontSize: 13, textAlign: "center", padding: 0 }} />
                <input aria-label={`${x.n} reps`} value={x.reps} onChange={(e) => setEx(i, j, { reps: e.target.value })} style={{ ...LOS_PL_INP, height: 36, fontFamily: Q, fontSize: 12, padding: "0 5px" }} />
                <button aria-label={`Move ${x.n} up`} onClick={() => moveEx(i, j, -1)} style={{ ...fe(false, true), minHeight: 32, padding: 0 }}>↑</button>
                <button aria-label={`Move ${x.n} down`} onClick={() => moveEx(i, j, 1)} style={{ ...fe(false, true), minHeight: 32, padding: 0 }}>↓</button>
                <button aria-label={`Remove ${x.n}`} onClick={() => setSess(i, { ex: s.ex.filter((_, k) => k !== j) })} style={{ ...fe(false, true), minHeight: 32, padding: 0 }}>✕</button>
                {x.note ? <div style={{ gridColumn: "1 / -1", fontSize: 11, color: p.dim, marginTop: -2 }}>↳ {x.note}</div> : null}
              </div>
            ))}
            <LOS_PlanAddEx lib={lib} onAdd={(n) => addEx(i, n)} />
          </div>
        </LCard>
      ))}
      <datalist id="los-pl-lib">{lib.map((x) => <option key={x.k} value={x.n} />)}</datalist>
      {plan.sessions.length < 6 ? <button onClick={addSession} style={fe(false)}>+ Add session</button> : null}

      {plan.sessions.length ? (
        <LCard>
          <LLabel tip="Working sets per muscle per week from this plan (secondary muscles count half), against common hypertrophy ranges. Grey means below range, red above.">Weekly volume</LLabel>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {Object.keys(LOS_MUSCLE_T).filter((m) => vol[m] || ["chest", "back", "lats", "quads", "hamstrings", "glutes", "shoulders"].includes(m)).map((m) => {
              const v = vol[m] || 0, [lo, hi] = LOS_MUSCLE_T[m];
              const c = v < lo ? p.dimmer : v > hi ? p.behind : p.sage;
              return <span key={m} style={{ fontFamily: Q, fontSize: 11, padding: "5px 8px", borderRadius: 10, background: p.panel2, color: c }}>{m} {v}</span>;
            })}
          </div>
        </LCard>
      ) : null}

      <LCard>
        <LLabel tip="Claude reads the plan, your notes, the weekly volume and how each lift has moved in your log over the last 8 weeks, then proposes specific edits. Untick any you don't want. Applied changes are saved as a version you can roll back.">Refine with Claude</LLabel>
        <textarea aria-label="What should Claude focus on" value={ask} onChange={(e) => setAsk(e.target.value)} rows={2} placeholder="Optional — e.g. only 45 min on Tuesdays · left shoulder twinges on overhead work · more arm volume" style={{ ...LOS_PL_INP, height: "auto", padding: 9, marginTop: 8, resize: "vertical", lineHeight: 1.45 }} />
        <button disabled={busy || !plan.sessions.length} onClick={review} style={{ ...fe(true), marginTop: 8 }}>{busy ? "Reviewing…" : rev ? "Ask again" : "Get Claude's suggestions"}</button>
        {err ? <div style={{ fontSize: 12, color: p.behind, marginTop: 8 }}>{err}</div> : null}
        {rev ? (
          <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
            {rev.summary ? <div style={{ fontSize: 14, lineHeight: 1.5, background: p.panel2, borderRadius: 10, padding: "10px 12px" }}>{rev.summary}</div> : null}
            {rev.changes.length ? rev.changes.map((c) => (
              <label key={c.id} style={{ display: "grid", gridTemplateColumns: "24px minmax(0,1fr)", gap: 8, alignItems: "start", fontSize: 13, lineHeight: 1.45, cursor: "pointer" }}>
                <input type="checkbox" checked={c.on} onChange={() => setRev({ ...rev, changes: rev.changes.map((y) => (y.id === c.id ? { ...y, on: !y.on } : y)) })} style={{ width: 20, height: 20, marginTop: 1 }} />
                <span><b>{describe(c)}</b><br /><span style={{ color: p.dim }}>{c.why}</span></span>
              </label>
            )) : <div style={{ fontSize: 13, color: p.dim }}>No changes suggested — Claude thinks the plan is sound as written.</div>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {rev.changes.length ? <button onClick={apply} style={fe(true)}>Apply {rev.changes.filter((c) => c.on).length} change{rev.changes.filter((c) => c.on).length === 1 ? "" : "s"}</button> : null}
              <button onClick={() => setRev(null)} style={fe(false)}>Dismiss</button>
            </div>
          </div>
        ) : null}
      </LCard>

      <LCard>
        <LLabel tip="Starting a plan replaces the built-in block from that date: Session, gym mode, progression targets, My week and the weekly score all follow your plan's sessions and days. Cardio, mobility and nutrition targets stay as they are. Stop it any time to go back to the built-in block; each run is kept so Claude can see how it went.">Run this plan</LLabel>
        {isAct ? (
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            <div style={{ fontSize: 13, lineHeight: 1.5 }}>Running since {Me(P.active.from)} · {(() => { const r = losRunStats(data, plan, { from: P.active.from }, today); return `${r.done} of ${r.planned} sessions done`; })()}</div>
            <button onClick={stop} style={fe(false)}>Stop — go back to the built-in block</button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {!daysSet ? <div style={{ fontSize: 12, color: p.behind }}>Give at least one session a training day first.</div> : null}
            {startOpt ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={() => start(today)} style={fe(true)}>Start today</button>
                {nextMon !== today ? <button onClick={() => start(nextMon)} style={fe(true)}>Start {Me(nextMon)}</button> : null}
                <button onClick={() => setStartOpt(null)} style={fe(false)}>Cancel</button>
              </div>
            ) : <button disabled={!daysSet} onClick={() => setStartOpt(true)} style={fe(true)}>Use this plan{P.active ? " (replaces the running one)" : ""}</button>}
          </div>
        )}
        {runs.length ? <div style={{ marginTop: 10, fontSize: 12, color: p.dim, lineHeight: 1.6 }}>{runs.map((r, i) => { const st = losRunStats(data, plan, r, today); return <div key={i}>{Me(r.from)} – {r.to ? Me(r.to) : "now"} · {st.done}/{st.planned} sessions</div>; })}</div> : null}
      </LCard>

      <LCard>
        <LLabel tip="Each Claude review you apply, each rollback and each version you save is listed here. Roll back restores the plan as it was before the latest saved change.">Versions</LLabel>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <button onClick={saveVersion} style={fe(false, true)}>Save a version</button>
          {(plan.hist || []).some((x) => x.snap) ? <button onClick={undo} style={fe(false, true)}>Roll back last change</button> : null}
          {!isAct ? <button onClick={del} style={{ ...fe(false, true), color: p.behind }}>Delete plan</button> : null}
        </div>
        {(plan.hist || []).length ? (
          <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
            {plan.hist.slice(0, 8).map((h, i) => (
              <div key={i} style={{ fontSize: 12, lineHeight: 1.45 }}><span style={{ fontFamily: Q, fontSize: 10, color: p.dimmer }}>{Me(h.at.slice(0, 10))} · {h.by.toUpperCase()}</span><br /><span style={{ color: p.dim }}>{h.note}</span></div>
            ))}
          </div>
        ) : null}
      </LCard>
    </div>
  );
}

function LOS_PlanAddEx({ lib, onAdd }) {
  const { useState } = l;
  const [v, setV] = useState("");
  const add = () => { if (!v.trim()) return; onAdd(v.trim()); setV(""); };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 6, marginTop: 4 }}>
      <input aria-label="Add exercise" list="los-pl-lib" value={v} placeholder="Add exercise…" onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} style={{ ...LOS_PL_INP, height: 36, fontSize: 13 }} />
      <button disabled={!v.trim()} onClick={add} style={{ ...fe(false, true), minHeight: 36 }}>+ Add</button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Morning brief: a scheduled Claude task writes data/users/{uid}/brief each morning from Life OS
// data. Life OS publishes the next 7 days of its plan to briefsrc (the schedule lives in code, so
// the task can't read it otherwise) and shows the brief on Home.
function losBriefSrc(data, today) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = Ce(today, i), c = Yr(d), pl = c ? losKP(c, d) : null, blk = Vd(d) || {};
    const s = pl && pl.key ? blk[pl.key] : null;
    days.push({ d, lift: s ? s.name : null, ex: s ? (s.ex || []).map((x) => x.n) : [], cardio: (pl && pl.cardio) || null, mob: (pl && pl.mob) || null, kcal: (pl && pl.kcal) || null });
  }
  const c = Yr(today), pa = losActivePlan(today);
  return { v: 1, date: today, days, campaign: c ? { name: c.name, end: c.end, protein: c.protein } : null, plan: pa ? pa.name : null };
}
function LOS_BriefCard({ data, today, go }) {
  const { useEffect } = l;
  const [b] = hu("brief", {});
  const [src, setSrc] = hu("briefsrc", {});
  const next = losBriefSrc(data, today);
  const sig = JSON.stringify(next);
  const cur = JSON.stringify(src || {});
  useEffect(() => { if (cur !== sig) setSrc(next); }, [sig, cur]);
  if (!b || !b.text) return null;
  const fresh = b.date === today;
  return (
    <LCard style={{ borderLeft: `3px solid ${fresh ? "var(--acc)" : p.dim}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <LLabel tip="Written by a scheduled Claude task every morning from your Life OS data: today's training, recovery, bins, admin deadlines and the week so far. It runs whether or not you open the app." style={{ marginBottom: 0 }}>Morning brief</LLabel>
        <span style={{ fontFamily: Q, fontSize: 10, color: fresh ? "var(--acc)" : p.dim }}>{fresh ? "TODAY" : Me(b.date).toUpperCase()}</span>
      </div>
      <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.55, whiteSpace: "pre-line" }}>{b.text}</div>
      {(b.go || []).length ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
          {b.go.slice(0, 4).map((g, i) => <button key={i} onClick={() => go(g.to)} style={fe(false, true)}>{g.label}</button>)}
        </div>
      ) : null}
    </LCard>
  );
}
