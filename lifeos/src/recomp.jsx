// Recomposition layer: progress-gated calorie steps, protein feedings, recomp dashboard.
const LOS_FEEDS = ["Breakfast", "Lunch", "After training / snack", "Before bed (casein, quark or skyr)"];
function losAvg7(data, d) {
  const v = [];
  for (let i = 0; i < 7; i++) { const x = data.days[Ce(d, -i)]; const w = x && (x.w != null ? x.w : x.weight); if (typeof w === "number") v.push(w); }
  return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
// Weekly rate of change (kg/week, negative = losing) from the 7-day average now vs 7 days ago.
function losRate(data, d) { const a = losAvg7(data, d), b = losAvg7(data, Ce(d, -7)); return a != null && b != null ? a - b : null; }
// ---- Expenditure engine (MacroFactor-style) ---------------------------------
// Trend weight = exponentially smoothed scale weight. Expenditure = average logged intake
// minus the energy implied by the trend change (7,700 kcal per kg), blended with the
// previous estimate according to how much data there is. Adherence-neutral: it uses what
// you actually logged, never the target.
const LOS_KCAL_KG = 7700;
function losTrendSeries(data, from, to) {
  const out = {}; let t = null;
  const start = Ce(from, -60);
  for (let d = start; d <= to; d = Ce(d, 1)) {
    const x = data.days[d]; const w = x && (x.w != null ? x.w : x.weight);
    if (typeof w === "number" && w > 30) t = t == null ? w : t + 0.1 * (w - t);
    if (d >= from) out[d] = t;
  }
  return out;
}
function losCheckins(data) { const ci = (data.nut && data.nut.ci) || {}; return Object.keys(ci).filter((k) => ci[k] && ci[k].kcal).sort().map((k) => ({ d: k, ...ci[k] })); }
function losExpenditure(data, d) {
  const N = 21, from = Ce(d, -(N - 1));
  const tr = losTrendSeries(data, Ce(from, -1), d);
  let inSum = 0, nIn = 0, nW = 0;
  for (let i = 0; i < N; i++) {
    const x = data.days[Ce(from, i)] || {};
    const k = Number(x.kcal); if (k > 800) { inSum += k; nIn++; }
    if (typeof (x.w != null ? x.w : x.weight) === "number") nW++;
  }
  const t0 = tr[Ce(from, -1)], t1 = tr[d];
  const prev = losCheckins(data).filter((c) => c.d < d).pop();
  const target = (losMacro(d) || [0, 2850])[1];
  const prior = prev ? prev.tdee : target + 550;
  if (!nIn || t0 == null || t1 == null) return { tdee: prior, conf: 0, nIn, nW, trend: t1, rate: null, avgIn: null };
  const avgIn = inSum / nIn;
  const raw = avgIn - ((t1 - t0) * LOS_KCAL_KG) / N;
  const conf = Math.min(1, nIn / 18) * Math.min(1, nW / 10);
  const tdee = Math.max(1800, Math.min(4800, Math.round((prior * (1 - conf * 0.8) + raw * conf * 0.8) / 10) * 10));
  const t7 = tr[Ce(d, -7)];
  return { tdee, conf, nIn, nW, trend: t1, rate: t7 != null ? t1 - t7 : null, avgIn: Math.round(avgIn) };
}
const LOS_RATES = [[0.25, "Slow · most muscle-friendly"], [0.5, "Moderate · recomp default"], [0.75, "Faster"]];
function losCheckinPlan(data, d, protein) {
  const ex = losExpenditure(data, d);
  const goal = Number((data.nut && data.nut.rate) || 0.5);
  const bw = ex.trend || 115;
  const deficit = ((bw * goal) / 100) * LOS_KCAL_KG / 7;
  const cur = (losMacro(d) || [0, 2850, 65, 327]);
  let kcal = Math.round((ex.tdee - deficit) / 10) * 10;
  kcal = Math.max(cur[1] - 200, Math.min(cur[1] + 200, kcal));
  kcal = Math.max(2200, kcal);
  const fat = Math.max(65, Math.round((kcal * 0.25) / 9));
  const carbs = Math.max(150, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { ...ex, goal, deficit: Math.round(deficit), kcal, fat, carbs, cur };
}
function losCheckinDue(data, d) {
  const last = losCheckins(data).pop();
  return !last || Tt(last.d, d) >= 7;
}

function LOS_Nutrition({ data, save, today, day, setDay, protein }) {
  const { useState } = l;
  const [hist, setHist] = useState(false);
  const plan = losCheckinPlan(data, today, protein);
  const m = losMacro(today) || [null, 2850, 65, 327];
  const due = losCheckinDue(data, today);
  const cis = losCheckins(data);
  const last = cis[cis.length - 1];
  const x = data.days[day] || {};
  const feeds = x.pf || {};
  const nFeeds = LOS_FEEDS.filter((_, i) => feeds[i]).length;
  const nut = data.nut || {};
  const apply = () => save({ ...data, nut: { ...nut, ci: { ...(nut.ci || {}), [today]: { tdee: plan.tdee, kcal: plan.kcal, fat: plan.fat, carbs: plan.carbs, trend: plan.trend != null ? Math.round(plan.trend * 10) / 10 : null, rate: plan.goal, conf: Math.round(plan.conf * 100) } } } });
  const setRate = (r) => save({ ...data, nut: { ...nut, rate: r } });
  const tile = (big, small, sub) => (
    <div style={{ background: p.panel2, borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
      <div style={{ fontFamily: Q, fontSize: 18, fontWeight: 700 }}>{big}</div>
      <div style={{ fontSize: 11, color: p.dim }}>{small}</div>
      {sub ? <div style={{ fontFamily: Q, fontSize: 10, color: p.dimmer, marginTop: 2 }}>{sub}</div> : null}
    </div>
  );
  const nextDate = last ? Ce(last.d, 7) : today;
  return (
    <LCard style={{ borderLeft: `3px solid ${p.camel}` }}>
      <LLabel tip="Your expenditure is estimated from your trend weight (smoothed daily weigh-ins) and the calories you actually log in MyFitnessPal over the last 3 weeks — the same idea as MacroFactor. Once a week, the check-in sets new targets from that estimate and your chosen rate of loss. It works from what you logged, not what you planned, so imperfect weeks still teach it something." style={{ marginBottom: 0 }}>Nutrition coach</LLabel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
        {tile(plan.tdee.toLocaleString("en-US"), "kcal burned / day", plan.conf >= 0.7 ? "HIGH CONFIDENCE" : plan.conf >= 0.35 ? "BUILDING" : "EARLY ESTIMATE")}
        {tile(plan.trend != null ? plan.trend.toFixed(1) : "—", "trend weight kg", plan.rate != null ? `${plan.rate > 0 ? "+" : ""}${plan.rate.toFixed(2)} KG/WK` : "")}
        {tile(plan.avgIn != null ? plan.avgIn.toLocaleString("en-US") : "—", "avg intake", `${plan.nIn}/21 DAYS LOGGED`)}
      </div>
      <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: p.dim, letterSpacing: "0.04em" }}>TODAY'S TARGETS{last ? ` · SET ${Me(last.d).toUpperCase()}` : " · STARTING PLAN"}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 6 }}>
        {tile(m[1], "kcal")}{tile(protein, "protein g")}{tile(m[2], "fat g min")}{tile(m[3], "carbs g")}
      </div>
      <div style={{ marginTop: 12, borderRadius: 12, padding: 12, background: due ? p.camelSoft : p.panel2, display: "grid", gap: 8 }}>
        {due ? (
          <>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Weekly check-in ready</div>
            <div style={{ fontSize: 13, lineHeight: 1.5 }}>
              Burn ≈ {plan.tdee.toLocaleString("en-US")} − {plan.deficit} deficit ({plan.goal}%/week) → <strong>{plan.kcal.toLocaleString("en-US")} kcal · {protein} P · {plan.fat} F · {plan.carbs} C</strong>
              {plan.kcal !== plan.cur[1] ? <span style={{ color: p.dim }}> ({plan.kcal > plan.cur[1] ? "+" : ""}{plan.kcal - plan.cur[1]} vs now; changes are capped at ±200 a week)</span> : <span style={{ color: p.dim }}> (no change)</span>}
            </div>
            {plan.conf < 0.35 ? <div style={{ fontSize: 12, color: p.dim }}>Early estimate — log weight most mornings and calories daily; it sharpens over 3 weeks.</div> : null}
            <button onClick={apply} style={fe(true)}>Apply check-in</button>
            <div style={{ fontSize: 11, color: p.dim }}>Then copy the four numbers into MyFitnessPal (Goals → Calories &amp; macros).</div>
          </>
        ) : (
          <div style={{ fontSize: 13 }}>Next check-in <strong>{Me(nextDate)}</strong>. Keep logging weight and calories — the estimate updates daily.</div>
        )}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10, alignItems: "center" }}>
        <span style={{ fontSize: 12, color: p.dim }}>Goal rate:</span>
        {LOS_RATES.map(([r, lab]) => (
          <button key={r} aria-pressed={plan.goal === r} title={lab} onClick={() => setRate(r)} style={{ border: "none", borderRadius: 14, minHeight: 32, padding: "0 10px", fontSize: 12, cursor: "pointer", background: plan.goal === r ? "var(--acc)" : p.panel3, color: plan.goal === r ? "var(--accInk)" : p.ink }}>{r}% / wk</button>
        ))}
        <span style={{ fontSize: 11, color: p.dimmer }}>≈ {(((plan.trend || 115) * plan.goal) / 100).toFixed(2)} kg/week</span>
      </div>
      {cis.length ? (
        <div style={{ marginTop: 8 }}>
          <button onClick={() => setHist(!hist)} style={{ ...fe(false, true), minHeight: 32 }}>{hist ? "Hide" : "Check-in history"} ({cis.length})</button>
          {hist ? (
            <div style={{ display: "grid", gap: 2, marginTop: 6 }}>
              {cis.slice(-8).reverse().map((c) => (
                <div key={c.d} style={{ display: "flex", gap: 8, fontFamily: Q, fontSize: 11, borderBottom: `1px solid ${p.ruleSoft}`, padding: "6px 0" }}>
                  <span style={{ width: 70 }}>{Me(c.d).split(" ").slice(1).join(" ")}</span>
                  <span style={{ flex: 1 }}>burn {c.tdee} · trend {c.trend ?? "—"}</span>
                  <span>{c.kcal}/{c.fat}F/{c.carbs}C</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Protein feedings · {nFeeds}/4</span>
        <span style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>~{Math.round(protein / 4)} g EACH</span>
      </div>
      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
        {LOS_FEEDS.map((f, i) => (
          <button key={i} aria-pressed={!!feeds[i]} onClick={() => setDay(day, "pf", { ...feeds, [i]: !feeds[i] })} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "0 12px", borderRadius: 10, border: `1px solid ${feeds[i] ? p.sage : p.rule}`, background: feeds[i] ? p.sageSoft : p.panel, color: p.ink, cursor: "pointer", fontSize: 14, textAlign: "left" }}>
            <span style={{ width: 20, height: 20, borderRadius: 10, display: "grid", placeItems: "center", background: feeds[i] ? p.sage : p.panel3, color: p.ground, fontSize: 12 }}>{feeds[i] ? "✓" : ""}</span>
            {f}
          </button>
        ))}
      </div>
    </LCard>
  );
}

function LOS_Spark({ pts, color, w = 120, h = 34 }) {
  const v = pts.filter((x) => x != null);
  if (v.length < 2) return <div style={{ width: w, height: h, fontSize: 11, color: p.dimmer, display: "grid", placeItems: "center" }}>not enough data</div>;
  const mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1;
  const xs = pts.map((x, i) => (x == null ? null : [(i / (pts.length - 1)) * (w - 4) + 2, h - 3 - ((x - mn) / rg) * (h - 6)])).filter(Boolean);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={xs.map((q) => q.join(",")).join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={xs[xs.length - 1][0]} cy={xs[xs.length - 1][1]} r="3" fill={color} />
    </svg>
  );
}

const losE1 = (s) => (s && s.load != null && s.reps ? s.load * (1 + Math.min(s.reps, 12) / 30) : 0);
function losRecompData(data, today) {
  const weeks = Array.from({ length: 8 }, (_, i) => Ce(today, -7 * (7 - i)));
  const wt = weeks.map((d) => losAvg7(data, d));
  const ms = Object.keys(data.measures || {}).filter((d) => d <= today && data.measures[d].waist != null).sort();
  const waist = ms.slice(-8).map((d) => Number(data.measures[d].waist));
  // anchor lifts = the four most-logged loaded exercises in the last 8 weeks
  const since = Ce(today, -56), cnt = {};
  Object.keys(data.lifts || {}).filter((d) => d >= since && d <= today).forEach((d) => Object.keys(data.lifts[d] || {}).forEach((k) => { if (/~t$/.test(k)) return; if (((data.lifts[d][k] || {}).sets || []).some((s) => s && s.load > 0)) cnt[k] = (cnt[k] || 0) + 1; }));
  const anchors = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 4).map((k) => {
    const best = (from, to) => { let b = 0; Object.keys(data.lifts).filter((d) => d >= from && d <= to).forEach((d) => ((data.lifts[d][k] || {}).sets || []).forEach((s) => { b = Math.max(b, losE1(s)); })); return b; };
    const ds = Object.keys(data.lifts).filter((d) => d >= since && d <= today && data.lifts[d][k]).sort();
    const first = ds[0] || since;
    const early = Tt(first, today) >= 21 ? best(first, Ce(first, 13)) : 0, late = best(Ce(today, -13), today);
    const ex = (typeof vo !== "undefined" && vo[k]) || (data.customEx || {})[k] || {};
    return { k, name: ex.n || k, early, late, pct: early && late ? ((late - early) / early) * 100 : null };
  });
  return { wt, waist, anchors };
}

function LOS_Recomp({ data, today }) {
  const r = losRecompData(data, today);
  const wv = r.wt.filter((x) => x != null), dW = wv.length >= 2 ? wv[wv.length - 1] - wv[0] : null;
  const dWa = r.waist.length >= 2 ? r.waist[r.waist.length - 1] - r.waist[0] : null;
  const strUp = r.anchors.filter((a) => a.pct != null && a.pct > 1).length, strN = r.anchors.filter((a) => a.pct != null).length;
  let verdict = "Log weight, a weekly waist measurement and your lifts — the verdict appears once there are a few weeks of data.";
  if (dWa != null && strN) {
    if (dWa < 0 && strUp >= Math.ceil(strN / 2)) verdict = "Recomposing: waist down while strength climbs. Change nothing.";
    else if (dWa < 0) verdict = "Losing fat; strength flat. Fine in a deficit — keep protein at 220 g and push the top sets.";
    else if (strUp) verdict = "Strength up, waist not moving yet. Hold calories two more weeks before cutting.";
    else verdict = "Neither waist nor strength moving. Check sleep, protein feedings and whether lifting sessions are being hit.";
  }
  const row = { display: "flex", alignItems: "center", gap: 12, minHeight: 48, borderBottom: `1px solid ${p.ruleSoft}` };
  return (
    <LCard style={{ borderLeft: `3px solid ${p.sage}` }}>
      <LLabel tip="Recomposition shows up as waist down + strength up, often while the scale moves slowly. Strength uses estimated 1-rep max (load × (1 + reps/30)) on your four most-trained lifts: best of your first 2 logged weeks in the window vs the last 2 weeks." style={{ marginBottom: 0 }}>Recomp dashboard · 8 weeks</LLabel>
      <div style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>{verdict}</div>
      <div style={{ marginTop: 10 }}>
        <div style={row}>
          <span style={{ flex: 1, fontSize: 13 }}>Weight · 7-day avg</span>
          <LOS_Spark pts={r.wt} color={p.terra} />
          <span style={{ fontFamily: Q, fontSize: 12, width: 64, textAlign: "right" }}>{dW == null ? "—" : `${dW > 0 ? "+" : ""}${dW.toFixed(1)} kg`}</span>
        </div>
        <div style={row}>
          <span style={{ flex: 1, fontSize: 13 }}>Waist</span>
          <LOS_Spark pts={r.waist} color={p.teal} />
          <span style={{ fontFamily: Q, fontSize: 12, width: 64, textAlign: "right" }}>{dWa == null ? "—" : `${dWa > 0 ? "+" : ""}${dWa.toFixed(1)} cm`}</span>
        </div>
        {r.anchors.length ? r.anchors.map((a) => (
          <div key={a.k} style={row}>
            <span style={{ flex: 1, fontSize: 13, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</span>
            <span style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{a.late ? `e1RM ${Math.round(a.late)} kg` : ""}</span>
            <span style={{ fontFamily: Q, fontSize: 12, width: 64, textAlign: "right", color: a.pct > 1 ? p.sage : a.pct < -3 ? p.behind : p.ink }}>{a.pct == null ? "—" : `${a.pct > 0 ? "+" : ""}${a.pct.toFixed(0)}%`}</span>
          </div>
        )) : <div style={{ fontSize: 13, color: p.dim, padding: "10px 0" }}>Strength trends appear after a few logged sessions.</div>}
      </div>
    </LCard>
  );
}
