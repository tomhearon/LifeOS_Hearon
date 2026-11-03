// Inventory additions ported from the standalone home-inventory app:
// 1) colour-spectrum shelf fitting for a whole bookcase (neutrals as a light→dark ramp after the rainbow)
// 2) valuables insurance report (HTML with photos + CSV), saved via the downloads capability.

const LOS_SPINE = { red: "#8B2E2A", orange: "#B5652A", yellow: "#C9A227", green: "#3E6B45", teal: "#2F6B68", blue: "#2F4F7F", purple: "#5B3F6B", pink: "#A8566E", brown: "#6B4A2E", black: "#2A2826", white: "#D8D2C4", grey: "#77726A", gray: "#77726A", cream: "#CFC3A5" };
function losSpineHex(it) {
  const c = String(it.color || it.spine || "").trim().toLowerCase();
  if (!c) return null;
  if (/^#[0-9a-f]{6}$/.test(c)) return c;
  return LOS_SPINE[c] || null;
}
function losHSL(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, d = mx - mn;
  const S = d === 0 ? 0 : d / (1 - Math.abs(2 * L - 1));
  let H = 0;
  if (d) H = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (H * 60 + 360) % 360, s: S, l: L };
}
// sort keys: rainbow = hue bands (red→pink), then neutrals light→dark; unknown colours last
function losSpectrumSort(books, mode) {
  const key = (b) => {
    const hex = losSpineHex(b);
    if (!hex) return [3, 0, 0];
    const { h, s, l: L } = losHSL(hex);
    if (mode === "light") return [0, -L, h];
    if (mode === "dark") return [0, L, h];
    const nm = String(b.color || "").toLowerCase();
    const neutral = ["white", "cream", "grey", "gray", "black", "brown", "beige", "silver"].includes(nm) || s < 0.18 || L < 0.12 || L > 0.9;
    if (neutral) return [1, -L, 0];
    const hh = (h + 15) % 360; // start the rainbow at red (hues just below 360° wrap to the front)
    return [0, hh, -L];
  };
  return books.slice().sort((a, b) => { const A = key(a), B = key(b); for (let i = 0; i < 3; i++) if (A[i] !== B[i]) return A[i] - B[i]; return String(a.title || "").localeCompare(String(b.title || "")); });
}

