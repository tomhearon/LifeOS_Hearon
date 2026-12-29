# appended to patch.py flow: operates on global s via rep()
import json as _json
_a = s.index('    yF = [\n'); _b = s.index('    sa = [', _a)
s = s[:_a] + '    yF = ' + _json.dumps(_json.load(open('./affirm.json'))) + ',\n' + s[_b:]
rep('''        ((t.lang = "de-DE"),
          (t.rate = 0.9),''', '''        ((t.lang = "de-DE"),
          losApplyVoice(t, "de"),
          (t.rate = 0.9),''')
rep('''                  ((x.lang = "de-DE"),
                    (x.rate = 0.7),''', '''                  ((x.lang = "de-DE"),
                    losApplyVoice(x, "de"),
                    (x.rate = 0.7),''')
rep('''            sub: `${Math.max(0, Tt(ue, "2026-12-20"))} Tage bis zum 20. Dezember`,
          }),
''', '''            sub: `${Math.max(0, Tt(ue, "2026-12-20"))} Tage bis zum 20. Dezember`,
          }),
        i === "de" && l.default.createElement(LOS_VoicePick, null),
''')
rep('''        i === "today" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
''', '''        i === "today" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
            l.default.createElement(LOS_CardioQuick, { data: e, save: U, today: ue, day: s }),
''')
rep('''            l.default.createElement(LOS_Planner, { data: e, save: U, today: ue, sel: s }),
''', '''            l.default.createElement(LOS_Planner, { data: e, save: U, today: ue, sel: s }),
            l.default.createElement(LOS_CardioQuick, { data: e, save: U, today: ue, day: s }),
''')
# quick capture
rep('''  function jF(e) {
    let t = e.trim();
    if (!t) return null;''', '''  function jF(e) {
    let t = e.trim();
    if (!t) return null;
    let cz = losParseCardio(t);
    if (cz) return cz;''')
rep('''    ["weight", "\\u2696\\uFE0F Weight"],''', '''    ["weight", "\\u2696\\uFE0F Weight"],
    ["cardio", "\\u{1F3C3} Cardio"],''')
rep('''          note: { kind: v, text: x },
          word: { kind: v, term: x },''', '''          note: { kind: v, text: x },
          cardio: losParseCardio(x) || {
            kind: v,
            t: "Walk",
            min: parseInt((x.match(/\\d+/) || ["0"])[0]) || null,
          },
          word: { kind: v, term: x },''')
rep('''          weight: `Weight ${a.value} kg \\u2192 today's log`,''', '''          weight: `Weight ${a.value} kg \\u2192 today's log`,
          cardio: `${a.t} \\xB7 ${a.min || "?"} min${a.km ? " \\xB7 " + a.km + " km" : ""} \\u2192 this week's cardio`,''')
rep('''          (a.kind === "weight" && a.value > 30) ||''', '''          (a.kind === "weight" && a.value > 30) ||
          (a.kind === "cardio" && a.min > 0) ||''')
rep('''          if (C.kind === "weight")
            return (''', '''          if (C.kind === "cardio")
            return (
              U(losSaveCardio(H, j, C)),
              `${C.t} \\xB7 ${C.min} min added to this week's cardio.`
            );
          if (C.kind === "weight")
            return (''')
# ---- packages 1-3 wiring
rep('j = (R, ee, oe, X) => {', 'j = (R, ee, oe, X, Z) => {')
rep('((ve[ee] = { ...ve[ee], load: oe, reps: X }),', '((ve[ee] = { ...ve[ee], load: oe, reps: X, ...(Z || {}) }),')
rep('                    let C = Nr.ex.map((R) => {', '                    let C = losSessEx(Nr, pe).map((R) => {')
rep('                    Nr.ex.map((C) => {', '                    losSessEx(Nr, pe).map((C) => {')
rep('''                          onLog: j,
                          onFill: H,''', '''                          onLog: j,
                          onFill: H,
                          lifts: e.lifts,
                          date: s,
                          notes: e.exNotes || {},
                          lib: Object.values(vo),
                          ready: s === ue ? losReady(e, s) : null,
                          onNote: (R, ee) => {
                            let ne = _.current;
                            U({ ...ne, exNotes: { ...(ne.exNotes || {}), [R]: { text: ee, at: new Date().toISOString() } } });
                          },
                          onWarm: (R, ee, oe) => {
                            let ne = _.current,
                              Se = ne.lifts[s] || {},
                              xe = Se[R] || { sets: [] };
                            U({ ...ne, lifts: { ...ne.lifts, [s]: { ...Se, [R]: { ...xe, wu: [...(xe.wu || []), { load: ee, reps: oe }] } } } });
                          },
                          onAdd: (R) => {
                            let ne = _.current,
                              dd = ne.days[s] || {};
                            U({ ...ne, days: { ...ne.days, [s]: { ...dd, addEx: [...(dd.addEx || []).filter((x) => x !== R), R] } } });
                          },''')
