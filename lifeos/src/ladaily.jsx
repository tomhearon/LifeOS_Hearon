// Daily Latin: read first, then answer. Rotates four formats; Claude writes each day's piece at the learner's level,
// cached in data.la.daily so every device sees the same piece; recent titles are excluded to avoid repeats.
const LOS_LD_KINDS = [
  { k: "latin", n: "Lectio", d: "A short Latin passage at your level, with translation" },
  { k: "history", n: "Historia", d: "A short history lesson" },
  { k: "source", n: "Fons", d: "A simplified passage from a Roman author" },
  { k: "inscription", n: "Titulus", d: "A real Roman inscription, expanded and explained" },
];
const LOS_LD_TOPICS = [
  "the founding legends of Rome and why Romans told them", "the Struggle of the Orders", "the Twelve Tables", "the Roman census and the tribes", "the cursus honorum",
  "the Roman Senate in the middle Republic", "the consuls and their powers", "the Roman legion of the Republic (Polybius)", "the Samnite Wars", "Pyrrhus and his costly victories",
  "the First Punic War and Rome's first fleet", "Hannibal crossing the Alps", "the battle of Cannae", "Scipio Africanus and Zama", "Cato the Elder and 'Carthago delenda est'",
  "the destruction of Carthage and Corinth in 146 BCE", "the Gracchi brothers", "Marius and his army reforms", "Sulla's march on Rome", "Spartacus",
  "Cicero and the Catilinarian conspiracy", "Caesar in Gaul", "the siege of Alesia", "crossing the Rubicon", "the Ides of March",
  "Octavian and Antony", "Actium", "Augustus and the Res Gestae", "Drusus, Mainz and the campaigns into Germania", "the Varian disaster in the Teutoburg Forest",
  "the Rhine frontier and the legions at Mogontiacum", "the Limes in the Taunus and the Saalburg", "Aquae Mattiacorum and Roman spas", "Tiberius", "Claudius and the conquest of Britain",
  "Nero and the Great Fire of 64 CE", "the Year of the Four Emperors", "Vespasian and the Colosseum", "the eruption of Vesuvius and Pliny's letters", "Domitian and the Chatti war",
  "Trajan's Dacian wars and his column", "Hadrian's travels and his Wall", "the Antonine Plague", "Marcus Aurelius on the Danube", "the Severan emperors",
  "the Crisis of the Third Century", "Aurelian and his walls", "Diocletian and the Tetrarchy", "Constantine and the Milvian Bridge", "Trier as an imperial capital",
  "Julian the Apostate", "Adrianople, 378 CE", "Theodosius and the division of the Empire", "the Rhine crossing of 406", "Alaric and the sack of 410",
  "Romulus Augustulus and 476", "Roman roads and the milestones", "Roman water: aqueducts and baths", "the Roman family and the paterfamilias", "slavery and freedmen in Rome",
  "Roman religion: household gods and state cults", "Mithras and the soldiers' cults on the Rhine", "Roman coins as historical sources", "Roman names: praenomen, nomen, cognomen", "the Roman calendar, Kalends, Nones and Ides",
];
const LOS_LD_THEMES = ["a day in a Roman household", "a soldier writing home from the Rhine", "a merchant arriving in Ostia", "a market day in the forum", "children at school with a grammaticus",
  "a journey on the Via Appia", "a storm at sea", "a visit to the baths", "a dinner party", "a farmer and his fields", "a legion building a camp", "a letter between friends", "a doctor and a sick slave",
  "a trial in the basilica", "games in the amphitheatre", "a festival day", "building a bridge over the Rhine", "a traveler at an inn", "a wedding", "a shipwreck and rescue"];

