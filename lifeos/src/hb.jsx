// Hevy-style training stats + Bevel-style recovery / sleep / load scores.

const LOS_MUSCLE_T = { chest: [10, 20], back: [10, 20], lats: [10, 20], quads: [10, 20], hamstrings: [8, 16], glutes: [8, 16], shoulders: [8, 16], "side delts": [8, 16], "rear delts": [6, 12], triceps: [6, 14], biceps: [6, 14], calves: [6, 12], core: [6, 12], traps: [4, 10] };
function losExMeta(data, k) {
  const kk = String(k).replace(/~t$/, "");
  return (typeof vo !== "undefined" && vo[kk]) || (data.customEx || {})[kk] || { n: kk };
}
function losMuscles(meta) {
  const m = meta.m;
  return (Array.isArray(m) ? m : String(m || "").split(",")).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
}
function losWorking(rec) { return ((rec && rec.sets) || []).filter((s) => s && s.load != null && s.reps); }
function losMuscleSets(data, from, to) {
  const out = {};
  Object.keys(data.lifts || {}).filter((d) => d >= from && d <= to).forEach((d) => {
    Object.keys(data.lifts[d] || {}).forEach((k) => {
      const n = losWorking(data.lifts[d][k]).length; if (!n) return;
      losMuscles(losExMeta(data, k)).forEach((m, i) => { out[m] = (out[m] || 0) + (i === 0 ? n : n * 0.5); });
    });
  });
  return out;
}
function losMonthStats(data, ym) {
  const days = Object.keys(data.lifts || {}).filter((d) => d.slice(0, 7) === ym && Object.keys(data.lifts[d] || {}).some((k) => losWorking(data.lifts[d][k]).length)).sort();
  let sets = 0, ton = 0, prs = 0; const gains = {};
  days.forEach((d) => Object.keys(data.lifts[d]).forEach((k) => {
    const w = losWorking(data.lifts[d][k]); sets += w.length;
    const meta = losExMeta(data, k);
    if (meta.inc !== 0) w.forEach((s) => { ton += s.load * s.reps; });
    let prev = 0;
    Object.keys(data.lifts).forEach((dd) => { if (dd < d) losWorking((data.lifts[dd] || {})[k]).forEach((s) => { prev = Math.max(prev, losE1(s)); }); });
    const best = Math.max(0, ...w.map(losE1));
    if (prev > 0 && best > prev + 0.05) { prs++; gains[k] = Math.max(gains[k] || 0, ((best - prev) / prev) * 100); }
  }));
  let cardio = 0;
  Object.keys(data.days || {}).filter((d) => d.slice(0, 7) === ym).forEach((d) => { cardio += losCardioMin(data, d); });
  const top = Object.keys(gains).sort((a, b) => gains[b] - gains[a]).slice(0, 3).map((k) => ({ name: losExMeta(data, k).n, pct: gains[k] }));
  return { sessions: days.length, sets, ton, prs, cardio, top };
}

