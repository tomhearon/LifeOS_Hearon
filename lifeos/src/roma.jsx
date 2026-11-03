// Roma: Roman history — fact of the day, timeline, quizzes (built-in + Claude), map, PhD path.

const LOS_ERAS = [
  ["king", "Regal period", -753, -509], ["early", "Early Republic", -509, -264], ["mid", "Middle Republic", -264, -133],
  ["late", "Late Republic", -133, -27], ["prin", "Principate", -27, 284], ["dom", "Late Empire", 284, 476], ["byz", "Eastern Empire", 476, 1453],
];
// [year, title, detail, placeKey?]  (negative = BCE; traditional dates marked "trad.")
const LOS_EV = [
  [-753, "Founding of Rome (trad.)", "Traditional date for Romulus founding the city on the Palatine.", "roma"],
  [-715, "Numa Pompilius king (trad.)", "Second king; credited with Rome's religious institutions and calendar.", "roma"],
  [-509, "Republic founded (trad.)", "Tarquinius Superbus expelled; two annual consuls replace the king.", "roma"],
  [-494, "First secession of the plebs", "Plebeians withdraw from the city; the tribunes of the plebs are created.", "roma"],
  [-451, "The Twelve Tables", "The decemvirs draft Rome's first written law code (451–450 BCE).", "roma"],
  [-390, "Gauls sack Rome", "Brennus' Gauls defeat Rome at the Allia and sack the city (Varronian date; Polybius gives 387).", "roma"],
  [-367, "Licinian-Sextian laws", "Plebeians become eligible for the consulship.", "roma"],
  [-312, "Via Appia begun", "Censor Appius Claudius Caecus starts the Via Appia and Rome's first aqueduct, the Aqua Appia.", "roma"],
  [-287, "Lex Hortensia", "Resolutions of the plebeian assembly become binding on all citizens.", "roma"],
  [-280, "Pyrrhus invades Italy", "King Pyrrhus of Epirus wins costly victories at Heraclea (280) and Asculum (279).", null],
  [-264, "First Punic War begins", "War with Carthage over Sicily (264–241 BCE); Rome builds its first large fleet.", "carthago"],
  [-241, "Sicily becomes Rome's first province", "Victory at the Aegates Islands ends the First Punic War.", null],
  [-218, "Hannibal crosses the Alps", "Second Punic War begins; Hannibal invades Italy with an army and elephants.", null],
  [-216, "Battle of Cannae", "Hannibal encircles and destroys a much larger Roman army.", "cannae"],
  [-202, "Battle of Zama", "Scipio Africanus defeats Hannibal in Africa, ending the Second Punic War.", "zama"],
  [-197, "Battle of Cynoscephalae", "Flamininus defeats Philip V of Macedon.", null],
  [-168, "Battle of Pydna", "Aemilius Paullus defeats Perseus; the Macedonian monarchy ends.", null],
  [-146, "Carthage and Corinth destroyed", "Rome razes both cities in the same year; Africa and Macedonia become provinces.", "carthago"],
  [-133, "Tiberius Gracchus killed", "The land-reform tribune is killed by senators: the start of the Late Republic's political violence.", "roma"],
  [-123, "Gaius Gracchus tribune", "Wider reforms (123–122 BCE); he dies in 121 BCE.", "roma"],
  [-107, "Marius' first consulship", "Gaius Marius recruits landless volunteers into the legions.", "roma"],
  [-91, "Social War", "Italian allies revolt (91–88 BCE); afterwards most Italians gain Roman citizenship.", null],
  [-88, "Sulla marches on Rome", "First time a Roman general leads his army against the city.", "roma"],
  [-82, "Sulla dictator", "Proscriptions and constitutional reforms; he resigns in 79 BCE.", "roma"],
  [-73, "Revolt of Spartacus", "A gladiator-led slave revolt in Italy (73–71 BCE), crushed by Crassus.", "capua"],
  [-63, "Cicero consul", "Cicero exposes the conspiracy of Catiline.", "roma"],
  [-60, "First Triumvirate", "Informal alliance of Caesar, Pompey and Crassus (c. 60–59 BCE).", "roma"],
  [-58, "Caesar's Gallic War begins", "Caesar campaigns in Gaul 58–50 BCE and writes his Commentarii.", null],
  [-52, "Siege of Alesia", "Vercingetorix surrenders to Caesar.", "alesia"],
  [-49, "Caesar crosses the Rubicon", "Civil war with Pompey and the Senate begins.", null],
  [-48, "Battle of Pharsalus", "Caesar defeats Pompey, who is murdered in Egypt soon after.", "pharsalus"],
  [-44, "Ides of March", "Caesar is assassinated in the Senate meeting in Pompey's theatre complex.", "roma"],
  [-43, "Second Triumvirate", "Octavian, Antony and Lepidus; Cicero is proscribed and killed.", "roma"],
  [-31, "Battle of Actium", "Octavian's fleet under Agrippa defeats Antony and Cleopatra.", "actium"],
  [-27, "Augustus", "Octavian receives the name Augustus; the Principate begins.", "roma"],
  [-13, "Mogontiacum founded (c.)", "A legionary fortress is built at Mainz under Drusus, c. 13 BCE.", "mogontiacum"],
  [9, "Teutoburg Forest", "Arminius destroys three legions under Varus.", "teutoburg"],
  [14, "Death of Augustus", "Tiberius succeeds as emperor.", "roma"],
  [43, "Invasion of Britain", "Claudius' forces begin the conquest of Britain.", "londinium"],
  [64, "Great Fire of Rome", "Much of the city burns under Nero.", "roma"],
  [69, "Year of the Four Emperors", "Galba, Otho, Vitellius and finally Vespasian.", "roma"],
  [70, "Jerusalem taken", "Titus captures Jerusalem and destroys the Temple.", "hierosolyma"],
  [79, "Vesuvius erupts", "Pompeii and Herculaneum are buried; Pliny the Elder dies.", "pompeii"],
  [80, "Colosseum inaugurated", "Titus opens the Flavian Amphitheatre with 100 days of games.", "roma"],
  [117, "Greatest extent of the Empire", "At Trajan's death the Empire reaches its largest size.", null],
  [122, "Hadrian's Wall begun (c.)", "A fortified frontier across northern Britain.", "eboracum"],
  [165, "Antonine Plague (c.)", "An epidemic spreads through the Empire from c. 165.", null],
  [180, "Death of Marcus Aurelius", "Commodus becomes sole emperor.", null],
  [193, "Year of the Five Emperors", "Septimius Severus emerges as emperor.", "roma"],
  [212, "Constitutio Antoniniana", "Caracalla grants citizenship to nearly all free inhabitants.", "roma"],
  [235, "Severus Alexander killed near Mainz", "His murder at Mogontiacum opens the Crisis of the Third Century.", "mogontiacum"],
  [260, "Valerian captured", "The emperor is taken prisoner by the Persian king Shapur I.", null],
  [284, "Diocletian", "Diocletian becomes emperor; reforms of army, provinces and taxation.", null],
  [293, "Tetrarchy", "Rule shared by two Augusti and two Caesars.", null],
  [312, "Milvian Bridge", "Constantine defeats Maxentius outside Rome.", "roma"],
  [313, "Edict of Milan", "Constantine and Licinius agree toleration for Christians.", "mediolanum"],
  [330, "Constantinople dedicated", "Constantine's new capital on the site of Byzantium.", "byzantium"],
  [378, "Battle of Adrianople", "The Goths defeat and kill the emperor Valens.", "adrianople"],
  [380, "Edict of Thessalonica", "Nicene Christianity becomes the state religion.", null],
  [395, "Division of the Empire", "Theodosius I dies; his sons rule East and West.", null],
  [406, "Rhine crossing", "Vandals, Alans and Suebi cross the Rhine (traditionally 31 Dec 406), near Mainz.", "mogontiacum"],
  [410, "Sack of Rome by Alaric", "The Visigoths sack Rome.", "roma"],
  [455, "Vandal sack of Rome", "Gaiseric's Vandals plunder the city.", "roma"],
  [476, "End of the Western Empire", "Odoacer deposes Romulus Augustulus.", "ravenna"],
  [1453, "Fall of Constantinople", "The Ottomans take the city, ending the Eastern Roman Empire.", "byzantium"],
];
// key: [Latin name, modern name, lat, lon, note]
const LOS_PL = {
  roma: ["Roma", "Rome", 41.89, 12.49, "Capital of the Republic and Empire."],
  mogontiacum: ["Mogontiacum", "Mainz", 50.0, 8.27, "Legionary fortress (c. 13 BCE); capital of Germania Superior. The Drususstein and a large Roman theatre survive."],
  aquae: ["Aquae Mattiacorum", "Wiesbaden", 50.08, 8.24, "Spa town famous for its hot springs."],
  colonia: ["Colonia Agrippina", "Cologne", 50.94, 6.96, "Capital of Germania Inferior."],
  treveri: ["Augusta Treverorum", "Trier", 49.75, 6.64, "Imperial residence in the 4th century; Porta Nigra."],
  londinium: ["Londinium", "London", 51.51, -0.12, "Main city of Roman Britain."],
  eboracum: ["Eboracum", "York", 53.96, -1.08, "Legionary base; Constantine was acclaimed here in 306."],
  lutetia: ["Lutetia", "Paris", 48.85, 2.35, "Town of the Parisii."],
  lugdunum: ["Lugdunum", "Lyon", 45.76, 4.84, "Capital of the Three Gauls; birthplace of Claudius."],
  alesia: ["Alesia", "Alise-Sainte-Reine", 47.54, 4.5, "Site of Caesar's siege, 52 BCE."],
  massilia: ["Massilia", "Marseille", 43.3, 5.37, "Greek colony and early Roman ally."],
  tarraco: ["Tarraco", "Tarragona", 41.12, 1.25, "Capital of Hispania Tarraconensis."],
  emerita: ["Emerita Augusta", "Mérida", 38.92, -6.34, "Capital of Lusitania; theatre and bridge survive."],
  mediolanum: ["Mediolanum", "Milan", 45.46, 9.19, "Western imperial residence in the late Empire."],
  ravenna: ["Ravenna", "Ravenna", 44.42, 12.2, "Western capital in the 5th century."],
  aquileia: ["Aquileia", "Aquileia", 45.77, 13.37, "Major port and military base at the head of the Adriatic."],
  capua: ["Capua", "Santa Maria Capua Vetere", 41.08, 14.25, "Gladiatorial school where Spartacus' revolt began."],
  pompeii: ["Pompeii", "Pompeii", 40.75, 14.49, "Buried by Vesuvius, 79 CE."],
  cannae: ["Cannae", "Cannae", 41.3, 16.13, "Hannibal's great victory, 216 BCE."],
  syracusae: ["Syracusae", "Syracuse", 37.07, 15.29, "Greek city taken by Rome in 212 BCE; Archimedes died here."],
  carthago: ["Carthago", "Tunis", 36.85, 10.32, "Rome's great rival; destroyed 146 BCE, refounded as a Roman colony."],
  zama: ["Zama", "near Siliana", 36.3, 9.45, "Scipio's victory over Hannibal, 202 BCE (exact site uncertain)."],
  lepcis: ["Lepcis Magna", "Al-Khums", 32.64, 14.29, "Birthplace of Septimius Severus."],
  alexandria: ["Alexandria", "Alexandria", 31.2, 29.92, "Greatest city of the eastern Mediterranean."],
  hierosolyma: ["Hierosolyma", "Jerusalem", 31.78, 35.23, "Taken by Titus, 70 CE."],
  antiochia: ["Antiochia", "Antakya", 36.2, 36.16, "Capital of Roman Syria."],
  ephesus: ["Ephesus", "Selçuk", 37.94, 27.34, "Capital of the province of Asia."],
  athenae: ["Athenae", "Athens", 37.98, 23.73, "Cultural capital; Romans studied philosophy here."],
  corinthus: ["Corinthus", "Corinth", 37.94, 22.93, "Destroyed 146 BCE, refounded by Caesar."],
  actium: ["Actium", "Preveza", 38.95, 20.75, "Octavian's naval victory, 31 BCE."],
  pharsalus: ["Pharsalus", "Farsala", 39.3, 22.38, "Caesar defeats Pompey, 48 BCE."],
  byzantium: ["Byzantium / Constantinopolis", "Istanbul", 41.01, 28.98, "Constantine's capital from 330."],
  adrianople: ["Hadrianopolis", "Edirne", 41.68, 26.56, "Goths defeat Valens, 378."],
  vindobona: ["Vindobona", "Vienna", 48.21, 16.37, "Danube legionary fortress."],
  teutoburg: ["Saltus Teutoburgiensis", "Kalkriese", 52.41, 8.13, "Varus' legions destroyed, 9 CE."],
};
const LOS_FACTS = [
  "SPQR stands for Senatus Populusque Romanus — \"the Senate and the Roman People\".",
  "Mainz was Mogontiacum: a legionary fortress founded c. 13 BCE that later became the capital of Germania Superior.",
  "Wiesbaden was Aquae Mattiacorum, valued by the Romans for its hot springs.",
  "The Drususstein in Mainz's citadel is a monument to Drusus, Augustus' stepson, who died in 9 BCE.",
  "Mainz's Roman theatre, rediscovered in 1997 beside the Römisches Theater station, was one of the largest north of the Alps.",
  "The Great Jupiter Column of Mainz was set up under Nero; a copy stands near the state parliament.",
  "The emperor Severus Alexander was murdered near Mogontiacum in 235, opening the Crisis of the Third Century.",
  "The Upper Germanic–Raetian Limes is a UNESCO World Heritage Site; the reconstructed Saalburg fort is in the Taunus, north of Wiesbaden.",
  "Consuls were elected in pairs for one year, and Romans named years after them.",
  "The cursus honorum ran quaestor → praetor → consul, with minimum ages for each office.",
  "A dictator held emergency command for at most six months.",
  "The Twelve Tables (451–450 BCE) were Rome's first written law code.",
  "Imperial legions numbered roughly 5,000 men, organised in ten cohorts.",
  "July and August are named after Julius Caesar and Augustus.",
  "The Pantheon's dome (c. 125 CE) is still the largest unreinforced concrete dome in the world.",
  "The Res Gestae Divi Augusti is Augustus' own account of his achievements; the best surviving copy is in Ankara.",
  "Tacitus' Germania (98 CE) is the earliest detailed ethnography of the Germanic peoples.",
  "More than 900 letters by and to Cicero survive — a unique window into the late Republic.",
  "The first recorded gladiatorial combat in Rome was held at a funeral in 264 BCE.",
  "Roman numerals have no zero.",
  "Caracalla's Constitutio Antoniniana (212) made nearly all free people in the Empire citizens.",
  "Hannibal's elephants crossed the Alps in 218 BCE; most died within months.",
  "The Via Appia, begun in 312 BCE, was called the regina viarum — the queen of roads.",
  "Latin dominated the western Empire; Greek remained the common language of the East.",
  "At Cannae (216 BCE) Hannibal's double envelopment became a model studied by soldiers ever since.",
  "Augustus claimed he found Rome a city of brick and left it a city of marble (Suetonius).",
  "Pompeii was rediscovered in the 18th century; excavation began in 1748.",
  "The Colosseum's original name was the Amphitheatrum Flavium.",
  "Roman legionaries were long-service professionals: by Augustus' reforms service ran 20 years plus reserve time.",
  "Constantinople remained the capital of the Eastern Roman Empire until 1453.",
];
const losYear = (y) => (y < 0 ? `${-y} BCE` : `${y} CE`);
const losEra = (y) => (LOS_ERAS.find((e) => y >= e[2] && y < e[3]) || LOS_ERAS[LOS_ERAS.length - 1]);
function losRomaQuiz(seed) {
  let s = seed || 1; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const R = (a) => a[Math.floor(rnd() * a.length)];
  const out = [];
  for (let k = 0; k < 5; k++) {
    const t = Math.floor(rnd() * 3);
    if (t === 0) {
      const e = R(LOS_EV); const opts = new Set([losYear(e[0])]);
      while (opts.size < 4) opts.add(losYear(R(LOS_EV)[0]));
      out.push({ q: `When: ${e[1]}?`, opts: [...opts].sort(() => rnd() - 0.5), a: losYear(e[0]), why: e[2] });
    } else if (t === 1) {
      let a = R(LOS_EV), b = R(LOS_EV); while (b[0] === a[0]) b = R(LOS_EV);
      const first = a[0] < b[0] ? a : b;
      out.push({ q: "Which came first?", opts: [a[1], b[1]], a: first[1], why: `${a[1]}: ${losYear(a[0])} · ${b[1]}: ${losYear(b[0])}` });
    } else {
      const e = R(LOS_EV.filter((x) => x[0] < 1453)); const era = losEra(e[0]);
      out.push({ q: `Which period: ${e[1]} (${losYear(e[0])})?`, opts: LOS_ERAS.slice(0, 6).map((x) => x[1]), a: era[1], why: `${era[1]}: ${losYear(era[2])} – ${losYear(era[3])}.` });
    }
  }
  return out;
}