function losLdPrompt(kind, lvl, recent, topic, theme) {
  const avoid = recent.length ? `\nDo NOT repeat or closely resemble these recent pieces: ${recent.map((t) => `"${t}"`).join("; ")}. Also avoid quizzing generic points like the genitive plural -ōrum or the meaning of "imperator" unless they are central to this text.` : "";
  const common = `The reader is an adult English speaker (fluent Italian, learning German) working through Ørberg's Familia Romana (about chapter ${lvl} of 35) and aiming at a history PhD. Write dates as BCE/CE. Use only well-established facts and mainstream dates.
Then write exactly 3 multiple-choice questions that can only be answered by reading the text closely (who did what, why, what a specific sentence or word in the text means, what the text implies). At most one question may be about a grammatical form, and only one that actually appears in this text. Each question has 4 plausible options and one correct answer.
Reply with ONLY JSON: {"title":"short title","la":string|null,"en":string,"notes":[string],"qs":[{"q":string,"opts":[string,string,string,string],"a":"exact text of the correct option","why":"one sentence"}]}${avoid}`;
  if (kind === "latin") return `Write an ORIGINAL Latin reading passage of 70–110 words about ${theme}, using only grammar and vocabulary a learner knows by Familia Romana chapter ${lvl} (simple, classical, with macrons). "la" is the Latin; "en" is a faithful, natural English translation; "notes" gives 3–5 short glosses for words they may not know ("word = meaning").\n${common}`;
  if (kind === "history") return `Write a vivid, accurate history lesson of 170–230 words on: ${topic}. Plain English, concrete details (names, places, dates, numbers), and one sentence on how historians know this (the main ancient source or evidence). "la" is null unless you include one short famous Latin phrase from the period, in which case put it in "la" with its translation at the start of "en". "notes" gives 2–3 key terms or names with one-line explanations.\n${common}`;
  if (kind === "source") return `Choose a short, famous passage (40–80 words) from a classical Latin author on or around: ${topic} (e.g. Caesar, Livy, Sallust, Tacitus, Suetonius, Cicero, Pliny). Give it in "la" lightly simplified for a chapter-${lvl} reader (keep the author's meaning; say "adapted from" in the title with author, work and book/chapter). "en" is a clear translation followed by one or two sentences of historical context. "notes" gives 4–6 glosses ("word = meaning").\n${common}`;
  return `Present one real, well-documented Latin inscription (tombstone, altar, milestone, building or military inscription) — prefer ones from the Rhine frontier (Mainz, Wiesbaden, Cologne, Trier) or Rome. In "la" give the text expanded from its abbreviations, with the abbreviated form in brackets after expanded words where useful. Title: what it is, where it was found and where it is now. "en" is a translation followed by 2–3 sentences explaining what it tells historians (unit, career, family, dating). "notes" explains the standard abbreviations used (e.g. "D M = Dis Manibus").\n${common}`;
}