function LOS_TrainingStats({ data, today }) {
  const { useState } = l;
  const [view, setView] = useState("week");
  const ws = losWeekStart(today);
  const ms = losMuscleSets(data, ws, Ce(ws, 6));
  const keys = Object.keys(LOS_MUSCLE_T).filter((m) => ms[m] || ["chest", "back", "quads", "hamstrings", "glutes", "shoulders"].includes(m));
  Object.keys(ms).forEach((m) => { if (!keys.includes(m)) keys.push(m); });
  const maxV = Math.max(20, ...keys.map((m) => ms[m] || 0));
  const ym = today.slice(0, 7);
  const prevYm = Ce(ym + "-01", -1).slice(0, 7);
  const cur = losMonthStats(data, ym), prev = losMonthStats(data, prevYm);
  const delta = (a, b, u) => (b ? <span style={{ color: a >= b ? p.sage : p.behind, fontSize: 11 }}> {a >= b ? "▲" : "▼"} {Math.abs(Math.round(((a - b) / b) * 100))}%</span> : null);
  const monthName = (x) => We(x + "-15").toLocaleDateString("en-GB", { month: "long" });
  return (
    <LCard style={{ marginTop: 22, borderLeft: `3px solid ${p.terra}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <LLabel tip="Week: hard sets per muscle (the main driver of muscle growth). A set counts fully for the exercise's main muscle and half for its helpers. Shaded band = the productive range for most lifters, ~10–20 sets a week for big muscles. Month: sessions, sets, tonnage and personal records versus last month." style={{ marginBottom: 0 }}>Training stats</LLabel>
        <span role="group" style={{ display: "inline-flex", borderRadius: 10, overflow: "hidden", border: `1px solid ${p.rule}` }}>
          {[["week", "This week"], ["month", monthName(ym)]].map(([k, lab]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)} style={{ border: "none", minHeight: 34, padding: "0 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: view === k ? "var(--acc)" : p.panel2, color: view === k ? "var(--accInk)" : p.ink }}>{lab}</button>)}
        </span>
      </div>
      {view === "week" ? (
        <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
          {keys.map((m) => {
            const v = ms[m] || 0, t = LOS_MUSCLE_T[m] || [8, 16];
            const tone = v >= t[0] && v <= t[1] ? p.sage : v > t[1] ? p.camel : p.terra;
            return (
              <div key={m} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 82, fontSize: 12, textTransform: "capitalize" }}>{m}</span>
                <div style={{ flex: 1, height: 12, borderRadius: 6, background: p.panel3, position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: `${(t[0] / maxV) * 100}%`, width: `${((t[1] - t[0]) / maxV) * 100}%`, top: 0, bottom: 0, background: p.sageSoft }} />
                  <div style={{ position: "absolute", left: 0, top: 2, bottom: 2, width: `${Math.min(100, (v / maxV) * 100)}%`, background: tone, borderRadius: 4 }} />
                </div>
                <span style={{ fontFamily: Q, fontSize: 11, width: 30, textAlign: "right" }}>{Number.isInteger(v) ? v : v.toFixed(1)}</span>
              </div>
            );
          })}
          <div style={{ fontSize: 11, color: p.dim }}>Hard sets this week · green = in range · orange = below · gold = above</div>
        </div>
      ) : (
        <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
            {[["Sessions", cur.sessions, prev.sessions], ["Working sets", cur.sets, prev.sets], ["Tonnage (t)", Math.round(cur.ton / 100) / 10, Math.round(prev.ton / 100) / 10], ["Records", cur.prs, prev.prs], ["Cardio min", cur.cardio, prev.cardio]].map(([k, a, b]) => (
              <div key={k} style={{ background: p.panel2, borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
                <div style={{ fontFamily: Q, fontSize: 18, fontWeight: 700 }}>{a}{delta(a, b)}</div>
                <div style={{ fontSize: 11, color: p.dim }}>{k}</div>
              </div>
            ))}
          </div>
          {cur.top.length ? <div style={{ fontSize: 13, lineHeight: 1.6 }}><strong>Biggest gains:</strong> {cur.top.map((x) => `${x.name} +${x.pct.toFixed(0)}%`).join(" · ")}</div> : <div style={{ fontSize: 13, color: p.dim }}>Records show up here as you beat previous best sets.</div>}
          <div style={{ fontSize: 11, color: p.dim }}>Compared with {monthName(prevYm)}.</div>
        </div>
      )}
    </LCard>
  );
}

// ---- Recovery / sleep / load ----------------------------------------------
function losStats(arr) { const v = arr.filter((x) => typeof x === "number" && isFinite(x)); if (v.length < 5) return null; const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length); return { m, sd }; }
function losBase(data, d, k, n = 28) { return losStats(Array.from({ length: n }, (_, i) => Number((data.days[Ce(d, -(i + 1))] || {})[k]) || null)); }
function losSleepScore(data, d) {
  const x = data.days[d] || {}; const h = Number(x.sleepH);
  if (!h) return null;
  const dur = Math.min(1, h / 7.5);
  const last7 = Array.from({ length: 7 }, (_, i) => Number((data.days[Ce(d, -i)] || {}).sleepH) || null).filter(Boolean);
  const st = last7.length >= 3 ? losStats(last7.concat(last7)) : null;
  const cons = st ? Math.max(0, 1 - st.sd / 1.5) : 0.7;
  const q = Number(x.sleep) ? Number(x.sleep) / 5 : null;
  const s = q != null ? dur * 0.65 + cons * 0.15 + q * 0.2 : dur * 0.8 + cons * 0.2;
  return Math.round(Math.max(1, Math.min(100, s * 100)));
}
function losRecovery(data, d) {
  const x = data.days[d] || {};
  const bh = losBase(data, d, "hrv"), br = losBase(data, d, "rhr");
  const hrv = Number(x.hrv) || null, rhr = Number(x.rhr) || null;
  const sl = losSleepScore(data, d);
  let score = 50, n = 0;
  if (hrv && bh) { score += 11 * Math.max(-2.5, Math.min(2.5, (hrv - bh.m) / Math.max(3, bh.sd))); n++; }
  if (rhr && br) { score -= 9 * Math.max(-2.5, Math.min(2.5, (rhr - br.m) / Math.max(1.5, br.sd))); n++; }
  if (sl != null) { score += (sl - 75) * 0.3; n++; }
  if (!n) return null;
  return { score: Math.round(Math.max(1, Math.min(99, score))), hrv, rhr, bh, br, sl, partial: !(hrv && bh && rhr && br) };
}
function losDayLoad(data, d) {
  let ton = 0;
  Object.keys((data.lifts || {})[d] || {}).forEach((k) => { if (losExMeta(data, k).inc === 0) return; losWorking(data.lifts[d][k]).forEach((s) => { ton += s.load * s.reps; }); });
  return (ton / 1000) * 8 + losCardioMin(data, d) * 1.2;
}
function losLoad(data, d) {
  const a = Array.from({ length: 7 }, (_, i) => losDayLoad(data, Ce(d, -i))).reduce((s, v) => s + v, 0) / 7;
  const c = Array.from({ length: 28 }, (_, i) => losDayLoad(data, Ce(d, -i))).reduce((s, v) => s + v, 0) / 28;
  return { acute: a, chronic: c, ratio: c > 1 ? a / c : null, today: losDayLoad(data, d) };
}
function losReady(data, d) {
  const r = losRecovery(data, d);
  if (!r) return null;
  const ld = losLoad(data, d);
  const hot = ld.ratio != null && ld.ratio > 1.4;
  const s = r.score;
  if (s >= 67 && !hot) return { score: s, color: p.sage, tag: "Primed", advice: "Primed — go after the top sets today." };
  if (s >= 34) return { score: s, color: p.camel, tag: "Steady", advice: hot ? "Load has spiked this week — train as planned but cap effort at RPE 8." : "Train as planned; cap effort around RPE 8." };
  return { score: s, color: p.behind, tag: "Recover", advice: "Low recovery — drop one set per exercise and keep RPE ≤ 7, or swap for easy cardio + yoga." };
}

function LOS_Recovery({ data, save, today, go }) {
  const { useState } = l;
  const [busy, setBusy] = useState(false);
  const r = losRecovery(data, today);
  const ready = losReady(data, today);
  const sl = losSleepScore(data, today);
  const ld = losLoad(data, today);
  const trend = Array.from({ length: 14 }, (_, i) => { const x = losRecovery(data, Ce(today, -(13 - i))); return x ? x.score : null; });
  const coach = (data.days[today] || {}).coach;
  const ask = async () => {
    setBusy(true);
    try {
      const fn = await or("sample");
      if (!fn) throw new Error("no ai");
      const st = losWeekStats(data, today);
      const ex = losExpenditure(data, today);
      const ctx = {
        recovery: r && r.score, sleepScore: sl, sleepH: (data.days[today] || {}).sleepH, hrv: r && r.hrv, hrvBaseline: r && r.bh && Math.round(r.bh.m), rhr: r && r.rhr, rhrBaseline: r && r.br && Math.round(r.br.m),
        loadRatio: ld.ratio && Math.round(ld.ratio * 100) / 100,
        week: st.parts.map((x) => `${x.k} ${x.v}/${x.t}`).join(", "),
        trendWeight: ex.trend && Math.round(ex.trend * 10) / 10, weeklyRate: ex.rate && Math.round(ex.rate * 100) / 100, expenditure: ex.tdee,
        plannedToday: (() => { const c = Yr(today); const pl = c && losKP(c, today); return pl ? [pl.key ? (Vd(today)[pl.key] || {}).name : null, pl.cardio].filter(Boolean).join(" + ") : "rest"; })(),
      };
      const res = await fn([{ role: "user", content: `You are a concise strength & recomposition coach. The athlete: 115 kg man, lifting 4x/week for muscle while losing fat, 220 g protein, family and a demanding job. Data (today ${today}): ${JSON.stringify(ctx)}. Write 3 short bullet points (max 22 words each): how hard to train today, one nutrition or recovery focus, one thing going well. No preamble.` }], { cache: !1, modelTier: "quick" });
      const text = String((res && res.text) || "").trim();
      if (text) { const x = data.days[today] || {}; save({ ...data, days: { ...data.days, [today]: { ...x, coach: text } } }); }
    } catch (e) {
      const x = data.days[today] || {}; save({ ...data, days: { ...data.days, [today]: { ...x, coach: "Coach notes need Life OS opened inside the Claude app." } } });
    }
    setBusy(false);
  };
  const ring = (v, lab, color, sub) => (
    <div style={{ display: "grid", justifyItems: "center", gap: 4, textAlign: "center" }}>
      <LOS_Ring v={v || 0} t={100} color={color}>{v == null ? "—" : v}</LOS_Ring>
      <div style={{ fontSize: 12, fontWeight: 600 }}>{lab}</div>
      <div style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>{sub}</div>
    </div>
  );
  const ratio = ld.ratio;
  const loadV = ratio == null ? null : Math.round(Math.min(100, (ratio / 1.6) * 100));
  const loadSub = ratio == null ? "building" : ratio < 0.8 ? `${ratio.toFixed(2)} · light` : ratio <= 1.3 ? `${ratio.toFixed(2)} · optimal` : `${ratio.toFixed(2)} · high`;
  return (
    <LCard style={{ borderLeft: `3px solid ${ready ? ready.color : p.dim}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <LLabel tip="Recovery compares this morning's HRV and resting heart rate with your own 4-week baseline, plus last night's sleep — the same idea as Bevel or Whoop. Sleep blends duration (vs 7.5 h), consistency and your quality rating. Load is the acute:chronic ratio — the last 7 days of training (tonnage + cardio) against the last 28; 0.8–1.3 is the sweet spot." style={{ marginBottom: 0 }}>Recovery</LLabel>
        <span style={{ fontFamily: Q, fontSize: 10, color: ready ? ready.color : p.dim }}>{ready ? ready.tag.toUpperCase() : "NEEDS DATA"}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
        {ring(r ? r.score : null, "Recovery", ready ? ready.color : p.dim, r && r.hrv ? `HRV ${r.hrv}${r.bh ? ` / ${Math.round(r.bh.m)}` : ""}` : "no HRV")}
        {ring(sl, "Sleep", p.teal, (data.days[today] || {}).sleepH ? `${(data.days[today] || {}).sleepH} h` : "no data")}
        {ring(loadV, "Load", ratio != null && ratio > 1.3 ? p.behind : p.terra, loadSub)}
      </div>
      {ready ? <div style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>{ready.advice}</div> : (
        <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.5, color: p.dim }}>Run your morning Health shortcut (or enter sleep, resting HR and HRV in Log day). Scores firm up after ~a week of mornings.</div>
      )}
      {r && r.partial ? <div style={{ fontSize: 11, color: p.dimmer, marginTop: 4 }}>Partial score — baselines need 5+ mornings of HRV and resting HR.</div> : null}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <span style={{ fontSize: 11, color: p.dim }}>14 days</span>
        <LOS_Spark pts={trend} color={ready ? ready.color : p.dim} w={160} />
      </div>
      {coach ? <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.55, background: p.panel2, borderRadius: 10, padding: "10px 12px", whiteSpace: "pre-line" }}>{coach}</div> : null}
      <button onClick={ask} disabled={busy} style={{ ...fe(false, true), marginTop: 10 }}>{busy ? "Thinking…" : coach ? "Refresh coach note" : "Get today's coach note"}</button>
    </LCard>
  );
}

function losSessEx(Nr, pe) {
  const add = (pe && pe.addEx) || [];
  const have = new Set(Nr.ex.map((x) => x.k));
  return [...Nr.ex, ...add.filter((k, i) => !have.has(k) && add.indexOf(k) === i).map((k) => be(k, 3, "8–12"))];
}
