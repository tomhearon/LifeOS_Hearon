import re
s = open('./app.js').read()
inj = open('./inject.js').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:80])
    s = s.replace(old, new)

# 1. replace gym mode component
a = s.index('  function vJ({\n')
b = s.index('  var yA = (e) =>')
s = s[:a] + inj + '\n' + s[b:]

# 2. route all plan lookups through moves
s, n = re.subn(r'(\w+(?:\(\w+\))?)\.sched\[We\((\w+)\)\.getDay\(\)\]', r'losKP(\1, \2)', s)
print('sched sites', n)

# 3. new schedule + campaigns
rep('''    UF = [
      {
        id: "c1",
        name: "Campaign 95",
        weeks: 15,
        start: "2026-09-07",
        end: "2026-12-20",''', '''    LOS_SCHED = {
      1: { key: "lowerA", mob: "post", kcal: 2400, carbs: 250 },
      2: { key: "upperA", mob: "post", cardio: "AM rower \\xB7 20 min easy", am: 1, cmin: 20, kcal: 2400, carbs: 250 },
      3: { mob: "short", cardio: "Gym \\xB7 30 min incline walk or bike + 15 min yoga", gym: 1, cmin: 30, kcal: 2300, carbs: 220 },
      4: { key: "lowerB", mob: "post", cardio: "AM jog \\xB7 25 min easy", am: 1, cmin: 25, kcal: 2400, carbs: 250 },
      5: { key: "upperB", mob: "post", kcal: 2400, carbs: 250 },
      6: { mob: "quick", cardio: "Family day \\xB7 walk or bike counts", cmin: 0, kcal: 2100, carbs: 180 },
      0: { mob: "short", cardio: "Stroller run or walk after dance class \\xB7 Rhine path", run: !0, longrun: !0, cmin: 35, kcal: 2300, carbs: 230 },
    },
    UF = [
      {
        id: "c1",
        name: "Campaign 95",
        weeks: 5,
        start: "2026-09-07",
        end: "2026-10-11",''')
rep('''      {
        id: "c2",
        name: "Finisher \\u2192 Build",
        weeks: 12,
        start: "2027-01-04",
        end: "2027-03-28",
        startW: 98,
        targetW: 95,
        sched: _Z,
        protein: 195,
        deloadWeek: 6,
      },
    ],''', '''      {
        id: "c1r",
        name: "Reset \\xB7 110 by 20 Dec",
        weeks: 10,
        start: "2026-10-12",
        end: "2026-12-20",
        startW: 114.8,
        targetW: 110,
        sched: LOS_SCHED,
        protein: 220,
        deloadWeek: 7,
        runs: [
          "Sun 35 min stroller run/walk after class", "Sun 35 min stroller run/walk", "Sun 40 min stroller run/walk", "Sun 40 min stroller run \\xB7 last 5 min steady",
          "Sun 45 min stroller run/walk", "Sun 45 min stroller run/walk", "Phoenix week \\xB7 30 min treadmill or desert path",
          "Sun 50 min stroller run/walk", "Sun 50 min stroller run/walk", "Sun 40 min easy \\xB7 birthday week",
        ],
      },
      {
        id: "c2",
        name: "Build \\xB7 105 by end of March",
        weeks: 12,
        start: "2027-01-04",
        end: "2027-03-28",
        startW: 110,
        targetW: 105,
        sched: LOS_SCHED,
        protein: 220,
        deloadWeek: 6,
        runs: [
          "Sun 55 min stroller run after class", "Sun 60 min stroller run after class", "Sun 60 min stroller run after class", "Sun long run 65 min \\xB7 solo, before class",
          "Sun long run 70 min \\xB7 solo, before class", "Deload \\xB7 Sun 45 min stroller run/walk", "Sun long run 70 min \\xB7 solo, before class", "Sun long run 75 min \\xB7 solo, before class",
          "Sun long run 80 min \\xB7 solo, before class", "Sun long run 85 min \\xB7 solo, before class", "Sun long run 90 min \\xB7 solo, before class", "Test \\xB7 10 km time trial, solo before class",
        ],
      },
      {
        id: "c3",
        name: "Gutenberg Half \\xB7 2 May",
        weeks: 5,
        start: "2027-03-29",
        end: "2027-05-02",
        startW: 105,
        targetW: 102.5,
        sched: LOS_SCHED,
        protein: 220,
        deloadWeek: 5,
        runs: [
          "Sun long run 90 min (~15 km) \\xB7 solo, before class", "Sun long run 100 min (~16\\u201317 km) \\xB7 solo, before class", "Sun 75 min \\xB7 race-pace last 3 km \\xB7 solo, before class",
          "Taper \\xB7 Sun 60 min stroller run after class", "RACE \\xB7 Gutenberg Half Marathon, Sun 2 May",
        ],
      },
    ],''')

# 4. new yoga flows
rep('''    dF = {
      quick: {''', '''    dF = {
      post: {
        name: "Yoga \\xB7 10 min after lifting",
        items: [
          ["Child's pose", "60 sec"],
          ["Low lunge", "45 sec /side"],
          ["Half pigeon", "60 sec /side"],
          ["Seated forward fold", "60 sec"],
          ["Supine twist", "45 sec /side"],
          ["Legs up the wall", "60 sec"],
        ],
      },
      short: {
        name: "Yoga \\xB7 15 min",
        items: [
          ["Cat-cow", "10 rounds"],
          ["Downward dog", "60 sec"],
          ["Low lunge \\u2192 half split", "45 sec each /side"],
          ["Half pigeon", "90 sec /side"],
          ["Thread the needle", "45 sec /side"],
          ["Seated forward fold", "90 sec"],
          ["Supine twist", "60 sec /side"],
        ],
      },
      quick: {''')

