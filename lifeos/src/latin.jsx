// Latin studio: vocabulary (FSRS), forms drills, Lingua Latina tracker, AI translation practice.

const LOS_LA_WORDS = [
  ["sum, esse, fuī, futūrus", "to be", "verb"], ["et", "and; also, even", "conj."], ["in (+ abl.; + acc.)", "in, on; into, against", "prep."],
  ["is, ea, id", "he, she, it; this, that", "pron."], ["quī, quae, quod", "who, which, that", "pron."], ["nōn", "not", "adv."],
  ["hic, haec, hoc", "this", "pron."], ["ut", "so that, in order that; as, when", "conj."], ["cum", "with (prep. + abl.); when, since, although (conj.)", "prep./conj."],
  ["ad (+ acc.)", "to, toward; at, near", "prep."], ["dīcō, dīcere, dīxī, dictum", "to say, speak", "verb"], ["ille, illa, illud", "that; he, she, it", "pron."],
  ["faciō, facere, fēcī, factum", "to make, do", "verb"], ["omnis, omne", "all, every", "adj."], ["videō, vidēre, vīdī, vīsum", "to see", "verb"],
  ["possum, posse, potuī", "to be able, can", "verb"], ["magnus, -a, -um", "great, large", "adj."], ["rēs, reī f.", "thing, matter, affair", "noun"],
  ["habeō, habēre, habuī, habitum", "to have, hold", "verb"], ["sed", "but", "conj."], ["ego, meī", "I", "pron."], ["tū, tuī", "you (sg.)", "pron."],
  ["suus, -a, -um", "his/her/its/their own", "adj."], ["ipse, ipsa, ipsum", "-self; the very", "pron."], ["nam", "for, indeed", "conj."],
  ["neque / nec", "and not, nor", "conj."], ["ā, ab (+ abl.)", "from, away from; by", "prep."], ["ē, ex (+ abl.)", "out of, from", "prep."],
  ["dē (+ abl.)", "down from; about, concerning", "prep."], ["per (+ acc.)", "through", "prep."], ["prō (+ abl.)", "for, on behalf of; in front of", "prep."],
  ["sī", "if", "conj."], ["quis, quid", "who? what?", "pron."], ["multus, -a, -um", "much, many", "adj."], ["alius, alia, aliud", "other, another", "adj."],
  ["iam", "now, already", "adv."], ["tum", "then", "adv."], ["enim", "for, indeed", "conj."], ["autem", "however, moreover", "conj."],
  ["etiam", "also, even", "adv."], ["atque / ac", "and, and also", "conj."], ["deus, -ī m.", "god", "noun"], ["homō, hominis m.", "human being, person", "noun"],
  ["vir, virī m.", "man, husband", "noun"], ["fēmina, -ae f.", "woman", "noun"], ["puer, puerī m.", "boy", "noun"], ["puella, -ae f.", "girl", "noun"],
  ["pater, patris m.", "father", "noun"], ["māter, mātris f.", "mother", "noun"], ["fīlius, -ī m.", "son", "noun"], ["fīlia, -ae f.", "daughter", "noun"],
  ["dominus, -ī m.", "master, lord", "noun"], ["servus, -ī m.", "slave", "noun"], ["annus, -ī m.", "year", "noun"], ["diēs, diēī m.", "day", "noun"],
  ["tempus, temporis n.", "time", "noun"], ["locus, -ī m.", "place", "noun"], ["urbs, urbis f.", "city", "noun"], ["cīvitās, cīvitātis f.", "state, citizenship", "noun"],
  ["populus, -ī m.", "people, nation", "noun"], ["rēx, rēgis m.", "king", "noun"], ["bellum, -ī n.", "war", "noun"], ["pāx, pācis f.", "peace", "noun"],
  ["exercitus, -ūs m.", "army", "noun"], ["mīles, mīlitis m.", "soldier", "noun"], ["hostis, hostis m.", "enemy", "noun"], ["arma, -ōrum n. pl.", "arms, weapons", "noun"],
  ["manus, -ūs f.", "hand; band of men", "noun"], ["caput, capitis n.", "head", "noun"], ["corpus, corporis n.", "body", "noun"], ["animus, -ī m.", "mind, spirit, courage", "noun"],
  ["nōmen, nōminis n.", "name", "noun"], ["verbum, -ī n.", "word", "noun"], ["liber, librī m.", "book", "noun"], ["via, -ae f.", "road, way", "noun"],
  ["terra, -ae f.", "land, earth", "noun"], ["aqua, -ae f.", "water", "noun"], ["mare, maris n.", "sea", "noun"], ["nāvis, nāvis f.", "ship", "noun"],
  ["domus, -ūs f.", "house, home", "noun"], ["vīta, -ae f.", "life", "noun"], ["mors, mortis f.", "death", "noun"], ["amor, amōris m.", "love", "noun"],
  ["lēx, lēgis f.", "law", "noun"], ["senātus, -ūs m.", "senate", "noun"], ["cōnsul, cōnsulis m.", "consul", "noun"], ["imperium, -ī n.", "command, power, empire", "noun"],
  ["imperātor, imperātōris m.", "commander, emperor", "noun"], ["virtūs, virtūtis f.", "courage, excellence", "noun"], ["fortūna, -ae f.", "fortune, luck", "noun"], ["glōria, -ae f.", "glory", "noun"],
  ["bonus, -a, -um", "good", "adj."], ["malus, -a, -um", "bad, evil", "adj."], ["parvus, -a, -um", "small", "adj."], ["novus, -a, -um", "new", "adj."],
  ["longus, -a, -um", "long", "adj."], ["altus, -a, -um", "high, deep", "adj."], ["fortis, forte", "brave, strong", "adj."], ["nōtus, -a, -um", "known, famous", "adj."],
  ["prīmus, -a, -um", "first", "adj."], ["ūnus, -a, -um", "one", "num."], ["duo, duae, duo", "two", "num."], ["trēs, tria", "three", "num."],
  ["centum", "a hundred", "num."], ["mīlle", "a thousand", "num."], ["amō, amāre, amāvī, amātum", "to love", "verb"], ["dō, dare, dedī, datum", "to give", "verb"],
  ["stō, stāre, stetī, statum", "to stand", "verb"], ["veniō, venīre, vēnī, ventum", "to come", "verb"], ["eō, īre, iī/īvī, itum", "to go", "verb"],
  ["ferō, ferre, tulī, lātum", "to carry, bear", "verb"], ["capiō, capere, cēpī, captum", "to take, seize", "verb"], ["agō, agere, ēgī, āctum", "to do, drive, lead", "verb"],
  ["dūcō, dūcere, dūxī, ductum", "to lead", "verb"], ["gerō, gerere, gessī, gestum", "to carry on, wage (war)", "verb"], ["pōnō, pōnere, posuī, positum", "to put, place", "verb"],
  ["mittō, mittere, mīsī, missum", "to send", "verb"], ["regō, regere, rēxī, rēctum", "to rule", "verb"], ["vincō, vincere, vīcī, victum", "to conquer", "verb"],
  ["legō, legere, lēgī, lēctum", "to read; to choose", "verb"], ["scrībō, scrībere, scrīpsī, scrīptum", "to write", "verb"], ["audiō, audīre, audīvī, audītum", "to hear", "verb"],
  ["sciō, scīre, scīvī, scītum", "to know", "verb"], ["volō, velle, voluī", "to want, wish", "verb"], ["nōlō, nōlle, nōluī", "to be unwilling, not want", "verb"],
  ["teneō, tenēre, tenuī, tentum", "to hold", "verb"], ["moneō, monēre, monuī, monitum", "to warn, advise", "verb"], ["timeō, timēre, timuī", "to fear", "verb"],
  ["putō, putāre, putāvī, putātum", "to think, suppose", "verb"], ["vocō, vocāre, vocāvī, vocātum", "to call", "verb"], ["pugnō, pugnāre, pugnāvī, pugnātum", "to fight", "verb"],
  ["quaerō, quaerere, quaesīvī, quaesītum", "to seek, ask", "verb"], ["relinquō, relinquere, relīquī, relictum", "to leave behind", "verb"], ["cadō, cadere, cecidī, cāsum", "to fall", "verb"],
  ["vīvō, vīvere, vīxī, vīctum", "to live", "verb"], ["discō, discere, didicī", "to learn", "verb"], ["doceō, docēre, docuī, doctum", "to teach", "verb"],
  ["hodiē", "today", "adv."], ["semper", "always", "adv."], ["numquam", "never", "adv."], ["saepe", "often", "adv."], ["nunc", "now", "adv."],
  ["ubi", "where; when", "adv./conj."], ["quod", "because", "conj."], ["quia", "because", "conj."], ["itaque", "and so, therefore", "adv."],
  ["tamen", "nevertheless, still", "adv."], ["post (+ acc.)", "after, behind", "prep."], ["ante (+ acc.)", "before, in front of", "prep."],
  ["inter (+ acc.)", "between, among", "prep."], ["contrā (+ acc.)", "against", "prep."], ["sine (+ abl.)", "without", "prep."],
  ["sub (+ abl.; + acc.)", "under", "prep."], ["apud (+ acc.)", "at the house of; among", "prep."], ["trāns (+ acc.)", "across", "prep."], ["propter (+ acc.)", "because of", "prep."],
];
const losLaKey = (w) => "la" + w[0].split(/[ ,(/]/)[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const losJSON = (t) => { const s = String(t || "").replace(/```json|```/g, ""); const i = s.indexOf("{"), j = s.lastIndexOf("}"); try { return i >= 0 && j > i ? JSON.parse(s.slice(i, j + 1)) : null; } catch (e) { return null; } };
const losPlain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// ---- forms
const LOS_CASES = ["nominative singular", "genitive singular", "dative singular", "accusative singular", "ablative singular", "nominative plural", "genitive plural", "dative plural", "accusative plural", "ablative plural"];
const LOS_ENDS = {
  1: ["a", "ae", "ae", "am", "ā", "ae", "ārum", "īs", "ās", "īs"],
  2: ["us", "ī", "ō", "um", "ō", "ī", "ōrum", "īs", "ōs", "īs"],
  "2n": ["um", "ī", "ō", "um", "ō", "a", "ōrum", "īs", "a", "īs"],
  3: [null, "is", "ī", "em", "e", "ēs", "um", "ibus", "ēs", "ibus"],
  "3n": [null, "is", "ī", null, "e", "a", "um", "ibus", "a", "ibus"],
  4: ["us", "ūs", "uī", "um", "ū", "ūs", "uum", "ibus", "ūs", "ibus"],
  5: ["ēs", "ēī", "ēī", "em", "ē", "ēs", "ērum", "ēbus", "ēs", "ēbus"],
  "5r": ["ēs", "eī", "eī", "em", "ē", "ēs", "ērum", "ēbus", "ēs", "ēbus"],
};
const LOS_NOUNS = [
  ["puella", "puell", 1, "girl"], ["via", "vi", 1, "road"], ["terra", "terr", 1, "land"],
  ["dominus", "domin", 2, "master"], ["servus", "serv", 2, "slave"], ["amīcus", "amīc", 2, "friend"],
  ["bellum", "bell", "2n", "war"], ["verbum", "verb", "2n", "word"],
  ["rēx", "rēg", 3, "king"], ["mīles", "mīlit", 3, "soldier"], ["cōnsul", "cōnsul", 3, "consul"], ["lēx", "lēg", 3, "law"],
  ["corpus", "corpor", "3n", "body"], ["nōmen", "nōmin", "3n", "name"], ["tempus", "tempor", "3n", "time"],
  ["manus", "man", 4, "hand"], ["exercitus", "exercit", 4, "army"], ["diēs", "di", 5, "day"], ["rēs", "r", "5r", "thing"],
];
const LOS_DECL_NAME = { 1: "1st", 2: "2nd", "2n": "2nd (neuter)", 3: "3rd", "3n": "3rd (neuter)", 4: "4th", 5: "5th", "5r": "5th" };
function losNounForms(n) { const e = LOS_ENDS[n[2]]; return e.map((x, i) => (x == null ? n[0] : n[1] + x)); }
const LOS_PERS = ["1st sg. (I)", "2nd sg. (you)", "3rd sg. (he/she/it)", "1st pl. (we)", "2nd pl. (you all)", "3rd pl. (they)"];
const LOS_PERF = ["ī", "istī", "it", "imus", "istis", "ērunt"];
function losVerbForms(v) {
  const [, s, c, pf] = v;
  const tv = { 1: "ā", 2: "ē", 3: "ē", "3io": "iē", 4: "iē" }[c];
  const pres = { 1: ["ō", "ās", "at", "āmus", "ātis", "ant"], 2: ["eō", "ēs", "et", "ēmus", "ētis", "ent"], 3: ["ō", "is", "it", "imus", "itis", "unt"], "3io": ["iō", "is", "it", "imus", "itis", "iunt"], 4: ["iō", "īs", "it", "īmus", "ītis", "iunt"] }[c];
  const impf = ["bam", "bās", "bat", "bāmus", "bātis", "bant"].map((x) => tv + x);
  const fut = c === 1 || c === 2 ? ["bō", "bis", "bit", "bimus", "bitis", "bunt"].map((x) => (c === 1 ? "ā" : "ē") + x) : (c === 3 ? ["am", "ēs", "et", "ēmus", "ētis", "ent"] : ["iam", "iēs", "iet", "iēmus", "iētis", "ient"]);
  return { present: pres.map((x) => s + x), imperfect: impf.map((x) => s + x), future: fut.map((x) => s + x), perfect: LOS_PERF.map((x) => pf + x) };
}
const LOS_VERBS = [
  ["amō", "am", 1, "amāv", "love"], ["vocō", "voc", 1, "vocāv", "call"], ["laudō", "laud", 1, "laudāv", "praise"],
  ["moneō", "mon", 2, "monu", "warn"], ["habeō", "hab", 2, "habu", "have"], ["videō", "vid", 2, "vīd", "see"],
  ["regō", "reg", 3, "rēx", "rule"], ["dūcō", "dūc", 3, "dūx", "lead"], ["mittō", "mitt", 3, "mīs", "send"],
  ["capiō", "cap", "3io", "cēp", "take"], ["faciō", "fac", "3io", "fēc", "make, do"],
  ["audiō", "aud", 4, "audīv", "hear"], ["veniō", "ven", 4, "vēn", "come"],
];
const LOS_SUM = { present: ["sum", "es", "est", "sumus", "estis", "sunt"], imperfect: ["eram", "erās", "erat", "erāmus", "erātis", "erant"], future: ["erō", "eris", "erit", "erimus", "eritis", "erunt"], perfect: ["fuī", "fuistī", "fuit", "fuimus", "fuistis", "fuērunt"] };
function losMakeDrill(kind) {
  const R = (a) => a[Math.floor(Math.random() * a.length)];
  if (kind === "noun" || (kind === "mix" && Math.random() < 0.5)) {
    const n = R(LOS_NOUNS), f = losNounForms(n), i = Math.floor(Math.random() * 10);
    return { cat: "noun-" + n[2], q: `${n[0]} (${n[3]}, ${LOS_DECL_NAME[n[2]]} decl.) → ${LOS_CASES[i]}`, a: f[i], table: { title: `${n[0]} — ${LOS_DECL_NAME[n[2]]} declension`, rows: LOS_CASES.map((c, k) => [c, f[k]]) } };
  }
  const tenses = ["present", "imperfect", "future", "perfect"];
  const isSum = Math.random() < 0.12;
  const v = isSum ? null : R(LOS_VERBS), forms = isSum ? LOS_SUM : losVerbForms(v);
  const tn = R(tenses), pi = Math.floor(Math.random() * 6);
  const nm = isSum ? "sum (be)" : `${v[0]} (${v[4]})`;
  return { cat: "verb-" + tn, q: `${nm} → ${tn} active, ${LOS_PERS[pi]}`, a: forms[tn][pi], table: { title: `${isSum ? "sum" : v[0]} — ${tn}`, rows: forms[tn].map((x, k) => [LOS_PERS[k], x]) } };
}

const LOS_LL = ["Imperium Rōmānum", "Familia Rōmāna", "Puer improbus", "Dominus et servī", "Vīlla et hortus", "Via Latīna", "Puella et rosa", "Taberna Rōmāna", "Pāstor et ovēs", "Bēstiae et hominēs", "Corpus hūmānum", "Mīles Rōmānus", "Annus et mēnsēs", "Novus diēs", "Magister et discipulī", "Tempestās", "Numerī difficilēs", "Litterae Latīnae", "Marītus et uxor", "Parentēs", "Pugna discipulōrum", "Cavē canem", "Epistula magistrī", "Puer aegrōtus", "Thēseus et Mīnōtaurus", "Daedalus et Īcarus", "Rēs rūsticae", "Perīcula maris", "Nāvigāre necesse est", "Convīvium", "Inter pōcula", "Classis Rōmāna", "Exercitus Rōmānus", "Dē arte poēticā", "Ars grammatica"];
const LOS_ROMAN = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; m.forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } }); return s; };

