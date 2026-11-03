// Unplanned cardio: typed activities with activity-specific stats, custom names, treadmill segments.
const LOS_CF = {
  km: { l: "Distance (km)", dec: 1 },
  m: { l: "Distance (m)" },
  hr: { l: "Avg HR (bpm)" },
  maxhr: { l: "Max HR (bpm)" },
  elev: { l: "Elevation gain (m)" },
  kmh: { l: "Avg speed (km/h)", dec: 1 },
  topkmh: { l: "Top speed (km/h)", dec: 1 },
  incl: { l: "Incline (%)", dec: 1 },
  steps: { l: "Steps" },
  split: { l: "Avg split /500 m", time: 1, ph: "2:05" },
  spm: { l: "Stroke rate (spm)" },
  cad: { l: "Cadence (strides/min)" },
  watts: { l: "Avg watts" },
  kcal: { l: "Calories" },
  rpm: { l: "Cadence (rpm)" },
  level: { l: "Resistance level", dec: 1 },
  floors: { l: "Floors climbed" },
  spmin: { l: "Steps per min" },
  pool: { l: "Pool length (m)" },
  stroke: { l: "Stroke", text: 1, ph: "freestyle" },
  rpe: { l: "Effort (RPE 1–10)", dec: 1 },
};
const LOS_CTYPES = [
  { k: "run", n: "Run", f: ["km", "hr", "elev"] },
  { k: "trun", n: "Treadmill run", f: ["kmh", "incl", "km", "topkmh", "hr"], seg: 1 },
  { k: "walk", n: "Walk", f: ["km", "steps", "hr"] },
  { k: "twalk", n: "Treadmill walk", f: ["kmh", "incl", "km", "hr"], seg: 1 },
  { k: "row", n: "Rower", f: ["m", "split", "spm", "watts", "kcal", "hr"] },
  { k: "bike", n: "Bike", f: ["km", "kmh", "elev", "hr"] },
  { k: "ibike", n: "Indoor bike", f: ["km", "watts", "rpm", "level", "kcal", "hr"] },
  { k: "ell", n: "Elliptical", f: ["km", "level", "incl", "cad", "kcal", "hr"] },
  { k: "stairs", n: "Stair climber", f: ["floors", "level", "spmin", "kcal", "hr"] },
  { k: "swim", n: "Swim", f: ["m", "pool", "stroke", "hr"] },
  { k: "hike", n: "Hike", f: ["km", "elev", "hr"] },
  { k: "other", n: "Other…", f: ["km", "kcal", "hr"], custom: 1 },
];
// legacy entries stored only a label ("Row", "Bike"…) — map them for display
const LOS_CLEG = { Run: "run", Bike: "bike", Row: "row", Walk: "walk", Swim: "swim" };
const losNumIn = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const losMMSS = (sec) => { if (!sec || !isFinite(sec)) return ""; const m = Math.floor(sec / 60), s = Math.round(sec % 60); return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, "0")}`; };
const losParseMMSS = (s) => { const t = String(s || "").trim(); if (!t) return null; const p2 = t.split(":").map(Number); if (p2.some((x) => !isFinite(x))) return null; return p2.length === 2 ? p2[0] * 60 + p2[1] : p2[0]; };
function losCardioLine(x) {
  const T = LOS_CTYPES.find((c) => c.k === (x.k || LOS_CLEG[x.t])) || {};
  const bits = [`${x.min} min`];
  const km = x.km || (x.m ? x.m / 1000 : null);
  if (x.m && (T.k === "row" || T.k === "swim")) bits.push(`${Number(x.m).toLocaleString("en-GB")} m`); else if (km) bits.push(`${Math.round(km * 100) / 100} km`);
  if (x.kmh) bits.push(`${x.kmh} km/h`);
  if (x.incl != null && x.incl !== "") bits.push(`${x.incl}% incline`);
  if (km && x.min && /run|walk|hike|trun|twalk/.test(T.k || "")) bits.push(`${losMMSS((x.min * 60) / km)}/km`);
  if (x.split) bits.push(`${losMMSS(x.split)}/500m`);
  if (x.spm) bits.push(`${x.spm} spm`);
  if (x.watts) bits.push(`${x.watts} W`);
  if (x.segs && x.segs.length) bits.push(`${x.segs.length} intervals${x.topkmh ? `, top ${x.topkmh} km/h` : ""}`);
  if (x.hr) bits.push(`HR ${x.hr}`);
  return `${x.t} · ${bits.join(" · ")}`;
}

function LOS_CardioLog({ data, save, today, onDone }) {
  const { useState } = l;
  const [k, setK] = useState("run");
  const [name, setName] = useState("");
  const [min, setMin] = useState("");
  const [d, setD] = useState(today);
  const [v, setV] = useState({});
  const [segs, setSegs] = useState([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState(null);
  const T = LOS_CTYPES.find((c) => c.k === k);
  const names = (data.cardioNames || []).slice(-8).reverse();
  const set = (f, val) => setV({ ...v, [f]: val });
  const segMin = segs.reduce((s, x) => s + (losNumIn(x.min) || 0), 0);
  const pick = (c) => { setK(c); setV({}); setSegs([]); setErr(null); };
  const add = () => {
    const m = losNumIn(min) || (segMin > 0 ? segMin : null);
    if (!m || m <= 0) { setErr("Enter the minutes."); return; }
    if (T.custom && !name.trim()) { setErr("Name the exercise, e.g. Ski erg."); return; }
    const e = { k, t: T.custom ? name.trim() : T.n, min: Math.round(m * 10) / 10, at: new Date().toISOString() };
    T.f.forEach((f) => {
      const raw = v[f]; if (raw == null || raw === "") return;
      const def = LOS_CF[f];
      e[f] = def.text ? String(raw).trim() : def.time ? losParseMMSS(raw) : losNumIn(raw);
      if (e[f] == null) delete e[f];
    });
    const rpe = losNumIn(v.rpe); if (rpe) e.rpe = rpe;
    if (note.trim()) e.note = note.trim();
    // treadmill intervals → averages
    const sg = segs.map((x) => ({ min: losNumIn(x.min), kmh: losNumIn(x.kmh), incl: losNumIn(x.incl) })).filter((x) => x.min > 0);
    if (T.seg && sg.length) {
      e.segs = sg;
      const tm = sg.reduce((s, x) => s + x.min, 0);
      const dist = sg.reduce((s, x) => s + ((x.kmh || 0) * x.min) / 60, 0);
      if (!e.kmh && dist) e.kmh = Math.round(((dist / tm) * 60) * 10) / 10;
      if (e.incl == null) { const wi = sg.reduce((s, x) => s + (x.incl || 0) * x.min, 0) / tm; e.incl = Math.round(wi * 10) / 10; }
      const top = Math.max(...sg.map((x) => x.kmh || 0)); if (top && !e.topkmh) e.topkmh = top;
      if (!e.km && dist) e.km = Math.round(dist * 100) / 100;
    }
    if (T.seg && !e.km && e.kmh) e.km = Math.round(((e.kmh * e.min) / 60) * 100) / 100;
    if (e.m && !e.km) e.km = Math.round((e.m / 1000) * 100) / 100;
    if (k === "row" && e.m && !e.split) e.split = Math.round((e.min * 60) / (e.m / 500));
    const day = data.days[d] || {};
    const id = "x" + Date.now().toString(36);
    const cn = T.custom ? [...(data.cardioNames || []).filter((x) => x.toLowerCase() !== e.t.toLowerCase()), e.t].slice(-20) : data.cardioNames;
    save({ ...data, ...(cn ? { cardioNames: cn } : {}), days: { ...data.days, [d]: { ...day, xc: { ...(day.xc || {}), [id]: e } } } });
    setMin(""); setV({}); setSegs([]); setNote(""); setErr(null);
    onDone && onDone();
  };
  const inp = { height: 44, borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontFamily: Q, fontSize: 16, padding: "0 10px", width: "100%", boxSizing: "border-box" };
  const lab = { fontSize: 11, color: p.dim, minWidth: 0 };
  const field = (f) => {
    const def = LOS_CF[f];
    return <label key={f} style={lab}>{def.l}<input aria-label={def.l} inputMode={def.text ? "text" : def.time ? "numeric" : def.dec ? "decimal" : "numeric"} value={v[f] || ""} placeholder={def.ph || "—"} onChange={(e) => set(f, e.target.value)} style={{ ...inp, marginTop: 4 }} /></label>;
  };
  const preview = (() => {
    const kmh = losNumIn(v.kmh), m = losNumIn(min) || segMin;
    if (T.seg && kmh) return `Pace ${losMMSS(3600 / kmh)}/km${m ? ` · ≈ ${Math.round(((kmh * m) / 60) * 100) / 100} km` : ""}`;
    if (k === "row" && losNumIn(v.m) && m) return `Split ≈ ${losMMSS((m * 60) / (losNumIn(v.m) / 500))}/500 m`;
    if (/run|walk|hike/.test(k) && losNumIn(v.km) && m) return `Pace ${losMMSS((m * 60) / losNumIn(v.km))}/km`;
    return null;
  })();
  return (
    <div style={{ display: "grid", gap: 10, background: p.panel2, borderRadius: 14, padding: 12 }}>
      <div role="group" aria-label="Activity" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {LOS_CTYPES.map((c) => (
          <button key={c.k} onClick={() => pick(c.k)} aria-pressed={k === c.k} style={{ fontFamily: Q, fontSize: 11, padding: "7px 12px", minHeight: 34, borderRadius: 14, border: "none", cursor: "pointer", background: k === c.k ? "var(--acc)" : p.panel3, color: k === c.k ? "var(--accInk)" : p.dim }}>{c.n}</button>
        ))}
      </div>
      {T.custom ? (
        <div style={{ display: "grid", gap: 6 }}>
          <label style={lab}>Exercise<input aria-label="Exercise name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ski erg, assault bike, jump rope" style={{ ...inp, marginTop: 4, fontFamily: "inherit" }} /></label>
          {names.length ? <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{names.map((x) => <button key={x} onClick={() => setName(x)} style={{ ...fe(name === x, true), minHeight: 30, fontSize: 11 }}>{x}</button>)}</div> : null}
        </div>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 8 }}>
        <label style={lab}>Minutes{T.seg && segs.length ? " (from intervals)" : ""}<input aria-label="Minutes" inputMode="decimal" value={T.seg && segs.length && !min ? (segMin || "") : min} onChange={(e) => setMin(e.target.value)} placeholder="30" style={{ ...inp, marginTop: 4 }} /></label>
        {T.f.map(field)}
        {field("rpe")}
        <label style={lab}>Day<select aria-label="Day" value={d} onChange={(e) => setD(e.target.value)} style={{ ...inp, marginTop: 4, fontSize: 13 }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => Ce(today, -i)).map((x) => <option key={x} value={x}>{x === today ? "Today" : Me(x)}</option>)}
        </select></label>
      </div>
      {preview ? <div style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{preview}</div> : null}
      {T.seg ? (
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ fontSize: 11, color: p.dim }}>Intervals (optional) — one row per speed/incline change. Averages, top speed and distance fill in automatically.</div>
          {segs.map((sg, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 40px", gap: 6, alignItems: "end" }}>
              {[["min", "Min"], ["kmh", "km/h"], ["incl", "Incline %"]].map(([f, t]) => <label key={f} style={lab}>{i === 0 ? t : ""}<input aria-label={`Interval ${i + 1} ${t}`} inputMode="decimal" value={sg[f] || ""} onChange={(e) => setSegs(segs.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} style={{ ...inp, marginTop: i === 0 ? 4 : 0, height: 40 }} /></label>)}
              <button aria-label={`Remove interval ${i + 1}`} onClick={() => setSegs(segs.filter((_, j) => j !== i))} style={{ ...fe(false, true), minHeight: 40, padding: 0 }}>✕</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => setSegs([...segs, { ...(segs[segs.length - 1] || {}) }])} style={fe(false, true)}>+ Interval</button>
            {segs.length ? <button onClick={() => setSegs([...segs, { ...segs[segs.length - 2] }, { ...segs[segs.length - 1] }].filter(Boolean))} style={fe(false, true)}>Repeat last 2</button> : null}
          </div>
        </div>
      ) : null}
      <label style={lab}>Note (optional)<input aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. felt easy, legs heavy" style={{ ...inp, marginTop: 4, fontFamily: "inherit", fontSize: 14 }} /></label>
      {err ? <div style={{ fontSize: 12, color: p.behind }}>{err}</div> : null}
      <button onClick={add} style={fe(true)}>Add {T.custom ? (name.trim() || "exercise").toLowerCase() : T.n.toLowerCase()}{min || segMin ? ` · ${min || segMin} min` : ""}</button>
    </div>
  );
}

// Treadmill history (feeds interval/sprint planning)
function LOS_TreadmillLog({ data, today }) {
  const rows = [];
  Object.entries(data.days || {}).forEach(([d, day]) => losExtra(day).forEach((x) => { if (x.k === "trun" || x.k === "twalk") rows.push({ d, ...x }); }));
  if (!rows.length) return null;
  rows.sort((a, b) => (a.d < b.d ? 1 : -1));
  const best = rows.reduce((b, x) => Math.max(b, x.topkmh || x.kmh || 0), 0);
  return (
    <details style={{ marginTop: 10 }}>
      <summary style={{ cursor: "pointer", fontSize: 12, color: p.dim }}>Treadmill log · {rows.length} sessions · top speed {best || "—"} km/h</summary>
      <div style={{ overflowX: "auto", marginTop: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 360 }}>
          <thead><tr>{["Date", "Type", "Min", "Avg km/h", "Pace", "Incline", "Top", "HR"].map((h) => <th key={h} style={{ textAlign: "left", fontFamily: Q, fontSize: 9, color: p.dimmer, fontWeight: 400, padding: "4px", borderBottom: `1px solid ${p.rule}` }}>{h}</th>)}</tr></thead>
          <tbody>{rows.slice(0, 20).map((x, i) => <tr key={i}>{[Me(x.d), x.k === "trun" ? "Run" : "Walk", x.min, x.kmh || "—", x.kmh ? losMMSS(3600 / x.kmh) : "—", x.incl != null ? x.incl + "%" : "—", x.topkmh || "—", x.hr || "—"].map((c, j) => <td key={j} style={{ padding: "5px 4px", fontFamily: j ? Q : undefined, borderBottom: `1px solid ${p.ruleSoft}` }}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