rep('''                We(ue).getDay() === 0
                  ? {
                      l: "Weekly review",''', '''                losCheckinDue(e, ue)
                  ? {
                      l: "Weekly nutrition check-in (2 min)",
                      done: !1,
                      go: "fuel",
                      c: p.camel,
                    }
                  : null,
                We(ue).getDay() === 0
                  ? {
                      l: "Weekly review",''')
rep('''        i === "lifts" &&
          (() => {''', '''        i === "lifts" && l.default.createElement(LOS_TrainingStats, { data: e, today: ue }),
        i === "lifts" &&
          (() => {''')
# ---- Health shortcut: yesterday's full-day totals (ykcal, yprotein, ysteps, yactivekcal)
rep('''      i.sleepH != null &&
        (i.sleepH > 1e3''', '''      [["ykcal", "kcal"], ["yprotein", "pro"], ["ysteps", "steps"], ["yactivekcal", "activeKcal"]].forEach(([c, d]) => {
        let f = n(o[c]);
        f != null && f > 0 && (i["y:" + d] = d === "kcal" && f > 6e3 ? Math.round(f / 4.184) : Math.round(f));
      }),
      i.sleepH != null &&
        (i.sleepH > 1e3''')
rep('''        let g = { ...c.vals };
        (delete g.__rate,
          f.length && t(d, g),''', '''        let g = { ...c.vals },
          yv = {};
        (delete g.__rate,
          Object.keys(g).forEach((k) => {
            k.startsWith("y:") && ((yv[k.slice(2)] = g[k]), delete g[k]);
          }),
          Object.keys(g).length && t(d, g),
          Object.keys(yv).length && t(Ce(d, -1), yv),''')
_a = s.index('      id: "sc-health",')
_b = s.index('      id: "sc-rate",', _a)
_b = s.rindex('    {', _a, _b)
s = s[:_a] + '''      id: "sc-health",
      g: "Shortcuts",
      t: "Build the \\u201CLife OS Health\\u201D shortcut (v2)",
      steps: [
        "Full step-by-step guide: the \\u201CLife OS setup guide\\u201D doc Claude made for you.",
        "date: Date \\u2192 Format Date, Custom yyyy-MM-dd.",
        "weight: Find Health Samples (Weight, Start Date is today, Latest First, limit 1) \\u2192 Get Details \\u2192 Value.",
        "hrv: Heart Rate Variability, Start Date in the last 12 hours \\u2192 Value \\u2192 Calculate Statistics Average.",
        "rhr: Resting Heart Rate, last 1 day, Latest First, limit 1 \\u2192 Value.",
        "sleep: Sleep, Start Date in the last 18 hours, Value is not In Bed and not Awake \\u2192 Duration \\u2192 Sum.",
        "ykcal / yprotein / ysteps / yactiveKcal: yesterday 00:00 to today 00:00 \\u2192 Value \\u2192 Sum (Dietary Energy, Protein, Steps, Active Energy).",
        "Dictionary with all keys \\u2192 Copy to Clipboard \\u2192 Open your Life OS link \\u2192 Log day \\u2192 Paste from Health.",
      ],
    },
''' + s[_b:]
rep('''              onApply: (C, j) =>
                U({
                  ...e,
                  days: { ...e.days, [C]: { ...(e.days[C] || {}), ...j } },
                }),''', '''              onApply: (C, j) => {
                let ne = _.current || e,
                  nx = {
                    ...ne,
                    days: { ...ne.days, [C]: { ...(ne.days[C] || {}), ...j } },
                  };
                ((nx = losStamp(ne, nx)), (_.current = nx), U(nx));
              },''')