function LOS_LaDaily({ data, save, day, today, Fallback, fbProps }) {
  const { useState } = l;
  const la = data.la || {};
  const daily = la.daily || {};
  const doy = Math.floor(Date.parse(day + "T12:00:00Z") / 864e5);
  const kind = LOS_LD_KINDS[((doy % 4) + 4) % 4];
  const item = daily.date === day ? daily.item : null;
  const stored = (data.days[day] || {}).quizLa;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [showEn, setShowEn] = useState(false);
  const [ans, setAns] = useState({});
  const [noAi, setNoAi] = useState(false);
  const llDone = Object.values(la.ll || {}).filter((x) => x && x.r).length;
  const lvl = Math.max(3, Math.min(35, llDone + 2));
  const generate = async () => {
    setBusy(true); setErr(null);
    try {
      const s = await or("sample");
      if (!s) { setNoAi(true); setBusy(false); return; }
      const recent = (la.dailyHist || []).slice(-30);
      const used = new Set(recent.map((x) => String(x).toLowerCase()));
      const pool = LOS_LD_TOPICS.filter((t) => !used.has(t.toLowerCase()));
      const topic = (pool.length ? pool : LOS_LD_TOPICS)[((doy * 7) % (pool.length || LOS_LD_TOPICS.length) + (pool.length || LOS_LD_TOPICS.length)) % (pool.length || LOS_LD_TOPICS.length)];
      const theme = LOS_LD_THEMES[((doy * 3) % LOS_LD_THEMES.length + LOS_LD_THEMES.length) % LOS_LD_THEMES.length];
      const r = await s([{ role: "user", content: losLdPrompt(kind.k, lvl, recent, topic, theme) }], { cache: false });
      const o = losJSON(r && r.text);
      if (!o || !o.en || !Array.isArray(o.qs) || o.qs.length < 2) throw new Error("Claude's reply was incomplete — try again.");
      o.qs = o.qs.slice(0, 3).filter((q) => q && q.q && Array.isArray(q.opts) && q.opts.includes(q.a));
      if (o.qs.length < 2) throw new Error("Claude's questions didn't check out — try again.");
      o.kind = kind.k; o.topic = kind.k === "history" || kind.k === "source" ? topic : kind.k === "latin" ? theme : null;
      const hist = [...(la.dailyHist || []), o.title, ...(o.topic ? [o.topic] : [])].slice(-60);
      save({ ...data, la: { ...la, daily: { date: day, item: o }, dailyHist: hist } });
      setAns({}); setShowEn(false);
    } catch (x) { setErr((x && (x.message || x.code)) || "Couldn't write today's reading."); }
    setBusy(false);
  };
  const finish = () => {
    const sc = item.qs.filter((q, i) => ans[i] === q.a).length;
    save({ ...data, days: { ...data.days, [day]: { ...(data.days[day] || {}), quizLa: { s: sc, t: item.qs.length, kind: item.kind, picks: item.qs.map((_, i) => ans[i] || null), title: item.title } } } });
  };
  if (noAi && Fallback) return l.default.createElement(Fallback, fbProps);
  const head = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
      <div style={{ fontFamily: Q, fontSize: 9, letterSpacing: "0.16em", color: p.terra }}>LECTIO DIEI · {kind.n.toUpperCase()}</div>
      {stored ? <div style={{ fontFamily: Q, fontSize: 10, color: stored.s === stored.t ? p.sage : p.dim }}>{stored.s}/{stored.t} ✓</div> : null}
    </div>
  );
  if (!item) {
    return (
      <div style={{ display: "grid", gap: 8 }}>
        {head}
        <div style={{ fontSize: 13, color: p.dim, lineHeight: 1.5 }}>Today: {kind.d.toLowerCase()} — read it, then answer 3 questions on what you read. Formats rotate daily: Latin passage · history lesson · Roman author · inscription.</div>
        <div><button onClick={generate} disabled={busy} style={fe(true, true)}>{busy ? "Writing today's piece…" : "Start today's reading"}</button></div>
        {err ? <div style={{ fontSize: 12, color: p.behind }}>{err}</div> : null}
      </div>
    );
  }
  const answered = item.qs.every((_, i) => ans[i] != null);
  const lessonView = item.kind === "history" || !item.la || String(item.la).trim().split(/\s+/).length < 15;
  const redo = () => { const dd = { ...(data.days[day] || {}) }; delete dd.quizLa; save({ ...data, days: { ...data.days, [day]: dd } }); setAns({}); };
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {head}
      <div style={{ fontFamily: li, fontSize: 17, fontWeight: 600 }}>{item.title}</div>
      {/* history lessons (and any piece whose Latin is just a phrase) show the full English text; Latin readings hide the translation until asked */}
      {lessonView ? (
        <>
          {item.la ? <div lang="la" style={{ fontFamily: li, fontSize: 16, fontStyle: "italic", color: p.dim }}>{item.la}</div> : null}
          <div style={{ fontSize: 14, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{item.en}</div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 11, color: p.dim }}>Read the Latin first; open the translation only to check yourself.</div>
          <div lang="la" style={{ fontFamily: li, fontSize: 16, lineHeight: 1.65, background: p.panel2, borderRadius: 10, padding: 12, whiteSpace: "pre-wrap" }}>{item.la}</div>
          <div>
            <button onClick={() => setShowEn(!showEn)} aria-expanded={showEn} style={fe(false, true)}>{showEn ? "Hide translation" : "Show translation"}</button>
            {showEn ? <div style={{ fontSize: 14, lineHeight: 1.6, marginTop: 8, whiteSpace: "pre-wrap" }}>{item.en}</div> : null}
          </div>
        </>
      )}
      {item.notes && item.notes.length ? <div style={{ display: "grid", gap: 2 }}>{item.notes.map((n, i) => <div key={i} style={{ fontSize: 12, color: p.dim }}>• {n}</div>)}</div> : null}
      <div style={{ borderTop: `1px solid ${p.ruleSoft}`, paddingTop: 10, display: "grid", gap: 12 }}>
        {item.qs.map((q, i) => {
          const done = !!(stored && stored.picks) || !!ans.__done;
          const pick = stored && stored.picks ? stored.picks[i] : ans[i];
          return (
            <div key={i} style={{ display: "grid", gap: 6 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{i + 1}. {q.q}</div>
              <div style={{ display: "grid", gap: 5 }}>
                {q.opts.map((o) => {
                  const chosen = pick === o;
                  const right = o === q.a;
                  return <button key={o} aria-pressed={chosen} disabled={done} onClick={() => setAns({ ...ans, [i]: o })} style={{ textAlign: "left", minHeight: 40, padding: "6px 10px", borderRadius: 10, cursor: done ? "default" : "pointer", fontSize: 13, color: p.ink, border: `1px solid ${done && right ? p.sage : chosen ? "var(--acc)" : p.rule}`, background: done && right ? p.sageSoft : chosen ? p.camelSoft : p.panel }}>{o}{done && right ? " ✓" : ""}{done && chosen && !right ? " ✗" : ""}</button>;
                })}
              </div>
              {done ? <div style={{ fontSize: 12, color: p.dim }}>{q.why}</div> : null}
            </div>
          );
        })}
        {!(stored && stored.picks) && !ans.__done ? <div><button disabled={!answered} onClick={() => { setAns({ ...ans, __done: true }); finish(); }} style={{ ...fe(true, true), opacity: answered ? 1 : 0.5 }}>Check answers</button></div> : null}
        {stored && stored.picks ? <div style={{ fontSize: 12, color: stored.s === stored.t ? p.sage : p.dim }}>{stored.s}/{stored.t} today{stored.s === stored.t ? " — optime! ✓" : ""}. A new piece arrives tomorrow. <button onClick={redo} style={{ border: "none", background: "none", color: "var(--acc)", cursor: "pointer", fontSize: 12, padding: 0 }}>Retake</button></div> : null}
      </div>
    </div>
  );
}
