// Familia Romana reader: the user's own PDF, stored as an artifact asset, rendered with pdf.js.
// Remembers the page (synced), maps chapters to pages, offers "mark chapter read", and Claude help on the current page.
const LOS_PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
let losPdfLibP = null;
function losPdfLib() {
  const load = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the PDF reader.")); document.head.appendChild(s); });
  if (!losPdfLibP) losPdfLibP = (async () => {
    if (!window.pdfjsLib) await load(LOS_PDFJS + "pdf.min.js");
    if (!window.pdfjsWorker) await load(LOS_PDFJS + "pdf.worker.min.js").catch(() => {});
    const lib = window.pdfjsLib;
    if (!lib) throw new Error("Couldn't load the PDF reader.");
    lib.GlobalWorkerOptions.workerSrc = LOS_PDFJS + "pdf.worker.min.js";
    return lib;
  })().catch((e) => { losPdfLibP = null; throw e; });
  return losPdfLibP;
}
const LOS_BOOK_DOCS = {};
async function losOpenBook(url) {
  if (!LOS_BOOK_DOCS[url]) LOS_BOOK_DOCS[url] = (async () => { const lib = await losPdfLib(); return lib.getDocument({ url }).promise; })().catch((e) => { delete LOS_BOOK_DOCS[url]; throw e; });
  return LOS_BOOK_DOCS[url];
}
// a book stored in several parts behaves like one document: global page n → (part, local page)
async function losOpenParts(parts) {
  const docs = await Promise.all(parts.map((pt) => losOpenBook(pt.url)));
  const offs = []; let tot = 0;
  docs.forEach((d) => { offs.push(tot); tot += d.numPages; });
  return {
    numPages: tot,
    getPage: (n) => { let k = docs.length - 1; while (k > 0 && n <= offs[k]) k--; return docs[k].getPage(n - offs[k]); },
  };
}
const LOS_PART_MAX = 19 * 1024 * 1024;
let losPdfLibWP = null;
function losPdfWriter() {
  if (!losPdfLibWP) losPdfLibWP = new Promise((res, rej) => {
    if (window.PDFLib) return res(window.PDFLib);
    const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js";
    s.onload = () => (window.PDFLib ? res(window.PDFLib) : rej(new Error("Couldn't load the PDF splitter.")));
    s.onerror = () => rej(new Error("Couldn't load the PDF splitter.")); document.head.appendChild(s);
  }).catch((e) => { losPdfLibWP = null; throw e; });
  return losPdfLibWP;
}
// split a big PDF into parts under the asset cap (page ranges sized by bytes; re-splits any part that's still too big)
async function losSplitPdf(file, onProg) {
  const { PDFDocument } = await losPdfWriter();
  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const n = src.getPageCount();
  const makePart = async (a, b) => { const d = await PDFDocument.create(); (await d.copyPages(src, Array.from({ length: b - a + 1 }, (_, i) => a + i))).forEach((pg) => d.addPage(pg)); return d.save({ useObjectStreams: true }); };
  const out = [];
  const queue = [];
  const k = Math.max(2, Math.ceil(file.size / (16 * 1024 * 1024)));
  for (let i = 0; i < k; i++) queue.push([Math.floor((i * n) / k), Math.floor(((i + 1) * n) / k) - 1]);
  while (queue.length) {
    const [a, b] = queue.shift();
    if (onProg) onProg(`Splitting pages ${a + 1}–${b + 1} of ${n}…`);
    const bytes = await makePart(a, b);
    if (bytes.length > LOS_PART_MAX && b > a) { const m = Math.floor((a + b) / 2); queue.unshift([a, m], [m + 1, b]); continue; }
    if (bytes.length > LOS_PART_MAX) throw new Error(`Page ${a + 1} alone is over 19 MB.`);
    out.push({ from: a + 1, to: b + 1, blob: new Blob([bytes], { type: "application/pdf" }) });
  }
  return out.sort((x, y) => x.from - y.from);
}
// find chapter openings from the PDF's text layer ("CAPITVLVM PRIMVM" / "CAPITVLVM XII"); skips contents/index pages
const LOS_ORD = (() => {
  const u = ["PRIMVM", "SECVNDVM", "TERTIVM", "QVARTVM", "QVINTVM", "SEXTVM", "SEPTIMVM", "OCTAVVM", "NONVM", "DECIMVM", "VNDECIMVM", "DVODECIMVM"];
  const m = {}; u.forEach((w, i) => { m[w] = i + 1; });
  ["TERTIVM", "QVARTVM", "QVINTVM", "SEXTVM", "SEPTIMVM"].forEach((w, i) => { m[w + " DECIMVM"] = 13 + i; });
  Object.assign(m, { DVODEVICESIMVM: 18, VNDEVICESIMVM: 19, VICESIMVM: 20, DVODETRICESIMVM: 28, VNDETRICESIMVM: 29, TRICESIMVM: 30 });
  [["VICESIMVM", 20], ["TRICESIMVM", 30]].forEach(([b, n]) => {
    ["PRIMVM", "SECVNDVM", "ALTERVM", "TERTIVM", "QVARTVM", "QVINTVM", "SEXTVM", "SEPTIMVM"].forEach((w) => { const k = { PRIMVM: 1, SECVNDVM: 2, ALTERVM: 2, TERTIVM: 3, QVARTVM: 4, QVINTVM: 5, SEXTVM: 6, SEPTIMVM: 7 }[w]; if (n + k <= 35) m[b + " " + w] = n + k; });
  });
  m["VNVM ET VICESIMVM"] = 21; m["VNVM ET TRICESIMVM"] = 31; m["ALTERVM ET VICESIMVM"] = 22; m["ALTERVM ET TRICESIMVM"] = 32; m["DVO ET VICESIMVM"] = 22; m["DVO ET TRICESIMVM"] = 32;
  return m;
})();
function losRomanToInt(r) { const v = { I: 1, V: 5, X: 10, L: 50 }; let t = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; if (!a) return null; t += a < b ? -a : a; } return t; }
function losChapterOn(t) {
  const m = t.match(/CAPITVLVM\s+([A-Z0-9]+)(?:\s+([A-Z]+))?(?:\s+([A-Z]+))?/);
  if (!m) return null;
  const [w1, w2, w3] = [m[1], m[2] || "", m[3] || ""];
  if (/^\d+$/.test(w1)) return Number(w1) <= 35 ? Number(w1) : null;
  if (LOS_ORD[`${w1} ${w2} ${w3}`]) return LOS_ORD[`${w1} ${w2} ${w3}`];
  if (LOS_ORD[`${w1} ${w2}`]) return LOS_ORD[`${w1} ${w2}`];
  if (LOS_ORD[w1]) return LOS_ORD[w1];
  if (/^[IVXL]+$/.test(w1)) { const n = losRomanToInt(w1); return n && n <= 35 ? n : null; }
  return null;
}
async function losFindChapters(doc, onProg) {
  const st = {};
  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const tc = await (await doc.getPage(i)).getTextContent();
      const t = tc.items.map((x) => x.str).join(" ").toUpperCase().replace(/U/g, "V").replace(/\s+/g, " ");
      if ((t.match(/CAPITVLVM/g) || []).length <= 2) { const n = losChapterOn(t); if (n && !st[n]) st[n] = i; }
    } catch (e) {}
    if (onProg && i % 10 === 0) onProg(i);
  }
  // keep only an increasing sequence (drops stray mentions)
  let last = 0; const out = {};
  for (let n = 1; n <= 35; n++) if (st[n] && st[n] > last) { out[n] = st[n]; last = st[n]; }
  return Object.keys(out).length ? out : null;
}
async function losPageJpeg(doc, n, maxPx = 1600) {
  const pg = await doc.getPage(n);
  const v0 = pg.getViewport({ scale: 1 });
  const vp = pg.getViewport({ scale: Math.min(3, maxPx / Math.max(v0.width, v0.height)) });
  const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
  await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
  return new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
}