# ---- sync robustness: re-subscribe on focus/visibility/online, visible sync status + tap to sync
rep('      [B, E] = (0, l.useState)("local"),', '      [B, E0] = (0, l.useState)("local"),\n      [LyT, Ly] = (0, l.useState)(0),\n      E = (v) => (E0(v), v === "synced" && Ly(Date.now())),')
rep('''        ((O.current.col = R),
          (C = R.onSnapshot(
            (ee) => {''', '''        ((O.current.col = R),
          (O.current.resub = () => {
            let nw = Date.now();
            if (O.current.lastSub && nw - O.current.lastSub < 8e3) return;
            O.current.lastSub = nw;
            O.current.pending && W(O.current.pending, !0);
            try { C && C(); } catch {}
            O.current.ready = !1;
            C = R.onSnapshot(
            (ee) => {''')
rep('''            () => E("error"),
          )));
      });''', '''            () => E("error"),
          );
          }),
          O.current.resub());
      });''')
rep('''      let j = () => {
        document.visibilityState === "hidden" &&
          O.current.pending &&
          W(O.current.pending, !0);
      };
      return (
        document.addEventListener("visibilitychange", j),
        () => {
          (C && C(), document.removeEventListener("visibilitychange", j));
        }
      );''', '''      let j = () => {
          document.visibilityState === "hidden"
            ? O.current.pending && W(O.current.pending, !0)
            : O.current.resub && O.current.resub();
        },
        jf = () => O.current.resub && O.current.resub();
      return (
        document.addEventListener("visibilitychange", j),
        window.addEventListener("focus", jf),
        window.addEventListener("online", jf),
        () => {
          (C && C(),
            document.removeEventListener("visibilitychange", j),
            window.removeEventListener("focus", jf),
            window.removeEventListener("online", jf));
        }
      );''')
rep('l.default.createElement(yX, { tab: i, setTab: a, status: r, cloud: B }),', 'l.default.createElement(yX, { tab: i, setTab: a, status: r, cloud: B, syncAt: LyT, onSync: () => { O.current.lastSub = 0; O.current.resub ? O.current.resub() : E("local"); } }),')
rep('''  function yX({ tab: e, setTab: t, status: r, cloud: n }) {''', '''  function yX({ tab: e, setTab: t, status: r, cloud: n, syncAt: sa0, onSync: os0 }) {''')
rep('''        "div",
        {
          style: {
            padding: "0 12px",
            fontSize: 12,
            color: r === "offline" ? p.behind : p.dim,
          },
        },
        r === "offline"
          ? "Not saved \\u2014 storage unavailable"
          : r === "saving"
            ? "Saving\\u2026"
            : n === "synced"
              ? "Synced across your devices"
              : "All changes saved",''', '''        "button",
        {
          onClick: os0,
          title: "Tap to sync now",
          style: {
            padding: "0 12px",
            fontSize: 12,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            minHeight: 36,
            color: r === "offline" || n === "error" || n === "local" ? p.behind : p.dim,
          },
        },
        r === "offline"
          ? "Not saved \\u2014 storage unavailable"
          : r === "saving"
            ? "Saving\\u2026"
            : n === "synced"
              ? `Synced ${sa0 ? new Date(sa0).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : ""} \\u21BB`
              : n === "error"
                ? "Sync error \\u2014 tap to retry"
                : "Not syncing on this device \\u2014 tap to retry",''')
# ---- vocab deck fixes
rep('''      w = () => {
        let L = i.dueKeys.sort((z, Z) => (n.st[z].due < n.st[Z].due ? -1 : 1)),
          F = i.fresh.slice(0, i.newLeft).map((z) => z + ":r");
        (a([...L, ...F]), u(!1));
      },''', '''      w = () => {
        (a(losVocabQueue(n, i, t)), u(!1));
      },''')
rep('J = { ...n.st, [F]: tJ(n.st[F], L, t) };', 'J = L === 5 ? losRetire(n.st, z, t) : { ...n.st, [F]: tJ(n.st[F], L, t) };')
rep('P && Z === "r" && !J[z + ":p"] && (J[z + ":p"] = { due: Ce(t, 1) });', 'P && Z === "r" && L !== 5 && !J[z + ":p"] && (J[z + ":p"] = { due: Ce(t, L === 4 ? 4 : 1) });')
rep('let se = o.slice(1);', 'let se = o.slice(1).filter((q) => L !== 5 || q.split(":")[0] !== z);')
rep('remaining: r.length + o,', 'remaining: losVocabQueue(e, { dueKeys: r, fresh: i, newLeft: o }, t).length,')
rep('''              M(4, "Leicht", p.panel2, p.sage),''', '''              M(4, "Leicht", p.panel2, p.sage),
              M(5, "Kenne ich \\u2713", p.panel2, p.dim),''')
