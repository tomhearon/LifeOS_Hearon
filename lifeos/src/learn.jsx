// Learning fixes: vocab queue (sibling burying, daily cap, retire), live sync merge, German practice context.

// ---- sync: merge an incoming cloud snapshot into local state without losing newer local work
function losIsObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
function losLiveMerge(a, b, depth = 0) {
  if (b === undefined) return a;
  if (a === undefined) return b;
  if (Array.isArray(a) || Array.isArray(b)) return b;
  if (losIsObj(a) && losIsObj(b)) {
    if (depth >= 2 && (a.last || b.last)) return (b.last || "") >= (a.last || "") ? { ...a, ...b } : { ...b, ...a };
    const out = { ...a };
    Object.keys(b).forEach((k) => { out[k] = losLiveMerge(a[k], b[k], depth + 1); });
    return out;
  }
  return b;
}

// ---- vocab: today's queue
const LOS_VOCAB_CAP = 40;
function losVocabQueue(n, i, t) {
  const lg = n.log[t] || {};
  const doneReviews = (lg.n || 0) - (lg.nw || 0);
  const cap = Math.max(0, LOS_VOCAB_CAP - doneReviews);
  const due = i.dueKeys.slice().sort((a, b) => {
    const da = n.st[a].due, db = n.st[b].due;
    if (da !== db) return da < db ? -1 : 1;
    return a.endsWith(":r") ? -1 : 1;
  });
  const seen = new Set(), out = [];
  for (const k of due) {
    if (out.length >= cap) break;
    const w = k.split(":")[0];
    if (seen.has(w)) continue; // one direction per word per day
    const sib = n.st[w + ":" + (k.endsWith(":r") ? "p" : "r")];
    if (sib && sib.last === t) continue; // sibling already reviewed today → tomorrow
    seen.add(w);
    out.push(k);
  }
  const fresh = i.fresh.filter((w) => !seen.has(w)).slice(0, i.newLeft).map((w) => w + ":r");
  return [...out, ...fresh];
}
function losRetire(st, w, t) {
  const far = { s: 365, d: 1, reps: 5, lapses: 0, last: t, due: Ce(t, 365) };
  return { ...st, [w + ":r"]: { ...(st[w + ":r"] || {}), ...far }, [w + ":p"]: { ...(st[w + ":p"] || {}), ...far } };
}

// ---- German practice: grounded scenarios + avoid repeats
const LOS_DE_SCEN = [
  "dropping a child off at the Waldkindergarten and chatting with the teacher about pickup times",
  "asking the gym staff at the front desk about opening hours and a locker",
  "ordering coffee and a pretzel at a bakery (Bäckerei) in Mainz",
  "buying a monthly RMV ticket at the train station",
  "making a doctor's appointment by phone and describing a sore back",
  "at the pharmacy (Apotheke) asking for something for a cold",
  "grocery shopping at REWE: weights, prices, where to find items",
  "small talk with a neighbour about the weather and the weekend",
  "a German colleague asks about your weekend plans",
  "booking a table at a restaurant for four people on Saturday",
  "ordering food and wine at a Weinstube in Rheinhessen and paying the bill",
  "asking for directions to the Rhine promenade",
  "calling a craftsman (Handwerker) about a broken heater",
  "talking with the landlord (Vermieter) about the rent and the gutter",
  "at the post office sending a package to the USA",
  "returning a jacket at a clothing shop",
  "registering a child for a dance class at the Staatstheater",
  "describing your daily routine: getting up, gym, work, dinner, bedtime",
  "talking about your family: wife, daughter, toddler, hobbies",
  "planning a family trip by train to the Black Forest",
  "checking in at a hotel and asking about breakfast times",
  "explaining you are learning German and asking someone to speak slowly",
  "at the car repair shop (Werkstatt) for a tyre change",
  "at the Bürgeramt asking which documents you need",
  "inviting friends for a barbecue (Grillen) in the garden",
  "talking about a run through the vineyards and the weather",
  "at the hairdresser (Friseur) describing the haircut you want",
  "calling the Kita because your child is sick today",
  "a parent-teacher conversation about how your daughter is doing",
  "buying a birthday present for your wife in a shop",
  "at the farmers' market (Wochenmarkt) buying vegetables and cheese",
  "renting bikes for a family ride along the Rhine",
  "reporting a delayed train and asking about connections",
  "explaining what you do at work in simple words",
  "at the swimming pool asking about prices and opening times",
  "talking about yesterday's evening (Perfekt): what you ate, what you watched",
  "making plans with a friend: when and where to meet",
  "writing a short message to cancel an appointment politely",
  "talking about the weather forecast and what to wear",
  "at the Christmas market (Weihnachtsmarkt) ordering Glühwein and bratwurst",
];
const LOS_DE_KEY = "lifeos.de.recent";
function losDeRecent() { try { return JSON.parse(localStorage.getItem(LOS_DE_KEY) || "[]"); } catch (e) { return []; } }
function losDeNorm(s) { return String(s || "").toLowerCase().replace(/[^a-zäöüß ]/g, "").replace(/\s+/g, " ").trim(); }
function losDeSeen(s) { const k = losDeNorm(s); return k && losDeRecent().some((x) => losDeNorm(x) === k); }
function losDeRemember(list) {
  try {
    const add = (list || []).map((x) => x && (x.de || x.text)).filter(Boolean);
    localStorage.setItem(LOS_DE_KEY, JSON.stringify([...losDeRecent(), ...add].slice(-120)));
  } catch (e) {}
}
function losDeContext() {
  const pool = LOS_DE_SCEN.slice();
  const pick = [];
  for (let k = 0; k < 3 && pool.length; k++) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  const recent = losDeRecent().slice(-25).map((s) => `"${String(s).slice(0, 70)}"`).join("; ");
  return `Set every exercise in ONE of these real situations (spread them across the three): ${pick.join(" | ")}.
Quality rules: each sentence must be something a native speaker would actually say in that situation, make complete literal sense on its own, and use natural word combinations (never pair unrelated nouns or invent odd scenarios). Vary the subject (ich, du, wir, Sie, er/sie, mein Kollege …), sentence length and vocabulary; no two sentences may share their main verb. For "build", the tokens must allow exactly one correct order. For "choice", exactly one option is correct — the others must be clearly wrong for the rule being practised, not merely less common.${recent ? `
Do NOT reuse or closely paraphrase any of these recent sentences: ${recent}.` : ""}`;
}

