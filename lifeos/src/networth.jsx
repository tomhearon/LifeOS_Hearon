// Money › net worth & account history: balance snapshots per account (hist), net-worth chart, period changes,
// allocation by type, per-account change + sparkline, and a "record balances" form for monthly updates / backfill.
const LOS_ACCT_TYPES = ["Checking", "Savings", "Brokerage", "Retirement", "Cash", "Property", "Crypto", "Credit card", "Loan", "Other"];
const LOS_DEBT = new Set(["Credit card", "Loan"]);
const LOS_TYPE_COL = { Checking: "var(--admin)", Savings: "var(--good)", Brokerage: "var(--acc)", Retirement: "var(--learn)", Cash: "var(--money)", Property: "var(--health)", Crypto: "var(--pop)", Other: "var(--sub)", "Credit card": "var(--bad)", Loan: "var(--bad)" };
const losSigned = (a, b) => (LOS_DEBT.has(a.type) ? -Math.abs(Number(b) || 0) : Number(b) || 0);
function losAcctHist(a) {
  const h = Array.isArray(a.hist) && a.hist.length ? a.hist.slice() : a.balance != null ? [{ d: a.updated || "2026-01-01", b: Number(a.balance) || 0 }] : [];
  return h.filter((x) => x && x.d).sort((x, y) => (x.d < y.d ? -1 : 1));
}
function losAcctAt(a, d) { let v = null; for (const x of losAcctHist(a)) { if (x.d <= d) v = x.b; else break; } return v; }
const losConv = (v, cur) => { const r = CA(v, cur, Mt.currency); return r == null ? null : r; };
// record a balance for an account on a date (keeps the latest as the current balance)
function losAcctSave(acc, bal, d) {
  const h = losAcctHist(acc).filter((x) => x.d !== d);
  h.push({ d, b: bal });
  h.sort((x, y) => (x.d < y.d ? -1 : 1));
  const last = h[h.length - 1];
  return { ...acc, hist: h.slice(-400), balance: last.b, updated: last.d };
}
function losNW(accounts, d) {
  let t = 0, ok = true;
  accounts.forEach((a) => { const v = losAcctAt(a, d); if (v == null) return; const c = losConv(losSigned(a, v), a.cur); if (c == null) ok = false; else t += c; });
  return ok ? t : null;
}
function losRangeStart(r, today) {
  if (r === "1M") return Ce(today, -30);
  if (r === "3M") return Ce(today, -91);
  if (r === "6M") return Ce(today, -182);
  if (r === "YTD") return today.slice(0, 4) + "-01-01";
  if (r === "1Y") return Ce(today, -365);
  return "0000-01-01";
}
const losPct = (a, b) => (a != null && b != null && b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null);
const losSignStr = (v, f) => (v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + f(Math.abs(v)));

