// PhD path: sections with sub-items. kinds: "chk" (tick), "src" (read in English / in Latin), "visit" (date visited)
const LOS_PHD2 = [
  { k: "modern", t: "Modern overviews", sub: "Build the narrative frame before the sources", items: [
    { id: "beard", t: "Mary Beard, SPQR", n: "First millennium of Rome in one volume" },
    { id: "woolf", t: "Greg Woolf, Rome: An Empire's Story", n: "How the empire held together" },
    { id: "holland", t: "Tom Holland, Rubicon", n: "Fall of the Republic, readable" },
    { id: "goldsw", t: "Adrian Goldsworthy, Caesar", n: "Biography; strong on the army" },
    { id: "harper", t: "Kyle Harper, The Fate of Rome", n: "Climate, plague and the late empire" },
    { id: "heather", t: "Peter Heather, The Fall of the Roman Empire", n: "The 5th-century West" },
  ] },
  { k: "src", t: "Ancient sources", sub: "Tick English when read in translation, Latin when read in the original", items: [
    { id: "livy", kind: "src", t: "Livy, Ab Urbe Condita I", n: "Kings and founding legends" },
    { id: "poly", kind: "src", t: "Polybius, Histories VI", n: "Constitution and army (Greek: tick English only)", noLa: true },
    { id: "sall", kind: "src", t: "Sallust, Bellum Catilinae", n: "Short, vivid, ideal early Latin" },
    { id: "caes", kind: "src", t: "Caesar, De Bello Gallico I", n: "The classic first prose author" },
    { id: "tacg", kind: "src", t: "Tacitus, Germania", n: "The Rhine world you live in" },
    { id: "tacann", kind: "src", t: "Tacitus, Annals I", n: "Augustus' death, Varus' battlefield" },
    { id: "rg", kind: "src", t: "Res Gestae Divi Augusti", n: "Augustus in his own words" },
    { id: "suet", kind: "src", t: "Suetonius, Divus Augustus", n: "Imperial biography" },
    { id: "amm", kind: "src", t: "Ammianus Marcellinus XXXI", n: "Adrianople, 378 CE" },
  ] },
  { k: "lang", t: "Languages", sub: "Most ancient-history PhDs expect Latin and Greek plus German and French or Italian", items: [
    { id: "ll1", t: "Latin: finish Familia Romana (LLPSI I)", n: "Tracked in Latin studio → Reading", auto: "ll" },
    { id: "ll2", t: "Latin: Roma Aeterna (LLPSI II)", n: "Unadapted authors with marginal notes" },
    { id: "laprose", t: "Latin: read a full book of Caesar or Livy unadapted" },
    { id: "lacomp", t: "Latin: prose composition basics", n: "e.g. North & Hillard" },
    { id: "gr1", t: "Greek: complete a beginner course", n: "Athenaze or Reading Greek" },
    { id: "gr2", t: "Greek: read Xenophon, Anabasis I" },
    { id: "deacad", t: "German: read one scholarly article (e.g. in Chiron or Germania)" },
    { id: "frit", t: "French or Italian reading knowledge", n: "Your Italian counts — note it on applications" },
  ] },
  { k: "skills", t: "Research skills", sub: "What separates a PhD candidate from an enthusiast", items: [
    { id: "epig", t: "Epigraphy: Cooley, Cambridge Manual of Latin Epigraphy", n: "Then search inscriptions in the Epigraphic Database Heidelberg" },
    { id: "numis", t: "Numismatics basics", n: "Read coins: legends, titulature, dating" },
    { id: "pap", t: "Learn the citation conventions (OCD, L'Année philologique)" },
    { id: "review", t: "Write a 1,500-word book review or article summary" },
    { id: "topic", t: "Draft a one-page research question", n: "The Rhine frontier would use your location" },
  ] },
  { k: "visit", t: "Site visits", sub: "Tap a site when you've been — the date is saved", groups: [
    { g: "Mainz (Mogontiacum)", items: [
      { id: "mz_schiff", t: "Museum für Antike Schiffahrt (Roman ships)" },
      { id: "mz_theat", t: "Römisches Bühnentheater (by Mainz Süd station)" },
      { id: "mz_drusus", t: "Drususstein, Zitadelle" },
      { id: "mz_isis", t: "Isis & Mater Magna sanctuary (Taberna Archaeologica)" },
      { id: "mz_jup", t: "Jupiter Column copy, Deutschhausplatz" },
      { id: "mz_steine", t: "Römersteine (aqueduct pillars), Zahlbach" },
      { id: "mz_dativ", t: "Dativius Victor Arch copy" },
      { id: "mz_lm", t: "Landesmuseum Mainz (Steinhalle)" },
    ] },
    { g: "Wiesbaden (Aquae Mattiacorum)", items: [
      { id: "wi_heiden", t: "Heidenmauer and Römertor" },
      { id: "wi_koch", t: "Kochbrunnen (the Roman hot springs)" },
      { id: "wi_sam", t: "sam – Stadtmuseum am Markt" },
    ] },
    { g: "Taunus Limes", items: [
      { id: "li_saal", t: "Römerkastell Saalburg (reconstructed fort)" },
      { id: "li_walk", t: "Walk a stretch of the Limes path" },
      { id: "li_zug", t: "Kastell Zugmantel" },
    ] },
    { g: "Trier (Augusta Treverorum)", items: [
      { id: "tr_porta", t: "Porta Nigra" },
      { id: "tr_kaiser", t: "Kaiserthermen (Imperial Baths)" },
      { id: "tr_basil", t: "Konstantinbasilika (Aula Palatina)" },
      { id: "tr_amph", t: "Amphitheatre" },
      { id: "tr_rlm", t: "Rheinisches Landesmuseum (gold hoard)" },
    ] },
    { g: "Lower Rhine", items: [
      { id: "ko_rgm", t: "Cologne: Römisch-Germanisches Museum" },
      { id: "ko_praet", t: "Cologne: Praetorium (MiQua)" },
      { id: "xa_apx", t: "Xanten: Archäologischer Park & RömerMuseum" },
      { id: "ka_kalk", t: "Kalkriese: Varusschlacht Museum & Park" },
    ] },
    { g: "Rome & Campania", items: [
      { id: "ro_forum", t: "Forum Romanum & Palatine" },
      { id: "ro_colos", t: "Colosseum" },
      { id: "ro_panth", t: "Pantheon" },
      { id: "ro_capit", t: "Capitoline Museums" },
      { id: "ro_arapac", t: "Ara Pacis" },
      { id: "ro_ostia", t: "Ostia Antica" },
      { id: "ca_pomp", t: "Pompeii" },
      { id: "ca_herc", t: "Herculaneum" },
      { id: "ca_mann", t: "Naples Archaeological Museum (MANN)" },
    ] },
  ] },
  { k: "plan", t: "Academic route", sub: "A PhD normally follows a master's in Classics or Ancient History", items: [
    { id: "pl_short", t: "Shortlist programmes (UK, Germany, US) and entry requirements" },
    { id: "pl_ma", t: "Choose a master's route (part-time or distance options exist)" },
    { id: "pl_super", t: "Identify 3 potential supervisors and read their work" },
    { id: "pl_prop", t: "Write a research proposal" },
    { id: "pl_fund", t: "Check funding (DAAD, AHRC, university scholarships)" },
    { id: "pl_soc", t: "Join a society (e.g. Roman Society) and attend a talk or conference" },
  ] },
];
const LOS_PHD_LEGACY = { 0: ["beard"], 1: ["livy:en"], 2: ["poly:en"], 3: ["sall:en"], 4: ["caes:en"], 5: ["tacg:en", "tacann:en"], 6: ["suet:en", "rg:en"], 7: ["heather"], 14: ["pl_short"] };
function losPhdState(ro) {
  const st = { ...(ro.phd2 || {}) };
  Object.entries(ro.phd || {}).forEach(([i, on]) => { if (on) (LOS_PHD_LEGACY[i] || []).forEach((id) => { if (st[id] === undefined) st[id] = true; }); });
  return st;
}
function losPhdItems(sec) { return sec.items || sec.groups.flatMap((g) => g.items); }
function losPhdCount(sec, st) {
  let done = 0, tot = 0;
  losPhdItems(sec).forEach((it) => {
    if (it.kind === "src") { tot += it.noLa ? 1 : 2; done += (st[it.id + ":en"] ? 1 : 0) + (!it.noLa && st[it.id + ":la"] ? 1 : 0); }
    else { tot++; done += st[it.id] ? 1 : 0; }
  });
  return [done, tot];
}