// ---- Health import: numbers from Shortcuts in any locale
function losNum(c, fld) {
  if (c == null || c === "") return null;
  if (typeof c === "number") return isFinite(c) ? c : null;
  const m = String(c).replace(/[\s   ']/g, "").match(/-?[\d.,]+/);
  if (!m) return null;
  let s = m[0];
  const intF = /^(steps|kcal|activeKcal|pro|restKcal|exMin)$/.test(fld || "");
  const dots = (s.match(/\./g) || []).length, commas = (s.match(/,/g) || []).length;
  if (dots && commas) {
    const dec = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
    s = s.split(dec === "." ? "," : ".").join("").replace(",", ".");
  } else if (dots + commas === 1) {
    const sep = dots ? "." : ",";
    const after = s.split(sep)[1].length;
    s = after === 3 && intF ? s.replace(sep, "") : s.replace(sep, ".");
  } else if (dots + commas > 1) {
    s = s.replace(/[.,]/g, "");
  }
  let v = parseFloat(s);
  if (!isFinite(v)) return null;
  // a separator lost in transit (e.g. "4290273555845080" for 42.90…): rescale into a plausible range
  const rng = { hrv: [8, 250], rhr: [30, 130], w: [35, 250] }[fld];
  if (rng && !/[.,]/.test(m[0]) && m[0].replace("-", "").length > 4) {
    let k = 0;
    while (v > rng[1] && k < 20) { v /= 10; k++; }
  }
  return v;
}
// fractions → percent, signed wrist temperature, sensible rounding
function losMoreVitals(o, i) {
  if (i.bf != null && i.bf <= 1) i.bf = i.bf * 100;
  if (i.spo2 != null && i.spo2 <= 1) i.spo2 = i.spo2 * 100;
  const wt = o.wristtemp; if (wt != null && wt !== "") { const v = losNum(String(wt).replace(/^\+/, ""), "wtemp"); if (v != null && isFinite(v)) i.wtemp = Math.round(v * 100) / 100; }
  ["bf", "lean", "vo2", "resp", "spo2"].forEach((k) => { if (i[k] != null) i[k] = Math.round(i[k] * 10) / 10; });
  return i;
}
function losPlausible(i) {
  const R = { hrv: [5, 300], rhr: [25, 150], w: [30, 300], sleepH: [0.5, 16], bf: [3, 60], lean: [25, 150], vo2: [10, 90], resp: [5, 40], spo2: [70, 100], wtemp: [-5, 5], "y:rpe": [1, 10], "y:exMin": [0, 600], "y:carbs": [0, 1500], "y:fat": [0, 500], "y:distKm": [0, 100] };
  Object.keys(R).forEach((k) => { if (i[k] != null && (i[k] < R[k][0] || i[k] > R[k][1])) delete i[k]; });
  return i;
}

// sleep sent as "startISO|endISO;startISO|endISO;…" → merge overlapping/duplicate intervals → hours
function losSleepParts(o, i) {
  const raw = o.sleep;
  if (raw == null || !/\|/.test(String(raw))) return;
  const iv = String(raw).split(/[;\n]+/).map((p) => {
    const [a, b] = p.split("|"); const s = Date.parse(String(a || "").trim());
    const bt = String(b || "").trim(); let e = /\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{2,4}|T\d{2}:/.test(bt) ? Date.parse(bt) : NaN;
    if (!isFinite(e)) { // second part may be a duration: "5400", "5.400", "1:30:00", "90 min"
      const t = String(b || "").trim(); let sec = null;
      if (/^\d+:\d{2}(:\d{2})?$/.test(t)) { const q = t.split(":").map(Number); sec = q.length === 3 ? q[0] * 3600 + q[1] * 60 + q[2] : q[0] * 60 + q[1]; }
      else { const v = losNum(t, "steps"); if (v != null) sec = /min/i.test(t) ? v * 60 : /h/i.test(t) ? v * 3600 : v; }
      if (sec != null) e = s + sec * 1000;
    }
    return [s, e];
  }).filter((a) => a.length === 2 && isFinite(a[0]) && isFinite(a[1]) && a[1] > a[0]).sort((a, b) => a[0] - b[0]);
  // keep only the most recent night: split where there is a gap of more than 6 h
  let start = 0;
  for (let k = 1; k < iv.length; k++) { const pe = Math.max(...iv.slice(start, k).map((x) => x[1])); if (iv[k][0] - pe > 6 * 36e5) start = k; }
  const night = iv.slice(start);
  let tot = 0, cs = null, ce = null;
  night.forEach(([s, e]) => {
    if (cs == null) { cs = s; ce = e; return; }
    if (s <= ce) { ce = Math.max(ce, e); return; }
    tot += ce - cs; cs = s; ce = e;
  });
  if (cs != null) tot += ce - cs;
  delete o.sleep;
  if (tot > 0) i.sleepH = Math.round((tot / 36e5) * 10) / 10;
}

// ---- sync hardening: key-order-independent compare + protect fields edited in the last 30 s
function losStable(x) {
  if (Array.isArray(x)) return "[" + x.map(losStable).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => JSON.stringify(k) + ":" + losStable(x[k])).join(",") + "}";
  return JSON.stringify(x === undefined ? null : x);
}
// every local edit stamps its path ("lifts|2026-10-22|backsq") in data._ts; on merge the newer stamp wins,
// so stale echoes from another device/tab can never roll back a field you just entered
function losChanged(a, b, path = [], depth = 0, out = []) {
  if (a === b) return out;
  if (depth < 3 && losIsObj(a) && losIsObj(b)) {
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => {
      if (depth === 0 && k === "_ts") return;
      if (a[k] !== b[k]) losChanged(a[k], b[k], [...path, k], depth + 1, out);
    });
    return out;
  }
  if (depth > 0 && losStable(a) !== losStable(b)) out.push(path.join("|"));
  return out;
}
function losStamp(prev, next) {
  if (!prev || !next) return next;
  const ch = losChanged(prev, next);
  if (!ch.length) return next;
  const now = Date.now(), ts = { ...(next._ts || prev._ts || {}) };
  ch.forEach((k) => { ts[k] = now; });
  const cut = now - 21 * 864e5;
  Object.keys(ts).forEach((k) => { if (ts[k] < cut) delete ts[k]; });
  return { ...next, _ts: ts };
}
function losGetPath(o, ks) { let v = o; for (const k of ks) v = v == null ? undefined : v[k]; return v; }
function losSetPath(o, ks, v, i = 0) {
  const c = { ...(losIsObj(o) ? o : {}) };
  if (i === ks.length - 1) { if (v === undefined) delete c[ks[i]]; else c[ks[i]] = v; }
  else c[ks[i]] = losSetPath(c[ks[i]], ks, v, i + 1);
  return c;
}
// merged = generic merge result; local/remote = the two inputs
function losResolve(merged, local, remote) {
  const lt = (local && local._ts) || {}, rt = (remote && remote._ts) || {};
  let out = merged;
  const ts = { ...rt };
  new Set([...Object.keys(lt), ...Object.keys(rt)]).forEach((k) => {
    const a = lt[k] || 0, b = rt[k] || 0;
    ts[k] = Math.max(a, b);
    const ks = k.split("|");
    out = losSetPath(out, ks, a >= b ? losGetPath(local, ks) : losGetPath(remote, ks));
  });
  return Object.keys(ts).length ? { ...out, _ts: ts } : out;
}
