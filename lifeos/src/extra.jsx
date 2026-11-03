// Extra cardio everywhere, quick-capture cardio, better voices.

// ---- quick capture: "walk 45 min", "45 min family walk", "run 30 5,2 km", "bike 1h"
const LOS_CWORDS = [["Treadmill", /treadmill|laufband/i], ["Walk", /walk|spazier|stroll|hike|wander/i], ["Run", /run|jog|lauf/i], ["Bike", /bike|ride|cycl|rad/i], ["Row", /row|ruder/i], ["Swim", /swim|schwimm/i]];
function losParseCardio(s) {
  const t = String(s || "").trim();
  const type = (LOS_CWORDS.find(([, re]) => re.test(t)) || [])[0];
  if (!type && !/cardio/i.test(t)) return null;
  let min = null;
  const h = t.match(/(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hour|hours|std)\b/i);
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(min|mins|minutes|minuten)\b/i);
  if (h) min = Math.round(parseFloat(h[1].replace(",", ".")) * 60);
  if (m) min = (min || 0) + Math.round(parseFloat(m[1].replace(",", ".")));
  const k = t.match(/(\d+(?:[.,]\d+)?)\s*(km|k)\b/i);
  if (!min) { const bare = t.replace(k ? k[0] : "", "").match(/\b(\d{1,3})\b/); if (bare && type) min = parseInt(bare[1]); }
  if (!min) return null;
  return { kind: "cardio", t: type || "Other", min, km: k ? parseFloat(k[1].replace(",", ".")) : null, note: t };
}
function losSaveCardio(H, j, C) {
  const day = H.days[j] || {};
  const id = "x" + Date.now().toString(36);
  const K = { Run: "run", Walk: "walk", Bike: "bike", Row: "row", Swim: "swim", Treadmill: "trun" }[C.t] || "other";
  return { ...H, days: { ...H.days, [j]: { ...day, xc: { ...(day.xc || {}), [id]: { k: K, t: C.t === "Treadmill" ? "Treadmill run" : C.t || "Other", min: C.min, km: C.km || null, at: new Date().toISOString() } } } } };
}