function LOS_LaBook({ la, setLa, today }) {
  const { useState, useEffect, useRef } = l;
  const book = la.book || null;
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pageIn, setPageIn] = useState("");
  const [ask, setAsk] = useState("");
  const [mode, setMode] = useState("pensum");
  const [reply, setReply] = useState(null);
  const [thinking, setThinking] = useState(false);
  const cv = useRef(null), wrap = useRef(null), fileIn = useRef(null);
  const page = Math.max(1, Math.min((doc && doc.numPages) || (book && book.pages) || 1, (book && book.page) || 1));
  const starts = (book && book.starts) || {};
  const chOf = (pg) => { let c = 0; for (let n = 1; n <= 35; n++) if (starts[n] && starts[n] <= pg) c = n; return c; };
  const ch = chOf(page);
  const setBook = (patch) => setLa({ book: { ...(la.book || {}), ...patch } });

  // open the stored PDF
  useEffect(() => {
    if (!book || !(book.url || (book.parts && book.parts.length))) return;
    let live = true;
    setErr(null); setBusy("Opening your book…");
    (book.parts && book.parts.length ? losOpenParts(book.parts) : losOpenBook(book.url)).then((d) => { if (!live) return; setDoc(d); setBusy(null); if (!book.pages) setBook({ pages: d.numPages }); })
      .catch((e) => { if (live) { setErr((e && e.message) || "Couldn't open the PDF."); setBusy(null); } });
    return () => { live = false; };
  }, [book && (book.url || (book.parts || []).map((x) => x.url).join("|"))]);

  // render the current page
  useEffect(() => {
    if (!doc || !cv.current) return;
    let task = null, live = true;
    (async () => {
      const pg = await doc.getPage(page);
      const w = Math.max(280, (wrap.current && wrap.current.clientWidth) || 360);
      const v0 = pg.getViewport({ scale: 1 });
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const vp = pg.getViewport({ scale: (w / v0.width) * zoom * dpr });
      if (!live || !cv.current) return;
      const c = cv.current; c.width = vp.width; c.height = vp.height; c.style.width = vp.width / dpr + "px"; c.style.height = vp.height / dpr + "px";
      task = pg.render({ canvasContext: c.getContext("2d"), viewport: vp });
      await task.promise.catch(() => {});
    })().catch(() => {});
    return () => { live = false; try { task && task.cancel(); } catch (e) {} };
  }, [doc, page, zoom]);

  const go = (n) => { if (!doc) return; const pg = Math.max(1, Math.min(doc.numPages, n)); setBook({ page: pg, at: today }); setReply(null); };
  const upload = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    setErr(null);
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { setErr("Please choose the PDF file."); return; }
    const a = await or("assets");
    if (!a) { setErr("Uploading needs the Claude app (this view can't store files)."); return; }
    try {
      let pieces;
      if (f.size > LOS_PART_MAX) {
        setBusy(`Your PDF is ${(f.size / 1048576).toFixed(0)} MB — splitting it into parts under 19 MB…`);
        pieces = await losSplitPdf(f, setBusy);
      } else pieces = [{ from: 1, to: null, blob: f }];
      const old = [...((book && book.parts) || []), ...(book && book.id ? [{ id: book.id }] : [])];
      const parts = [];
      for (let i = 0; i < pieces.length; i++) {
        setBusy(`Uploading part ${i + 1} of ${pieces.length}…`);
        const r = await a.upload(pieces[i].blob, { type: "application/pdf" });
        parts.push({ id: r.id, url: r.url, size: r.sizeBytes || pieces[i].blob.size });
      }
      for (const o of old) { try { await a.delete(o.id); } catch (x) {} }
      setBusy("Finding chapters…");
      const d = await losOpenParts(parts);
      const found = await losFindChapters(d, (i) => setBusy(`Finding chapters… page ${i} of ${d.numPages}`)).catch(() => null);
      const st = found || {};
      setLa({ book: { parts, url: null, id: null, name: f.name, size: f.size, pages: d.numPages, page: st[1] || 1, starts: st, auto: Object.keys(st).length >= 35, added: today } });
      setDoc(d);
    } catch (x) { setErr("Upload failed: " + ((x && (x.message || x.code)) || "unknown error")); }
    setBusy(null);
  };
  const markStart = (n) => setBook({ starts: { ...starts, [n]: page } });
  const nextUnmapped = (() => { for (let n = 1; n <= 35; n++) if (!starts[n]) return n; return null; })();
  // finished-chapter prompt: you're on the first page of a later chapter and the previous one isn't ticked
  const prevCh = ch > 1 && starts[ch] === page ? ch - 1 : null;
  const llPrev = prevCh ? (la.ll || {})[prevCh] || {} : null;
  const markRead = (n) => { const ll = la.ll || {}; setLa({ ll: { ...ll, [n]: { ...(ll[n] || {}), r: true, at: today } } }); };

  const askClaude = async () => {
    if (!doc) return;
    setThinking(true); setReply(null);
    try {
      const s = await or("sample");
      if (!s) throw new Error("Claude isn't available in this view.");
      // prefer the page's own text (works everywhere, no image needed); fall back to a page image for scans
      let pageText = "";
      try {
        const tc = await (await doc.getPage(page)).getTextContent();
        let lastY = null;
        pageText = tc.items.map((it) => { const y = it.transform ? Math.round(it.transform[5]) : null; const br = lastY !== null && y !== null && Math.abs(y - lastY) > 3 ? "\n" : ""; lastY = y; return br + it.str + (it.hasEOL ? "\n" : ""); }).join("").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
      } catch (e) {}
      const useText = pageText.replace(/\s/g, "").length >= 120;
      const src = useText ? `Here is the text of page ${page}` : `The image is page ${page}`;
      const ctx = `${src} of Hans Ørberg's Lingua Latina per se illustrata: Familia Romana${ch ? `, chapter ${ch}` : ""}, from the learner's own copy. The learner is an adult English speaker (fluent in Italian, learning German) working toward reading Roman historians. They have finished chapters up to about ${Math.max(0, ch - 1)}.${useText ? `\n\nPAGE TEXT:\n"""${pageText.slice(0, 9000)}"""` : ""}`;
      const prompt = mode === "pensum"
        ? `${ctx}\nThey answered the Pensum exercise(s) on this page as follows:\n"""${ask}"""\nCheck each answer against the page. For each item: ✓ if correct; otherwise give the correct form and a one-line reason (case, number, gender, conjugation, word). Be concise; finish with one sentence on the pattern to review. Do not reproduce the page's text beyond the specific words being corrected.`
        : `${ctx}\nTheir question about this page: """${ask}"""\nAnswer briefly and clearly. Explain grammar in English using only what Ørberg has introduced so far where possible; quote at most the single sentence being discussed.`;
      let r;
      if (useText) r = await s(prompt, { cache: false });
      else {
        const img = await losPageJpeg(doc, page);
        try { r = await s(prompt, { images: [img], cache: false }); }
        catch (x) {
          if (x && /images_unavailable|image_rejected/.test(x.code || "")) throw new Error("This page is a scanned image without searchable text, and this view can't send images to Claude. Open Life OS in the Claude app on your phone or the desktop app and try again.");
          throw x;
        }
      }
      setReply((r && r.text) || "No reply.");
    } catch (x) { setReply("⚠ " + ((x && (x.message || x.code)) || "Something went wrong.")); }
    setThinking(false);
  };

  const btn = (on) => ({ ...fe(!!on, true), minHeight: 36 });
  if (!book || !(book.url || (book.parts && book.parts.length))) {
    return (
      <div style={{ background: p.panel2, borderRadius: 12, padding: 14, display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Read your copy here</div>
        <div style={{ fontSize: 13, lineHeight: 1.5, color: p.dim }}>Upload your Familia Romana PDF once and it opens here on every device, at the page you left off. Chapters are found automatically when the PDF has searchable text, and Claude can check your Pensa or explain a sentence on the page you're on. The file is stored privately inside Life OS; large PDFs are split into parts automatically on your device first — keep Life OS unshared, since the book will be in it.</div>
        <input ref={fileIn} type="file" accept="application/pdf,.pdf" onChange={upload} style={{ display: "none" }} />
        <div><button onClick={() => fileIn.current && fileIn.current.click()} disabled={!!busy} style={fe(true, false)}>{busy || "Upload PDF"}</button></div>
        {err ? <div style={{ fontSize: 13, color: p.behind }}>{err}</div> : null}
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <button aria-label="Previous page" onClick={() => go(page - 1)} disabled={page <= 1} style={btn(false)}>‹</button>
        <span style={{ fontFamily: Q, fontSize: 12, color: p.dim, minWidth: 92, textAlign: "center" }}>p. {page} / {(doc && doc.numPages) || book.pages || "…"}</span>
        <button aria-label="Next page" onClick={() => go(page + 1)} disabled={!doc || page >= doc.numPages} style={btn(false)}>›</button>
        <input aria-label="Go to page" inputMode="numeric" value={pageIn} placeholder="go to" onChange={(e) => setPageIn(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => { if (e.key === "Enter" && pageIn) { go(Number(pageIn)); setPageIn(""); } }} style={{ ...De, width: 70, minHeight: 36, fontSize: 13 }} />
        <span style={{ flex: 1 }} />
        {[1, 1.5, 2].map((z) => <button key={z} aria-pressed={zoom === z} onClick={() => setZoom(z)} style={{ ...btn(zoom === z), padding: "0 9px" }}>{z === 1 ? "Fit" : z + "×"}</button>)}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <select aria-label="Jump to chapter" value={ch || ""} onChange={(e) => { const n = Number(e.target.value); if (starts[n]) go(starts[n]); }} style={{ ...De, minHeight: 36, fontSize: 13, flex: "1 1 180px" }}>
          <option value="">{ch ? "" : "Jump to chapter…"}</option>
          {LOS_LL.map((t, i) => starts[i + 1] ? <option key={i} value={i + 1}>{LOS_ROMAN(i + 1)} · {t} (p. {starts[i + 1]})</option> : null)}
        </select>
        {nextUnmapped && !Object.values(starts).includes(page) ? <button onClick={() => markStart(nextUnmapped)} style={btn(false)}>This page starts Ch. {LOS_ROMAN(nextUnmapped)}</button> : null}
      </div>
      {Object.keys(starts).length < 35 ? <div style={{ fontSize: 11, color: p.dimmer }}>{Object.keys(starts).length ? `${Object.keys(starts).length}/35 chapters found automatically. ` : "Your PDF has no searchable text, so chapters are mapped by hand. "}Page to the first page of a missing chapter and tap "This page starts…".</div> : null}
      {prevCh && llPrev && !llPrev.r ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center", background: p.camelSoft, borderRadius: 10, padding: "8px 10px", fontSize: 13 }}>
          <span style={{ flex: 1 }}>Finished Chapter {LOS_ROMAN(prevCh)}?</span>
          <button onClick={() => markRead(prevCh)} style={fe(true, true)}>✓ Mark read</button>
        </div>
      ) : null}
      <div ref={wrap} style={{ borderRadius: 10, overflow: "auto", background: "#fff", maxHeight: "78vh", border: `1px solid ${p.rule}` }}>
        {busy ? <div style={{ padding: 30, fontSize: 13, color: "#555" }}>{busy}</div> : null}
        <canvas ref={cv} aria-label={`Familia Romana page ${page}`} style={{ display: busy ? "none" : "block", margin: "0 auto" }} />
      </div>
      {err ? <div style={{ fontSize: 13, color: p.behind }}>{err}</div> : null}
      <div style={{ background: p.panel2, borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: p.dim, alignSelf: "center" }}>Claude can:</span>
          <button aria-pressed={mode === "pensum"} onClick={() => { setMode("pensum"); setReply(null); }} style={btn(mode === "pensum")}>{mode === "pensum" ? "✓ " : ""}Check my Pensum</button>
          <button aria-pressed={mode === "ask"} onClick={() => { setMode("ask"); setReply(null); }} style={btn(mode === "ask")}>{mode === "ask" ? "✓ " : ""}Answer a question</button>
        </div>
        <textarea aria-label={mode === "pensum" ? "Your Pensum answers" : "Your question"} value={ask} onChange={(e) => setAsk(e.target.value)} rows={4} placeholder={mode === "pensum" ? "Type your answers in order, e.g.\nA: Iūlius, Aemilia, puerī…\nB: …" : "e.g. Why is it 'servī' here and not 'servus'?"} style={{ ...De, minHeight: 90, padding: 10, fontSize: 14, width: "100%", fontFamily: "inherit" }} />
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={askClaude} disabled={thinking || !ask.trim() || !doc} style={fe(true, true)}>{thinking ? "Claude is reading the page…" : mode === "pensum" ? "Check answers" : "Ask Claude"}</button>
          <span style={{ fontSize: 11, color: p.dimmer }}>{mode === "pensum" ? "Type your answers above, then check. " : ""}Claude reads only this page.</span>
        </div>
        {reply ? <div style={{ fontSize: 14, lineHeight: 1.55, whiteSpace: "pre-wrap", background: p.panel, borderRadius: 10, padding: 10 }}>{reply}</div> : null}
      </div>
      <details style={{ fontSize: 12, color: p.dim }}>
        <summary style={{ cursor: "pointer" }}>Book file</summary>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}>
          <span>{book.name} · {book.size ? (book.size / 1048576).toFixed(1) + " MB" : ""}{book.parts && book.parts.length > 1 ? ` in ${book.parts.length} parts` : ""} · {Object.keys(starts).length}/35 chapters mapped</span>
          <input ref={fileIn} type="file" accept="application/pdf,.pdf" onChange={upload} style={{ display: "none" }} />
          <button onClick={() => fileIn.current && fileIn.current.click()} style={btn(false)}>Replace PDF</button>
          <button onClick={() => setBook({ starts: {}, auto: false })} style={btn(false)}>Re-map chapters</button>
        </div>
      </details>
    </div>
  );
}
