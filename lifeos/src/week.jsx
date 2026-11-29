// Week layer: session moves, AM/PM gym slots, weekly score, unplanned cardio, routine planner.
// Injected into bundle scope: uses l, p, Q, li, fe, ge, de, Ce, We, Tt, Yr, Vd, dF, Me.
var kMoves = {};
// Daily targets mirror the phases set in MyFitnessPal: [from, kcal, fat g, carbs g]; protein lives on the campaign.
// Calorie phases (MyFitnessPal ladder) — the app moves down a rung only when the 7-day trend says so.
// [kcal, fat g, carbs g]; protein lives on the campaign (220 g). Fat floor 65 g.
const LOS_LADDER = [[2850, 65, 327], [2700, 77, 300], [2550, 70, 260], [2400, 67, 230]];
var kNut = null;
function losNutState(nut) {
  const h = (nut && nut.hist) || {};
  const keys = Object.keys(h).filter((k) => h[k] && h[k].p != null).sort();
  return { hist: h, keys };
}
function losMacroEntry(d, nut) {
  const { hist, keys } = losNutState(nut);
  let cur = { p: 0, adj: 0, from: "2026-10-12" };
  keys.forEach((k) => { if (k <= d) cur = { ...hist[k], from: k }; });
  return cur;
}
function losMacro(d) {
  if (d < "2026-10-12") return null;
  // weekly check-ins (expenditure engine) override the ladder from their date on
  const ci = (kNut && kNut.ci) || {};
  const ck = Object.keys(ci).filter((k) => k <= d && ci[k] && ci[k].kcal).sort().pop();
  if (ck) return [ck, ci[ck].kcal, ci[ck].fat, ci[ck].carbs];
  const cur = losMacroEntry(d, kNut);
  const r = LOS_LADDER[Math.max(0, Math.min(LOS_LADDER.length - 1, cur.p))];
  const adj = Number(cur.adj) || 0;
  return [cur.from, r[0] + adj, r[1], r[2] + Math.round(adj / 4)];
}
function losKP(camp, d) {
  const b0 = camp["sched"][We(d).getDay()];
  const mm = b0 && losMacro(d);
  let b = mm ? { ...b0, kcal: mm[1], fat: mm[2], carbs: mm[3] } : b0;
  // your own plan (Train › Plans) decides which days are lifting days and which session each gets
  const pk = losPlanKey(d);
  if (b && pk !== undefined) b = { ...b, key: pk, ...(pk && !b0.key ? { mob: "post" } : {}) };
  const m = kMoves[d];
  if (!b || !m || !m.on) return b;
  const blk = pk !== undefined ? losPlanBlock(d) : null;
  const out = { ...b, key: m.key && (!blk || blk[m.key]) ? m.key : null };
  if (m.key && !b.key) { out.cardio = b.cardio ? b.cardio + " (optional — moved session today)" : b.cardio; out.mob = "post"; }
  return out;
}
const LOS_RDEF = { wake: "06:00", sleep: "23:00", workEnd: "18:00", commute: 25, pmGym: "17:00" };
const tmin = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const tstr = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const losWeekStart = (d) => Ce(d, -((We(d).getDay() + 6) % 7));
const losDays = (ws) => Array.from({ length: 7 }, (_, i) => Ce(ws, i));
const losPlan = (d) => { const c = Yr(d); return c ? losKP(c, d) : null; };
const losLiftDone = (data, d) => !!(data.lifts[d] && Object.keys(data.lifts[d]).some((k) => ((data.lifts[d][k] || {}).sets || []).some((s) => s && s.load != null)));
const losExtra = (day) => Object.entries((day && day.xc) || {}).filter(([, v]) => v && !v.del).map(([id, v]) => ({ id, ...v }));
const losCardioMin = (data, d) => {
  const x = data.days[d] || {}, pl = losPlan(d);
  let m = Number(x.cardioMin) || 0;
  if (!m && x.cardio) m = (pl && pl.cmin) || 25;
  return m + losExtra(x).reduce((s, v) => s + (Number(v.min) || 0), 0);
};
const losCardioDone = (x) => !!(x && (x.cardio || x.cardioMin || losExtra(x).length));