# ---- German practice
rep('Use these types: ${w}.', '${losDeContext()}\\nUse these types: ${w}.')
rep('let b = m.filter(MX);', 'let b = m.filter(MX);\n    {\n      let fr = b.filter((x) => !losDeSeen(x.de || x.text));\n      (fr.length >= 3 && (b = fr), losDeRemember(b));\n    }')
# ---- live sync merge
rep('let xe = { ...(Se || {}), ...ne };', 'let xe = Se ? losResolve(losLiveMerge(Se, ne), Se, ne) : ne;')
rep('H.cache[oe] !== ne &&', 'H.cache[oe] !== (ne = losStable(X)) &&')
rep('oe.cache[hn.id] = JSON.stringify(hn.data());', 'oe.cache[hn.id] = losStable(hn.data());')
rep('oe.cache[ve.id] = JSON.stringify(ve.data());', 'oe.cache[ve.id] = losStable(ve.data());')
rep('(t(xe), $1(oy, JSON.stringify(xe)).catch(() => {}), E("synced"));', '(t(xe), $1(oy, JSON.stringify(xe)).catch(() => {}), E("synced"), W(xe));')
# ---- Latin studio + Roma
rep('''          ["mind", "Latin & journal"],''', '''          ["mind", "Latin & journal"],
          ["roma", "Roma"],''')
rep('''        i === "de" && l.default.createElement(LOS_VoicePick, null),''', '''        i === "de" && l.default.createElement(LOS_VoicePick, null),
        i === "roma" && l.default.createElement(LOS_Roma, { data: e, save: U, today: ue }),''')
rep('''            l.default.createElement(
              ge,
              { style: { borderLeft: `3px solid ${p.teal}` } },
              l.default.createElement(
                de,
                {
                  tip: "Latin lives here''', '''            l.default.createElement(LOS_Latin, { data: e, save: U, today: ue }),
            l.default.createElement(
              ge,
              { style: { borderLeft: `3px solid ${p.teal}` } },
              l.default.createElement(
                de,
                {
                  tip: "Latin lives here''')
rep('''                {
                  l: "Latin \\xB7 daily quiz",
                  done: !!C.quizLa,
                  go: "mind",
                  c: p.camel,
                },''', '''                {
                  l: "Latin \\xB7 daily reading + 3 questions",
                  done: !!C.quizLa,
                  go: "mind",
                  c: p.camel,
                },
                {
                  l: "Roma \\xB7 fact + 3-question quiz",
                  done: !!C.quizRo,
                  go: "roma",
                  c: p.camel,
                },''')
# ---- Health parser: locale-proof numbers (German decimal commas, long decimals) + plausibility
rep('''    let n = (c) => {
        if (c == null || c === "") return null;
        if (typeof c == "number") return isFinite(c) ? c : null;
        let d = String(c)
          .replace(/\\s/g, "")
          .match(/-?[\\d.,]+/);
        if (!d) return null;
        let f = d[0];
        /,\\d{1,2}$/.test(f)
          ? (f = f.replace(/\\./g, "").replace(",", "."))
          : (f = f.replace(/,/g, ""));
        let m = parseFloat(f);
        return isFinite(m) ? m : null;
      },''', '''    let n = (c, fld) => losNum(c, fld),''')
rep('''      qF.forEach(([c, d]) => {
        let f = n(o[c.toLowerCase()]);''', '''      qF.forEach(([c, d]) => {
        let f = n(o[c.toLowerCase()], d);''')
rep('''        let f = n(o[c]);
        f != null && f > 0 && (i["y:" + d]''', '''        let f = n(String(o[c] == null ? "" : o[c]).split(/[\\n;]+/).filter((x) => x.trim())[0], d);
        f != null && f > 0 && (i["y:" + d]''')
rep('''      i.w != null && (i.w = Math.round(i.w * 10) / 10));''', '''      i.w != null && (i.w = Math.round(i.w * 10) / 10),
      losPlausible(i));''')