function LOS_Latin({ data, save, today }) {
  const { useState } = l;
  const la = data.la || {};
  const [tab, setTab] = useState("vocab");
  const setLa = (patch) => save({ ...data, la: { ...la, ...patch } });
  const tabs = [["vocab", "Vocabulary"], ["forms", "Forms"], ["read", "Lingua Latina"], ["trans", "Translate"]];
  const llDone = Object.values(la.ll || {}).filter((x) => x && x.r).length;
  return (
    <LCard style={{ borderLeft: `3px solid ${p.terra}` }}>
      <LLabel tip="Your Latin training ground for reading Roman sources: core vocabulary on spaced repetition, declension and conjugation drills that check themselves, a chapter tracker for Ørberg's Lingua Latina (Familia Romana), and Claude-graded translation practice pitched at the chapter you have reached." style={{ marginBottom: 0 }}>Latin studio · {llDone ? `chapter ${LOS_ROMAN(Math.min(35, llDone + 1))} next` : "start at chapter I"}</LLabel>
      <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
        {tabs.map(([k, lab]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ border: "none", borderRadius: 14, minHeight: 34, padding: "0 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: tab === k ? "var(--acc)" : p.panel2, color: tab === k ? "var(--accInk)" : p.ink }}>{lab}</button>)}
      </div>
      <div style={{ marginTop: 12 }}>
        {tab === "vocab" ? <LOS_LaVocab la={la} setLa={setLa} today={today} /> : null}
        {tab === "forms" ? <LOS_LaForms la={la} setLa={setLa} today={today} /> : null}
        {tab === "read" ? <LOS_LaReading la={la} setLa={setLa} today={today} /> : null}
        {tab === "trans" ? <LOS_LaTranslate la={la} setLa={setLa} today={today} llDone={llDone} /> : null}
      </div>
    </LCard>
  );
}

function LOS_LaVocab({ la, setLa, today }) {
  const { useState } = l;
  const v = la.v || {}; const st = v.st || {}; const log = v.log || {};
  const NEW = 8, CAP = 40;
  const due = LOS_LA_WORDS.filter((w) => st[losLaKey(w)] && st[losLaKey(w)].due <= today);
  const lg = log[today] || { n: 0, nw: 0 };
  const fresh = LOS_LA_WORDS.filter((w) => !st[losLaKey(w)]).slice(0, Math.max(0, NEW - (lg.nw || 0)));
  const queue0 = [...due.sort((a, b) => (st[losLaKey(a)].due < st[losLaKey(b)].due ? -1 : 1)).slice(0, Math.max(0, CAP - ((lg.n || 0) - (lg.nw || 0)))), ...fresh];
  const [q, setQ] = useState(null);
  const [show, setShow] = useState(false);
  const known = Object.values(st).filter((x) => x.s >= 21).length;
  const grade = (g) => {
    const w = q[0], k = losLaKey(w), isNew = !st[k];
    const ns = g === 5 ? { s: 365, d: 1, reps: 5, lapses: 0, last: today, due: Ce(today, 365) } : tJ(st[k], g, today);
    const nl = { ...lg, n: (lg.n || 0) + 1, nw: (lg.nw || 0) + (isNew ? 1 : 0) };
    setLa({ v: { st: { ...st, [k]: ns }, log: { ...log, [today]: nl } } });
    const rest = q.slice(1);
    setQ(g === 1 ? [...rest, w] : rest); setShow(false);
  };
  if (q && q.length) {
    const w = q[0];
    return (
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ fontFamily: Q, fontSize: 10, color: p.dim }}>{q.length} LEFT{!st[losLaKey(w)] ? " · NEW" : ""} · {w[2].toUpperCase()}</div>
        <button onClick={() => setShow(true)} style={{ minHeight: 110, borderRadius: 14, border: "none", background: p.panel2, color: p.ink, cursor: "pointer", padding: 16 }}>
          <div style={{ fontFamily: li, fontSize: 22, fontWeight: 600 }}>{w[0]}</div>
          {show ? <div style={{ fontSize: 16, marginTop: 10, color: p.sage, fontWeight: 600 }}>{w[1]}</div> : <div style={{ fontFamily: Q, fontSize: 10, color: p.dimmer, marginTop: 10 }}>TAP TO REVEAL</div>}
        </button>
        {show ? (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"], [5, "Known ✓"]].map(([g, lab]) => <button key={g} onClick={() => grade(g)} style={{ flex: 1, minWidth: 64, minHeight: 46, borderRadius: 12, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: g === 3 ? p.sage : g === 1 ? p.terraSoft : p.panel2, color: g === 3 ? p.ground : p.ink }}>{lab}</button>)}
          </div>
        ) : null}
        <button onClick={() => setQ(null)} style={fe(false, true)}>End session</button>
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, textAlign: "center" }}>
        {[[queue0.length, "due today"], [known, "words known"], [LOS_LA_WORDS.length, "core words"]].map(([n, t]) => <div key={t} style={{ background: p.panel2, borderRadius: 12, padding: "10px 6px" }}><div style={{ fontFamily: Q, fontSize: 18, fontWeight: 700 }}>{n}</div><div style={{ fontSize: 11, color: p.dim }}>{t}</div></div>)}
      </div>
      {queue0.length ? <button onClick={() => { setQ(queue0); setShow(false); }} style={fe(true)}>Start · {queue0.length} card{queue0.length === 1 ? "" : "s"}</button> : <div style={{ fontSize: 13, color: p.sage, fontWeight: 600 }}>✓ Latin vocabulary done for today</div>}
      <div style={{ fontSize: 11, color: p.dim }}>{LOS_LA_WORDS.length} of the most frequent words in classical Latin prose, with principal parts. 8 new a day; "Known ✓" retires a word for a year.</div>
    </div>
  );
}