function losWeekStats(data, today) {
  const ws = losWeekStart(today), ds = losDays(ws);
  const camp = Yr(today);
  const plannedLifts = ds.filter((d) => { const pl = losPlan(d); return pl && pl.key; }).length;
  const lifts = ds.filter((d) => losLiftDone(data, d)).length;
  const cardio = ds.reduce((s, d) => s + losCardioMin(data, d), 0);
  const yoga = ds.filter((d) => (data.days[d] || {}).mob).length;
  const proT = camp ? camp.protein - 10 : 170;
  const protein = ds.filter((d) => Number((data.days[d] || {}).pro) >= proT).length;
  // pace counts only finished days, so today's still-open sessions never count against you
  const before = ds.filter((d) => d < today);
  const fin = before.length;
  const liftsDue = before.filter((d) => { const pl = losPlan(d); return pl && pl.key; }).length;
  const parts = [
    { k: "Strength", v: lifts, t: plannedLifts || 4, unit: "sessions", exp: liftsDue,
      fix: (gap) => `${gap} planned session${gap > 1 ? "s" : ""} not logged — log ${gap > 1 ? "them" : "it"}, or use Move in My week` },
    { k: "Cardio", v: cardio, t: 150, unit: "min", exp: Math.round((150 * fin) / 7),
      fix: (gap) => `~${Math.round(gap)} min short — one ${gap > 30 ? "30-min ride or run" : gap > 20 ? "25-min row or jog" : "20-min row"} closes it` },
    { k: "Yoga", v: yoga, t: 5, unit: "sessions", exp: Math.floor((5 * fin) / 7),
      fix: (gap) => `${gap} short — tap the Mobility chip after each 10-min flow` },
    { k: "Protein", v: protein, t: 7, unit: "days", exp: fin,
      fix: (gap) => `${gap} day${gap > 1 ? "s" : ""} under ${proT} g — check protein is logged each day` },
  ];
  parts.forEach((x) => {
    const gap = x.exp - x.v;
    x.gap = gap;
    x.lag = x.unit === "min" ? gap >= 15 : gap >= 1;
  });
  const score = Math.round((parts.reduce((s, x) => s + Math.min(1, x.v / x.t), 0) / parts.length) * 100);
  const pace = Math.round((fin / 7) * 100);
  return { ws, ds, parts, score, pace };
}

function LOS_Ring({ v, t, color, size = 56, children }) {
  const r = size / 2 - 5, C = 2 * Math.PI * r, f = Math.min(1, t ? v / t : 0);
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.panel3} strokeWidth="6" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(f * C).toFixed(1)} ${C.toFixed(1)}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: Q, fontSize: 12, fontWeight: 700 }}>{children}</div>
    </div>
  );
}