rep('''    (Object.keys(t || {}).forEach((c) => {
      o[c.toLowerCase()] = t[c];
    }),''', '''    (Object.keys(t || {}).forEach((c) => {
      o[c.toLowerCase()] = t[c];
    }),
      losSleepParts(o, i),''')

# ---- sync hardening: record locally edited paths; stable equality check
rep("""      U = (0, l.useCallback)(async (C) => {
        (t(C), n("saving"));""", """      U = (0, l.useCallback)(async (C) => {
        try { C = losStamp(_.current, C); } catch (er) {}
        (t(C), n("saving"));""")
rep("JSON.stringify(aA(Se)) === JSON.stringify(aA({ ...Se, ...ne }))", "losStable(aA(Se)) === losStable(aA({ ...Se, ...ne }))")
rep("let Jt = Ay(ne, ve);", "let Jt = losResolve(Ay(ne, ve), ve, ne);")

# ---- Health preview: show yesterday's totals
rep("""                  m &&
                    l.default.createElement(
                      "div",
                      { style: { marginTop: 6, fontSize: 12, color: p.dim } },
                      "Exchange rate: ",""", """                  f.some((k) => k.startsWith("y:")) &&
                    l.default.createElement(LOS_YPrev, { vals: c.vals, d }),
                  m &&
                    l.default.createElement(
                      "div",
                      { style: { marginTop: 6, fontSize: 12, color: p.dim } },
                      "Exchange rate: ",""")

# ---- Money › Medical claims
rep('let [Qt, fa, kl] = hu("money", $F),', 'let [Qt, fa, kl] = hu("money", $F),\n      [losClB, losClBSet, losClBDel, losClBSt, losClBMany] = SA("medbills", "claims"),\n      [losClC, losClCSet, losClCDel, losClCSt, losClCMany] = SA("claims", "claims"),\n      [losClCfg, losClCfgSet] = hu("claimscfg", LOS_CL.BLANK),')
rep('''        i === "money" &&
          l.default.createElement(sJ, {
            money: Qt,
            saveMoney: fa,
            sync: kl,
            today: ue,
          }),''', '''        i === "money" &&
          l.default.createElement(LOS_MoneyTabs, {
            Money: sJ,
            moneyProps: { money: Qt, saveMoney: fa, sync: kl, today: ue },
            claimsProps: { today: ue, cfg: losClCfg, setCfg: losClCfgSet, bills: losClB, saveBill: losClBSet, delBill: losClBDel, saveBills: losClBMany, claims: losClC, saveClaim: losClCSet, delClaim: losClCDel, saveClaims: losClCMany, sync: losClBSt },
          }),''')
rep('''                    c: p.teal,
                    go: "admin",
                  })),
              ].filter(Boolean),''', '''                    c: p.teal,
                    go: "admin",
                  })),
                ...LOS_CL.orders(losClB, losClC, losClCfg, ue, a),
              ].filter(Boolean),''')
rep('''                  go: "lifts",
                },
              ];''', '''                  go: "lifts",
                },
                LOS_CL.tile(losClB, losClC, losClCfg, ue),
              ];''')
rep('onClick: () => a(ce.go),', 'onClick: () => (ce.pre && ce.pre(), a(ce.go)),')

# ---- daily Latin: read-then-answer pieces
rep("""              l.default.createElement(SF, {
                title: "LINGUA LATINA",
                color: p.terra,
                bank: lX,
                lesson: hF[mn % hF.length],
                doy: mn,
                stored: pe.quizLa,
                onDone: (C) => G(s, "quizLa", { s: C, t: 3 }),
              }),""", """              l.default.createElement(LOS_LaDaily, {
                data: e,
                save: U,
                day: s,
                today: ue,
                Fallback: SF,
                fbProps: {
                  title: "LINGUA LATINA",
                  color: p.terra,
                  bank: lX,
                  lesson: hF[mn % hF.length],
                  doy: mn,
                  stored: pe.quizLa,
                  onDone: (C) => G(s, "quizLa", { s: C, t: 3 }),
                },
              }),""")