# 5. expose moves to plan lookups
rep('    Mt = { ...hA, ...(wr || {}) };\n', '    Mt = { ...hA, ...(wr || {}) };\n    kMoves = (e && e.moves) || {};\n')

# 6. run text per campaign
s, n = re.subn(r'fF\[Xt - 1\]', '((Zt && Zt.runs) || fF)[Xt - 1]', s)
print('fF sites', n)

# 7. gym mode superset props
rep('''                          onLog: j,
                          onFill: H,
                          onClose: () => v(!1),''', '''                          onLog: j,
                          onFill: H,
                          ss: (e.supersets || {})[Nr.name.split(" \\u2014 ")[0]] || {},
                          onSS: (R) => {
                            let ne = _.current;
                            U({ ...ne, supersets: { ...(ne.supersets || {}), [Nr.name.split(" \\u2014 ")[0]]: R } });
                          },
                          onClose: () => v(!1),''')

# 8. home: unplanned cardio counts for the cardio line
rep('done: !!(C.cardio || C.cardioMin),', 'done: losCardioDone(C),')

# 9. home week card (after Today's orders) and train planner
lines = s.split('\n')
s = '\n'.join(lines)
anchor_home = '''                      ),
                  ),
              ),
              l.default.createElement(
                "div",
                {
                  style: {'''
i = s.index('"Today\'s orders \\xB7 "')
j = s.index(anchor_home, i)
k = j + len('''                      ),
                  ),
              ),
''')
s = s[:k] + '              l.default.createElement(LOS_Recovery, { data: e, save: U, today: ue, go: a }),\n              l.default.createElement(LOS_WeekCard, { data: e, save: U, today: ue, go: a }),\n' + s[k:]

rep('''        i === "train" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
''', '''        i === "train" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
            l.default.createElement(LOS_Planner, { data: e, save: U, today: ue, sel: s }),
''')

# 10. day notes
rep('''      "2026-10-12":
        "RESET week begins: maintenance eating (~2,800/day, protein unchanged), halved lifting volume, easy runs only. This week is what makes phases C and D work.",''',
    '''      "2026-10-13":
        "Plan reset. New milestones: ~110 by 20 Dec, ~105 by end of March, Gutenberg Half on 2 May. Cardio is now a weekly minutes target \\u2014 any run, ride or row counts.",''')

rep('${Oe.carbs} g carbs \\xB7 70 g fat`', '${Oe.carbs} g carbs \\xB7 ${Oe.fat || 70} g fat`')
rep('''                        label: "Fat",
                        value: "70 g",''', '''                        label: "Fat",
                        value: `${Oe.fat || 70} g`,''')
rep('    kMoves = (e && e.moves) || {};\n', '    kMoves = (e && e.moves) || {};\n    kNut = (e && e.nut) || null;\n')
rep('''        k: "creatine",
        label: "Creatine 5 g",
        note: "Any time. Consistency beats timing.",''', '''        k: "creatine",
        label: "Creatine 5 g \\xB7 dose 1",
        note: "Morning, with breakfast. 10 g/day total.",
        tip: "Best-evidenced legal ergogenic. 10 g/day (5 + 5) keeps stores saturated at your size. Note: it raises blood creatinine on lab tests \\u2014 tell your doctor you take it.",
      },
      {
        k: "creatine2",
        label: "Creatine 5 g \\xB7 dose 2",
        note: "Evening, with dinner or the before-bed protein.",''')
rep('''                  l: "Creatine + IM8",
                  done: !!(C.creatine && C.im8),''', '''                  l: "Creatine 10 g (5 + 5) + IM8",
                  done: !!(C.creatine && C.creatine2 && C.im8),''')
rep('''        i === "fuel" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
''', '''        i === "fuel" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 14, display: "grid", gap: 14 } },
            l.default.createElement(LOS_Nutrition, { data: e, save: U, today: ue, day: s, setDay: G, protein: Zt ? Zt.protein : 220 }),
''')
rep('''        i === "body" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 22, display: "grid", gap: 14 } },
''', '''        i === "body" &&
          l.default.createElement(
            "div",
            { style: { marginTop: 22, display: "grid", gap: 14 } },
            l.default.createElement(LOS_Recomp, { data: e, today: ue }),
''')
rep('tip: "190 g \\u2014 2.5 g per kg of lean mass.', 'tip: "220 g \\u2014 ~2.3 g per kg of goal weight, in four ~55 g feedings.')
rep('''      l.default.createElement("input", {
        type: "number",
        inputMode: "decimal",
        step: "any",
        value: s ? o : e != null ? e : "",
        placeholder: n,
        onChange: (c) => {
          let d = c.target.value;
          (a(d), t(d === "" ? null : Number(d)));
        },''', '''      l.default.createElement("input", {
        type: "text",
        inputMode: "decimal",
        autoComplete: "off",
        value: s ? o : e != null ? e : "",
        placeholder: n,
        onChange: (c) => {
          let d = c.target.value.replace(/[^0-9.,\\-]/g, ""),
            f = d.replace(",", ".");
          (a(d),
            d === ""
              ? t(null)
              : /^-?\\d*\\.?\\d+$/.test(f) && t(Number(f)));
        },''')
exec(open('./patch2.py').read())
open('./app.patched.js', 'w').write(s)
print('ok')