function LOS_LaForms({ la, setLa, today }) {
  const { useState } = l;
  const [kind, setKind] = useState("mix");
  const [d, setD] = useState(() => losMakeDrill("mix"));
  const [ans, setAns] = useState("");
  const [res, setRes] = useState(null);
  const [tbl, setTbl] = useState(false);
  const dr = la.dr || {};
  const check = () => {
    if (!ans.trim()) return;
    const ok = losPlain(ans) === losPlain(d.a);
    setRes(ok);
    const by = { ...(dr.by || {}) }; const c = by[d.cat] || [0, 0]; by[d.cat] = [c[0] + 1, c[1] + (ok ? 1 : 0)];
    const day = { ...((dr.days || {})[today] || { n: 0, ok: 0 }) }; day.n++; if (ok) day.ok++;
    setLa({ dr: { ...dr, by, days: { ...(dr.days || {}), [today]: day } } });
  };
  const next = (k) => { setD(losMakeDrill(k || kind)); setAns(""); setRes(null); setTbl(false); };
  const td = (dr.days || {})[today] || { n: 0, ok: 0 };
  const weak = Object.entries(dr.by || {}).filter(([, v]) => v[0] >= 4).map(([k, v]) => [k, v[1] / v[0]]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {[["mix", "Mixed"], ["noun", "Nouns"], ["verb", "Verbs"]].map(([k, lab]) => <button key={k} aria-pressed={kind === k} onClick={() => { setKind(k); next(k); }} style={{ border: "none", borderRadius: 14, minHeight: 32, padding: "0 10px", fontSize: 12, cursor: "pointer", background: kind === k ? "var(--acc)" : p.panel2, color: kind === k ? "var(--accInk)" : p.ink }}>{lab}</button>)}
        <span style={{ fontFamily: Q, fontSize: 11, color: p.dim, marginLeft: "auto" }}>TODAY {td.ok}/{td.n}</span>
      </div>
      <div style={{ fontSize: 15, lineHeight: 1.5, fontWeight: 600 }}>{d.q}</div>
      <input aria-label="Your answer" value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") res == null ? check() : next(); }} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="type the form (macrons optional)" style={{ height: 46, borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontSize: 17, padding: "0 12px", fontFamily: li }} />
      {res == null ? <button onClick={check} style={fe(true)}>Check</button> : (
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: res ? p.sage : p.behind }}>{res ? "✓ Correct" : "✗ Not quite"} — <span style={{ fontFamily: li }}>{d.a}</span></div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => next()} style={fe(true, true)}>Next</button>
            <button onClick={() => setTbl(!tbl)} style={fe(false, true)}>{tbl ? "Hide" : "Show"} full table</button>
          </div>
          {tbl ? (
            <div style={{ background: p.panel2, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>{d.table.title}</div>
              {d.table.rows.map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "3px 0", borderBottom: `1px solid ${p.ruleSoft}` }}><span style={{ color: p.dim }}>{k}</span><span style={{ fontFamily: li, fontWeight: v === d.a ? 700 : 400 }}>{v}</span></div>)}
            </div>
          ) : null}
        </div>
      )}
      {weak.length ? <div style={{ fontSize: 11, color: p.dim }}>Weakest so far: {weak.map(([k, r]) => `${k.replace("noun-", "").replace("verb-", "")} ${Math.round(r * 100)}%`).join(" · ")}</div> : null}
    </div>
  );
}