# ---- bins: explicit calendar dates (Abfuhrkalender) + event entries (Problemmüllbus)
rep('''  function AA(e, t) {
    if (!e.next) return null;''', '''  function AA(e, t) {
    if (Array.isArray(e.dates) && e.dates.length)
      return e.dates.filter((x) => x >= t).sort()[0] || null;
    if (!e.next) return null;''')
rep('l: `Put the ${ce.name} bin out tonight`,', 'l: ce.ev ? `Tomorrow: ${ce.name}${ce.info ? " \\xB7 " + ce.info : ""}` : `Put the ${ce.name} bin out tonight`,')
rep('''                  A.n ? `${Me(A.n)} \\xB7 ${vu(L)}` : "no date",
                  " \\xB7 every ",
                  A.every,
                  " wk",''', '''                  A.n ? `${Me(A.n)} \\xB7 ${vu(L)}` : A.dates ? "calendar ended \\u2014 add the new Abfuhrkalender" : "no date",
                  A.dates ? (A.n ? ` \\xB7 Abfuhrkalender${A.info ? " \\xB7 " + A.info : ""}` : "") : ` \\xB7 every ${A.every} wk`,''')
rep('''                  "OUT TONIGHT",''', '''                  A.ev ? "TOMORROW" : "OUT TONIGHT",''')
rep('''      ["Gelber Sack", "#C9A227"],''', '''      ["Gelber Sack", "#C9A227"],
      ["Gelbe Tonne", "#C9A227"],''')

# ---- Health import: more metrics (body comp, recovery vitals, yesterday's macros/activity/effort)
rep('''    ["activeKcal", "activeKcal", "Active energy", "kcal"],
  ];''', '''    ["activeKcal", "activeKcal", "Active energy", "kcal"],
    ["bodyFat", "bf", "Body fat", "%"],
    ["lean", "lean", "Lean mass", "kg"],
    ["vo2", "vo2", "VO\u2082 max", ""],
    ["resp", "resp", "Respiratory rate", "/min"],
    ["spo2", "spo2", "Blood oxygen", "%"],
    ["wristTemp", "wtemp", "Wrist temp \u0394", "\xB0C"],
  ];''')
rep('''[["ykcal", "kcal"], ["yprotein", "pro"], ["ysteps", "steps"], ["yactivekcal", "activeKcal"]].forEach(([c, d]) => {''', '''[["ykcal", "kcal"], ["yprotein", "pro"], ["ycarbs", "carbs"], ["yfat", "fat"], ["ysteps", "steps"], ["yactivekcal", "activeKcal"], ["yrestkcal", "restKcal"], ["yexmin", "exMin"], ["ydist", "distKm"], ["yeffort", "rpe"]].forEach(([c, d]) => {''')
rep('''(i["y:" + d] = d === "kcal" && f > 6e3 ? Math.round(f / 4.184) : Math.round(f));''', '''(i["y:" + d] = d === "kcal" && f > 6e3 ? Math.round(f / 4.184) : d === "distKm" || d === "rpe" ? Math.round(f * 100) / 100 : Math.round(f));''')
rep('''      i.w != null && (i.w = Math.round(i.w * 10) / 10),
      losPlausible(i));''', '''      i.w != null && (i.w = Math.round(i.w * 10) / 10),
      losMoreVitals(o, i),
      losPlausible(i));''')

# ---- Money: account history, net-worth trend, types, debts
rep('P = qd(i.accounts, (E) => [E.balance, E.cur]),', 'P = qd(i.accounts, (E) => [losSigned(E, E.balance), E.cur]),')
rep('(D("accounts", { ...x, balance: E, updated: n }),', '(D("accounts", losAcctSave({ ...(i.accounts.find((U) => U.id === x.id) || {}), ...x }, E, n)),')
rep('''            O("name", "Name (e.g. USAA checking, Sparkasse)"),''', '''            O("name", "Name (e.g. USAA checking, Sparkasse)"),
            l.default.createElement(LOS_AcctType, { value: x.type, onChange: (E) => S({ ...x, type: E }) }),''')
rep('''      l.default.createElement(
        ge,
        null,
        l.default.createElement(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            },
          },
          l.default.createElement(
            de,
            { style: { marginBottom: 0 } },
            "Accounts",''', '''      l.default.createElement(LOS_NetWorth, {
        accounts: i.accounts,
        today: n,
        save: (E) => t({ ...i, accounts: E }),
      }),
      l.default.createElement(
        ge,
        null,
        l.default.createElement(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            },
          },
          l.default.createElement(
            de,
            { style: { marginBottom: 0 } },
            "Accounts",''')