function LOS_SpectrumFit({ kase, shelves, items, upsertMany }) {
  const { useState } = l;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("rainbow");
  const [spread, setSpread] = useState("keep");
  const [undo, setUndo] = useState(null);
  if (!kase || !shelves || !shelves.length) return null;
  const order = shelves.slice().sort((a, b) => (a.row || 0) - (b.row || 0) || (a.col || 0) - (b.col || 0));
  const ids = new Set(order.map((s) => s.id));
  const books = items.filter((it) => ids.has(it.placeId));
  if (books.length < 2 && !undo) return null;
  const counts = order.map((s) => books.filter((b) => b.placeId === s.id).length);
  const sorted = losSpectrumSort(books, mode);
  const caps = spread === "even" ? order.map((_, i) => Math.floor(books.length / order.length) + (i < books.length % order.length ? 1 : 0)) : counts;
  const plan = []; let k = 0;
  order.forEach((s, i) => { const n = caps[i]; plan.push({ s, books: sorted.slice(k, k + n) }); k += n; });
  if (k < sorted.length) plan[plan.length - 1].books.push(...sorted.slice(k));
  const noColour = books.filter((b) => !losSpineHex(b)).length;
  const apply = () => {
    setUndo(books.map((b) => ({ ...b })));
    const out = [];
    plan.forEach(({ s, books: bs }) => bs.forEach((b, pos) => out.push({ ...b, placeId: s.id, pos })));
    upsertMany(out);
    setOpen(false);
  };
  const chip = (on) => ({ ...fe(on, true), minHeight: 32 });
  return (
    <LCard>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <LLabel tip="Re-shelves every book in this bookcase as one continuous colour run from the top-left shelf to the bottom-right. Neutral spines (white, cream, grey, black) follow the rainbow as a light-to-dark ramp. You see the plan before anything moves." style={{ marginBottom: 0 }}>Colour-fit · {kase.name}</LLabel>
        <div style={{ display: "flex", gap: 6 }}>
          {undo ? <button onClick={() => { upsertMany(undo); setUndo(null); }} style={chip(false)}>Undo</button> : null}
          <button onClick={() => setOpen(!open)} style={chip(!open)}>{open ? "Close" : "🌈 Arrange by colour"}</button>
        </div>
      </div>
      {open ? (
        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[["rainbow", "Rainbow"], ["light", "Light → dark"], ["dark", "Dark → light"]].map(([k2, t]) => <button key={k2} aria-pressed={mode === k2} onClick={() => setMode(k2)} style={chip(mode === k2)}>{t}</button>)}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[["keep", "Keep each shelf's count"], ["even", "Spread evenly"]].map(([k2, t]) => <button key={k2} aria-pressed={spread === k2} onClick={() => setSpread(k2)} style={chip(spread === k2)}>{t}</button>)}
          </div>
          {noColour ? <div style={{ fontSize: 12, color: p.behind }}>{noColour} of {books.length} books have no spine colour yet, so they go at the end. Use <b>Shelf photo</b> to read spine colours, or set a colour on each book.</div> : null}
          <div style={{ background: "#2B1F16", borderRadius: 6, padding: 8, display: "grid", gap: 6 }}>
            {plan.map(({ s, books: bs }) => (
              <div key={s.id}>
                <div style={{ fontFamily: Q, fontSize: 9, color: "#D8C9B3", marginBottom: 2 }}>{(s.name || "").toUpperCase()} · {bs.length}</div>
                <div style={{ display: "flex", gap: 1, height: 34, alignItems: "flex-end", background: "#3A2A1D", padding: "2px 2px 0", borderRadius: 2, overflow: "hidden" }}>
                  {bs.map((b) => <div key={b.id} title={b.title} style={{ flex: "1 1 0", maxWidth: 14, minWidth: 3, height: 30, borderRadius: "2px 2px 0 0", background: losSpineHex(b) || "repeating-linear-gradient(45deg,#555 0 3px,#777 3px 6px)" }} />)}
                </div>
              </div>
            ))}
          </div>
          <button onClick={apply} style={fe(true)}>Apply to {books.length} books</button>
        </div>
      ) : null}
    </LCard>
  );
}