function LOS_LaReading({ la, setLa, today }) {
  const ll = la.ll || {};
  const set = (i, k) => { const c = ll[i] || {}; setLa({ ll: { ...ll, [i]: { ...c, [k]: !c[k], at: today } } }); };
  const done = LOS_LL.filter((_, i) => (ll[i + 1] || {}).r).length;
  const nextI = LOS_LL.findIndex((_, i) => !(ll[i + 1] || {}).r);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <LOS_LaBook la={la} setLa={setLa} today={today} />
      <div style={{ fontSize: 13, lineHeight: 1.5 }}>Ørberg, <em>Lingua Latina per se illustrata: Familia Romana</em> — {done} of 35 chapters read. A steady pace is one chapter a week.</div>
      <details style={{ background: p.panel2, borderRadius: 10, padding: "8px 12px", fontSize: 13, lineHeight: 1.55 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>How this works · do I need the book?</summary>
        <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
          <div><strong>You need the book</strong> — upload your PDF above to read it here, or use a printed copy and tick chapters below. To buy it, get <em>Familia Romana</em> (Hans Ørberg, Hackett/Focus, ISBN 978-1-58510-420-8, roughly €35–45). The Domus Latina edition is the same text.</div>
          <div><strong>The method.</strong> The whole book is in Latin, with no English. You work out meaning from the pictures, marginal notes and context, and grammar builds up a little each chapter.</div>
          <div><strong>Read.</strong> Read the chapter (each has two or three short <em>lectiones</em>) once for the story, then again aloud. Tick <em>Read</em> when you can follow it without guessing.</div>
          <div><strong>Pensa.</strong> The three exercises at the end of each chapter: <em>Pensum A</em> fills in endings, <em>B</em> fills in new words, <em>C</em> asks you to answer questions in Latin. Write the answers out by hand, then tick <em>Pensa</em>.</div>
          <div><strong>Helpful extras, all optional:</strong> <em>Exercitia Latina I</em> (more drills), <em>Colloquia Personarum</em> (dialogues per chapter), and free audio readings of the chapters by Luke Ranieri on YouTube.</div>
          <div><strong>How the app uses this.</strong> The chapters you've read set the level of the Translate sentences, and the PhD path ticks off Familia Romana when all 35 are read.</div>
        </div>
      </details>
      <div style={{ height: 8, borderRadius: 4, background: p.panel3, overflow: "hidden" }}><div style={{ width: `${(done / 35) * 100}%`, height: "100%", background: p.terra }} /></div>
      <div style={{ display: "grid", gap: 4, maxHeight: 360, overflowY: "auto" }}>
        {LOS_LL.map((t, i) => {
          const c = ll[i + 1] || {};
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, borderBottom: `1px solid ${p.ruleSoft}`, background: i === nextI ? p.camelSoft : "transparent", borderRadius: 6, padding: "0 6px" }}>
              <span style={{ fontFamily: Q, fontSize: 11, width: 44, color: p.dim }}>{LOS_ROMAN(i + 1)}</span>
              <span style={{ flex: 1, fontFamily: li, fontSize: 14 }}>{t}</span>
              <button aria-pressed={!!c.r} onClick={() => set(i + 1, "r")} style={{ ...fe(!!c.r, true), minHeight: 30, padding: "0 8px", fontSize: 11 }}>{c.r ? "✓ Read" : "Read"}</button>
              <button aria-pressed={!!c.p} onClick={() => set(i + 1, "p")} style={{ ...fe(!!c.p, true), minHeight: 30, padding: "0 8px", fontSize: 11 }}>{c.p ? "✓ Pensa" : "Pensa"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LOS_LaTranslate({ la, setLa, today, llDone }) {
  const { useState } = l;
  const [item, setItem] = useState(null);
  const [ans, setAns] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState(null);
  const tr = la.tr || {};
  const lvl = Math.max(1, Math.min(35, llDone || 1));
  const gen = async () => {
    setBusy(true); setErr(null); setRes(null); setAns("");
    try {
      const fn = await or("sample"); if (!fn) throw new Error("na");
      const recent = (tr.recent || []).slice(-12).join(" | ");
      const r = await fn([{ role: "user", content: `You are a careful Latin teacher. The learner has read Ørberg's Lingua Latina per se illustrata (Familia Romana) up to chapter ${lvl} of 35 and aims at reading Roman historians. Write ONE classical Latin sentence (6-14 words) using only grammar and vocabulary a student would know by chapter ${lvl}; prefer themes from Roman history, the army, the family, the city and travel. It must be correct classical Latin with macrons. ${recent ? `Do not repeat these: ${recent}.` : ""} Reply with ONLY JSON: {"la":"…","en":"a natural English translation","notes":["two short grammar notes a learner needs for this sentence"]}` }], { cache: !1, modelTier: "quick" });
      const o = losJSON(r && r.text); if (!o || !o.la || !o.en) throw new Error("empty");
      setItem(o);
      setLa({ tr: { ...tr, recent: [...(tr.recent || []), o.la].slice(-30) } });
    } catch (e) { setErr("Claude couldn't make a sentence here. Open Life OS inside the Claude app and try again."); }
    setBusy(false);
  };
  const grade = async () => {
    if (!ans.trim()) return;
    setBusy(true);
    try {
      const fn = await or("sample"); if (!fn) throw new Error("na");
      const r = await fn([{ role: "user", content: `Grade a Latin learner's English translation. Latin: "${item.la}". Model translation: "${item.en}". Learner wrote: "${ans}". Accept any accurate English with the same meaning; judge comprehension of the Latin (cases, tenses, who does what), not English style. Reply ONLY JSON: {"ok": true|false, "score": 0-10, "note": "one or two short sentences naming what was misread and why (case/tense/word), or a brief confirmation"}` }], { cache: !1, modelTier: "quick" });
      const o = losJSON(r && r.text) || { ok: false, note: "Couldn't grade that one." };
      setRes(o);
      const day = { ...((tr.days || {})[today] || { n: 0, pts: 0 }) }; day.n++; day.pts += Number(o.score) || (o.ok ? 10 : 0);
      setLa({ tr: { ...tr, recent: tr.recent || [], days: { ...(tr.days || {}), [today]: day } } });
    } catch (e) { setRes({ ok: false, note: "Couldn't reach Claude to grade it." }); }
    setBusy(false);
  };
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ fontSize: 12, color: p.dim }}>Sentences are pitched at chapter {LOS_ROMAN(lvl)} (tick chapters in the Lingua Latina tab to raise the level).</div>
      {item ? (
        <>
          <div style={{ fontFamily: li, fontSize: 19, lineHeight: 1.45, fontWeight: 600 }}>{item.la}</div>
          <textarea aria-label="Your translation" rows={2} value={ans} onChange={(e) => setAns(e.target.value)} placeholder="Your English translation" style={{ borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontSize: 15, padding: 10, fontFamily: "inherit" }} />
          {res ? (
            <div style={{ display: "grid", gap: 6, background: p.panel2, borderRadius: 10, padding: 10 }}>
              <div style={{ fontWeight: 700, color: res.ok ? p.sage : p.behind }}>{res.ok ? "✓ " : "✗ "}{res.score != null ? `${res.score}/10` : ""}</div>
              <div style={{ fontSize: 13, lineHeight: 1.5 }}>{res.note}</div>
              <div style={{ fontSize: 13 }}><strong>Model:</strong> {item.en}</div>
              {(item.notes || []).map((n, i) => <div key={i} style={{ fontSize: 12, color: p.dim }}>• {n}</div>)}
            </div>
          ) : null}
          <div style={{ display: "flex", gap: 6 }}>
            {!res ? <button disabled={busy} onClick={grade} style={fe(true)}>{busy ? "Checking…" : "Check"}</button> : null}
            <button disabled={busy} onClick={gen} style={fe(!!res)}>{busy && res ? "…" : "Next sentence"}</button>
          </div>
        </>
      ) : <button disabled={busy} onClick={gen} style={fe(true)}>{busy ? "Writing a sentence…" : "Start translating"}</button>}
      {err ? <div style={{ fontSize: 12, color: p.behind }}>{err}</div> : null}
    </div>
  );
}
