// Money › Medical claims (ported from life-os-claims.jsx).
// Storage: cfg (members, settings) in the synced doc "claimscfg"; bills and claims as per-item docs in
// data/users/{uid}/claims/{medbills|claims} (sync across devices); bill documents as artifact assets.
const LOS_CL = (() => {
  const useState = (...a) => l.useState(...a), useRef = (...a) => l.useRef(...a);
  const ENVOY_FILE_LIMIT = 6 * 1024 * 1024;
  const CATEGORIES = ["Doctor", "Specialist", "Dental", "Pharmacy", "Hospital", "Lab / imaging", "Therapy", "Vision", "Other"];
  const DOC_KINDS = { invoice: "Invoice", proof: "Proof of payment", both: "Invoice + proof", eob: "Envoy EOB", other: "Other" };
  const CHANNELS = { app: "Envoy app (photo claim)", web: "Envoy website", post: "Post / fax" };
  const STAGES = {
    need: { label: "Missing info", color: "bad", order: 0 },
    ready: { label: "Ready to claim", color: "acc", order: 1 },
    submitted: { label: "Submitted", color: "admin", order: 2 },
    appeal: { label: "Appeal", color: "learn", order: 3 },
    partial: { label: "Part-paid", color: "money", order: 4 },
    denied: { label: "Denied", color: "bad", order: 5 },
    paid: { label: "Paid", color: "good", order: 6 },
  };
  const CLAIM_STATES = ["submitted", "paid", "partial", "denied", "appeal"];
  const BLANK = { v: 1, members: [{ id: "m1", name: "Tom" }, { id: "m2", name: "Spouse" }, { id: "m3", name: "Child" }], settings: { deadlineDays: 365, warnDays: 60, chaseDays: 30, fx: 1.08 } };
  const cfgOf = (c) => ({ ...BLANK, ...(c || {}), members: (c && c.members && c.members.length ? c.members : BLANK.members), settings: { ...BLANK.settings, ...((c && c.settings) || {}) } });

  const uid = () => Math.random().toString(36).slice(2, 10);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pretty = (iso) => { if (!iso) return "—"; const [y, m, d] = iso.split("-"); return `${d} ${MON[+m - 1]} ${y.slice(2)}`; };
  const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
  const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return Number.isFinite(n) ? n : 0; };
  const money = (n, cur = "USD") => (cur === "USD" ? "$" : cur === "EUR" ? "€" : cur + " ") + (Math.round(num(n) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const kb = (bytes) => (bytes > 1048576 ? (bytes / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB");
  const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  function parseJson(text) {
    const clean = String(text || "").replace(/```json|```/g, "").trim();
    const start = clean.search(/[[{]/);
    if (start < 0) throw new Error("The reply contained no data.");
    const end = Math.max(clean.lastIndexOf("]"), clean.lastIndexOf("}"));
    return JSON.parse(clean.slice(start, end + 1));
  }
  async function askClaude(prompt, images) {
    const s = await or("sample");
    if (!s) throw new Error("Claude isn't available in this view — open Life OS in the Claude app.");
    const opts = { cache: false };
    if (images && images.length) {
      const lim = await s.limits().catch(() => null);
      opts.images = images.slice(0, Math.max(1, (lim && lim.images && lim.images.maxCount) || 4));
    }
    let r;
    try { r = await s(prompt, opts); }
    catch (x) { if (x && /images_unavailable/.test(x.code || "")) throw new Error("This view can't send images to Claude — open Life OS in the Claude app."); throw x; }
    if (!r || !String(r.text || "").trim()) throw new Error("Claude returned an empty reply.");
    return r.text;
  }

  // ---- files: images → JPEG (≤2000 px); PDFs kept as-is, pages rendered to JPEG only for reading
  async function shrinkImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(/heic|heif/i.test(file.type + file.name) ? "This view can't open HEIC. On iPhone: Settings › Camera › Formats › Most Compatible." : "That image couldn't be decoded — JPEG, PNG or PDF work best.")); i.src = url; });
      const sc = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
      return blob;
    } finally { URL.revokeObjectURL(url); }
  }
  async function readFile(file) {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return { name: file.name, type: "application/pdf", blob: file, bytes: file.size };
    const blob = await shrinkImage(file);
    return { name: file.name.replace(/\.\w+$/, "") + ".jpg", type: "image/jpeg", blob, bytes: blob.size };
  }
  const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  let pdfReady = null;
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the PDF reader.")); document.head.appendChild(s); });
  async function pdfLib() {
    if (!pdfReady) pdfReady = (async () => {
      await loadScript(PDFJS + "pdf.min.js");
      await loadScript(PDFJS + "pdf.worker.min.js").catch(() => {});
      const lib = window.pdfjsLib;
      if (!lib) throw new Error("Couldn't load the PDF reader.");
      lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
      return lib;
    })().catch((e) => { pdfReady = null; throw e; });
    return pdfReady;
  }
  async function pdfToImages(blob, max = 3) {
    const lib = await pdfLib();
    const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    const out = [];
    for (let i = 1; i <= Math.min(max, doc.numPages); i++) {
      const pg = await doc.getPage(i);
      const vp0 = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: Math.min(2.5, 1600 / Math.max(vp0.width, vp0.height)) });
      const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      out.push(await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85)));
    }
    return out;
  }
  // store a document as an artifact asset → { id, url, name, type, kind, bytes }
  async function storeDoc(f) {
    const a = await or("assets");
    if (!a) throw new Error("Document storage isn't available in this view (open Life OS in the Claude app to attach files).");
    const r = await a.upload(f.blob);
    return { id: r.id, url: r.url, name: f.name, type: f.type, kind: f.kind, bytes: r.sizeBytes || f.bytes, added: new Date().toISOString().slice(0, 10) };
  }
  async function dropDoc(d) { try { const a = await or("assets"); if (a && d && d.id) await a.delete(d.id); } catch (e) {} }
  const docUrl = (d) => d.url || (d.id ? "/_blob/" + d.id : null);
  function openDoc(d) {
    const u = docUrl(d); if (!u) return;
    const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; a.download = d.name || "document";
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---- Claude tasks
  async function extractBill(files, members) {
    const imgs = [];
    for (const f of files.slice(0, 4)) {
      if (f.type === "application/pdf") (await pdfToImages(f.blob, 3)).forEach((b) => imgs.push(b));
      else imgs.push(f.blob);
    }
    const prompt = `The attached images are pages/photos of documents for ONE medical bill (usually a German "Rechnung" from a doctor, dentist, pharmacy or hospital, possibly with a bank transfer or card receipt as proof of payment). Extract the details for an insurance reimbursement claim.
Reply with ONLY a JSON object, no prose:
{"provider":string,"invoiceNo":string|null,"invoiceDate":"YYYY-MM-DD"|null,"serviceDate":"YYYY-MM-DD"|null,"serviceDateTo":"YYYY-MM-DD"|null,"patient":string|null,"amount":number|null,"currency":"EUR"|"USD"|string,"category":one of ${CATEGORIES.map((c) => `"${c}"`).join("|")},"summary":string,"hasProofOfPayment":boolean,"paidDate":"YYYY-MM-DD"|null,"dueDate":"YYYY-MM-DD"|null}
Rules: amount is the total the patient owes ("Rechnungsbetrag"/"Gesamtbetrag"/"zu zahlen"), as a number with a dot decimal. serviceDate is the first treatment date ("Behandlungsdatum"/"Leistungsdatum"); serviceDateTo only if a range. hasProofOfPayment is true only if a payment confirmation, receipt stamp ("bezahlt", "Betrag erhalten") or bank transfer record is visible. summary is max 12 words in English describing the service — no diagnosis codes. Family members on this policy: ${members.map((m) => m.name).join(", ")}. Never invent values that aren't legible; use null.`;
    return parseJson(await askClaude(prompt, imgs));
  }
  async function parseEnvoyStatus(text, claims, bills) {
    const known = claims.map((c) => ({ ref: c.ref || null, submitted: c.submittedDate, total: (c.billIds || []).map((id) => bills.find((b) => b.id === id)).filter(Boolean).reduce((s, b) => s + num(b.amount), 0) }));
    const out = await askClaude(`Below is text copied from the Cigna Envoy "My Claims" page. Extract each claim listed.
Reply with ONLY a JSON array: [{"ref":string|null,"status":"submitted"|"paid"|"partial"|"denied"|"appeal","submittedDate":"YYYY-MM-DD"|null,"paidDate":"YYYY-MM-DD"|null,"billed":number|null,"billedCurrency":string|null,"paidUSD":number|null,"note":string}]
Map Envoy wording: received/in progress/pending/under review → submitted; paid/finalised with full payment → paid; partially paid → partial; declined/rejected/not covered → denied. paidUSD only if a USD reimbursement amount is shown. note: max 12 words (e.g. reason for denial, info requested).
For reference, claims already in the tracker: ${JSON.stringify(known)}

ENVOY TEXT:
${text.slice(0, 12000)}`);
    const arr = parseJson(out);
    return Array.isArray(arr) ? arr : [arr];
  }

  // ---- derived state
  function billInfo(b, claims, settings, today) {
    const claim = claims.find((c) => (c.billIds || []).includes(b.id)) || null;
    const kinds = new Set((b.docs || []).map((d) => d.kind));
    const missing = [];
    if (!num(b.amount)) missing.push("amount");
    if (!b.serviceDate) missing.push("service date");
    if (!kinds.has("invoice") && !kinds.has("both")) missing.push("invoice");
    if (!kinds.has("proof") && !kinds.has("both") && !b.proofOnInvoice) missing.push("proof of payment");
    const stage = claim ? claim.status : missing.length ? "need" : "ready";
    const deadline = b.serviceDate ? addDays(b.serviceDate, num(settings.deadlineDays) || 365) : null;
    const daysLeft = deadline ? daysBetween(today, deadline) : null;
    return { claim, missing, stage, deadline, daysLeft };
  }
  function infoMap(bills, claims, cfg, today) { return Object.fromEntries(bills.map((b) => [b.id, billInfo(b, claims, cfg.settings, today)])); }
  const sumBills = (arr, fx) => arr.reduce((s, b) => s + (b.currency === "USD" ? num(b.amount) / (num(fx) || 1.08) : num(b.amount)), 0);

  // ---- UI parts (app theme)
  const Label = ({ children, style }) => <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: p.dimmer, ...style }}>{children}</div>;
  const Card = ({ children, tone = "money", style }) => <LCard style={{ borderLeft: `3px solid var(--${tone})`, ...style }}>{children}</LCard>;
  const Btn = ({ children, onClick, kind = "ghost", disabled, style, title }) => (
    <button onClick={onClick} disabled={disabled} title={title} style={{ ...fe(kind === "primary", false), ...(kind === "danger" ? { background: "transparent", color: p.behind, border: `1px solid ${p.behind}` } : {}), opacity: disabled ? 0.45 : 1, cursor: disabled ? "default" : "pointer", ...style }}>{children}</button>
  );
  const Chip = ({ on, onClick, children, color = "acc" }) => (
    <button onClick={onClick} aria-pressed={!!on} style={{ fontFamily: MONO, fontSize: 11, padding: "7px 11px", minHeight: 34, borderRadius: 999, cursor: "pointer", background: on ? `var(--${color})` : "transparent", color: on ? p.ground : p.dim, border: `1px solid ${on ? `var(--${color})` : p.rule}`, whiteSpace: "nowrap" }}>{children}</button>
  );
  const StageTag = ({ stage }) => { const s = STAGES[stage] || STAGES.need; return <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: `var(--${s.color})`, border: `1px solid var(--${s.color})`, borderRadius: 4, padding: "2px 6px", whiteSpace: "nowrap" }}>{s.label}</span>; };
  const inputStyle = { ...De, width: "100%", background: p.panel2 };
  const Field = ({ label, children, span = 1 }) => <label style={{ display: "block", gridColumn: span > 1 ? "1 / -1" : "auto", minWidth: 0 }}><Label style={{ marginBottom: 5 }}>{label}</Label>{children}</label>;
  const Stat = ({ label, value, sub, tone }) => (
    <div style={{ background: p.panel, border: `1px solid ${p.rule}`, borderRadius: 12, padding: "14px 14px 12px" }}>
      <Label>{label}</Label>
      <div style={{ fontFamily: li, fontSize: 24, fontWeight: 600, marginTop: 6, color: tone ? `var(--${tone})` : p.ink }}>{value}</div>
      {sub ? <div style={{ fontFamily: MONO, fontSize: 10, color: p.dim, marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
  const Copy = ({ text }) => {
    const [ok, setOk] = useState(false);
    return <button onClick={async () => { try { await navigator.clipboard.writeText(String(text == null ? "" : text)); setOk(true); setTimeout(() => setOk(false), 1100); } catch (e) {} }} style={{ fontFamily: MONO, fontSize: 10, background: "transparent", border: `1px solid ${p.rule}`, color: ok ? p.sage : p.dim, borderRadius: 6, padding: "5px 8px", cursor: "pointer", minWidth: 54, minHeight: 32 }}>{ok ? "✓" : "COPY"}</button>;
  };
  const Sheet = ({ title, onClose, children }) => (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 120, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title} style={{ background: p.ground, color: p.ink, width: "100%", maxWidth: 760, maxHeight: "92vh", overflowY: "auto", borderRadius: "16px 16px 0 0", border: `1px solid ${p.rule}`, padding: "18px 16px calc(28px + env(safe-area-inset-bottom, 0px))", boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontFamily: li, fontSize: 20, fontWeight: 600 }}>{title}</div>
          <button onClick={onClose} aria-label="Close" style={{ background: "transparent", border: "none", color: p.dim, fontSize: 22, cursor: "pointer", minWidth: 44, minHeight: 44 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );

  function BillForm({ bill, members, onChange }) {
    const set = (k, v) => onChange({ ...bill, [k]: v });
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        <Field label="Patient"><select style={inputStyle} value={bill.member} onChange={(e) => set("member", e.target.value)}>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
        <Field label="Provider" span={2}><input style={inputStyle} value={bill.provider} onChange={(e) => set("provider", e.target.value)} placeholder="Dr. med. …" /></Field>
        <Field label="Category"><select style={inputStyle} value={bill.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Service date"><input type="date" style={inputStyle} value={bill.serviceDate || ""} onChange={(e) => set("serviceDate", e.target.value)} /></Field>
        <Field label="Service to (optional)"><input type="date" style={inputStyle} value={bill.serviceDateTo || ""} onChange={(e) => set("serviceDateTo", e.target.value)} /></Field>
        <Field label="Invoice date"><input type="date" style={inputStyle} value={bill.invoiceDate || ""} onChange={(e) => set("invoiceDate", e.target.value)} /></Field>
        <Field label="Invoice no."><input style={inputStyle} value={bill.invoiceNo || ""} onChange={(e) => set("invoiceNo", e.target.value)} /></Field>
        <Field label="Amount">
          <div style={{ display: "flex", gap: 6 }}>
            <input inputMode="decimal" style={{ ...inputStyle, flex: 1 }} value={bill.amount == null ? "" : bill.amount} onChange={(e) => set("amount", e.target.value)} placeholder="0.00" />
            <select style={{ ...inputStyle, width: 78, flex: "none" }} value={bill.currency} onChange={(e) => set("currency", e.target.value)}>{["EUR", "USD", "GBP", "CHF"].map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        </Field>
        <Field label="Paid to provider on"><input type="date" style={inputStyle} value={bill.paidDate || ""} onChange={(e) => set("paidDate", e.target.value)} /></Field>
        <Field label="Due date (Zahlungsziel)"><input type="date" style={inputStyle} value={bill.dueDate || ""} onChange={(e) => set("dueDate", e.target.value)} /></Field>
        <Field label="What it was for" span={2}><input style={inputStyle} value={bill.summary || ""} onChange={(e) => set("summary", e.target.value)} /></Field>
        <label style={{ gridColumn: "1 / -1", display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: p.dim, cursor: "pointer" }}>
          <input type="checkbox" checked={!!bill.proofOnInvoice} onChange={(e) => set("proofOnInvoice", e.target.checked)} style={{ width: 20, height: 20 }} />
          Invoice itself shows it was paid (receipt stamp / "Betrag erhalten")
        </label>
        <Field label="Notes" span={3}><input style={inputStyle} value={bill.notes || ""} onChange={(e) => set("notes", e.target.value)} /></Field>
      </div>
    );
  }

  function DocList({ docs, onOpen, onKind, onRemove }) {
    if (!docs || !docs.length) return <div style={{ fontSize: 13, color: p.dimmer }}>No documents attached.</div>;
    return (
      <div style={{ display: "grid", gap: 8 }}>
        {docs.map((d) => (
          <div key={d.id || d.tmp} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", background: p.panel2, borderRadius: 8, padding: "8px 10px" }}>
            <span style={{ fontSize: 14, flex: "1 1 160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.type === "application/pdf" ? "📄" : "🖼"} {d.name}</span>
            <span style={{ fontFamily: MONO, fontSize: 10, color: d.bytes > ENVOY_FILE_LIMIT ? p.behind : p.dimmer }}>{kb(d.bytes)}{d.bytes > ENVOY_FILE_LIMIT ? " · OVER ENVOY 6 MB" : ""}</span>
            {onKind ? <select aria-label="Document type" value={d.kind} onChange={(e) => onKind(d.id || d.tmp, e.target.value)} style={{ ...inputStyle, width: 170, minHeight: 36, padding: "6px 8px", fontSize: 13 }}>{Object.entries(DOC_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> : null}
            {onOpen && docUrl(d) ? <Btn onClick={() => onOpen(d)} style={{ padding: "0 10px", minHeight: 34 }}>Open</Btn> : null}
            {onRemove ? <Btn kind="danger" onClick={() => onRemove(d.id || d.tmp)} style={{ padding: "0 10px", minHeight: 34 }}>✕</Btn> : null}
          </div>
        ))}
      </div>
    );
  }

  // ---- main module
  function Claims(P) {
    const { today } = P;
    const cfg = cfgOf(P.cfg);
    const bills = (P.bills || []).filter((b) => b && b.id);
    const claims = (P.claims || []).filter((c) => c && c.id).map((c) => ({ billIds: [], ...c }));
    const [tab, setTab] = useState(() => { const t = window.__losClaimsTab; window.__losClaimsTab = null; return t || "overview"; });
    const [toast, setToast] = useState(null);
    const [editing, setEditing] = useState(() => { const t = window.__losClaimsBill; window.__losClaimsBill = null; return t || null; });
    const [packet, setPacket] = useState(null);
    const [paying, setPaying] = useState(null);
    const flash = (t, ok = true) => { setToast({ t, ok }); setTimeout(() => setToast(null), 2600); };
    const memberName = (id) => (cfg.members.find((m) => m.id === id) || {}).name || "—";
    const info = infoMap(bills, claims, cfg, today);
    const data = { members: cfg.members, settings: cfg.settings, bills, claims };
    const api = {
      saveBill: (b) => P.saveBill(b),
      saveClaim: (c) => P.saveClaim(c),
      saveClaims: (arr) => P.saveClaims(arr),
      delClaim: (id) => P.delClaim(id),
      setCfg: (c) => P.setCfg({ ...cfg, ...c }),
      importAll: (inc) => { if (inc.bills && inc.bills.length) P.saveBills(inc.bills); if (inc.claims && inc.claims.length) P.saveClaims(inc.claims); },
    };
    const removeBill = async (id) => {
      const b = bills.find((x) => x.id === id);
      for (const d of (b && b.docs) || []) await dropDoc(d);
      claims.filter((c) => c.billIds.includes(id)).forEach((c) => {
        const ids = c.billIds.filter((x) => x !== id);
        if (ids.length) P.saveClaim({ ...c, billIds: ids }); else P.delClaim(c.id);
      });
      P.delBill(id);
      setEditing(null); flash("Bill deleted.");
    };
    const TABS = [["overview", "Overview"], ["bills", "Bills"], ["add", "+ Add bill"], ["claims", "Claims"], ["settings", "Settings"]];
    const st = P.sync === "synced" ? "● SYNCED" : P.sync === "error" ? "SYNC ERROR" : "THIS DEVICE";
    return (
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontFamily: li, fontSize: 24, fontWeight: 600 }}>Medical claims</div>
            <div style={{ fontFamily: MONO, fontSize: 11, color: p.dim, marginTop: 4 }}>CIGNA ENVOY · BILLS IN € · REIMBURSED IN $</div>
          </div>
          <div style={{ fontFamily: MONO, fontSize: 10, color: P.sync === "error" ? p.behind : p.dimmer, letterSpacing: "0.1em" }}>{st}</div>
        </div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
          {TABS.map(([id, label]) => <Chip key={id} on={tab === id} onClick={() => setTab(id)} color="money">{label}</Chip>)}
        </div>
        {tab === "overview" ? <Overview {...{ data, info, memberName, setTab, setEditing, setPacket, today }} /> : null}
        {tab === "bills" ? <Bills {...{ data, info, memberName, setEditing }} /> : null}
        {tab === "add" ? <AddBill {...{ data, api, flash, setTab, today }} /> : null}
        {tab === "claims" ? <ClaimsList {...{ data, info, api, memberName, flash, setPacket, setPaying, setEditing, today }} /> : null}
        {tab === "settings" ? <Settings {...{ data, cfg, api, flash, today }} /> : null}
        {editing && bills.find((b) => b.id === editing) ? (
          <BillEditor key={editing} bill={bills.find((b) => b.id === editing)} info={info[editing]} members={cfg.members} flash={flash}
            onSave={(b) => { api.saveBill(b); setEditing(null); flash("Bill saved."); }} onDelete={removeBill} onClose={() => setEditing(null)} />
        ) : null}
        {packet ? <Packet {...{ data, packet, info, memberName, api, flash, today }} onClose={() => setPacket(null)} /> : null}
        {paying && claims.find((c) => c.id === paying) ? <PaymentSheet claim={claims.find((c) => c.id === paying)} {...{ api, flash }} onClose={() => setPaying(null)} /> : null}
        {toast ? <div role="status" style={{ position: "fixed", bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", left: "50%", transform: "translateX(-50%)", zIndex: 130, background: p.panel3, color: toast.ok ? p.ink : p.behind, border: `1px solid ${p.rule}`, borderRadius: 10, padding: "11px 16px", fontSize: 14, maxWidth: "88vw", boxShadow: "0 6px 24px rgba(0,0,0,0.3)" }}>{toast.t}</div> : null}
      </div>
    );
  }

  function Overview({ data, info, memberName, setTab, setEditing, setPacket, today }) {
    const { bills, claims, settings, members } = data;
    const year = today.slice(0, 4);
    const by = (s) => bills.filter((b) => info[b.id].stage === s);
    const toClaim = bills.filter((b) => ["need", "ready"].includes(info[b.id].stage));
    const waiting = claims.filter((c) => ["submitted", "appeal"].includes(c.status));
    const waitingBills = bills.filter((b) => ["submitted", "appeal"].includes(info[b.id].stage));
    const paidYTD = claims.filter((c) => (c.paidDate || "").startsWith(year)).reduce((s, c) => s + num(c.paidUSD), 0);
    const oldestWait = waiting.length ? Math.max(...waiting.map((c) => daysBetween(c.submittedDate, today))) : null;
    const done = claims.filter((c) => c.paidDate && c.submittedDate);
    const avgDays = done.length ? Math.round(done.reduce((s, c) => s + daysBetween(c.submittedDate, c.paidDate), 0) / done.length) : null;
    const actions = [];
    toClaim.filter((b) => info[b.id].daysLeft !== null && info[b.id].daysLeft <= settings.warnDays).sort((a, b) => info[a.id].daysLeft - info[b.id].daysLeft)
      .forEach((b) => actions.push({ tone: "bad", t: `${b.provider || "Bill"} — ${info[b.id].daysLeft < 0 ? "past" : info[b.id].daysLeft + " days to"} filing deadline`, sub: `${memberName(b.member)} · service ${pretty(b.serviceDate)} · ${money(b.amount, b.currency)}`, go: () => setEditing(b.id) }));
    members.forEach((m) => {
      const ready = by("ready").filter((b) => b.member === m.id);
      if (ready.length) actions.push({ tone: "acc", t: `Submit ${ready.length} ready bill${ready.length > 1 ? "s" : ""} for ${m.name}`, sub: `${money(sumBills(ready, settings.fx), "EUR")} · build the claim packet`, go: () => setPacket({ memberId: m.id, billIds: ready.map((b) => b.id) }) });
    });
    by("need").forEach((b) => actions.push({ tone: "money", t: `${b.provider || "Bill"} — needs ${info[b.id].missing.join(", ")}`, sub: `${memberName(b.member)} · ${pretty(b.serviceDate)}`, go: () => setEditing(b.id) }));
    waiting.filter((c) => daysBetween(c.submittedDate, today) > settings.chaseDays).forEach((c) => actions.push({ tone: "admin", t: `Chase claim ${c.ref || "(no ref)"} — ${daysBetween(c.submittedDate, today)} days with Cigna`, sub: `Submitted ${pretty(c.submittedDate)} · check Envoy, then paste status on Claims`, go: () => setTab("claims") }));
    claims.filter((c) => c.status === "denied" && !c.appealDecided).forEach((c) => actions.push({ tone: "learn", t: `Decide on denied claim ${c.ref || ""}`, sub: c.note || "Appeal or close it out", go: () => setTab("claims") }));
    const years = [...new Set(bills.map((b) => (b.serviceDate || "").slice(0, 4)).filter(Boolean))].sort().reverse().slice(0, 3);
    const rows = [];
    years.forEach((y) => members.forEach((m) => {
      const mine = bills.filter((b) => b.member === m.id && (b.serviceDate || "").startsWith(y));
      if (!mine.length) return;
      const claimIds = new Set(mine.map((b) => info[b.id].claim && info[b.id].claim.id).filter(Boolean));
      const reimb = claims.filter((c) => claimIds.has(c.id)).reduce((s, c) => s + num(c.paidUSD), 0);
      const open = mine.filter((b) => !["paid", "denied"].includes(info[b.id].stage));
      rows.push({ y, m: m.name, n: mine.length, billed: sumBills(mine, settings.fx), reimb, open: sumBills(open, settings.fx) });
    }));
    // reimbursement analytics: EUR billed vs USD reimbursed on settled claims
    const settled = claims.filter((c) => ["paid", "partial"].includes(c.status) && num(c.paidUSD));
    const setBilled = settled.reduce((s, c) => s + sumBills(c.billIds.map((id) => bills.find((b) => b.id === id)).filter(Boolean), settings.fx), 0);
    const setPaid = settled.reduce((s, c) => s + num(c.paidUSD), 0);
    const rate = setBilled ? setPaid / (setBilled * (num(settings.fx) || 1.08)) : null;
    const byCat = {};
    settled.forEach((c) => {
      const bs = c.billIds.map((id) => bills.find((b) => b.id === id)).filter(Boolean);
      const tot = sumBills(bs, settings.fx);
      bs.forEach((b) => { const k = b.category || "Other"; const share = tot ? sumBills([b], settings.fx) / tot : 0; byCat[k] = byCat[k] || { b: 0, u: 0 }; byCat[k].b += sumBills([b], settings.fx); byCat[k].u += num(c.paidUSD) * share; });
    });
    const th = (h, i) => <th key={h} style={{ textAlign: i > 1 ? "right" : "left", fontFamily: MONO, fontSize: 10, color: p.dimmer, fontWeight: 400, letterSpacing: "0.1em", textTransform: "uppercase", padding: "6px 6px", borderBottom: `1px solid ${p.rule}` }}>{h}</th>;
    const td = (v, right, color) => <td style={{ padding: "8px 6px", textAlign: right ? "right" : "left", fontFamily: right ? MONO : undefined, color }}>{v}</td>;
    return (
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
          <Stat label="To claim" value={money(sumBills(toClaim, settings.fx), "EUR")} sub={`${toClaim.length} bills · ${by("ready").length} ready`} tone="acc" />
          <Stat label="With Cigna" value={money(sumBills(waitingBills, settings.fx), "EUR")} sub={waiting.length ? `${waiting.length} claims · oldest ${oldestWait} d` : "nothing pending"} tone="admin" />
          <Stat label={`Reimbursed ${year}`} value={money(paidYTD, "USD")} sub={avgDays !== null ? `avg ${avgDays} days to pay` : "no payments yet"} tone="good" />
          <Stat label="Missing info" value={by("need").length} sub="invoice, proof or amount" tone={by("need").length ? "bad" : null} />
        </div>
        <Card tone="acc">
          <Label style={{ marginBottom: 10 }}>Next actions</Label>
          {!actions.length ? <div style={{ fontSize: 14, color: p.dim }}>{bills.length ? "All clear — nothing to claim or chase." : "No bills yet. Add your first bill to start the ledger."}{!bills.length ? <div style={{ marginTop: 10 }}><Btn kind="primary" onClick={() => setTab("add")}>+ Add bill</Btn></div> : null}</div> : null}
          <div style={{ display: "grid", gap: 2 }}>
            {actions.slice(0, 10).map((a, i) => (
              <button key={i} onClick={a.go} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 4px", cursor: "pointer", border: "none", borderTop: i ? `1px solid ${p.ruleSoft}` : "none", background: "none", color: p.ink, textAlign: "left", minHeight: 44, width: "100%" }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: `var(--${a.tone})`, flexShrink: 0 }} />
                <span style={{ flex: 1 }}><span style={{ display: "block", fontSize: 15 }}>{a.t}</span><span style={{ display: "block", fontFamily: MONO, fontSize: 10, color: p.dimmer, marginTop: 3 }}>{a.sub}</span></span>
                <span style={{ fontFamily: MONO, fontSize: 11, color: p.dimmer }}>→</span>
              </button>
            ))}
          </div>
        </Card>
        {settled.length ? (
          <Card tone="good">
            <Label style={{ marginBottom: 10 }}>Reimbursement · € billed vs $ paid (settled claims)</Label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: 10 }}>
              <Stat label="Billed" value={money(setBilled, "EUR")} sub={`${settled.length} claims`} />
              <Stat label="Reimbursed" value={money(setPaid, "USD")} sub={`≈ ${money(setBilled * (num(settings.fx) || 1.08), "USD")} billed`} tone="good" />
              <Stat label="Recovery" value={rate != null ? Math.round(rate * 100) + "%" : "—"} sub={`at ${settings.fx} USD/EUR`} tone={rate != null && rate < 0.6 ? "bad" : "good"} />
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 360 }}>
                <thead><tr>{["Category", "", "Billed (€)", "Paid ($)", "Rate"].map(th)}</tr></thead>
                <tbody>{Object.entries(byCat).sort((a, b) => b[1].b - a[1].b).map(([k, v]) => <tr key={k}>{td(k)}{td("")}{td(money(v.b, "EUR"), true)}{td(money(v.u, "USD"), true, p.sage)}{td(v.b ? Math.round((v.u / (v.b * (num(settings.fx) || 1.08))) * 100) + "%" : "—", true)}</tr>)}</tbody>
              </table>
            </div>
          </Card>
        ) : null}
        {rows.length ? (
          <Card tone="money">
            <Label style={{ marginBottom: 10 }}>By family member</Label>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 460 }}>
                <thead><tr>{["Year", "Member", "Bills", "Billed (€)", "Reimbursed ($)", "Still open (€)"].map(th)}</tr></thead>
                <tbody>{rows.map((r, i) => <tr key={i}>{td(r.y)}{td(r.m)}{td(r.n, true)}{td(money(r.billed, "EUR"), true)}{td(money(r.reimb, "USD"), true, p.sage)}{td(money(r.open, "EUR"), true, r.open ? p.camel : p.dimmer)}</tr>)}</tbody>
              </table>
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  function Bills({ data, info, memberName, setEditing }) {
    const [stage, setStage] = useState("open");
    const [member, setMember] = useState("all");
    const [q, setQ] = useState("");
    const list = data.bills
      .filter((b) => stage === "all" || (stage === "open" ? !["paid", "denied"].includes(info[b.id].stage) : info[b.id].stage === stage))
      .filter((b) => member === "all" || b.member === member)
      .filter((b) => !q || `${b.provider} ${b.summary} ${b.invoiceNo} ${b.notes}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => STAGES[info[a.id].stage].order - STAGES[info[b.id].stage].order || (b.serviceDate || "").localeCompare(a.serviceDate || ""));
    return (
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
          <Chip on={stage === "open"} onClick={() => setStage("open")}>Open</Chip>
          {Object.entries(STAGES).map(([k, s]) => <Chip key={k} on={stage === k} color={s.color} onClick={() => setStage(k)}>{s.label}</Chip>)}
          <Chip on={stage === "all"} onClick={() => setStage("all")}>All</Chip>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select aria-label="Family member" value={member} onChange={(e) => setMember(e.target.value)} style={{ ...inputStyle, width: 150 }}><option value="all">Everyone</option>{data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
          <input aria-label="Search bills" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search provider, invoice no., notes" style={{ ...inputStyle, flex: "1 1 200px", width: "auto" }} />
        </div>
        {!list.length ? <div style={{ color: p.dimmer, fontSize: 14, padding: 12 }}>No bills match.</div> : null}
        {list.map((b) => {
          const i = info[b.id];
          return (
            <button key={b.id} onClick={() => setEditing(b.id)} style={{ background: p.panel, border: `1px solid ${p.rule}`, borderRadius: 12, borderLeft: `3px solid var(--${STAGES[i.stage].color})`, padding: "12px 14px", cursor: "pointer", display: "grid", gap: 6, textAlign: "left", color: p.ink, width: "100%" }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}><span style={{ fontSize: 16, fontWeight: 600 }}>{b.provider || "Unnamed provider"}</span><span style={{ fontFamily: MONO, fontSize: 15 }}>{money(b.amount, b.currency)}</span></span>
              <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontFamily: MONO, fontSize: 11, color: p.dim }}>
                <StageTag stage={i.stage} /><span>{memberName(b.member)}</span><span>·</span><span>{pretty(b.serviceDate)}</span><span>·</span><span>{b.category}</span>
                {i.claim && i.claim.ref ? <><span>·</span><span>REF {i.claim.ref}</span></> : null}
                {["need", "ready"].includes(i.stage) && i.daysLeft !== null && i.daysLeft <= data.settings.warnDays ? <span style={{ color: p.behind }}>⚑ {i.daysLeft < 0 ? "PAST DEADLINE" : `${i.daysLeft} D TO DEADLINE`}</span> : null}
              </span>
              {i.stage === "need" ? <span style={{ fontSize: 13, color: p.behind }}>Missing: {i.missing.join(", ")}</span> : null}
              {b.summary ? <span style={{ fontSize: 13, color: p.dimmer }}>{b.summary}</span> : null}
            </button>
          );
        })}
      </div>
    );
  }

  const newBill = (members, today) => ({ id: uid(), member: members[0] && members[0].id, provider: "", category: "Doctor", serviceDate: "", serviceDateTo: "", invoiceDate: "", invoiceNo: "", amount: "", currency: "EUR", paidDate: "", dueDate: "", summary: "", notes: "", proofOnInvoice: false, docs: [], added: today });

  function AddBill({ data, api, flash, setTab, today }) {
    const [bill, setBill] = useState(() => newBill(data.members, today));
    const [files, setFiles] = useState([]);
    const [busy, setBusy] = useState(false);
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState(null);
    const inp = useRef();
    const onFiles = async (e) => {
      setErr(null);
      const picked = [...(e.target.files || [])]; e.target.value = "";
      const out = [];
      for (const f of picked) {
        try { out.push({ tmp: uid(), kind: files.length + out.length === 0 ? "invoice" : "proof", ...(await readFile(f)) }); } catch (x) { setErr(x.message); }
      }
      setFiles((pv) => [...pv, ...out]);
    };
    const read = async () => {
      setBusy(true); setErr(null);
      try {
        const r = await extractBill(files, data.members);
        const match = data.members.find((m) => r.patient && m.name && r.patient.toLowerCase().includes(m.name.toLowerCase()));
        setBill((b) => ({ ...b, provider: r.provider || b.provider, invoiceNo: r.invoiceNo || b.invoiceNo, invoiceDate: r.invoiceDate || b.invoiceDate, serviceDate: r.serviceDate || b.serviceDate, serviceDateTo: r.serviceDateTo || b.serviceDateTo, amount: r.amount != null ? String(r.amount) : b.amount, currency: r.currency || b.currency, category: CATEGORIES.includes(r.category) ? r.category : b.category, summary: r.summary || b.summary, paidDate: r.paidDate || b.paidDate, dueDate: r.dueDate || b.dueDate, member: match ? match.id : b.member, proofOnInvoice: files.length === 1 && r.hasProofOfPayment ? true : b.proofOnInvoice }));
        if (r.hasProofOfPayment && files.length > 1) setFiles((fs) => fs.map((f, i) => (i === 0 ? f : { ...f, kind: "proof" })));
        flash(`Read: ${r.provider || "provider"} · ${r.amount != null ? money(r.amount, r.currency || "EUR") : "no amount"} — check the fields.`);
      } catch (x) { setErr("Couldn't read the bill: " + x.message + " Fill the fields by hand."); }
      setBusy(false);
    };
    const save = async (andNew) => {
      setSaving(true); setErr(null);
      const docs = [];
      for (const f of files) {
        try { docs.push(await storeDoc(f)); } catch (x) { setErr(`Couldn't store ${f.name}: ${x.message || x.code || "upload failed"}`); setSaving(false); return; }
      }
      const b = { ...bill, docs };
      api.saveBill(b);
      const i = billInfo(b, data.claims, data.settings, today);
      flash(i.stage === "ready" ? "Saved — ready to claim." : `Saved — still needs ${i.missing.join(", ")}.`);
      setBill(newBill(data.members, today)); setFiles([]); setSaving(false);
      if (!andNew) setTab("bills");
    };
    return (
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Card tone="acc">
          <Label style={{ marginBottom: 8 }}>1 · Documents</Label>
          <div style={{ fontSize: 14, color: p.dim, marginBottom: 12 }}>Photo or PDF of the Rechnung, plus proof of payment (bank transfer, card slip, or a "bezahlt" stamp). Envoy needs both for reimbursement.</div>
          <input ref={inp} type="file" accept="image/*,application/pdf" multiple onChange={onFiles} style={{ display: "none" }} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: files.length ? 12 : 0 }}>
            <Btn kind="primary" onClick={() => inp.current && inp.current.click()}>📷 Add photo / PDF</Btn>
            {files.length ? <Btn onClick={read} disabled={busy}>{busy ? "Reading…" : "✦ Read with Claude"}</Btn> : null}
          </div>
          <DocList docs={files} onKind={(id, kind) => setFiles((fs) => fs.map((f) => (f.tmp === id ? { ...f, kind } : f)))} onRemove={(id) => setFiles((fs) => fs.filter((f) => f.tmp !== id))} />
          {err ? <div style={{ marginTop: 10, color: p.behind, fontSize: 14 }}>{err}</div> : null}
        </Card>
        <Card tone="money">
          <Label style={{ marginBottom: 12 }}>2 · Bill details</Label>
          <BillForm bill={bill} members={data.members} onChange={setBill} />
          <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
            <Btn kind="primary" onClick={() => save(false)} disabled={saving || (!bill.provider && !files.length)}>{saving ? "Saving…" : "Save bill"}</Btn>
            <Btn onClick={() => save(true)} disabled={saving || (!bill.provider && !files.length)}>Save + add another</Btn>
          </div>
        </Card>
      </div>
    );
  }

  function BillEditor({ bill, info, members, onSave, onDelete, onClose, flash }) {
    const [b, setB] = useState(bill);
    const [confirmDel, setConfirmDel] = useState(false);
    const [busy, setBusy] = useState(false);
    const inp = useRef();
    const addFiles = async (e) => {
      const picked = [...(e.target.files || [])]; e.target.value = "";
      setBusy(true);
      const docs = [...(b.docs || [])];
      for (const f of picked) {
        try { const r = await readFile(f); docs.push(await storeDoc({ ...r, kind: docs.length ? "proof" : "invoice" })); } catch (x) { flash(x.message || "Couldn't attach that file.", false); }
      }
      setB((cur) => ({ ...cur, docs })); setBusy(false);
    };
    const removeDoc = async (id) => { const d = (b.docs || []).find((x) => x.id === id); await dropDoc(d); setB({ ...b, docs: b.docs.filter((x) => x.id !== id) }); };
    return (
      <Sheet title={b.provider || "Bill"} onClose={onClose}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
          <StageTag stage={info.stage} />
          {info.claim ? <span style={{ fontFamily: MONO, fontSize: 11, color: p.dim }}>Claim {info.claim.ref || "(no ref)"} · submitted {pretty(info.claim.submittedDate)}</span> : null}
          {info.deadline && !info.claim ? <span style={{ fontFamily: MONO, fontSize: 11, color: info.daysLeft <= 60 ? p.behind : p.dim }}>File by {pretty(info.deadline)}</span> : null}
        </div>
        {info.stage === "need" ? <div style={{ color: p.behind, fontSize: 14, marginBottom: 12 }}>Missing: {info.missing.join(", ")}</div> : null}
        <BillForm bill={b} members={members} onChange={setB} />
        <Label style={{ margin: "18px 0 8px" }}>Documents</Label>
        <DocList docs={b.docs} onOpen={openDoc} onKind={(id, kind) => setB({ ...b, docs: b.docs.map((d) => (d.id === id ? { ...d, kind } : d)) })} onRemove={removeDoc} />
        <input ref={inp} type="file" accept="image/*,application/pdf" multiple onChange={addFiles} style={{ display: "none" }} />
        <div style={{ marginTop: 8 }}><Btn onClick={() => inp.current && inp.current.click()} disabled={busy}>{busy ? "Uploading…" : "+ Attach document"}</Btn></div>
        <div style={{ display: "flex", gap: 8, marginTop: 20, flexWrap: "wrap", justifyContent: "space-between" }}>
          <Btn kind="primary" onClick={() => onSave(b)} disabled={busy}>Save</Btn>
          {confirmDel ? <Btn kind="danger" onClick={() => onDelete(b.id)}>Confirm delete</Btn> : <Btn kind="danger" onClick={() => setConfirmDel(true)}>Delete bill</Btn>}
        </div>
      </Sheet>
    );
  }

  function Packet({ data, packet, info, memberName, api, flash, today, onClose }) {
    const [sel, setSel] = useState(new Set(packet.billIds));
    const [ref, setRef] = useState("");
    const [date, setDate] = useState(today);
    const [channel, setChannel] = useState("app");
    const candidates = data.bills.filter((b) => b.member === packet.memberId && info[b.id].stage === "ready");
    const chosen = candidates.filter((b) => sel.has(b.id));
    const total = chosen.reduce((s, b) => s + num(b.amount), 0);
    const cur = (chosen[0] && chosen[0].currency) || "EUR";
    const toggle = (id) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
    const submit = () => {
      api.saveClaim({ id: uid(), ref: ref.trim(), submittedDate: date, channel, billIds: chosen.map((b) => b.id), member: packet.memberId, status: "submitted", paidUSD: "", paidDate: "", note: "" });
      flash(`Logged as submitted — ${chosen.length} bill${chosen.length > 1 ? "s" : ""}.`); onClose();
    };
    const rowStyle = { display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderTop: `1px solid ${p.ruleSoft}` };
    return (
      <Sheet title={`Claim packet · ${memberName(packet.memberId)}`} onClose={onClose}>
        <div style={{ fontSize: 14, color: p.dim, marginBottom: 14 }}>Open Envoy (app: photo claim · web: Submit a new claim), pick <b>{memberName(packet.memberId)}</b>, and enter these values. One claim can carry several invoices for the same person.</div>
        {candidates.map((b) => (
          <Card key={b.id} tone={sel.has(b.id) ? "acc" : "line"} style={{ marginBottom: 10, opacity: sel.has(b.id) ? 1 : 0.55 }}>
            <label style={{ display: "flex", gap: 10, alignItems: "center", cursor: "pointer", marginBottom: 6 }}>
              <input type="checkbox" checked={sel.has(b.id)} onChange={() => toggle(b.id)} style={{ width: 20, height: 20 }} />
              <span style={{ fontWeight: 600, fontSize: 15 }}>{b.provider}</span>
            </label>
            {sel.has(b.id) ? <>
              {[["Patient", memberName(b.member)], ["Provider", b.provider], ["Country of treatment", "Germany"], ["Service date", b.serviceDate + (b.serviceDateTo ? ` – ${b.serviceDateTo}` : "")], ["Invoice no.", b.invoiceNo], ["Amount", num(b.amount).toFixed(2)], ["Currency", b.currency], ["Type of care", b.category], ["Description", b.summary]].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} style={rowStyle}><span style={{ fontFamily: MONO, fontSize: 10, color: p.dimmer, textTransform: "uppercase", letterSpacing: "0.08em", width: 130, flexShrink: 0 }}>{k}</span><span style={{ flex: 1, fontSize: 14 }}>{v}</span><Copy text={v} /></div>
              ))}
              <div style={{ marginTop: 8 }}><DocList docs={b.docs} onOpen={openDoc} /></div>
            </> : null}
          </Card>
        ))}
        <Card tone="money" style={{ marginTop: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><Label>Claim total</Label><span style={{ fontFamily: MONO, fontSize: 16 }}>{money(total, cur)}</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            <Field label="Envoy reference"><input style={inputStyle} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="from the confirmation" /></Field>
            <Field label="Submitted on"><input type="date" style={inputStyle} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Via"><select style={inputStyle} value={channel} onChange={(e) => setChannel(e.target.value)}>{Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          </div>
          <div style={{ marginTop: 14 }}><Btn kind="primary" disabled={!chosen.length} onClick={submit}>Mark submitted to Cigna</Btn></div>
        </Card>
      </Sheet>
    );
  }

  function ClaimsList({ data, info, api, memberName, flash, setPacket, setPaying, setEditing, today }) {
    const [paste, setPaste] = useState("");
    const [busy, setBusy] = useState(false);
    const [proposals, setProposals] = useState(null);
    const [filter, setFilter] = useState("open");
    const { bills, claims, members } = data;
    const billTotal = (c) => c.billIds.map((id) => bills.find((b) => b.id === id)).filter(Boolean).reduce((s, b) => s + num(b.amount), 0);
    const runParse = async () => {
      setBusy(true);
      try {
        const rows = await parseEnvoyStatus(paste, claims, bills);
        setProposals(rows.map((r) => {
          let match = claims.find((c) => c.ref && r.ref && c.ref.replace(/\W/g, "") === String(r.ref).replace(/\W/g, ""));
          if (!match && r.billed) match = claims.find((c) => !c.ref && Math.abs(billTotal(c) - num(r.billed)) < 0.02);
          return { ...r, matchId: (match && match.id) || null, apply: !!match };
        }));
      } catch (x) { flash("Couldn't parse that: " + x.message, false); }
      setBusy(false);
    };
    const applyProposals = () => {
      const changed = [];
      claims.forEach((c) => {
        const pr = proposals.find((x) => x.apply && x.matchId === c.id);
        if (!pr) return;
        changed.push({ ...c, ref: c.ref || pr.ref || "", status: CLAIM_STATES.includes(pr.status) ? pr.status : c.status, paidUSD: pr.paidUSD != null ? String(pr.paidUSD) : c.paidUSD, paidDate: pr.paidDate || c.paidDate, note: pr.note || c.note });
      });
      if (changed.length) api.saveClaims(changed);
      flash(`Updated ${changed.length} claims from Envoy.`);
      setProposals(null); setPaste("");
    };
    const readyByMember = members.map((m) => ({ m, n: bills.filter((b) => b.member === m.id && info[b.id].stage === "ready") })).filter((x) => x.n.length);
    const list = claims.filter((c) => filter === "all" || (filter === "open" ? ["submitted", "appeal", "denied"].includes(c.status) && !c.appealDecided : c.status === filter)).sort((a, b) => (b.submittedDate || "").localeCompare(a.submittedDate || ""));
    return (
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Card tone="acc">
          <Label style={{ marginBottom: 10 }}>Build a claim</Label>
          {!readyByMember.length ? <div style={{ fontSize: 14, color: p.dim }}>No bills are ready. A bill is ready once it has an amount, service date, invoice and proof of payment.</div> : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{readyByMember.map(({ m, n }) => <Btn key={m.id} kind="primary" onClick={() => setPacket({ memberId: m.id, billIds: n.map((b) => b.id) })}>{m.name} · {n.length} bill{n.length > 1 ? "s" : ""}</Btn>)}</div>
        </Card>
        <Card tone="admin">
          <Label style={{ marginBottom: 8 }}>Update from Envoy</Label>
          <div style={{ fontSize: 14, color: p.dim, marginBottom: 10 }}>In Envoy, open My Claims, select all the text on the page, copy, and paste it here. Claude matches each line to your claims by reference or amount; you approve each change.</div>
          <textarea aria-label="Envoy claim list" value={paste} onChange={(e) => setPaste(e.target.value)} rows={4} placeholder="Paste Envoy claim list…" style={{ ...inputStyle, minHeight: 90, fontFamily: MONO, fontSize: 12, padding: 10 }} />
          <div style={{ marginTop: 10 }}><Btn onClick={runParse} disabled={!paste.trim() || busy}>{busy ? "Reading…" : "✦ Read Envoy status"}</Btn></div>
          {proposals ? (
            <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
              {proposals.map((pr, i) => {
                const c = claims.find((x) => x.id === pr.matchId);
                return (
                  <div key={i} style={{ background: p.panel2, borderRadius: 8, padding: 10, display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontFamily: MONO, fontSize: 12 }}>{pr.ref || "no ref"} · <StageTag stage={pr.status} /> {pr.paidUSD != null ? `· ${money(pr.paidUSD)}` : ""}</span>
                      <select aria-label="Match to claim" value={pr.matchId || ""} onChange={(e) => setProposals(proposals.map((x, j) => (j === i ? { ...x, matchId: e.target.value || null, apply: !!e.target.value } : x)))} style={{ ...inputStyle, width: 220, minHeight: 36, padding: "6px 8px", fontSize: 13 }}>
                        <option value="">— not matched —</option>
                        {claims.map((x) => <option key={x.id} value={x.id}>{x.ref || "no ref"} · {memberName(x.member)} · {money(billTotal(x), "EUR")}</option>)}
                      </select>
                    </div>
                    {pr.note ? <div style={{ fontSize: 13, color: p.dim }}>{pr.note}</div> : null}
                    {c ? <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: p.dim }}><input type="checkbox" checked={pr.apply} onChange={(e) => setProposals(proposals.map((x, j) => (j === i ? { ...x, apply: e.target.checked } : x)))} />Apply: {c.status} → {pr.status}</label> : null}
                  </div>
                );
              })}
              <div style={{ display: "flex", gap: 8 }}><Btn kind="primary" onClick={applyProposals} disabled={!proposals.some((x) => x.apply && x.matchId)}>Apply selected</Btn><Btn onClick={() => setProposals(null)}>Discard</Btn></div>
            </div>
          ) : null}
        </Card>
        <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
          {[["open", "Open"], ...CLAIM_STATES.map((s) => [s, STAGES[s].label]), ["all", "All"]].map(([k, lb]) => <Chip key={k} on={filter === k} color={(STAGES[k] && STAGES[k].color) || "acc"} onClick={() => setFilter(k)}>{lb}</Chip>)}
        </div>
        {!list.length ? <div style={{ color: p.dimmer, fontSize: 14, padding: 8 }}>No claims here.</div> : null}
        {list.map((c) => {
          const days = daysBetween(c.submittedDate || today, c.paidDate || today);
          const total = billTotal(c);
          const rate = num(c.paidUSD) && total ? num(c.paidUSD) / (total * (num(data.settings.fx) || 1.08)) : null;
          return (
            <Card key={c.id} tone={(STAGES[c.status] || STAGES.submitted).color}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{memberName(c.member)} · {c.ref || "no reference"}</div>
                <div style={{ fontFamily: MONO, fontSize: 14 }}>{money(total, "EUR")}{c.paidUSD ? <span style={{ color: p.sage }}> → {money(c.paidUSD)}</span> : null}</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontFamily: MONO, fontSize: 11, color: p.dim, margin: "6px 0 8px" }}>
                <StageTag stage={c.status} /><span>sent {pretty(c.submittedDate)}</span><span>· {(CHANNELS[c.channel] || "").split(" (")[0]}</span>
                <span>· {c.paidDate ? `paid in ${days} d` : `${days} d waiting`}</span>
                {rate !== null ? <span>· ≈{Math.round(rate * 100)}% of billed</span> : null}
              </div>
              {c.note ? <div style={{ fontSize: 13, color: p.dim, marginBottom: 8 }}>{c.note}</div> : null}
              <div style={{ display: "grid", gap: 2, marginBottom: 10 }}>
                {c.billIds.map((id) => bills.find((b) => b.id === id)).filter(Boolean).map((b) => (
                  <button key={b.id} onClick={() => setEditing(b.id)} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: p.dim, cursor: "pointer", padding: "4px 0", background: "none", border: "none", width: "100%" }}><span>{b.provider} · {pretty(b.serviceDate)}</span><span style={{ fontFamily: MONO }}>{money(b.amount, b.currency)}</span></button>
                ))}
              </div>
              <Btn onClick={() => setPaying(c.id)}>Record outcome</Btn>
            </Card>
          );
        })}
      </div>
    );
  }

  function PaymentSheet({ claim, api, flash, onClose }) {
    const [c, setC] = useState(claim);
    const set = (k, v) => setC({ ...c, [k]: v });
    return (
      <Sheet title={`Claim ${c.ref || "(no ref)"}`} onClose={onClose}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>{CLAIM_STATES.map((s) => <Chip key={s} on={c.status === s} color={STAGES[s].color} onClick={() => set("status", s)}>{STAGES[s].label}</Chip>)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
          <Field label="Envoy reference"><input style={inputStyle} value={c.ref || ""} onChange={(e) => set("ref", e.target.value)} /></Field>
          <Field label="Reimbursed (USD)"><input inputMode="decimal" style={inputStyle} value={c.paidUSD || ""} onChange={(e) => set("paidUSD", e.target.value)} placeholder="0.00" /></Field>
          <Field label="Paid on"><input type="date" style={inputStyle} value={c.paidDate || ""} onChange={(e) => set("paidDate", e.target.value)} /></Field>
          <Field label="Note (EOB, denial reason, info requested)" span={3}><input style={inputStyle} value={c.note || ""} onChange={(e) => set("note", e.target.value)} /></Field>
        </div>
        {c.status === "denied" ? <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: p.dim, marginTop: 12 }}><input type="checkbox" checked={!!c.appealDecided} onChange={(e) => set("appealDecided", e.target.checked)} style={{ width: 20, height: 20 }} />Closed out — not appealing</label> : null}
        <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap", justifyContent: "space-between" }}>
          <Btn kind="primary" onClick={() => { api.saveClaim(c); flash("Claim updated."); onClose(); }}>Save</Btn>
          <Btn kind="danger" onClick={() => { api.delClaim(c.id); flash("Claim removed — bills are back in the queue."); onClose(); }} title="Use if it was logged by mistake or must be resubmitted">Undo submission</Btn>
        </div>
      </Sheet>
    );
  }

  function Settings({ data, cfg, api, flash, today }) {
    const [members, setMembers] = useState(cfg.members);
    const [s, setS] = useState(cfg.settings);
    const [imp, setImp] = useState("");
    const exportJson = JSON.stringify({ app: "lifeos.claims", exported: today, members: cfg.members, settings: cfg.settings, bills: data.bills, claims: data.claims });
    const save = () => { api.setCfg({ members: members.filter((m) => m.name.trim()), settings: { ...s, deadlineDays: num(s.deadlineDays) || 365, warnDays: num(s.warnDays) || 60, chaseDays: num(s.chaseDays) || 30, fx: num(s.fx) || 1.08 } }); flash("Settings saved."); };
    const doImport = () => {
      try {
        const inc = JSON.parse(imp);
        const byId = new Map(cfg.members.map((m) => [m.id, m])); (inc.members || []).forEach((m) => byId.set(m.id, m));
        api.setCfg({ members: [...byId.values()] });
        api.importAll(inc);
        flash(`Merged ${(inc.bills || []).length} bills and ${(inc.claims || []).length} claims.`); setImp("");
      } catch (e) { flash("Couldn't read that — paste the complete JSON from COPY ALL.", false); }
    };
    return (
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Card tone="money">
          <Label style={{ marginBottom: 10 }}>Family members on the policy</Label>
          <div style={{ display: "grid", gap: 8 }}>
            {members.map((m, i) => (
              <div key={m.id} style={{ display: "flex", gap: 8 }}>
                <input aria-label="Member name" style={inputStyle} value={m.name} onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                {members.length > 1 && !data.bills.some((b) => b.member === m.id) ? <Btn kind="danger" onClick={() => setMembers(members.filter((_, j) => j !== i))}>✕</Btn> : null}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8 }}><Btn onClick={() => setMembers([...members, { id: uid(), name: "" }])}>+ Member</Btn></div>
        </Card>
        <Card tone="admin">
          <Label style={{ marginBottom: 10 }}>Rules</Label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
            <Field label="Filing deadline (days after service)"><input inputMode="numeric" style={inputStyle} value={s.deadlineDays} onChange={(e) => setS({ ...s, deadlineDays: e.target.value })} /></Field>
            <Field label="Warn this many days before"><input inputMode="numeric" style={inputStyle} value={s.warnDays} onChange={(e) => setS({ ...s, warnDays: e.target.value })} /></Field>
            <Field label="Chase Cigna after (days)"><input inputMode="numeric" style={inputStyle} value={s.chaseDays} onChange={(e) => setS({ ...s, chaseDays: e.target.value })} /></Field>
            <Field label="EUR → USD rate (estimates)"><input inputMode="decimal" style={inputStyle} value={s.fx} onChange={(e) => setS({ ...s, fx: e.target.value })} /></Field>
          </div>
          <div style={{ fontSize: 13, color: p.dimmer, marginTop: 10 }}>Confirm the filing deadline against your Booz Allen plan booklet in Envoy (My Account › My Documents). The rate is only used for the "% of billed" estimate.</div>
          <div style={{ marginTop: 14 }}><Btn kind="primary" onClick={save}>Save settings</Btn></div>
        </Card>
        <Card tone="learn">
          <Label style={{ marginBottom: 8 }}>Backup & import</Label>
          <div style={{ fontSize: 14, color: p.dim, marginBottom: 10 }}>Bills, claims and documents sync across your devices automatically. COPY ALL exports bills and claims as JSON (documents stay in Life OS); paste an export from the standalone Claims app to merge it in.</div>
          <Copy text={exportJson} /> <span style={{ fontFamily: MONO, fontSize: 11, color: p.dimmer }}>COPY ALL · {data.bills.length} bills · {data.claims.length} claims</span>
          <textarea aria-label="Import JSON" value={imp} onChange={(e) => setImp(e.target.value)} rows={3} placeholder="Paste an export to merge…" style={{ ...inputStyle, minHeight: 72, marginTop: 12, fontFamily: MONO, fontSize: 12, padding: 10 }} />
          <div style={{ marginTop: 8 }}><Btn onClick={doImport} disabled={!imp.trim()}>Merge import</Btn></div>
        </Card>
      </div>
    );
  }

  // ---- Home: tile + Today's orders items (deadline-only)
  function summary(bills, claims, cfgRaw, today) {
    const cfg = cfgOf(cfgRaw);
    const bs = (bills || []).filter((b) => b && b.id), cs = (claims || []).filter((c) => c && c.id).map((c) => ({ billIds: [], ...c }));
    const info = infoMap(bs, cs, cfg, today);
    const toClaim = bs.filter((b) => ["need", "ready"].includes(info[b.id].stage));
    const ready = toClaim.filter((b) => info[b.id].stage === "ready").length;
    const waiting = cs.filter((c) => ["submitted", "appeal"].includes(c.status)).length;
    const urgent = toClaim.filter((b) => info[b.id].daysLeft !== null && info[b.id].daysLeft <= cfg.settings.warnDays).sort((a, b) => info[a.id].daysLeft - info[b.id].daysLeft);
    return { cfg, info, toClaim, ready, waiting, urgent, total: sumBills(toClaim, cfg.settings.fx), n: bs.length };
  }
  function tile(bills, claims, cfg, today) {
    const s = summary(bills, claims, cfg, today);
    return {
      t: "CLAIMS", c: "var(--money)",
      big: s.n ? money(s.total, "EUR") : "No bills",
      sub: s.n ? (s.urgent.length ? `⚑ ${s.urgent.length} near deadline · ${s.waiting} with Cigna` : `${s.ready} ready · ${s.waiting} with Cigna`) : "Add a medical bill",
      go: "money", pre: () => { window.__losMoney = "claims"; window.__losClaimsTab = s.n ? "overview" : "add"; },
    };
  }
  function orders(bills, claims, cfg, today, go) {
    const s = summary(bills, claims, cfg, today);
    return s.urgent.slice(0, 3).map((b) => {
      const d = s.info[b.id].daysLeft;
      return { l: `File claim · ${b.provider || "medical bill"} · ${d < 0 ? "past filing deadline" : d === 0 ? "deadline today" : d + " days to deadline"}`, done: false, c: "var(--money)", go: "money", act: () => { window.__losMoney = "claims"; window.__losClaimsBill = b.id; go("money"); } };
    });
  }
  return { Claims, tile, orders, BLANK, summary };
})();

function LOS_MoneyTabs({ Money, moneyProps, claimsProps }) {
  const { useState } = l;
  const [v, setV] = useState(() => { const x = window.__losMoney; window.__losMoney = null; return x || "money"; });
  return (
    <div style={{ marginTop: 14, minWidth: 0 }}>
      <div role="tablist" aria-label="Money sections" style={{ display: "flex", gap: 6 }}>
        {[["money", "Budget & bills"], ["claims", "Medical claims"]].map(([k, t]) => <button key={k} role="tab" aria-selected={v === k} onClick={() => setV(k)} style={{ border: "none", borderRadius: 14, minHeight: 36, padding: "0 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", background: v === k ? "var(--money)" : p.panel2, color: v === k ? p.ground : p.ink }}>{t}</button>)}
      </div>
      {v === "money" ? l.default.createElement(Money, moneyProps) : <div style={{ marginTop: 14, minWidth: 0, maxWidth: "100%" }}><LOS_CL.Claims {...claimsProps} /></div>}
    </div>
  );
}