function LOS_WeekCard({ data, save, today, go }) {
  const { useState } = l;
  const [open, setOpen] = useState(false);
  const st = losWeekStats(data, today);
  const colors = [p.terra, p.teal, p.rose, p.camel];
  const extras = st.ds.flatMap((d) => losExtra(data.days[d]).map((x) => ({ ...x, d })));
  const del = (x) => { const day = data.days[x.d] || {}; save({ ...data, days: { ...data.days, [x.d]: { ...day, xc: { ...(day.xc || {}), [x.id]: { ...x, del: true } } } } }); };
  const lagging = st.parts.filter((x) => x.lag).sort((a, b) => b.gap / b.t - a.gap / a.t);
  const behind = lagging.length > 0;
  const travelSoon = Array.from({ length: 7 }, (_, i) => Ce(today, i + 1)).find((d) => (data.days[d] || {}).travel);
  return (
    <LCard style={{ borderLeft: `3px solid ${p.teal}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <LLabel tip="Your week against four targets: the planned strength sessions, 150 cardio minutes (planned + any unplanned run, ride or row), 5 yoga/mobility sessions, and protein on target every day. The score is your average progress. On track compares each target with where it should be after the days already finished — today never counts against you until it's over." style={{ marginBottom: 0 }}>This week · score {st.score}</LLabel>
        <span style={{ fontFamily: Q, fontSize: 10, color: behind ? p.behind : p.sage }}>{behind ? `${lagging.length} BEHIND` : "ON TRACK"}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
        {st.parts.map((x, i) => (
          <div key={x.k} style={{ display: "grid", justifyItems: "center", gap: 4, textAlign: "center" }}>
            <LOS_Ring v={x.v} t={x.t} color={colors[i]}>{x.unit === "min" ? x.v : `${x.v}/${x.t}`}</LOS_Ring>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{x.k}</div>
            <div style={{ fontFamily: Q, fontSize: 10, color: x.lag ? p.behind : p.dim }}>{x.lag ? `due ${x.exp}${x.unit === "min" ? " min" : ""} by now` : x.unit === "min" ? `of ${x.t} min` : x.unit}</div>
          </div>
        ))}
      </div>
      {behind ? (
        <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: p.behind }}>Holding you back</div>
          {lagging.map((x) => (
            <div key={x.k} style={{ display: "flex", gap: 10, fontSize: 13, lineHeight: 1.45, background: p.panel2, borderRadius: 10, padding: "8px 10px" }}>
              <span style={{ fontWeight: 700, width: 64, flexShrink: 0 }}>{x.k}</span>
              <span style={{ color: p.dim }}>{x.unit === "min" ? `${x.v} of ${x.exp} min` : `${x.v} of ${x.exp}`} so far · {x.fix(x.gap)}</span>
            </div>
          ))}
        </div>
      ) : st.pace > 0 ? <div style={{ marginTop: 10, fontSize: 13, color: p.sage }}>Every target is where it should be after {Math.round((st.pace / 100) * 7)} finished day{st.pace > 15 ? "s" : ""}.</div> : null}
      {travelSoon ? (
        <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.5, background: p.camelSoft, borderRadius: 10, padding: "9px 12px" }}>
          ✈ Travel from {Me(travelSoon)}: check the hotel gym now; if it's weak, pack the bands. Same targets that week.
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button onClick={() => setOpen(!open)} style={fe(!open, true)}>{open ? "Close" : "+ Log unplanned cardio"}</button>
        <button onClick={() => go("train")} style={fe(false, true)}>My week →</button>
      </div>
      {open ? <div style={{ marginTop: 10 }}><LOS_CardioLog data={data} save={save} today={today} onDone={() => setOpen(false)} /></div> : null}
      {extras.length ? (
        <div style={{ marginTop: 10, display: "grid", gap: 4 }}>
          {extras.map((x) => (
            <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, minHeight: 36, borderBottom: `1px solid ${p.ruleSoft}` }}>
              <span style={{ fontFamily: Q, fontSize: 10, color: p.dim, width: 54 }}>{Me(x.d).split(" ").slice(0, 2).join(" ")}</span>
              <span style={{ flex: 1 }}>{losCardioLine(x)}</span>
              <button aria-label="Remove" onClick={() => del(x)} style={{ ...fe(false, true), minHeight: 32, padding: "0 10px" }}>✕</button>
            </div>
          ))}
        </div>
      ) : null}
    </LCard>
  );
}

// ---- Routine planner -------------------------------------------------------
function losBlocks(data, d, R) {
  const dow = We(d).getDay(), pl = losPlan(d), x = data.days[d] || {};
  const slot = ((data.slot || {})[d]) || "am";
  const B = [];
  const add = (t, dur, label, kind, item, short) => B.push({ t, end: t + dur, label, kind, item, short });
  const wake = tmin(R.wake), sleep = tmin(R.sleep), com = Number(R.commute) || 25;
  if (x.travel) {
    add(wake, 0, "Wake", "fixed");
    if (pl && pl.key) add(wake + 30, 60, (Vd(d)[pl.key] || {}).name ? (Vd(d)[pl.key].name.split(" — ")[0] + " · hotel gym or bands") : "Strength · hotel gym or bands", "train", "lift");
    if (pl && pl.cardio && !/^Family/.test(pl.cardio)) add(wake + 100, pl.cmin || 25, "Cardio · " + (pl.cmin || 25) + " min, any form", "train", "cardio");
    add(sleep, 0, "Sleep", "fixed");
    return { B, work: null, slot, travel: true };
  }
  add(wake, 0, "Wake", "fixed");
  let work = null;
  const liftName = pl && pl.key && Vd(d)[pl.key] ? Vd(d)[pl.key].name.split(" — ")[0] : null;
  if (dow >= 1 && dow <= 4) {
    if (pl && pl.am) add(wake + 10, pl.cmin || 25, pl.cardio, "train", "cardio");
    add(tmin("07:45"), 30, "Waldkindergarten drop-off", "family");
    const gymDur = pl && pl.key ? 70 : pl && pl.gym ? 55 : 0;
    if (gymDur && slot === "pm") {
      work = { s: tmin("08:15") + 30, e: tmin(R.pmGym) - 30 };
      add(work.s, work.e - work.s, "Work · Clay Kaserne", "work");
      add(tmin(R.pmGym), gymDur - 10, (liftName || "Cardio + yoga") + " · gym", "train", pl.key ? "lift" : "cardio", liftName || "Cardio + yoga");
    } else if (gymDur) {
      add(tmin("08:30"), gymDur, (liftName ? liftName + " + 10 min yoga" : pl.cardio) + " · gym (incl. shower)", "train", pl.key ? "lift" : "cardio", liftName || "Cardio + yoga");
      work = { s: tmin("08:30") + gymDur + com, e: tmin(R.workEnd) };
      add(work.s, work.e - work.s, "Work · Clay Kaserne", "work");
    } else {
      work = { s: tmin("08:15") + 30, e: tmin(R.workEnd) };
      add(work.s, work.e - work.s, "Work · Clay Kaserne", "work");
    }
  } else if (dow === 5) {
    if (pl && pl.am) add(wake + 10, pl.cmin || 25, pl.cardio, "train", "cardio");
    if (pl && pl.key) {
      add(tmin("07:45"), 75, liftName + " + 10 min yoga · gym (incl. shower)", "train", "lift");
      work = { s: tmin("07:45") + 75 + com, e: tmin(R.workEnd) };
    } else work = { s: tmin("08:30"), e: tmin(R.workEnd) };
    add(work.s, work.e - work.s, "Work · Clay Kaserne", "work");
  } else if (dow === 6) {
    if (pl && pl.key) add(tmin("08:00"), 70, liftName + " · gym (moved)", "train", "lift");
    add(tmin("09:30"), 600, "Family day", "family");
    if (pl && pl.cardio) add(tmin("15:00"), 0, "Walk or bike with the family counts as cardio", "train", "cardio-opt", "Family walk/bike (optional)");
  } else {
    if (pl && pl.key) add(tmin("07:30"), 70, liftName + " · gym (moved)", "train", "lift");
    add(tmin("09:30"), 45, "Dance class · Staatstheater (with her)", "family");
    if (pl && pl.cardio) {
      const camp = Yr(d), wk = camp ? Math.max(1, Math.floor(Tt(camp.start, d) / 7) + 1) : 1;
      const txt = (camp && camp.runs && camp.runs[wk - 1]) || "Stroller run/walk";
      const mins = parseInt((txt.match(/(\d+) min/) || [])[1]) || pl.cmin || 35;
      const solo = /before class/.test(txt);
      add(solo ? tmin("07:00") : tmin("10:20"), mins, txt.replace(/^Sun /, "") + (solo ? " · stroller walk after class optional" : " · Rhine path"), "train", "cardio", solo ? "Long run (solo)" : "Stroller run/walk");
    }
  }
  add(tmin("19:00"), 45, "Family dinner", "family");
  add(tmin("20:30"), 15, "Toddler bedtime", "family");
  if (pl && pl.mob && !(pl.key) && dow >= 1 && dow <= 5 && !pl.gym) add(tmin("20:45"), 10, "Yoga · 10 min", "train", "mob");
  add(sleep, 0, "Sleep", "fixed");
  B.sort((a, b) => a.t - b.t);
  return { B, work, slot };
}

function LOS_Planner({ data, save, today, sel }) {
  const { useState } = l;
  const [edit, setEdit] = useState(false);
  const [moving, setMoving] = useState(null);
  const [open, setOpen] = useState(null);
  const R = { ...LOS_RDEF, ...(data.routine || {}) };
  const ws = losWeekStart(sel || today), ds = losDays(ws);
  const status = (d, b) => {
    const x = data.days[d] || {};
    const ok = b.item === "lift" ? losLiftDone(data, d) : b.item === "cardio" || b.item === "cardio-opt" ? losCardioDone(x) : b.item === "mob" ? !!x.mob : null;
    if (ok == null) return null;
    if (ok) return "done";
    if (b.item === "cardio-opt") return "opt";
    return d < today ? "missed" : d === today ? "today" : "planned";
  };
  const setSlot = (d, v) => save({ ...data, slot: { ...(data.slot || {}), [d]: v } });
  const setTravel = (d) => { const x = data.days[d] || {}; const on = !x.travel; save({ ...data, days: { ...data.days, [d]: { ...x, travel: on, kit: on } } }); };
  const doMove = (from, to) => {
    const key = losPlan(from).key;
    const mv = { ...(data.moves || {}) };
    mv[from] = { on: true, key: null, to };
    if (to) mv[to] = { on: true, key, from };
    save({ ...data, moves: mv });
    setMoving(null);
  };
  const undoMove = (d) => {
    const m = (data.moves || {})[d] || {};
    const mv = { ...(data.moves || {}) };
    mv[d] = { on: false };
    const other = m.to || m.from;
    if (other) mv[other] = { on: false };
    save({ ...data, moves: mv });
  };
  const setR = (k, v) => save({ ...data, routine: { ...(data.routine || {}), [k]: v } });

  const plans = ds.map((d) => ({ d, ...losBlocks(data, d, R), pl: losPlan(d), mv: (data.moves || {})[d] }));
  // optimizer insights
  const amDays = plans.filter((x) => We(x.d).getDay() >= 1 && We(x.d).getDay() <= 4 && x.work && x.slot === "am" && x.pl && (x.pl.key || x.pl.gym));
  const gain = amDays.reduce((s, x) => s + (x.work.s - (tmin("08:15") + 30)), 0);
  const plannedCardio = ds.reduce((s, d) => { const pl = losPlan(d); return s + (pl && pl.cardio ? pl.cmin || 0 : 0); }, 0);
  const missed = plans.filter((x) => x.pl && x.pl.key && x.d < today && !losLiftDone(data, x.d));
  const freeDays = (from) => ds.filter((d) => d >= today && d !== from && !(losPlan(d) || {}).key);
  const sleepH = ((tmin(R.wake) + 1440 - tmin(R.sleep)) % 1440) / 60;
  const tone = { done: p.sage, missed: p.behind, today: "var(--acc)", planned: p.dim, opt: p.dimmer };
  const inp = { height: 40, borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontFamily: Q, fontSize: 14, padding: "0 8px", width: "100%", boxSizing: "border-box", marginTop: 4 };

  return (
    <LCard style={{ borderLeft: `3px solid ${p.teal}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <LLabel tip="Your week laid out around the fixed things: drop-off, work, dinner, bedtime, dance class. Switch a gym day between morning and afternoon, move a session you can't make, or mark travel days. Changes sync across devices." style={{ marginBottom: 0 }}>My week · {Me(ws).split(" ").slice(0, 2).join(" ")} – {Me(ds[6]).split(" ").slice(0, 2).join(" ")}</LLabel>
        <button onClick={() => setEdit(!edit)} style={fe(false, true)}>{edit ? "Done" : "Times"}</button>
      </div>

      {edit ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginTop: 12, background: p.panel2, padding: 12, borderRadius: 12 }}>
          <label style={{ fontSize: 11, color: p.dim }}>Wake up<input type="time" min="05:00" value={R.wake} onChange={(e) => setR("wake", e.target.value < "05:00" ? "05:00" : e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 11, color: p.dim }}>Lights out<input type="time" value={R.sleep} onChange={(e) => setR("sleep", e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 11, color: p.dim }}>Leave work<input type="time" value={R.workEnd} onChange={(e) => setR("workEnd", e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 11, color: p.dim }}>Afternoon gym<input type="time" value={R.pmGym} onChange={(e) => setR("pmGym", e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 11, color: p.dim }}>Gym → work (min)<input inputMode="numeric" value={R.commute} onChange={(e) => setR("commute", parseInt(e.target.value) || 25)} style={inp} /></label>
        </div>
      ) : null}

      <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
        {[
          missed.length ? `${missed.length} missed session${missed.length > 1 ? "s" : ""} — tap Move to fit ${missed.length > 1 ? "them" : "it"} into a free day.` : null,
          amDays.length ? `Morning gym puts you at work around ${tstr(Math.round(amDays.reduce((s, x) => s + x.work.s, 0) / amDays.length))}. Afternoon gym (${R.pmGym}) gets you in ~${Math.round(gain / amDays.length)} min earlier on those days.` : null,
          `Planned cardio ${plannedCardio} of 150 min — one unplanned run, ride or row closes the gap.`,
          `Sleep window ${sleepH.toFixed(1)} h (${R.sleep}–${R.wake}).${tmin(R.wake) > tmin("05:30") ? " Moving wake-up to 05:30 adds a 30-min cardio slot before drop-off." : ""}`,
        ].filter(Boolean).map((t, i) => (
          <div key={i} style={{ fontSize: 13, lineHeight: 1.45, color: i === 0 && missed.length ? p.ink : p.dim, background: i === 0 && missed.length ? p.camelSoft : "transparent", borderRadius: 8, padding: i === 0 && missed.length ? "8px 10px" : 0 }}>• {t}</div>
        ))}
      </div>

      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {plans.map((x) => {
          const dow = We(x.d).getDay();
          const isOpen = open === x.d || (open == null && x.d === (sel || today));
          const train = x.B.filter((b) => b.kind === "train");
          const canSlot = dow >= 1 && dow <= 4 && x.pl && (x.pl.key || x.pl.gym) && !x.travel;
          const liftB = train.find((b) => b.item === "lift");
          const liftSt = liftB ? status(x.d, liftB) : null;
          return (
            <div key={x.d} style={{ borderRadius: 14, background: x.d === today ? p.panel2 : "transparent", border: `1px solid ${p.ruleSoft}`, overflow: "hidden" }}>
              <button onClick={() => setOpen(isOpen ? "" : x.d)} aria-expanded={isOpen} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "transparent", border: "none", color: p.ink, cursor: "pointer", textAlign: "left" }}>
                <span style={{ fontFamily: Q, fontSize: 11, width: 34, color: x.d === today ? "var(--acc)" : p.dim, fontWeight: 700 }}>{We(x.d).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {x.travel ? "✈ Travel · " : ""}{train.length ? train.map((b) => b.short || b.label.split(" · ")[0]).join(" + ") : "Rest"}
                </span>
                <span style={{ display: "flex", gap: 4 }}>
                  {train.map((b, i) => { const s = status(x.d, b); return <span key={i} title={s || ""} style={{ width: 9, height: 9, borderRadius: 5, background: s === "done" ? p.sage : s === "missed" ? p.behind : s === "today" ? "var(--acc)" : p.panel3 }} />; })}
                </span>
                {x.work ? <span style={{ fontFamily: Q, fontSize: 10, color: p.dim, width: 44, textAlign: "right" }}>{tstr(x.work.s)}</span> : <span style={{ width: 44 }} />}
              </button>
              {isOpen ? (
                <div style={{ padding: "0 12px 12px", display: "grid", gap: 6 }}>
                  {x.B.map((b, i) => {
                    const s = status(x.d, b);
                    return (
                      <div key={i} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13, lineHeight: 1.4, opacity: b.kind === "fixed" ? 0.6 : 1 }}>
                        <span style={{ fontFamily: Q, fontSize: 11, color: p.dim, width: 82, flexShrink: 0 }}>{tstr(b.t)}{b.end > b.t ? "–" + tstr(b.end) : ""}</span>
                        <span style={{ flex: 1, fontWeight: b.kind === "train" ? 600 : 400, color: b.kind === "train" ? p.ink : p.dim }}>{b.label}</span>
                        {s ? <span style={{ fontFamily: Q, fontSize: 10, color: tone[s] }}>{s === "done" ? "✓ DONE" : s === "opt" ? "OPTIONAL" : s.toUpperCase()}</span> : null}
                      </div>
                    );
                  })}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    {canSlot ? (
                      <span role="group" aria-label="Gym time" style={{ display: "inline-flex", borderRadius: 10, overflow: "hidden", border: `1px solid ${p.rule}` }}>
                        {["am", "pm"].map((v) => <button key={v} aria-pressed={x.slot === v} onClick={() => setSlot(x.d, v)} style={{ border: "none", minHeight: 36, padding: "0 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: x.slot === v ? "var(--acc)" : p.panel2, color: x.slot === v ? "var(--accInk)" : p.ink }}>{v === "am" ? "Gym 08:30" : "Gym " + R.pmGym}</button>)}
                      </span>
                    ) : null}
                    {x.pl && x.pl.key && liftSt !== "done" && !(x.mv && x.mv.on) ? <button onClick={() => setMoving(moving === x.d ? null : x.d)} style={fe(false, true)}>Move session</button> : null}
                    {x.mv && x.mv.on ? <button onClick={() => undoMove(x.d)} style={fe(false, true)}>Undo move</button> : null}
                    <button onClick={() => setTravel(x.d)} aria-pressed={!!x.travel} style={{ ...fe(false, true), color: x.travel ? "var(--acc)" : undefined }}>{x.travel ? "✈ Travel day ✓" : "✈ Travel day"}</button>
                  </div>
                  {moving === x.d ? (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", background: p.panel2, padding: 10, borderRadius: 10 }}>
                      <span style={{ fontSize: 12, color: p.dim, width: "100%" }}>Move {liftB ? liftB.label.split(" · ")[0].split(" + ")[0] : "session"} to:</span>
                      {freeDays(x.d).map((d) => <button key={d} onClick={() => doMove(x.d, d)} style={fe(true, true)}>{We(d).toLocaleDateString("en-GB", { weekday: "short" })}{We(d).getDay() === 6 ? " (family day)" : ""}</button>)}
                      <button onClick={() => doMove(x.d, null)} style={fe(false, true)}>Skip this week</button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </LCard>
  );
}