// ---- valuables insurance report
async function losInvReport(items, places, cur) {
  const pathOf = (id) => { const out = []; let p2 = places.find((x) => x.id === id), n = 0; while (p2 && n++ < 8) { out.unshift(p2.name); p2 = places.find((x) => x.id === p2.parent); } return out.join(" › "); };
  const vals = items.filter((it) => (it.type || "valuable") !== "book" || Number(it.value) > 0).filter((it) => it.type === "valuable" || Number(it.value) > 0);
  const toData = async (url) => {
    if (!url) return null;
    if (url.startsWith("data:")) return url;
    try {
      const blob = await (await fetch(url)).blob();
      const bmp = await new Promise((res, rej) => { const im = new Image(); const u = URL.createObjectURL(blob); im.onload = () => { res(im); URL.revokeObjectURL(u); }; im.onerror = rej; im.src = u; });
      const sc = Math.min(1, 360 / Math.max(bmp.naturalWidth, bmp.naturalHeight));
      const cv = document.createElement("canvas"); cv.width = Math.round(bmp.naturalWidth * sc); cv.height = Math.round(bmp.naturalHeight * sc);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      return cv.toDataURL("image/jpeg", 0.75);
    } catch (e) { return null; }
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rows = [];
  let total = 0;
  for (const it of vals) {
    const v = Number(String(it.value || "").replace(",", ".")) || 0, q = Number(it.qty) || 1;
    total += v * q;
    rows.push({ it, v, q, room: pathOf(it.placeId), img: await toData(it.photo) });
  }
  rows.sort((a, b) => b.v * b.q - a.v * a.q);
  const money = (n) => new Intl.NumberFormat(cur === "EUR" ? "de-DE" : "en-US", { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(n);
  const date = new Date().toISOString().slice(0, 10);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Household inventory ${date}</title><style>body{font:13px system-ui,sans-serif;color:#222;margin:24px}h1{font-size:20px;margin:0 0 4px}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#666}td.n{text-align:right;white-space:nowrap}img{width:90px;height:auto;border-radius:4px}.tot{font-weight:700}@media print{body{margin:10mm}}</style></head><body>
<h1>Household inventory — valuables</h1><div>Prepared ${date} · ${rows.length} items · total declared value ${money(total)}</div><br>
<table><thead><tr><th>Photo</th><th>Item</th><th>Category</th><th>Location</th><th>Year</th><th>Serial no.</th><th>Qty</th><th>Value</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${r.img ? `<img src="${r.img}" alt="">` : ""}</td><td><b>${esc(r.it.title)}</b><br>${esc(r.it.subtitle)}${r.it.notes ? `<br><i>${esc(r.it.notes)}</i>` : ""}</td><td>${esc(r.it.category)}</td><td>${esc(r.room)}</td><td>${esc(r.it.year)}</td><td>${esc(r.it.serial)}</td><td class="n">${r.q}</td><td class="n">${money(r.v * r.q)}</td></tr>`).join("\n")}
<tr><td colspan="7" class="tot">Total</td><td class="n tot">${money(total)}</td></tr></tbody></table>
<p style="color:#777;font-size:11px">Values are owner-declared replacement estimates in ${esc(cur)}. Keep receipts and photos with this list.</p></body></html>`;
  const csvEsc = (s) => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;
  const csv = ["Item,Brand/model,Category,Location,Year,Serial,Qty,Value (" + cur + "),Notes", ...rows.map((r) => [r.it.title, r.it.subtitle, r.it.category, r.room, r.it.year, r.it.serial, r.q, (r.v * r.q).toFixed(2), r.it.notes].map(csvEsc).join(","))].join("\n");
  return { html, csv, n: rows.length, total, date, money };
}

function LOS_InvReport({ items, places }) {
  const { useState } = l;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const vals = items.filter((it) => it.type === "valuable" || Number(it.value) > 0);
  const total = vals.reduce((s, it) => s + (Number(String(it.value || "").replace(",", ".")) || 0) * (Number(it.qty) || 1), 0);
  const save = async (kind) => {
    setBusy(true); setMsg(null);
    try {
      const r = await losInvReport(items, places, Mt.currency);
      const dl = await or("downloads");
      const name = `household-inventory-${r.date}.${kind}`;
      const data = kind === "html" ? r.html : r.csv;
      if (dl) { await dl.save({ filename: name, data: new Blob([data], { type: kind === "html" ? "text/html" : "text/csv" }) }); setMsg(`Saved ${name} · ${r.n} items · ${r.money(r.total)}`); }
      else { await navigator.clipboard.writeText(data); setMsg("Downloads aren't available in this view — copied to the clipboard instead."); }
    } catch (e) { setMsg((e && (e.message || e.code)) || "Couldn't build the report."); }
    setBusy(false);
  };
  return (
    <LCard>
      <LLabel tip="An insurer-ready list of your valuables: photo, description, room, year, serial number, quantity and declared value, sorted by value. The HTML version prints cleanly (open it, then print to PDF); the CSV opens in Excel or Numbers.">Insurance report</LLabel>
      <div style={{ fontSize: 13, color: p.dim }}>{vals.length} valuables · declared total {Pt(total, Mt.currency)}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button disabled={busy || !vals.length} onClick={() => save("html")} style={fe(true, true)}>{busy ? "Building…" : "Download report (HTML, with photos)"}</button>
        <button disabled={busy || !vals.length} onClick={() => save("csv")} style={fe(false, true)}>CSV</button>
      </div>
      {msg ? <div style={{ fontSize: 12, color: p.dim, marginTop: 8 }}>{msg}</div> : null}
    </LCard>
  );
}