function LOS_Roma({ data, save, today }) {
  const { useState } = l;
  const ro = data.ro || {};
  const [tab, setTab] = useState("today");
  const setRo = (patch) => save({ ...data, ro: { ...ro, ...patch } });
  const doy = Math.floor(Date.parse(today + "T12:00:00Z") / 864e5);
  const fact = LOS_FACTS[doy % LOS_FACTS.length];
  const tabs = [["today", "Today"], ["time", "Timeline"], ["quiz", "Quiz"], ["map", "Map"], ["phd", "PhD path"]];
  return (
    <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
      <LCard style={{ borderLeft: `3px solid ${p.camel}` }}>
        <LLabel tip="Roman history, built toward a PhD: a daily fact (several tie to Mainz and Wiesbaden), a timeline from the founding to 1453, quick quizzes plus deeper Claude-written ones, an interactive map, and a reading and skills path." style={{ marginBottom: 0 }}>Roma · historia</LLabel>
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {tabs.map(([k, lab]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ border: "none", borderRadius: 14, minHeight: 34, padding: "0 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: tab === k ? "var(--acc)" : p.panel2, color: tab === k ? "var(--accInk)" : p.ink }}>{lab}</button>)}
        </div>
        <div style={{ marginTop: 12 }}>
          {tab === "today" ? (
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ fontFamily: Q, fontSize: 10, color: p.dim, letterSpacing: "0.1em" }}>FACTUM DIEI</div>
              <div style={{ fontFamily: li, fontSize: 18, lineHeight: 1.5 }}>{fact}</div>
              <LOS_RomaQuiz data={data} save={save} today={today} ro={ro} setRo={setRo} daily />
            </div>
          ) : null}
          {tab === "time" ? <LOS_RomaTimeline /> : null}
          {tab === "quiz" ? <LOS_RomaQuiz data={data} save={save} today={today} ro={ro} setRo={setRo} /> : null}
          {tab === "map" ? <LOS_RomaMap /> : null}
          {tab === "phd" ? <LOS_PhdPath ro={ro} setRo={setRo} data={data} today={today} /> : null}
        </div>
      </LCard>
    </div>
  );
}

function LOS_RomaTimeline() {
  const { useState } = l;
  const [era, setEra] = useState("all");
  const [open, setOpen] = useState(null);
  const list = LOS_EV.filter((e) => era === "all" || losEra(e[0])[0] === era);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {[["all", "All"], ...LOS_ERAS.map((e) => [e[0], e[1]])].map(([k, lab]) => <button key={k} aria-pressed={era === k} onClick={() => setEra(k)} style={{ border: "none", borderRadius: 14, minHeight: 30, padding: "0 10px", fontSize: 11, cursor: "pointer", background: era === k ? "var(--acc)" : p.panel2, color: era === k ? "var(--accInk)" : p.ink }}>{lab}</button>)}
      </div>
      <div style={{ display: "grid", gap: 0, borderLeft: `2px solid ${p.ruleSoft}`, marginLeft: 6 }}>
        {list.map((e, i) => {
          const pl = e[3] && LOS_PL[e[3]];
          const isOpen = open === e[1];
          return (
            <button key={e[1]} onClick={() => setOpen(isOpen ? null : e[1])} aria-expanded={isOpen} style={{ display: "block", textAlign: "left", border: "none", background: "transparent", color: p.ink, cursor: "pointer", padding: "8px 0 8px 14px", position: "relative" }}>
              <span style={{ position: "absolute", left: -6, top: 13, width: 10, height: 10, borderRadius: 5, background: e[3] === "mogontiacum" ? p.terra : p.camel }} />
              <span style={{ fontFamily: Q, fontSize: 11, color: p.dim, display: "inline-block", width: 74 }}>{losYear(e[0])}</span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{e[1]}</span>
              {isOpen ? <div style={{ fontSize: 13, lineHeight: 1.5, color: p.dim, marginTop: 4, marginLeft: 74 }}>{e[2]}{pl ? ` · ${pl[0]} (${pl[1]})` : ""}</div> : null}
            </button>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: p.dim }}>Dates before c. 300 BCE are traditional and partly legendary. Orange dots mark Mainz.</div>
    </div>
  );
}

function LOS_RomaQuiz({ data, save, today, ro, setRo, daily }) {
  const { useState } = l;
  const doy = Math.floor(Date.parse(today + "T12:00:00Z") / 864e5);
  const [seed, setSeed] = useState(daily ? doy : Date.now() % 100000);
  const [qs, setQs] = useState(() => losRomaQuiz(daily ? doy : seed).slice(0, daily ? 3 : 5));
  const [pick, setPick] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [topic, setTopic] = useState("Late Republic");
  const stored = daily ? (data.days[today] || {}).quizRo : null;
  const score = qs.filter((q, i) => pick[i] === q.a).length;
  const answered = Object.keys(pick).length === qs.length;
  const choose = (i, o) => {
    if (pick[i] != null) return;
    const np = { ...pick, [i]: o }; setPick(np);
    if (Object.keys(np).length === qs.length) {
      const s = qs.filter((q, k) => np[k] === q.a).length;
      if (daily) { const x = data.days[today] || {}; save({ ...data, days: { ...data.days, [today]: { ...x, quizRo: { s, t: qs.length } } } }); }
      else setRo({ qz: { ...(ro.qz || {}), [today]: { n: ((ro.qz || {})[today] || {}).n + qs.length || qs.length, ok: (((ro.qz || {})[today] || {}).ok || 0) + s } } });
    }
  };
  const fresh = () => { const s = Date.now() % 100000; setSeed(s); setQs(losRomaQuiz(s)); setPick({}); };
  const deep = async () => {
    setBusy(true); setErr(null);
    try {
      const fn = await or("sample"); if (!fn) throw new Error("na");
      const r = await fn([{ role: "user", content: `Write 5 multiple-choice questions on Roman history, topic: ${topic}, for an adult preparing for graduate study (detailed but fair). Use only well-established facts and the standard dates found in mainstream scholarship; avoid contested trivia. Write dates as BCE/CE, never BC/AD. Each question has 4 options and exactly one correct answer. One JSON object per line, nothing else: {"q":"…","opts":["…","…","…","…"],"a":"the correct option text","why":"one or two sentences of explanation, naming the ancient source where relevant"}` }], { cache: !1 });
      const items = ((r && r.text) || "").split("\n").map((x) => { try { return JSON.parse(x.trim().replace(/,$/, "")); } catch (e) { return null; } }).filter((x) => x && x.q && Array.isArray(x.opts) && x.opts.includes(x.a));
      if (items.length < 3) throw new Error("few");
      setQs(items); setPick({});
    } catch (e) { setErr("Claude couldn't write a quiz here — open Life OS inside the Claude app and try again."); }
    setBusy(false);
  };
  if (daily && stored && !Object.keys(pick).length) return <div style={{ fontSize: 13, color: p.sage, fontWeight: 600 }}>✓ Today's quiz: {stored.s}/{stored.t}. More in the Quiz tab.</div>;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {daily ? <div style={{ fontFamily: Q, fontSize: 10, color: p.dim, letterSpacing: "0.1em" }}>DAILY QUIZ · 3 QUESTIONS</div> : (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={fresh} style={fe(false, true)}>New quick quiz</button>
          <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} style={{ height: 36, borderRadius: 10, border: `1px solid ${p.rule}`, background: p.panel, color: p.ink, fontSize: 13, padding: "0 8px" }}>
            {["Regal period and early Republic", "Punic Wars", "Late Republic", "Augustus and the Julio-Claudians", "Flavians and Antonines", "Crisis of the Third Century", "Late Empire and fall of the West", "Roman Germany and the Rhine frontier", "Roman army", "Roman law and government", "Roman religion", "Ancient historians and sources"].map((x) => <option key={x}>{x}</option>)}
          </select>
          <button disabled={busy} onClick={deep} style={fe(true, true)}>{busy ? "Writing…" : "Deep quiz (Claude)"}</button>
        </div>
      )}
      {qs.map((q, i) => (
        <div key={i} style={{ display: "grid", gap: 6 }}>
          <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>{i + 1}. {q.q}</div>
          <div style={{ display: "grid", gap: 4 }}>
            {q.opts.map((o) => {
              const chosen = pick[i] === o, done = pick[i] != null, right = o === q.a;
              return <button key={o} onClick={() => choose(i, o)} disabled={done} style={{ textAlign: "left", minHeight: 40, padding: "6px 10px", borderRadius: 10, fontSize: 13, cursor: done ? "default" : "pointer", border: `1px solid ${done && right ? p.sage : chosen ? p.behind : p.rule}`, background: done && right ? p.sageSoft : chosen ? p.terraSoft : p.panel, color: p.ink }}>{o}</button>;
            })}
          </div>
          {pick[i] != null ? <div style={{ fontSize: 12, color: p.dim, lineHeight: 1.45 }}>{pick[i] === q.a ? "✓ " : "✗ "}{q.why}</div> : null}
        </div>
      ))}
      {answered ? <div style={{ fontSize: 14, fontWeight: 700, color: score === qs.length ? p.sage : p.ink }}>Score {score}/{qs.length}</div> : null}
      {err ? <div style={{ fontSize: 12, color: p.behind }}>{err}</div> : null}
    </div>
  );
}