function LOS_PhdPath({ ro, setRo, data, today }) {
  const { useState } = l;
  const st = losPhdState(ro);
  const [open, setOpen] = useState({});
  const llDone = Object.values((data.la || {}).ll || {}).filter((x) => x && x.r).length;
  const put = (id, v) => setRo({ phd2: { ...st, [id]: v } });
  const fmt = (d) => { try { return We(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return d; } };
  const pill = (on, txt, onClick, label) => <button aria-pressed={on} aria-label={label} onClick={onClick} style={{ border: `1px solid ${on ? p.sage : p.rule}`, background: on ? p.sageSoft : "transparent", color: p.ink, borderRadius: 8, minWidth: 40, minHeight: 32, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{on ? "✓ " : ""}{txt}</button>;
  const row = (it) => {
    if (it.kind === "src") {
      return (
        <div key={it.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderTop: `1px solid ${p.rule}` }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13 }}>{it.t}</div>{it.n ? <div style={{ fontSize: 11, color: p.dim }}>{it.n}</div> : null}</div>
          {pill(!!st[it.id + ":en"], "EN", () => put(it.id + ":en", !st[it.id + ":en"]), it.t + " in English")}
          {it.noLa ? null : pill(!!st[it.id + ":la"], "LA", () => put(it.id + ":la", !st[it.id + ":la"]), it.t + " in Latin")}
        </div>
      );
    }
    const auto = it.auto === "ll" ? llDone >= 35 : false;
    const on = !!st[it.id] || auto;
    const isVisit = typeof st[it.id] === "string";
    return (
      <div key={it.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderTop: `1px solid ${p.rule}` }}>
        <button aria-pressed={on} onClick={() => put(it.id, on ? false : (it.visit ? today : true))} style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 0, textAlign: "left", border: "none", background: "none", color: p.ink, cursor: "pointer", padding: 0, minHeight: 36 }}>
          <span style={{ width: 22, height: 22, borderRadius: 6, flexShrink: 0, display: "grid", placeItems: "center", border: `1.5px solid ${on ? p.sage : p.rule}`, background: on ? p.sage : "transparent", color: "#fff", fontSize: 13 }}>{on ? "✓" : ""}</span>
          <span style={{ minWidth: 0 }}>
            <span style={{ fontSize: 13, display: "block" }}>{it.t}</span>
            {it.auto === "ll" ? <span style={{ fontSize: 11, color: p.dim }}>{llDone}/35 chapters read</span> : it.n ? <span style={{ fontSize: 11, color: p.dim }}>{it.n}</span> : null}
          </span>
        </button>
        {it.visit && isVisit ? <input type="date" aria-label={"Date visited: " + it.t} value={st[it.id]} max={today} onChange={(e) => e.target.value && put(it.id, e.target.value)} style={{ fontSize: 12, border: `1px solid ${p.rule}`, borderRadius: 8, background: p.panel, color: p.ink, padding: "4px 6px", maxWidth: 140 }} /> : null}
      </div>
    );
  };
  const allVisits = LOS_PHD2.find((s) => s.k === "visit").groups.flatMap((g) => g.items).filter((it) => typeof st[it.id] === "string").sort((a, b) => (st[b.id] > st[a.id] ? 1 : -1));
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ fontSize: 13, lineHeight: 1.5 }}>A long road, taken in steps. Open a section, tick items as you finish them; site visits keep the date.</div>
      {LOS_PHD2.map((sec) => {
        const [d, t] = losPhdCount(sec, { ...st, ll1: st.ll1 || llDone >= 35 });
        const isOpen = !!open[sec.k];
        return (
          <div key={sec.k} style={{ background: p.panel2, borderRadius: 12, padding: "4px 12px" }}>
            <button aria-expanded={isOpen} onClick={() => setOpen({ ...open, [sec.k]: !isOpen })} style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, border: "none", background: "none", color: p.ink, cursor: "pointer", padding: "8px 0", textAlign: "left" }}>
              <span style={{ flex: 1 }}><span style={{ fontWeight: 700, fontSize: 14 }}>{sec.t}</span><span style={{ display: "block", fontSize: 11, color: p.dim }}>{sec.sub}</span></span>
              <span style={{ fontFamily: Q, fontSize: 12, color: d === t ? p.sage : p.dim }}>{d}/{t}</span>
              <span style={{ color: p.dim }}>{isOpen ? "▾" : "▸"}</span>
            </button>
            <div style={{ height: 4, borderRadius: 2, background: p.rule, marginBottom: 8 }}><div style={{ height: 4, borderRadius: 2, width: `${t ? (d / t) * 100 : 0}%`, background: p.sage }} /></div>
            {isOpen ? (
              <div style={{ paddingBottom: 8 }}>
                {sec.items ? sec.items.map(row) : sec.groups.map((g) => {
                  const n = g.items.filter((it) => st[it.id]).length;
                  return (
                    <div key={g.g} style={{ marginTop: 6 }}>
                      <div style={{ fontFamily: Q, fontSize: 10, letterSpacing: "0.08em", color: p.dim, padding: "6px 0" }}>{g.g.toUpperCase()} · {n}/{g.items.length}</div>
                      {g.items.map((it) => row({ ...it, visit: true }))}
                    </div>
                  );
                })}
                {sec.k === "visit" && allVisits.length ? <div style={{ fontSize: 11, color: p.dim, marginTop: 8 }}>Last visit: {allVisits[0].t} · {fmt(st[allVisits[0].id])}</div> : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
