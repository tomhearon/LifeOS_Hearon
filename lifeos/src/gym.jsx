// Gym mode v2 — carry-over rest timer between exercises + supersets.
// Injected into the bundle scope: uses l (React module), p, Q, li, fe, ai, yJ, lA.
const GYM_TIMER_KEY = "lifeos.gym.timer";
let gymAudio = null;
function gymBeep() {
  try {
    if (!gymAudio) return;
    const ctx = gymAudio;
    [0, 0.25, 0.5].forEach((d) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.18);
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.2);
    });
  } catch (e) {}
}
function gymUnlockAudio() {
  try {
    if (!gymAudio) { const C = window.AudioContext || window.webkitAudioContext; if (C) gymAudio = new C(); }
    if (gymAudio && gymAudio.state === "suspended") gymAudio.resume();
  } catch (e) {}
}
function gymLoadTimer() {
  try { const t = JSON.parse(localStorage.getItem(GYM_TIMER_KEY) || "null"); return t && t.end > Date.now() ? t : null; } catch (e) { return null; }
}
function gymSaveTimer(t) {
  try { t ? localStorage.setItem(GYM_TIMER_KEY, JSON.stringify(t)) : localStorage.removeItem(GYM_TIMER_KEY); } catch (e) {}
}

const LOS_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
function losIsBarbell(name) { return /barbell|bench press|back squat|front squat|deadlift|ez[- ]?bar|overhead press|\bohp\b|hip thrust/i.test(name) && !/\bdb\b|dumbbell|machine|cable|smith|landmine|band/i.test(name); }
function losPlates(total, bar) {
  let side = (total - bar) / 2; if (side <= 0) return [];
  const out = []; LOS_PLATES.forEach((pl) => { while (side >= pl - 1e-6) { out.push(pl); side -= pl; } });
  return side > 0.01 ? null : out;
}
function losBest(lifts, key, date, todaySets) {
  let e1 = 0, load = 0; const repsAt = {};
  const take = (st) => { if (!st || st.load == null || !st.reps) return; e1 = Math.max(e1, losE1(st)); load = Math.max(load, st.load); repsAt[st.load] = Math.max(repsAt[st.load] || 0, st.reps); };
  Object.keys(lifts || {}).forEach((d) => { if (d >= date) return; ((((lifts[d] || {})[key]) || {}).sets || []).forEach(take); });
  const had = e1 > 0;
  (todaySets || []).forEach(take);
  return { e1, load, repsAt, had };
}
function vJ({ list, lb, title, sub, onLog, onFill, onSwap, onClose, ss, onSS, lifts, date, notes, onNote, onWarm, onAdd, lib, ready, sess }) {
  const { useState, useEffect, useRef } = l;
  // plan rounds ("pair with next") are the default links; your own link/unlink taps win
  const links = (() => { const o = {}; list.forEach((x) => { if (x.ex.pair) o[x.ex.k] = true; }); return { ...o, ...(ss || {}) }; })();
  const pw = sess && sess.planWeek;
  const skey = (n) => `lifeos.gym.${n}.${date || "x"}`;
  const lsGet = (n, d) => { try { const v = JSON.parse(localStorage.getItem(skey(n)) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (n, v) => { try { localStorage.setItem(skey(n), JSON.stringify(v)); } catch (e) {} };
  const logged = (x) => (x.rec.sets || []).filter((s) => s.load != null && s.reps != null);
  const isDone = (i) => logged(list[i]).length >= list[i].nSets;

  // superset groups: exercise i joins i-1's group when i-1 is linked "with next"
  const grp = [];
  list.forEach((x, i) => { grp[i] = i === 0 ? 0 : links[list[i - 1].ex.k] ? grp[i - 1] : grp[i - 1] + 1; });
  const members = (i) => list.map((_, j) => j).filter((j) => grp[j] === grp[i]);
  const groupLabel = (i) => {
    const m = members(i);
    if (m.length < 2) return null;
    const letters = [...new Set(grp.filter((g, j) => members(j).length > 1))];
    return String.fromCharCode(65 + letters.indexOf(grp[i])) + (m.indexOf(i) + 1);
  };

  const first = Math.max(0, list.findIndex((x, i) => !isDone(i)));
  const [c, setC] = useState(first);
  const [timer, setTimerRaw] = useState(gymLoadTimer);
  const [now, setNow] = useState(Date.now());
  const setTimer = (t) => { setTimerRaw(t); gymSaveTimer(t); };
  const g = list[Math.min(c, list.length - 1)];
  const sets = logged(g);
  const y = sets.length;
  const done = y >= g.nSets;
  const toUnit = (v) => (v == null ? "" : lb ? Math.round(v * 2.20462 * 2) / 2 : v);
  const fromUnit = (v) => (lb ? Math.round((v / 2.20462) * 4) / 4 : v);
  const suggested = (() => {
    if (sets.length) return sets[sets.length - 1].load;
    const last = g.prog && g.prog.last && g.prog.last.rec && (g.prog.last.rec.sets || []).filter((s) => s.load != null);
    if (!last || !last.length) return null;
    const mx = Math.max(...last.map((s) => s.load));
    return g.prog.label && g.prog.label.startsWith("+") ? mx + (g.eff.inc || 0) : g.prog.label === "RE-BASE" ? Math.round(mx * 0.9 * 4) / 4 : mx;
  })();
  const defReps = parseInt(String(g.ex.reps)) || 8;
  const [load, setLoad] = useState("");
  const [reps, setReps] = useState(defReps);
  const [stype, setStype] = useState("n");
  const [rpe, setRpe] = useState(null);
  const [toast, setToast] = useState(null);
  const [panel, setPanel] = useState(null); // "warm" | "note" | "add"
  const [q, setQ] = useState("");
  const [noteText, setNoteText] = useState("");
  const jumpTo = useRef(null);
  useEffect(() => { if (jumpTo.current != null && list.length > jumpTo.current) { setC(jumpTo.current); jumpTo.current = null; } }, [list.length]);
  useEffect(() => { setStype("n"); setRpe(null); setPanel(null); setNoteText(((notes || {})[g.ex.k] || {}).text || ""); }, [c]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    setLoad(suggested != null ? String(toUnit(suggested)) : g.ex.inc === 0 ? "0" : "");
    setReps(sets.length ? sets[sets.length - 1].reps : defReps);
  }, [c, y]);
  useEffect(() => {
    if (!timer) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [timer]);
  const left = timer ? Math.ceil((timer.end - now) / 1000) : 0;
  useEffect(() => {
    if (timer && left <= 0) {
      try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
      gymBeep();
      setTimer(null);
    }
  }, [left <= 0 && !!timer]);
  // keep the screen awake while gym mode is open
  const lock = useRef(null);
  useEffect(() => {
    let alive = true;
    const req = () => { try { navigator.wakeLock && navigator.wakeLock.request("screen").then((w) => { if (alive) lock.current = w; else w.release(); }).catch(() => {}); } catch (e) {} };
    req();
    const vis = () => { if (document.visibilityState === "visible") req(); };
    document.addEventListener("visibilitychange", vis);
    return () => { alive = false; document.removeEventListener("visibilitychange", vis); try { lock.current && lock.current.release(); } catch (e) {} };
  }, []);

  const tierOf = (i) => { const t = yJ(list[i], i); const r = Number(list[i].ex.rest); return r > 0 ? { ...t, sec: r } : t; };
  // a round rests for the time set on its first move that has one, else the longest default
  const roundRest = (m) => { const set = m.map((j) => Number(list[j].ex.rest)).find((r) => r > 0); return set || Math.max(...m.map((j) => tierOf(j).sec)); };
  const startRest = (sec, tier, label) => setTimer({ end: Date.now() + sec * 1000, total: sec, tier, label });
  const nextUndoneAfter = (i, doneNow) => {
    for (let j = i + 1; j < list.length; j++) if (!(doneNow[j])) return j;
    for (let j = 0; j < i; j++) if (!(doneNow[j])) return j;
    return -1;
  };

  const [prs, setPrs] = useState(() => lsGet("prs", []));
  const [warmDone, setWarmDone] = useState(() => lsGet("warm", {}));
  const [coolDone, setCoolDone] = useState(() => lsGet("cool", {}));
  const [sum, setSum] = useState(false);
  const noteRec = (t) => { setToast(t); const nx = [...prs.filter((x) => x !== t), t]; setPrs(nx); lsSet("prs", nx); };
  const logSet = () => {
    gymUnlockAudio();
    if (!lsGet("start", null)) lsSet("start", Date.now());
    lsSet("end", Date.now());
    const v = parseFloat(String(load).replace(",", "."));
    if (isNaN(v) || !reps) return;
    const kg = fromUnit(v);
    const extra = {}; if (stype !== "n") extra.type = stype; if (rpe) extra.rpe = rpe;
    onLog(g.exKey, y, kg, reps, extra);
    if (g.ex.inc !== 0) {
      const best = losBest(lifts, g.exKey, date || "9999", sets);
      const ns = { load: kg, reps };
      if (best.had) {
        const e1 = losE1(ns);
        if (e1 > best.e1 + 0.05) noteRec(`🏆 New estimated 1RM: ${toUnit(Math.round(e1 * 2) / 2)} ${lb ? "lb" : "kg"} (was ${toUnit(Math.round(best.e1 * 2) / 2)})`);
        else if (kg > best.load) noteRec(`🏆 Heaviest ever: ${toUnit(kg)} ${lb ? "lb" : "kg"}`);
        else if (reps > (best.repsAt[kg] || 0) && best.repsAt[kg] != null) noteRec(`🏆 Rep record at ${toUnit(kg)} ${lb ? "lb" : "kg"}: ${reps} reps`);
      }
    }
    setStype("n"); setRpe(null);
    const doneNow = list.map((x, i) => (i === c ? y + 1 >= x.nSets : isDone(i)));
    const m = members(c);
    if (m.length > 1) {
      // superset: A1 -> A2 (no rest) ... last of round -> rest -> back to first undone
      const later = m.filter((j) => j > c && !doneNow[j]);
      if (later.length) { const ri = Number(g.ex.restIn) || 0; ri > 0 ? startRest(ri, "Within round", list[later[0]].name) : setTimer(null); setC(later[0]); return; }
      const remaining = m.filter((j) => !doneNow[j]);
      const restSec = roundRest(m);
      if (remaining.length) {
        startRest(restSec, "Superset round", list[remaining[0]].name);
        setC(remaining[0]);
        return;
      }
      const nx = nextUndoneAfter(m[m.length - 1], doneNow);
      if (nx >= 0) { const t = tierOf(nx); startRest(t.sec, "Transition", list[nx].name); setC(nx); }
      else setTimer(null);
      return;
    }
    if (y + 1 < g.nSets) {
      const t = tierOf(c);
      startRest(t.sec, t.tier, g.name);
      return;
    }
    // last set of this exercise: carry the rest into the next exercise
    const nx = nextUndoneAfter(c, doneNow);
    if (nx >= 0) { const t = tierOf(nx); startRest(t.sec, "Transition", list[nx].name); setTimeout(() => setC(nx), 350); }
    else setTimer(null);
  };

  const toggleLink = () => {
    const k = g.ex.k;
    onSS && onSS({ ...links, [k]: !links[k] });
  };

  const tonnage = list.reduce((t, x) => t + (x.ex.inc === 0 ? 0 : (x.rec.sets || []).reduce((s, e) => (e.load != null && e.reps != null ? s + e.load * e.reps : s), 0)), 0);
  const doneCount = list.filter((x, i) => isDone(i)).length;
  const big = { border: "none", borderRadius: 14, minHeight: 56, fontSize: 16, fontWeight: 700, cursor: "pointer" };
  const lastTxt = g.prog && g.prog.last && g.prog.last.rec ? (g.prog.last.rec.sets || []).filter((s) => s.load != null).map((s) => `${toUnit(s.load)}×${s.reps}`).join(", ") : null;
  const P = tierOf(c);
  const label = groupLabel(c);
  const m = members(c);
  const inSuperset = m.length > 1;
  const linkedNext = !!links[g.ex.k];
  const canLink = c + 1 < list.length;
  const restPreview = inSuperset ? (m.indexOf(c) < m.length - 1 ? (Number(g.ex.restIn) > 0 ? `${g.ex.restIn} s, then ` : "no rest · go to ") + groupLabel(m[m.indexOf(c) + 1]) : `rest ${lA(roundRest(m))}`) : y + 1 < g.nSets ? `rest ${lA(P.sec)}` : c + 1 < list.length ? "rest carries to next" : "";

  return (
    <div role="dialog" aria-label="Gym mode" style={{ position: "fixed", inset: 0, zIndex: 150, background: p.ground, overflowY: "auto", padding: "calc(12px + env(safe-area-inset-top, 0px)) 16px calc(24px + env(safe-area-inset-bottom, 0px))", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", display: "grid", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button aria-label="Leave gym mode" onClick={onClose} style={{ ...fe(false), width: 44, padding: 0 }}>✕</button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
            <div style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{sub}{pw ? " · " + pw.label : ""} · {(tonnage / 1000).toFixed(1)} t · {doneCount}/{list.length} done</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {list.map((x, i) => {
            const n = logged(x).length;
            const linked = i + 1 < list.length && links[x.ex.k];
            return (
              <l.default.Fragment key={i}>
                <button aria-label={`Exercise ${i + 1}: ${x.name}`} onClick={() => setC(i)} style={{ flex: 1, height: 10, border: "none", borderRadius: 5, cursor: "pointer", background: i === c ? p.terra : n >= x.nSets ? p.sage : n > 0 ? p.camel : p.panel3 }} />
                {linked ? <span aria-hidden="true" style={{ width: 8, height: 3, background: p.camel, borderRadius: 2, margin: "0 -3px" }} /> : null}
              </l.default.Fragment>
            );
          })}
        </div>

        {sess && (sess.warm || []).length && !sum && list.every((x) => !logged(x).length) && (sess.warm || []).some((w, k) => !warmDone[k]) ? (
          <LOS_GymMoves title="Warm-up" items={sess.warm} done={warmDone} onDone={(v) => { setWarmDone(v); lsSet("warm", v); }} onTime={(sec, n) => { gymUnlockAudio(); startRest(sec, "Warm-up", n); }} />
        ) : null}
        {ready ? (
          <div style={{ borderRadius: 12, padding: "8px 12px", fontSize: 13, lineHeight: 1.45, background: p.panel2, borderLeft: `3px solid ${ready.color}` }}>
            <strong>Recovery {ready.score}</strong> · {ready.advice}
          </div>
        ) : null}
        {toast ? <div role="status" style={{ borderRadius: 12, padding: "10px 12px", fontSize: 15, fontWeight: 700, background: p.sageSoft, color: p.ink, border: `1px solid ${p.sage}` }}>{toast}</div> : null}
        {timer ? (
          <div style={{ background: p.ink, color: p.ground, borderRadius: 16, padding: "12px 14px", display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="60" height="60" viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="7" />
              <circle cx="40" cy="40" r="32" fill="none" stroke="var(--acc)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${Math.round((Math.max(0, left) / timer.total) * 201)} 201`} transform="rotate(-90 40 40)" />
            </svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: Q, fontSize: 10, opacity: 0.7 }}>REST · {String(timer.tier || "").toUpperCase()}</div>
              <div role="timer" aria-live="off" style={{ fontFamily: Q, fontSize: 30, fontWeight: 700 }}>{lA(Math.max(0, left))}</div>
              {timer.label ? <div style={{ fontSize: 12, opacity: 0.8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Next: {timer.label}</div> : null}
            </div>
            <button onClick={() => setTimer({ ...timer, end: timer.end + 30000, total: timer.total + 30 })} style={{ ...fe(false, true), minHeight: 44, background: "transparent", color: p.ground, border: "1px solid rgba(255,255,255,0.3)" }}>+30 s</button>
            <button onClick={() => setTimer(null)} style={{ ...fe(false, true), minHeight: 44 }}>Skip</button>
          </div>
        ) : null}

        <div style={{ background: p.panel, borderRadius: 20, padding: 18, border: `1px solid ${inSuperset ? p.camel : p.ruleSoft}`, display: "grid", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: Q, fontSize: 10, color: p.dimmer, letterSpacing: "0.1em" }}>
                {c + 1} OF {list.length} · {inSuperset ? "SUPERSET " + label : P.tier.toUpperCase()} · REST {lA(inSuperset ? roundRest(m) : P.sec)}
              </div>
              <div style={{ fontFamily: li, fontSize: 24, fontWeight: 600, lineHeight: 1.2, marginTop: 4 }}>{label ? <span style={{ color: p.camel }}>{label} · </span> : null}{g.name}</div>
              <div style={{ fontSize: 13, color: p.dim, marginTop: 2 }}>{g.nSets} × {g.ex.reps}{g.ex.m ? " · " + g.ex.m : ""}</div>
            </div>
            {g.prog && g.prog.label ? <span title={g.prog.text} style={{ fontFamily: Q, fontSize: 11, fontWeight: 700, color: p.ground, background: g.prog.tone || p.sage, borderRadius: 10, padding: "5px 10px", whiteSpace: "nowrap" }}>{g.prog.label}</span> : null}
          </div>
          {inSuperset ? (
            <div style={{ fontSize: 13, lineHeight: 1.5, background: p.camelSoft, borderRadius: 10, padding: "9px 12px" }}>
              Superset: {m.map((j) => groupLabel(j) + " " + list[j].name).join(" → ")}. Go straight from one to the next, rest after each round.
            </div>
          ) : null}
          {g.prog && g.prog.text ? (
            <div style={{ fontSize: 13, lineHeight: 1.5, background: p.panel2, borderRadius: 10, padding: "9px 12px" }}>
              {g.prog.text}{lastTxt ? <span style={{ color: p.dim }}> Last: {lastTxt}</span> : null}
            </div>
          ) : null}
          {((g.rec.wu) || []).length ? (
            <div style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>WARM-UP · {(g.rec.wu || []).map((w) => `${toUnit(w.load)}×${w.reps}`).join(", ")}</div>
          ) : null}
          {sets.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 40, borderBottom: `1px solid ${p.ruleSoft}` }}>
              <span style={{ fontFamily: Q, fontSize: 11, color: p.dim, width: 48 }}>SET {i + 1}</span>
              <span style={{ flex: 1, fontFamily: Q, fontSize: 16, fontWeight: 600 }}>{toUnit(s.load)} {lb ? "lb" : "kg"} × {s.reps}{s.type === "d" ? <span style={{ fontSize: 10, color: p.camel }}> DROP</span> : s.type === "f" ? <span style={{ fontSize: 10, color: p.behind }}> FAILURE</span> : null}{s.rpe ? <span style={{ fontSize: 10, color: p.dim }}> @RPE {s.rpe}</span> : null}</span>
              <LCheck done={true} />
            </div>
          ))}
          {done ? (
            <div style={{ fontSize: 14, color: p.sage, fontWeight: 700 }}>✓ All {g.nSets} sets logged</div>
          ) : (
            <div style={{ background: p.terraSoft, borderRadius: 16, padding: 14, display: "grid", gap: 12 }}>
              <div style={{ fontFamily: Q, fontSize: 11, fontWeight: 700, color: p.terra }}>SET {y + 1} OF {g.nSets} · NOW</div>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap" }}>
                <label style={{ fontSize: 11, color: p.dim }}>Load ({lb ? "lb" : "kg"})
                  <input aria-label="Load" inputMode="decimal" value={load} onChange={(ev) => setLoad(ev.target.value)} style={{ display: "block", width: 104, height: 52, marginTop: 4, border: "none", borderRadius: 12, background: p.panel, color: p.ink, fontFamily: Q, fontSize: 24, fontWeight: 700, textAlign: "center" }} />
                </label>
                <div style={{ fontSize: 11, color: p.dim }}>Reps
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <button aria-label="Fewer reps" onClick={() => setReps(Math.max(0, reps - 1))} style={{ ...big, width: 52, background: p.panel, color: p.ink, fontSize: 24 }}>−</button>
                    <span style={{ fontFamily: Q, fontSize: 28, fontWeight: 700, minWidth: 40, textAlign: "center" }}>{reps}</span>
                    <button aria-label="More reps" onClick={() => setReps(reps + 1)} style={{ ...big, width: 52, background: p.panel, color: p.ink, fontSize: 24 }}>+</button>
                  </div>
                </div>
              </div>
              {losIsBarbell(g.name) && !lb ? (() => {
                const v = parseFloat(String(load).replace(",", ".")); const bar = /ez[- ]?bar/i.test(g.name) ? 10 : 20;
                const pl = v > bar ? losPlates(v, bar) : null;
                return v > bar ? <div style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>PLATES / SIDE ({bar} kg bar): {pl ? pl.join(" + ") : "not loadable exactly"}</div> : null;
              })() : null}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {[["n", "Normal"], ["d", "Drop set"], ["f", "To failure"]].map(([k, lab]) => (
                  <button key={k} aria-pressed={stype === k} onClick={() => setStype(k)} style={{ border: "none", borderRadius: 14, minHeight: 34, padding: "0 10px", fontSize: 12, cursor: "pointer", background: stype === k ? "var(--acc)" : p.panel, color: stype === k ? "var(--accInk)" : p.ink }}>{lab}</button>
                ))}
                <span style={{ fontSize: 11, color: p.dim, marginLeft: 6 }}>RPE</span>
                {[6, 7, 8, 9, 10].map((n) => (
                  <button key={n} aria-pressed={rpe === n} onClick={() => setRpe(rpe === n ? null : n)} style={{ border: "none", borderRadius: 14, minWidth: 34, minHeight: 34, fontSize: 12, cursor: "pointer", background: rpe === n ? "var(--acc)" : p.panel, color: rpe === n ? "var(--accInk)" : p.ink }}>{n}</button>
                ))}
              </div>
              <button onClick={logSet} style={{ ...big, background: p.terra, color: p.ground }}>Log set{restPreview ? " · " + restPreview : ""}</button>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!sets.length && suggested != null ? <button onClick={() => onFill(g)} style={fe(false, true)}>✓ Fill as planned</button> : null}
            {onSwap ? <button onClick={() => onSwap(g)} style={fe(false, true)}>⇄ Swap</button> : null}
            {onSS && canLink ? (
              <button onClick={toggleLink} aria-pressed={linkedNext} style={{ ...fe(false, true), borderColor: linkedNext ? p.camel : undefined, color: linkedNext ? p.camel : undefined }}>
                {linkedNext ? "⛓ Unlink superset" : "⛓ Superset with next"}
              </button>
            ) : null}
            {onWarm && g.ex.inc !== 0 ? <button onClick={() => setPanel(panel === "warm" ? null : "warm")} style={fe(panel === "warm", true)}>Warm-up</button> : null}
            {onNote ? <button onClick={() => setPanel(panel === "note" ? null : "note")} style={fe(panel === "note", true)}>📝 Note{((notes || {})[g.ex.k] || {}).text ? " •" : ""}</button> : null}
            {onAdd ? <button onClick={() => setPanel(panel === "add" ? null : "add")} style={fe(panel === "add", true)}>+ Exercise</button> : null}
            <button onClick={() => setPanel(panel === "hist" ? null : "hist")} style={fe(panel === "hist", true)}>History</button>
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(g.name.replace(/\(.*?\)/g, "") + " exercise form")}`} target="_blank" rel="noopener noreferrer" style={{ ...fe(false, true), textDecoration: "none", display: "inline-flex", alignItems: "center" }}>How to ↗</a>
            <span style={{ flex: 1 }} />
            <button disabled={c === 0} onClick={() => setC(c - 1)} style={{ ...fe(false, true), opacity: c === 0 ? 0.4 : 1 }}>← Prev</button>
            <button disabled={c + 1 >= list.length} onClick={() => setC(c + 1)} style={{ ...fe(false, true), opacity: c + 1 >= list.length ? 0.4 : 1 }}>Next →</button>
          </div>
        </div>
        {panel === "hist" ? (() => {
          const rows = Object.keys(lifts || {}).filter((d) => d < (date || "9999") && (((lifts[d] || {})[g.exKey] || {}).sets || []).some((st) => st && st.load != null)).sort().reverse().slice(0, 8);
          return (
            <div style={{ background: p.panel, borderRadius: 16, padding: 14, display: "grid", gap: 6, border: `1px solid ${p.ruleSoft}` }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{g.name} · last {rows.length || "no"} session{rows.length === 1 ? "" : "s"}</div>
              {rows.map((d) => {
                const st = ((lifts[d][g.exKey] || {}).sets || []).filter((x) => x && x.load != null);
                const best = st.reduce((b, x) => (losE1(x) > losE1(b) ? x : b), st[0]);
                return <div key={d} style={{ display: "grid", gridTemplateColumns: "70px minmax(0,1fr)", gap: 8, fontSize: 13 }}><span style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{Me(d)}</span><span style={{ fontFamily: Q }}>{st.map((x) => `${toUnit(x.load)}×${x.reps}`).join("  ")}<span style={{ color: p.dim }}> · e1RM {toUnit(Math.round(losE1(best) * 2) / 2)}</span></span></div>;
              })}
              {!rows.length ? <div style={{ fontSize: 13, color: p.dim }}>No earlier sets logged for this exercise.</div> : null}
            </div>
          );
        })() : null}
        {panel === "warm" ? (() => {
          const base = suggested || parseFloat(String(load).replace(",", ".")) || 0;
          const inc = g.eff.inc || 2.5;
          const rnd = (v) => Math.max(inc, Math.round(v / inc) * inc);
          const ramp = base ? [[0.4, 10], [0.6, 6], [0.8, 3]].map(([f, r]) => ({ load: rnd(base * f), reps: r })) : [];
          const done = (g.rec.wu || []).length;
          return (
            <div style={{ background: p.panel, borderRadius: 16, padding: 14, display: "grid", gap: 8, border: `1px solid ${p.ruleSoft}` }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Warm-up ramp for {toUnit(base)} {lb ? "lb" : "kg"} working weight</div>
              {ramp.length ? ramp.map((w, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ flex: 1, fontFamily: Q, fontSize: 15 }}>{toUnit(w.load)} {lb ? "lb" : "kg"} × {w.reps}</span>
                  {i < done ? <span style={{ color: p.sage, fontFamily: Q, fontSize: 11 }}>✓ DONE</span> : <button onClick={() => onWarm(g.exKey, w.load, w.reps)} style={fe(i === done, true)}>Log</button>}
                </div>
              )) : <div style={{ fontSize: 13, color: p.dim }}>Enter a working load first.</div>}
              <div style={{ fontSize: 11, color: p.dim }}>Warm-up sets are kept separate — they don't count toward your working sets, tonnage or progression.</div>
            </div>
          );
        })() : null}
        {panel === "note" ? (
          <div style={{ background: p.panel, borderRadius: 16, padding: 14, display: "grid", gap: 8, border: `1px solid ${p.ruleSoft}` }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>Note for {g.name}</div>
            <textarea aria-label="Exercise note" value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Seat 4, pin 7, neutral grip…" rows={3} style={{ borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel2, color: p.ink, fontSize: 15, padding: 10, fontFamily: "inherit" }} />
            <button onClick={() => { onNote(g.ex.k, noteText); setPanel(null); }} style={fe(true, true)}>Save note</button>
          </div>
        ) : ((notes || {})[g.ex.k] || {}).text ? <div style={{ fontSize: 12, color: p.dim, padding: "0 4px" }}>📝 {((notes || {})[g.ex.k] || {}).text}</div> : null}
        {panel === "add" ? (() => {
          const qq = q.trim().toLowerCase();
          const res = (lib || []).filter((x) => x && x.n && (!qq || x.n.toLowerCase().includes(qq) || (Array.isArray(x.m) ? x.m.join(" ") : "").includes(qq))).slice(0, 12);
          return (
            <div style={{ background: p.panel, borderRadius: 16, padding: 14, display: "grid", gap: 8, border: `1px solid ${p.ruleSoft}` }}>
              <input aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: curl, chest, row…" style={{ height: 44, borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel2, color: p.ink, fontSize: 16, padding: "0 10px" }} />
              {res.map((x) => (
                <button key={x.k} onClick={() => { jumpTo.current = list.length; onAdd(x.k); setPanel(null); setQ(""); }} style={{ display: "flex", justifyContent: "space-between", minHeight: 44, alignItems: "center", padding: "0 12px", borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel2, color: p.ink, cursor: "pointer", textAlign: "left", fontSize: 14 }}>
                  <span>{x.n}</span><span style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>{Array.isArray(x.m) ? x.m.join(", ") : ""}</span>
                </button>
              ))}
              <div style={{ fontSize: 11, color: p.dim }}>Added exercises join today's session (3 × 8–12) and log like any other.</div>
            </div>
          );
        })() : null}
        {sum ? (() => {
          const st = lsGet("start", null), en = lsGet("end", null);
          const mins = st && en ? Math.max(1, Math.round((en - st) / 60000)) : null;
          const repsTot = list.reduce((t, x) => t + logged(x).reduce((a, e) => a + (Number(e.reps) || 0), 0), 0);
          const setsTot = list.reduce((t, x) => t + logged(x).length, 0);
          const cell = (k, v) => <div style={{ background: p.panel2, borderRadius: 12, padding: "10px 12px" }}><div style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>{k}</div><div style={{ fontFamily: Q, fontSize: 22, fontWeight: 700 }}>{v}</div></div>;
          return (
            <div style={{ background: p.panel, borderRadius: 20, padding: 18, border: `1px solid ${p.sage}`, display: "grid", gap: 12 }}>
              <div style={{ fontFamily: li, fontSize: 24, fontWeight: 600 }}>✓ {title}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8 }}>
                {cell("TIME", mins ? `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}` : "—")}
                {cell("REPS", repsTot)}
                {cell("VOLUME", `${Math.round(tonnage).toLocaleString("en-GB")} ${lb ? "kg" : "kg"}`)}
              </div>
              <div style={{ fontSize: 13, color: p.dim }}>{setsTot} working sets · {doneCount} of {list.length} exercises complete</div>
              {pw && pw.total ? (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{pw.label}</span><span style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{Math.min(pw.total, pw.done)} OF {pw.total} SESSIONS</span></div>
                  <div style={{ height: 8, borderRadius: 4, background: p.panel3, marginTop: 6 }}><div style={{ width: `${Math.min(100, Math.round((pw.done / pw.total) * 100))}%`, height: 8, borderRadius: 4, background: "var(--acc)" }} /></div>
                </div>
              ) : null}
              {prs.length ? (
                <div style={{ display: "grid", gap: 6 }}>
                  <div style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>NEW RECORDS</div>
                  {prs.map((t, k) => <div key={k} style={{ fontSize: 14, fontWeight: 600 }}>{t}</div>)}
                </div>
              ) : null}
              {sess && (sess.cool || []).length ? <LOS_GymMoves title="Cool-down" items={sess.cool} done={coolDone} onDone={(v) => { setCoolDone(v); lsSet("cool", v); }} onTime={(sec, n) => { gymUnlockAudio(); startRest(sec, "Cool-down", n); }} /> : null}
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setSum(false)} style={fe(false)}>Back to session</button>
                <button onClick={() => { setTimer(null); onClose(); }} style={{ ...big, flex: 1, background: p.sage, color: p.ground }}>Done</button>
              </div>
            </div>
          );
        })() : doneCount === list.length ? (
          <button onClick={() => setSum(true)} style={{ ...big, background: p.sage, color: p.ground }}>Finish session · {(tonnage / 1000).toFixed(1)} t</button>
        ) : list.some((x) => logged(x).length) ? (
          <button onClick={() => setSum(true)} style={{ ...fe(false), justifySelf: "center" }}>Finish early</button>
        ) : null}
      </div>
    </div>
  );
}

// timed moves (warm-up / cool-down): tap to tick, ▶ starts a countdown on the rest timer
function LOS_GymMoves({ title, items, done, onDone, onTime }) {
  const all = items.every((_, k) => done[k]);
  return (
    <div style={{ background: p.panel, borderRadius: 16, padding: 14, display: "grid", gap: 6, border: `1px solid ${p.ruleSoft}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{title}</div>
        <span style={{ fontFamily: Q, fontSize: 10, color: all ? p.sage : p.dim }}>{all ? "DONE" : `${items.filter((_, k) => done[k]).length}/${items.length}`}</span>
      </div>
      {items.map((m, k) => (
        <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44 }}>
          <button aria-label={`${done[k] ? "Untick" : "Tick"} ${m.n}`} onClick={() => onDone({ ...done, [k]: !done[k] })} style={{ width: 32, height: 32, borderRadius: 16, border: `2px solid ${done[k] ? p.sage : p.rule}`, background: done[k] ? p.sage : "transparent", color: p.ground, cursor: "pointer", fontSize: 14 }}>{done[k] ? "✓" : ""}</button>
          <span style={{ flex: 1, fontSize: 14, textDecoration: done[k] ? "line-through" : "none", color: done[k] ? p.dim : p.ink }}>{m.n}</span>
          <button onClick={() => { onTime(Number(m.time) || 30, m.n); onDone({ ...done, [k]: true }); }} style={{ ...fe(false, true), minHeight: 36 }}>▶ {m.time || 30} s</button>
        </div>
      ))}
      {!all && title === "Warm-up" ? <button onClick={() => onDone(Object.fromEntries(items.map((_, k) => [k, true])))} style={{ ...fe(false, true), justifySelf: "start" }}>Skip warm-up</button> : null}
    </div>
  );
}