// ---- extra cardio card (Log day + Train)
function LOS_CardioQuick({ data, save, today, day }) {
  const { useState } = l;
  const [open, setOpen] = useState(false);
  const d = day || today;
  const list = losExtra(data.days[d]);
  const del = (x) => { const dd = data.days[d] || {}; save({ ...data, days: { ...data.days, [d]: { ...dd, xc: { ...(dd.xc || {}), [x.id]: { ...x, del: true } } } } }); };
  const total = losCardioMin(data, d);
  return (
    <LCard style={{ borderLeft: `3px solid ${p.teal}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <LLabel tip="Anything that wasn't planned — a family walk, a bike ride, a spontaneous run or row. It counts fully toward the 150-minute weekly cardio target. You can also type it into the + capture button, e.g. “walk 45 min”." style={{ marginBottom: 0 }}>Extra cardio · {d === today ? "today" : Me(d)}</LLabel>
        <span style={{ fontFamily: Q, fontSize: 11, color: p.dim }}>{total} MIN TOTAL</span>
      </div>
      {list.length ? (
        <div style={{ display: "grid", gap: 4, marginTop: 8 }}>
          {list.map((x) => (
            <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, minHeight: 40, borderBottom: `1px solid ${p.ruleSoft}` }}>
              <span style={{ flex: 1 }}>{losCardioLine(x)}</span>
              <button aria-label={`Remove ${x.t}`} onClick={() => del(x)} style={{ ...fe(false, true), minHeight: 32, padding: "0 10px" }}>✕</button>
            </div>
          ))}
        </div>
      ) : null}
      <button onClick={() => setOpen(!open)} style={{ ...fe(!open), width: "100%", marginTop: 10 }}>{open ? "Close" : "+ Log cardio (run, rower, treadmill, other…)"}</button>
      {open ? <div style={{ marginTop: 10 }}><LOS_CardioLog data={data} save={save} today={d} onDone={() => setOpen(false)} /></div> : null}
      <LOS_TreadmillLog data={data} today={today} />
    </LCard>
  );
}

// ---- voices
const LOS_VKEY = "lifeos.voice.";
function losVoices(lang) {
  try {
    const all = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
    return all.filter((v) => String(v.lang || "").toLowerCase().replace("_", "-").startsWith(lang));
  } catch (e) { return []; }
}
function losVoiceRank(v) {
  const n = String(v.name || "");
  let s = 0;
  if (/premium/i.test(n)) s += 50;
  if (/enhanced|verbessert|erweitert/i.test(n)) s += 40;
  if (/natural|neural|online/i.test(n)) s += 35;
  if (/google/i.test(n)) s += 20;
  if (/^(anna|helena|markus|petra|yannick|viktor|martin|katja|conrad|amala|killian|seraphina|florian)/i.test(n)) s += 8;
  if (/(compact|eloquence|grandma|grandpa|rocko|shelley|sandy|reed|flo|eddy)/i.test(n)) s -= 30;
  if (String(v.lang).toLowerCase().replace("_", "-") === "de-de") s += 3;
  return s;
}
function losBestVoice(lang) {
  const vs = losVoices(lang);
  let saved = null;
  try { saved = localStorage.getItem(LOS_VKEY + lang); } catch (e) {}
  const pick = saved && vs.find((v) => v.name === saved);
  if (pick) return pick;
  return vs.slice().sort((a, b) => losVoiceRank(b) - losVoiceRank(a))[0] || null;
}
function losApplyVoice(u, lang) {
  try { const v = losBestVoice(lang); if (v) { u.voice = v; u.lang = v.lang; } } catch (e) {}
  return u;
}
function LOS_VoicePick() {
  const { useState, useEffect } = l;
  const [, tick] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      const s = window.speechSynthesis; if (!s) return;
      const f = () => tick((x) => x + 1);
      s.addEventListener ? s.addEventListener("voiceschanged", f) : (s.onvoiceschanged = f);
      setTimeout(f, 400);
      return () => { s.removeEventListener && s.removeEventListener("voiceschanged", f); };
    } catch (e) {}
  }, []);
  const vs = losVoices("de").slice().sort((a, b) => losVoiceRank(b) - losVoiceRank(a));
  const cur = losBestVoice("de");
  const set = (name) => { try { localStorage.setItem(LOS_VKEY + "de", name); } catch (e) {} tick((x) => x + 1); test(name); };
  const test = (name) => {
    try {
      const u = new SpeechSynthesisUtterance("Guten Morgen! Heute trainiere ich, und danach fahre ich zur Arbeit.");
      const v = vs.find((x) => x.name === name) || cur; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "de-DE";
      u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  };
  const premium = vs.some((v) => losVoiceRank(v) >= 35);
  return (
    <LCard style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ flex: 1, minWidth: 160, fontSize: 13 }}>🔊 German voice: <strong>{cur ? cur.name : "system default"}</strong></span>
        <button onClick={() => test(cur && cur.name)} style={fe(false, true)}>Test</button>
        <button onClick={() => setOpen(!open)} style={fe(false, true)}>{open ? "Done" : "Change"}</button>
      </div>
      {open ? (
        <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
          {vs.length ? vs.map((v) => (
            <button key={v.name + v.lang} onClick={() => set(v.name)} aria-pressed={cur && cur.name === v.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 44, padding: "0 12px", borderRadius: 10, border: `1px solid ${cur && cur.name === v.name ? "var(--acc)" : p.rule}`, background: p.panel, color: p.ink, cursor: "pointer", fontSize: 14, textAlign: "left" }}>
              <span>{v.name}</span>
              <span style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>{v.lang}{losVoiceRank(v) >= 35 ? " · HIGH QUALITY" : ""}</span>
            </button>
          )) : <div style={{ fontSize: 13, color: p.dim }}>No German voices found on this device.</div>}
          {!premium ? (
            <div style={{ fontSize: 13, lineHeight: 1.5, background: p.camelSoft, borderRadius: 10, padding: "10px 12px" }}>
              For a much more natural voice on iPhone/iPad: Settings → Accessibility → Read &amp; Speak (Spoken Content) → Voices → German → download a <strong>Premium</strong> or <strong>Enhanced</strong> voice (e.g. Anna or Helena), then reopen Life OS and pick it here. On a Mac: System Settings → Accessibility → Spoken Content → System voice → Manage Voices.
            </div>
          ) : null}
        </div>
      ) : null}
    </LCard>
  );
}

// Health import preview: yesterday's full-day totals (saved to the previous day)
function LOS_YPrev({ vals, d }) {
  const F = [["kcal", "Calories eaten", "kcal"], ["pro", "Protein", "g"], ["carbs", "Carbs", "g"], ["fat", "Fat", "g"], ["steps", "Steps", ""], ["activeKcal", "Active energy", "kcal"], ["restKcal", "Resting energy", "kcal"], ["exMin", "Exercise minutes", "min"], ["distKm", "Walk + run distance", "km"], ["rpe", "Workout effort", "/10"]];
  const got = F.filter(([k]) => vals["y:" + k] != null);
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 12, color: p.dim, marginBottom: 6 }}>Yesterday's totals → <strong style={{ color: p.ink }}>{Me(Ce(d, -1))}</strong>:</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 6 }}>
        {got.map(([k, lbl, u]) => (
          <div key={k} style={{ background: p.panel2, borderRadius: 10, padding: "8px 10px" }}>
            <div style={{ fontSize: 11, color: p.dim }}>{lbl}</div>
            <div style={{ fontFamily: Q, fontSize: 15, fontWeight: 600 }}>{Number(vals["y:" + k]).toLocaleString("en-GB")} {u}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