function LOS_NWSpark({ pts, w = 80, h = 24, color = "var(--acc)" }) {
  if (!pts || pts.length < 2) return <svg width={w} height={h} aria-hidden="true" />;
  const xs = pts.map((p2) => Date.parse(p2[0])), ys = pts.map((p2) => p2[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = (x) => (x1 === x0 ? w / 2 : ((x - x0) / (x1 - x0)) * (w - 2) + 1), Y = (y) => (y1 === y0 ? h / 2 : h - 2 - ((y - y0) / (y1 - y0)) * (h - 4));
  return <svg width={w} height={h} aria-hidden="true"><polyline fill="none" stroke={color} strokeWidth="1.6" points={pts.map((p2, i) => `${X(xs[i])},${Y(ys[i])}`).join(" ")} /></svg>;
}

function LOS_NWChart({ series, height = 150 }) {
  const { useState, useRef } = l;
  const [hov, setHov] = useState(null);
  const box = useRef(null);
  if (series.length < 2) return <div style={{ fontSize: 12, color: p.dim, padding: "18px 0" }}>The chart starts once you have two dated balances. Use <b>Record balances</b> to add past statement balances (e.g. the 1st of each month).</div>;
  const W = 600, H = height, padL = 4, padR = 4, padT = 10, padB = 18;
  const xs = series.map((s) => Date.parse(s[0])), ys = series.map((s) => s[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = (y1 - y0) * 0.12 || Math.abs(y1) * 0.05 || 1; y0 -= pad; y1 += pad;
  const X = (x) => padL + ((x - x0) / (x1 - x0 || 1)) * (W - padL - padR), Y = (y) => padT + (1 - (y - y0) / (y1 - y0 || 1)) * (H - padT - padB);
  const pts = series.map((s, i) => [X(xs[i]), Y(ys[i])]);
  const up = ys[ys.length - 1] >= ys[0];
  const col = up ? "var(--good)" : "var(--bad)";
  const onMove = (e) => {
    const r = box.current && box.current.getBoundingClientRect(); if (!r) return;
    const cx = ((("touches" in e ? e.touches[0].clientX : e.clientX) - r.left) / r.width) * W;
    let bi = 0, bd = 1e9; pts.forEach((p2, i) => { const d = Math.abs(p2[0] - cx); if (d < bd) { bd = d; bi = i; } });
    setHov(bi);
  };
  const fmtD = (d) => We(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
  return (
    <div>
      <div style={{ fontFamily: Q, fontSize: 11, color: p.dim, minHeight: 16 }}>{hov != null ? `${fmtD(series[hov][0])} · ${Pt(series[hov][1], Mt.currency)}` : "Touch the chart for values"}</div>
      <svg ref={box} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", touchAction: "pan-y" }} onMouseMove={onMove} onTouchMove={onMove} onTouchStart={onMove} onMouseLeave={() => setHov(null)} role="img" aria-label="Net worth over time">
        <defs><linearGradient id="losNwG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={col} stopOpacity="0.28" /><stop offset="1" stopColor={col} stopOpacity="0" /></linearGradient></defs>
        <path d={`M${pts[0][0]},${H - padB} ${pts.map((q) => `L${q[0]},${q[1]}`).join(" ")} L${pts[pts.length - 1][0]},${H - padB} Z`} fill="url(#losNwG)" />
        <polyline fill="none" stroke={col} strokeWidth="2.2" strokeLinejoin="round" points={pts.map((q) => q.join(",")).join(" ")} />
        {hov != null ? <g><line x1={pts[hov][0]} x2={pts[hov][0]} y1={padT} y2={H - padB} stroke="var(--sub)" strokeDasharray="3 3" /><circle cx={pts[hov][0]} cy={pts[hov][1]} r="4.5" fill={col} stroke="var(--card)" strokeWidth="2" /></g> : null}
        <text x={padL} y={H - 4} fontSize="11" fill="var(--sub)">{fmtD(series[0][0])}</text>
        <text x={W - padR} y={H - 4} fontSize="11" fill="var(--sub)" textAnchor="end">{fmtD(series[series.length - 1][0])}</text>
      </svg>
    </div>
  );
}

function LOS_NetWorth({ accounts, today, save }) {
  const { useState } = l;
  const [range, setRange] = useState("1Y");
  const [rec, setRec] = useState(false);
  const [rd, setRd] = useState(today);
  const [vals, setVals] = useState({});
  const accs = accounts || [];
  if (!accs.length) return null;
  const start = losRangeStart(range, today);
  const dates = [...new Set(accs.flatMap((a) => losAcctHist(a).map((x) => x.d)))].filter((d) => d <= today).sort();
  const inRange = dates.filter((d) => d >= start);
  const before = dates.filter((d) => d < start).pop();
  const sDates = [...(before ? [before] : []), ...inRange];
  if (!sDates.includes(today)) sDates.push(today);
  const series = sDates.map((d) => [d < start ? start : d, losNW(accs, d)]).filter((s) => s[1] != null);
  const now = losNW(accs, today);
  const base = series.length ? series[0][1] : null;
  const ch = now != null && base != null ? now - base : null;
  const assets = accs.filter((a) => !LOS_DEBT.has(a.type)).reduce((s, a) => s + (losConv(Number(a.balance) || 0, a.cur) || 0), 0);
  const debts = accs.filter((a) => LOS_DEBT.has(a.type)).reduce((s, a) => s + Math.abs(losConv(Number(a.balance) || 0, a.cur) || 0), 0);
  const byType = {};
  accs.filter((a) => !LOS_DEBT.has(a.type)).forEach((a) => { const k = a.type || "Other"; byType[k] = (byType[k] || 0) + Math.max(0, losConv(Number(a.balance) || 0, a.cur) || 0); });
  const typeRows = Object.entries(byType).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const fmt = (v) => Pt(v, Mt.currency);
  const rows = accs.map((a) => {
    const h = losAcctHist(a);
    const cur = losAcctAt(a, today);
    const b0 = losAcctAt(a, start) != null ? losAcctAt(a, start) : (h.find((x) => x.d >= start) || {}).b;
    const prev = h.length > 1 ? h[h.length - 2].b : null;
    return { a, cur, d: cur != null && b0 != null ? losSigned(a, cur) - losSigned(a, b0) : null, pct: cur != null && b0 != null ? losPct(losSigned(a, cur), losSigned(a, b0)) : null, last: prev != null && cur != null ? losSigned(a, cur) - losSigned(a, prev) : null, spark: h.filter((x) => x.d >= start || x === h[h.length - 1]).map((x) => [x.d, x.b]) };
  });
  const record = () => {
    const out = accs.map((a) => { const raw = vals[a.id]; if (raw == null || String(raw).trim() === "") return a; const b = losNumIn(raw); return b == null ? a : losAcctSave(a, b, rd); });
    save(out); setVals({}); setRec(false);
  };
  const chip = (on) => ({ border: "none", borderRadius: 10, minHeight: 30, padding: "0 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: Q, background: on ? "var(--acc)" : p.panel2, color: on ? "var(--accInk)" : p.dim });
  const pctCol = (v) => (v == null ? p.dim : v >= 0 ? p.sage : p.behind);
  return (
    <LCard style={{ minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
        <LLabel tip="Net worth over time from the balances you record for each account. Debts (credit cards, loans) count as negative. Other currencies convert at your current exchange rate, so currency moves show up as changes too." style={{ marginBottom: 0 }}>Net worth</LLabel>
        <button onClick={() => { setRec(!rec); setRd(today); }} style={fe(rec, true)}>{rec ? "Close" : "Record balances"}</button>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
        <div style={{ fontFamily: li, fontSize: 30, fontWeight: 700 }}>{now != null ? fmt(now) : "—"}</div>
        <div style={{ fontFamily: Q, fontSize: 13, color: pctCol(ch) }}>{losSignStr(ch, fmt)} · {losSignStr(losPct(now, base), (v) => v.toFixed(1) + "%")} <span style={{ color: p.dim }}>{range === "All" ? "all time" : range}</span></div>
      </div>
      <div style={{ display: "flex", gap: 5, marginTop: 8, flexWrap: "wrap" }}>{["1M", "3M", "6M", "YTD", "1Y", "All"].map((r) => <button key={r} aria-pressed={range === r} onClick={() => setRange(r)} style={chip(range === r)}>{r}</button>)}</div>
      <div style={{ marginTop: 8 }}><LOS_NWChart series={series} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8, marginTop: 10 }}>
        {[["Assets", assets, p.sage], ["Debts", debts ? -debts : 0, p.behind], ["Net", assets - debts, p.ink]].map(([k, v, c]) => <div key={k} style={{ background: p.panel2, borderRadius: 10, padding: "8px 10px" }}><div style={{ fontFamily: Q, fontSize: 9, color: p.dim, letterSpacing: "0.1em" }}>{k.toUpperCase()}</div><div style={{ fontFamily: Q, fontSize: 14, fontWeight: 600, color: c }}>{fmt(v)}</div></div>)}
      </div>
      {typeRows.length > 1 ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontFamily: Q, fontSize: 9, letterSpacing: "0.1em", color: p.dim, marginBottom: 5 }}>ALLOCATION</div>
          <div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden" }}>{typeRows.map(([k, v]) => <div key={k} title={k} style={{ width: `${(v / assets) * 100}%`, background: LOS_TYPE_COL[k] || p.dim }} />)}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>{typeRows.map(([k, v]) => <span key={k} style={{ fontSize: 11, color: p.dim, display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: LOS_TYPE_COL[k] || p.dim }} />{k} {Math.round((v / assets) * 100)}%</span>)}</div>
        </div>
      ) : null}
      <div style={{ marginTop: 12, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 380 }}>
          <thead><tr>{["Account", "Balance", range === "All" ? "All time" : range, "Last update", ""].map((h, i) => <th key={i} style={{ textAlign: i ? "right" : "left", fontFamily: Q, fontSize: 9, fontWeight: 400, color: p.dimmer, letterSpacing: "0.08em", padding: "4px", borderBottom: `1px solid ${p.rule}` }}>{h.toUpperCase()}</th>)}</tr></thead>
          <tbody>{rows.map(({ a, cur, d, pct, last, spark }) => (
            <tr key={a.id}>
              <td style={{ padding: "7px 4px", borderBottom: `1px solid ${p.ruleSoft}` }}><div>{a.name}</div><div style={{ fontSize: 10, color: p.dim }}>{a.type || "—"} · {a.cur}</div></td>
              <td style={{ padding: "7px 4px", textAlign: "right", fontFamily: Q, borderBottom: `1px solid ${p.ruleSoft}` }}>{cur != null ? Pt(losSigned(a, cur), a.cur) : "—"}</td>
              <td style={{ padding: "7px 4px", textAlign: "right", fontFamily: Q, color: pctCol(d), borderBottom: `1px solid ${p.ruleSoft}` }}>{d == null ? "—" : <>{losSignStr(d, (v) => Pt(v, a.cur))}<div style={{ fontSize: 10 }}>{losSignStr(pct, (v) => v.toFixed(1) + "%")}</div></>}</td>
              <td style={{ padding: "7px 4px", textAlign: "right", fontFamily: Q, fontSize: 11, color: pctCol(last), borderBottom: `1px solid ${p.ruleSoft}` }}>{last == null ? "—" : losSignStr(last, (v) => Pt(v, a.cur))}<div style={{ fontSize: 10, color: p.dim }}>{a.updated ? Me(a.updated) : ""}</div></td>
              <td style={{ padding: "7px 4px", textAlign: "right", borderBottom: `1px solid ${p.ruleSoft}` }}><LOS_NWSpark pts={spark} color={d != null && d < 0 ? "var(--bad)" : "var(--good)"} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {rec ? (
        <div style={{ marginTop: 12, background: p.panel2, borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
          <div style={{ fontSize: 12, color: p.dim, lineHeight: 1.5 }}>Enter balances as of one date — today for a monthly update, or a past statement date to build history. Leave a field empty to skip that account. Enter debts as the amount owed.</div>
          <label style={{ fontSize: 11, color: p.dim }}>As of<input type="date" aria-label="Balance date" value={rd} max={today} onChange={(e) => e.target.value && setRd(e.target.value)} style={{ ...De, width: "100%", marginTop: 4 }} /></label>
          {accs.map((a) => { const prev = losAcctAt(a, rd); return (
            <label key={a.id} style={{ fontSize: 11, color: p.dim }}>{a.name} ({a.cur}){prev != null ? ` · was ${Pt(prev, a.cur)}` : ""}<input inputMode="decimal" aria-label={`Balance for ${a.name}`} value={vals[a.id] || ""} placeholder={prev != null ? String(prev) : "—"} onChange={(e) => setVals({ ...vals, [a.id]: e.target.value })} style={{ ...De, width: "100%", marginTop: 4, fontFamily: Q }} /></label>
          ); })}
          <button onClick={record} disabled={!Object.values(vals).some((v) => String(v).trim())} style={fe(true)}>Save balances for {Me(rd)}</button>
        </div>
      ) : null}
      {accs.some((a) => a.cur && a.cur !== Mt.currency) && !Mt.rate ? <div style={{ fontSize: 11, color: p.behind, marginTop: 8 }}>Set the USD/EUR exchange rate in Settings (or let the Health shortcut send it) to combine accounts in different currencies.</div> : null}
      <div style={{ fontSize: 10, color: p.dimmer, marginTop: 8 }}>Changes include deposits, withdrawals and newly added accounts as well as growth. Other currencies are converted at today's {Mt.currency === "USD" ? "EUR→USD" : "USD→EUR"} rate.</div>
    </LCard>
  );
}

function LOS_AcctType({ value, onChange }) {
  return (
    <label style={{ fontSize: 12, color: p.dim }}>Type
      <select aria-label="Account type" value={value || ""} onChange={(e) => onChange(e.target.value)} style={{ ...De, width: "100%", marginTop: 4 }}>
        <option value="">Choose…</option>
        {LOS_ACCT_TYPES.map((t) => <option key={t} value={t}>{t}{LOS_DEBT.has(t) ? " (debt)" : ""}</option>)}
      </select>
    </label>
  );
}