rep('''                E.cur,
                " \\xB7 updated ",''', '''                E.type ? E.type + " \\xB7 " : "",
                E.cur,
                " \\xB7 updated ",''')
rep('''              Pt(E.balance, E.cur),
            ),
          ),
        ),
        !i.accounts.length &&''', '''              Pt(losSigned(E, E.balance), E.cur),
            ),
          ),
        ),
        !i.accounts.length &&''')
rep('''      B = { ...fe(!1, !0), minHeight: 30, padding: "0 9px" };
    return l.default.createElement(
      "div",
      { style: { display: "grid", gap: 14, marginTop: 14 } },''', '''      B = { ...fe(!1, !0), minHeight: 30, padding: "0 9px" };
    return l.default.createElement(
      "div",
      { style: { display: "grid", gap: 14, marginTop: 14, gridTemplateColumns: "minmax(0, 1fr)" } },''')

# ---- Life › Cellar (ported module)
rep('''          ["inventory", "Inventory"],''', '''          ["inventory", "Inventory"],
          ["cellar", "Cellar"],''')
rep('''        i === "inventory" && l.default.createElement(GX, { today: ue }),''', '''        i === "inventory" && l.default.createElement(GX, { today: ue }),
        i === "cellar" && l.default.createElement(LOS_CELLAR.Cellar, { today: ue }),''')

# ---- Inventory: colour-spectrum bookcase fitting + insurance report
rep('''    return l.default.createElement(
      "div",
      { style: { display: "grid", gap: 14 } },
      l.default.createElement(
        ge,
        null,
        l.default.createElement(
          "div",
          {
            style: {
              display: "flex",
              gap: 6,
              overflowX: "auto",
              alignItems: "center",''', '''    return l.default.createElement(
      "div",
      { style: { display: "grid", gap: 14 } },
      l.default.createElement(LOS_SpectrumFit, { kase: b, shelves: g, items: t, upsertMany: i }),
      l.default.createElement(
        ge,
        null,
        l.default.createElement(
          "div",
          {
            style: {
              display: "flex",
              gap: 6,
              overflowX: "auto",
              alignItems: "center",''')
rep('''          P === "import" &&
            l.default.createElement(
              ge,''', '''          P === "import" && l.default.createElement(LOS_InvReport, { items: t, places: u }),
          P === "import" &&
            l.default.createElement(
              ge,''')
rep('["import", "Import"],', '["import", "Report & import"],')
# spine colours: keep hex from the old app, read colour from shelf photos, draw hex spines
rep('''          pages: a.pages || null,
          color: a.color || null,''', '''          pages: a.pages || null,
          color: a.hex || a.color || null,''')
rep('''[{"type": "book"|"game"|"videogame"|"other", "title": "...", "subtitle": "author, publisher or platform if visible, else empty", "sure": true|false}]''', '''[{"type": "book"|"game"|"videogame"|"other", "title": "...", "subtitle": "author, publisher or platform if visible, else empty", "sure": true|false, "color": "dominant spine colour as #rrggbb, as it looks in the photo"}]''')
rep('''      ZX[e.color] || LF[EA(e.category || e.subtitle || e.title) % LF.length],''', '''      ZX[e.color] ||
      (/^#[0-9a-f]{6}$/i.test(e.color || "") ? e.color : null) ||
      LF[EA(e.category || e.subtitle || e.title) % LF.length],''')
rep('''                                  type: V.type || "book",
                                  title: V.title,
                                  subtitle: V.subtitle || "",
                                  placeId: v.placeId,''', '''                                  type: V.type || "book",
                                  title: V.title,
                                  subtitle: V.subtitle || "",
                                  color: /^#[0-9a-f]{6}$/i.test(V.color || "") ? V.color : null,
                                  placeId: v.placeId,''')

# ---- remove the weekly "Check mini-PC & RAM prices" order (Option C: revisit Mar 2027 via the Admin item; geizhals links are blocked in the app)
rep('''                We(ue).getDay() === 0
                  ? {
                      l: "Check mini-PC & RAM prices",
                      done: !!C.priceCheck,
                      c: p.teal,
                      act: () => {
                        (G(ue, "priceCheck", !0),
                          window.open(
                            "https://geizhals.de/?fs=N355+Mini-PC",
                            "_blank",
                            "noopener",
                          ));
                      },
                    }
                  : null,
''', '')

# ---- Train › Plans: your own plans replace the built-in block from their start date
rep('''    Vd = (e) =>
      e >= "2026-11-30"''', '''    Vd = (e) =>
      losPlanBlock(e) ||
      (e >= "2026-11-30"''')
rep('''              : Pi,
    dF = {''', '''              : Pi),
    dF = {''')
rep('    kNut = (e && e.nut) || null;\n', '    kNut = (e && e.nut) || null;\n    kPlans = (e && e.plans) || null;\n')
rep('''          ["train", "Session"],
          ["lifts", "Records"],''', '''          ["train", "Session"],
          ["plans", "Plans"],
          ["lifts", "Records"],''')
rep('''        i === "lifts" && l.default.createElement(LOS_TrainingStats, { data: e, today: ue }),''', '''        i === "plans" && l.default.createElement(LOS_Plans, { data: e, save: U, today: ue }),
        i === "lifts" && l.default.createElement(LOS_TrainingStats, { data: e, today: ue }),''')
# ---- Morning brief card on Home
rep('l.default.createElement(LOS_Recovery, { data: e, save: U, today: ue, go: a }),', 'l.default.createElement(LOS_BriefCard, { data: e, today: ue, go: a }),\n              l.default.createElement(LOS_Recovery, { data: e, save: U, today: ue, go: a }),')

# ---- plan rounds / phases in gym mode and session header
rep('    kPlans = (e && e.plans) || null;\n', '    kPlans = (e && e.plans) || null;\n    kLiftsAll = (e && e.lifts) || {};\n')
rep('                          ready: s === ue ? losReady(e, s) : null,', '                          ready: s === ue ? losReady(e, s) : null,\n                          sess: Nr,')
rep('(Zt ? `Week ${Xt} of ${Zt.weeks}` : "Between cycles")', '(losPlanWeek(s) ? losPlanWeek(s).label : Zt ? `Week ${Xt} of ${Zt.weeks}` : "Between cycles")')
rep(r'(Ar ? " \xB7 deload" : "")', r'(Ar && !losPlanWeek(s) ? " \xB7 deload" : "")')
# the built-in campaign deload doesn't apply while your own plan runs (plans have their own deload phases)
rep('      Ar = Zt && Xt === Zt.deloadWeek,', '      Ar = Zt && Xt === Zt.deloadWeek && !losActivePlan(s),')

# ---- Jump to today (Home strip + day header) and a sensible strip between cycles
rep('    let Ve = Yr(ue) || UF[0],', '    let Ve = Yr(ue) || UF.find((t) => t.start > ue && Tt(ue, t.start) <= 21) || [...UF].reverse().find((t) => t.end < ue) || UF[0],')
rep(r'''                Zt ? `WEEK ${Xt}` : "BETWEEN CYCLES",
                Ar ? " \xB7 DELOAD" : "",
                ui ? " \xB7 TRAVEL" : "",
                s === ue ? " \xB7 TODAY" : "",
              ),
            ),''', r'''                losPlanWeek(s) ? losPlanWeek(s).label.toUpperCase() : Zt ? `WEEK ${Xt}` : "BETWEEN CYCLES",
                Ar ? " \xB7 DELOAD" : "",
                ui ? " \xB7 TRAVEL" : "",
                s === ue ? " \xB7 TODAY" : "",
              ),
              s !== ue &&
                l.default.createElement("button", { onClick: () => u(ue), style: { ...fe(!0, !0), marginTop: 8 } }, "Jump to today"),
            ),''')
rep('''          onPick: (C) => {
            (u(C),
              ["today", "train", "fuel", "mind"].includes(i) || a("train"));
          },
        }),''', '''          onPick: (C) => {
            (u(C),
              ["today", "train", "fuel", "mind"].includes(i) || a("train"));
          },
        }),
        s !== ue &&
          l.default.createElement(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 8 } },
            l.default.createElement("span", { style: { fontFamily: Q, fontSize: 11, color: p.dim } }, "Showing " + Me(s)),
            l.default.createElement("button", { onClick: () => u(ue), style: fe(!0, !0) }, "Jump to today"),
          ),''')
