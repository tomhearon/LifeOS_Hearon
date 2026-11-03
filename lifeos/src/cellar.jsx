// Life › Cellar — ported from tomhearon/LifeOS_Hearon (module/cellar, life-os-cellar.jsx).
// Same data contract ({ v, settings, items[] }); stored in the synced Life doc "cellar" instead of window.storage.
const LOS_CELLAR = (() => {
  const useState = (...a) => l.useState(...a), useMemo = (...a) => l.useMemo(...a), useEffect = (...a) => l.useEffect(...a), useCallback = (...a) => l.useCallback(...a);
const C = {
  bg: "var(--bg)", card: "var(--card)", card2: "var(--card2)", card3: "var(--card3)",
  ink: "var(--ink)", sub: "var(--sub)", mut: "var(--mut)", line: "var(--line)", lineSoft: "var(--lineSoft)",
  acc: "var(--acc)", accInk: "var(--accInk)", accSoft: "var(--accSoft)",
  money: "var(--money)", health: "var(--health)", admin: "var(--admin)", learn: "var(--learn)",
  good: "var(--good)", goodBg: "var(--goodBg)", bad: "var(--bad)", pop: "var(--pop)",
};
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const DISP = "var(--fDisp)";

/* ════════════════════  CONSTANTS  ════════════════════ */

/* order = drink order. Lower goes first. */
const STATUSES = {
  "Triage":      { label: "Triage",      color: "bad",   order: 0, hint: "Heat-damaged odds; open to find out, don't save" },
  "Open soon":   { label: "Open soon",   color: "pop",   order: 1, hint: "Still likely sound but past its window" },
  "Drink fresh": { label: "Drink fresh", color: "money", order: 2, hint: "Young whites and sparkling — freshness is the point" },
  "Mid-term":    { label: "Mid-term",    color: "admin", order: 3, hint: "Drink over the next year or two" },
  "Keep":        { label: "Keep",        color: "good",  order: 4, hint: "Holding well; has somewhere left to go" },
  "Shelf":       { label: "Shelf",       color: "learn", order: 5, hint: "Spirits — stable upright, no drink-by pressure" },
  "To shelve":   { label: "To shelve",   color: "acc",   order: 6, hint: "Not yet in position" },
  "Refrigerate": { label: "Refrigerate", color: "health",order: 7, hint: "Perishable — belongs in the fridge, not the basement" },
  "Opened":      { label: "Opened",      color: "mut",   order: 8, hint: "Cork pulled; logged for the record" },
};
const STATUS_LIST = Object.keys(STATUSES);
const CELLAR_ROWS = 6;
const CELLAR_SLOTS = 8;

/* Rows 1–3 sit in the basement window's light path; 4–6 are shaded and cooler. */
const ROW_NOTE = {
  1: "Window level — light exposure, warmest",
  2: "Window level — light exposure",
  3: "Window level — reserved for boxed wine once the window is covered",
  4: "Below the sill — shaded, easy to reach",
  5: "Shaded, cooler",
  6: "Bottom — coolest and most stable",
};

/* ════════════════════  UTIL  ════════════════════ */

const todayISO = () => new Date().toISOString().slice(0, 10);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pretty = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d} ${MON[+m - 1]} ${y.slice(2)}`;
};
const age = (vintage) => (vintage ? new Date().getFullYear() - vintage : null);
const label = (it) => [it.producer, it.name].filter(Boolean).join(" ").trim() || it.id;
const sizeTag = (it) => (it.size_ml && it.size_ml !== 750 ? `${it.size_ml}ml` : "");

const blank = () => ({ v: 1, settings: { rackRows: CELLAR_ROWS, rackSlots: CELLAR_SLOTS }, items: [] });
/* Rack slot collisions are a real failure mode — two bottles claiming row 6 pos 2
   means the map no longer matches the basement. Surfaced, never silently resolved. */
function slotConflicts(items) {
  const seen = new Map();
  const bad = [];
  items.filter((i) => i.location_type === "Rack" && i.location_row && i.location_pos)
    .forEach((i) => {
      const k = `${i.location_row}:${i.location_pos}`;
      if (seen.has(k)) bad.push({ slot: k, ids: [seen.get(k), i.id] });
      else seen.set(k, i.id);
    });
  return bad;
}

const byDrinkOrder = (a, b) => {
  const sa = STATUSES[a.status]?.order ?? 99;
  const sb = STATUSES[b.status]?.order ?? 99;
  if (sa !== sb) return sa - sb;
  const pa = a.priority ?? 9;
  const pb = b.priority ?? 9;
  if (pa !== pb) return pa - pb;
  return (a.vintage ?? 9999) - (b.vintage ?? 9999);
};

/* ════════════════════  PRIMITIVES  ════════════════════ */

const Label = ({ children, style }) => (
  <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: C.mut, ...style }}>{children}</div>
);
const Chip = ({ on, color = "acc", onClick, children }) => (
  <button onClick={onClick} style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase",
    background: on ? `var(--${color})` : "transparent", color: on ? "var(--accInk)" : C.sub, borderRadius: 999,
    padding: "6px 11px", cursor: "pointer", minHeight: 32,
    border: `1px solid ${on ? `var(--${color})` : C.line}`, whiteSpace: "nowrap" }}>{children}</button>
);
const StatusTag = ({ status }) => {
  const s = STATUSES[status] || STATUSES.Keep;
  return <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase",
    color: `var(--${s.color})`, border: `1px solid var(--${s.color})`, borderRadius: 4, padding: "2px 6px", whiteSpace: "nowrap" }}>{s.label}</span>;
};
const Stat = ({ label: lbl, value, sub, tone }) => (
  <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "14px 14px 12px" }}>
    <Label>{lbl}</Label>
    <div style={{ fontFamily: DISP, fontSize: 24, fontWeight: 600, marginTop: 6, color: tone ? `var(--${tone})` : C.ink }}>{value}</div>
    {sub && <div style={{ fontFamily: MONO, fontSize: 10, color: C.sub, marginTop: 4 }}>{sub}</div>}
  </div>
);
const inputStyle = { width: "100%", boxSizing: "border-box", background: "var(--card2)", border: "1px solid var(--line)",
  borderRadius: 8, padding: "10px 11px", color: "var(--ink)", fontFamily: "var(--fBody)", fontSize: 15, minHeight: 42 };
const Field = ({ label: lbl, children, span = 1 }) => (
  <label style={{ display: "block", gridColumn: `span ${span}` }}>
    <Label style={{ marginBottom: 5 }}>{lbl}</Label>{children}
  </label>
);
const Sheet = ({ title, onClose, children }) => (
  <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 120,
    display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
    <div onClick={(e) => e.stopPropagation()} style={{ background: C.bg, width: "100%", maxWidth: 760, maxHeight: "92vh",
      overflowY: "auto", borderRadius: "16px 16px 0 0", border: `1px solid ${C.line}`, padding: "18px 16px 28px", boxSizing: "border-box" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ fontFamily: DISP, fontSize: 20, fontWeight: 600 }}>{title}</div>
        <button onClick={onClose} style={{ background: "transparent", border: "none", color: C.sub, fontSize: 22, cursor: "pointer", minWidth: 44, minHeight: 44 }}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

/* ════════════════════  RACK MAP  ════════════════════ */

function RackMap({ items, onPick }) {
  const rows = [];
  for (let r = 1; r <= CELLAR_ROWS; r++) {
    const slots = [];
    for (let p = 1; p <= CELLAR_SLOTS; p++) {
      const it = items.find((i) => i.location_type === "Rack" && i.location_row === r && i.location_pos === p);
      slots.push({ p, it });
    }
    rows.push({ r, slots });
  }
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {rows.map(({ r, slots }) => (
        <div key={r} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "11px 12px 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
            <Label>Row {r}</Label>
            <div style={{ fontFamily: MONO, fontSize: 10, color: C.mut, textAlign: "right" }}>{ROW_NOTE[r]}</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${CELLAR_SLOTS}, minmax(0, 1fr))`, gap: 5 }}>
            {slots.map(({ p, it }) => {
              const s = it ? STATUSES[it.status] : null;
              return (
                <button key={p} onClick={() => it && onPick(it.id)} title={it ? `${label(it)}${it.vintage ? " " + it.vintage : ""}` : `Row ${r}, slot ${p} — empty`}
                  style={{ aspectRatio: "1 / 2.1", minHeight: 52, cursor: it ? "pointer" : "default", padding: 2,
                    borderRadius: 5, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
                    background: it ? `var(--${s.color})` : "transparent",
                    border: it ? `1px solid var(--${s.color})` : `1px dashed ${C.lineSoft}`,
                    color: it ? "var(--accInk)" : C.mut, opacity: it ? 1 : 0.45 }}>
                  <span style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.04em" }}>{it ? it.id : p}</span>
                  {it?.vintage && <span style={{ fontFamily: MONO, fontSize: 8, opacity: 0.85 }}>{String(it.vintage).slice(2)}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ════════════════════  BOTTLE SHEET  ════════════════════ */

function BottleSheet({ item, onClose, onSave }) {
  const [it, setIt] = useState(item);
  const set = (k, v) => setIt({ ...it, [k]: v });
  const s = STATUSES[it.status] || STATUSES.Keep;
  const a = age(it.vintage);
  return (
    <Sheet title={label(it)} onClose={onClose}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontFamily: MONO, fontSize: 11, color: C.mut }}>{it.id}</span>
        {it.vintage && <span style={{ fontFamily: DISP, fontSize: 18, fontWeight: 600 }}>{it.vintage}</span>}
        {a !== null && <span style={{ fontFamily: MONO, fontSize: 11, color: C.sub }}>{a} yrs</span>}
        <StatusTag status={it.status} />
      </div>
      <div style={{ fontFamily: MONO, fontSize: 11, color: C.sub, marginBottom: 14 }}>{s.hint}</div>

      <Label style={{ marginBottom: 6 }}>Status</Label>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {STATUS_LIST.map((k) => (
          <Chip key={k} on={it.status === k} color={STATUSES[k].color} onClick={() => set("status", k)}>{STATUSES[k].label}</Chip>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 16 }}>
        <Field label="Where"><input style={inputStyle} value={it.location_type || ""} onChange={(e) => set("location_type", e.target.value)} /></Field>
        <Field label="Row"><input inputMode="numeric" style={inputStyle} value={it.location_row ?? ""} onChange={(e) => set("location_row", e.target.value === "" ? null : Number(e.target.value))} /></Field>
        <Field label="Slot"><input inputMode="numeric" style={inputStyle} value={it.location_pos ?? ""} onChange={(e) => set("location_pos", e.target.value === "" ? null : Number(e.target.value))} /></Field>
        <Field label="Opened on"><input type="date" style={inputStyle} value={it.opened || ""} onChange={(e) => set("opened", e.target.value || null)} /></Field>
        <Field label="Notes" span={3}><input style={inputStyle} value={it.notes || ""} onChange={(e) => set("notes", e.target.value)} /></Field>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => onSave({ ...it, status: "Opened", opened: it.opened || todayISO(), location_type: "Opened", location_row: null, location_pos: null })}
          style={{ flex: "1 1 180px", minHeight: 44, borderRadius: 10, cursor: "pointer",
            background: "transparent", border: `1px solid ${C.line}`, color: C.sub, fontFamily: "var(--fBody)", fontSize: 15 }}>
          Mark opened — frees the slot
        </button>
        <button onClick={() => onSave(it)}
          style={{ flex: "1 1 180px", minHeight: 44, borderRadius: 10, cursor: "pointer",
            background: C.acc, border: `1px solid ${C.acc}`, color: C.accInk, fontFamily: "var(--fBody)", fontSize: 15, fontWeight: 600 }}>
          Save
        </button>
      </div>
    </Sheet>
  );
}

/* ════════════════════  APP  ════════════════════ */

function Cellar({ today }) {
  const [raw, setRaw, syncState] = hu("cellar", null);
  const data = raw ? { ...blank(), ...raw, settings: { ...blank().settings, ...(raw.settings || {}) } } : null;
  const status = syncState === "synced" ? "synced" : syncState === "error" ? "sync error" : "this device";
  const [tab, setTab] = useState("rack");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [imp, setImp] = useState("");
  const [toast, setToast] = useState(null);

  const persist = (next) => setRaw({ ...next, updated: todayISO() });
  const flash = (t, ok = true) => { setToast({ t, ok }); setTimeout(() => setToast(null), 2600); };

  const items = data?.items || [];
  const conflicts = useMemo(() => slotConflicts(items), [items]);

  const counts = useMemo(() => {
    const c = { total: items.length, wine: 0, spirit: 0, urgent: 0, racked: 0 };
    items.forEach((i) => {
      if (i.category === "Wine") c.wine++;
      if (i.category === "Spirit") c.spirit++;
      if ((STATUSES[i.status]?.order ?? 9) <= 1) c.urgent++;
      if (i.location_type === "Rack") c.racked++;
    });
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => filter === "all" || i.status === filter)
      .filter((i) => !needle || `${label(i)} ${i.region || ""} ${i.country || ""} ${i.vintage || ""} ${i.id}`.toLowerCase().includes(needle))
      .sort(byDrinkOrder);
  }, [items, filter, q]);

  const saveItem = (next) => {
    persist({ ...data, items: items.map((x) => (x.id === next.id ? next : x)) });
    setOpen(null);
    flash(next.status === "Opened" ? `${label(next)} logged as opened.` : "Saved.");
  };

  const doImport = () => {
    try {
      const inc = JSON.parse(imp);
      const incoming = Array.isArray(inc) ? inc : inc.items;
      if (!Array.isArray(incoming)) throw new Error("No items array found.");
      const m = new Map(items.map((x) => [x.id, x]));
      incoming.forEach((x) => m.set(x.id, { ...m.get(x.id), ...x }));
      const merged = [...m.values()];
      persist({ ...data, items: merged });
      const bad = slotConflicts(merged);
      flash(bad.length
        ? `Merged ${incoming.length} — but ${bad.length} rack slot(s) now double-booked.`
        : `Merged ${incoming.length} bottles.`, !bad.length);
      setImp("");
    } catch (e) { flash("Import failed: " + e.message, false); }
  };

  if (!data) return <div style={{ padding: 24, color: C.sub }}>{syncState === "local" ? "Loading cellar…" : "No cellar data yet."}</div>;

  return (
    <div style={{ color: C.ink, fontFamily: "var(--fBody)", marginTop: 14, minWidth: 0, maxWidth: "100%" }}>
      <div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
          <div style={{ fontFamily: DISP, fontSize: 26, fontWeight: 600 }}>Cellar</div>
          <div style={{ fontFamily: MONO, fontSize: 10, color: C.mut, textTransform: "uppercase", letterSpacing: "0.08em" }}>{status}</div>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 11, color: C.sub, marginBottom: 16 }}>{data.location || "Gau-Bischofsheim basement"}</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))", gap: 10, marginBottom: 16 }}>
          <Stat label="Bottles" value={counts.total} sub={`${counts.wine} wine · ${counts.spirit} spirits`} />
          <Stat label="On the rack" value={`${counts.racked}/${CELLAR_ROWS * CELLAR_SLOTS}`} sub={`${CELLAR_ROWS * CELLAR_SLOTS - counts.racked} slots free`} />
          <Stat label="Open first" value={counts.urgent} sub="Triage + open soon" tone="bad" />
        </div>

        {conflicts.length > 0 && (
          <div style={{ background: C.card, border: `1px solid var(--bad)`, borderRadius: 10, padding: "11px 12px", marginBottom: 14 }}>
            <Label style={{ color: "var(--bad)" }}>Slot conflict</Label>
            <div style={{ fontSize: 13, color: C.sub, marginTop: 5 }}>
              {conflicts.map((c) => `Row ${c.slot.split(":")[0]} slot ${c.slot.split(":")[1]} — ${c.ids.join(" and ")}`).join("; ")}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
          {[["rack", "Rack map"], ["list", "Bottles"], ["map", "Origins"], ["data", "Data"]].map(([k, lb]) => (
            <Chip key={k} on={tab === k} onClick={() => setTab(k)}>{lb}</Chip>
          ))}
        </div>

        {tab === "map" && <LOS_CellarMap items={items} label={label} onPick={(it) => setOpen(it)} />}
        {tab === "rack" && <RackMap items={items} onPick={(id) => setOpen(items.find((i) => i.id === id))} />}

        {tab === "list" && (
          <>
            <input placeholder="Search producer, region, vintage…" value={q} onChange={(e) => setQ(e.target.value)} style={{ ...inputStyle, marginBottom: 10 }} />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              <Chip on={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
              {STATUS_LIST.map((k) => (
                <Chip key={k} on={filter === k} color={STATUSES[k].color} onClick={() => setFilter(k)}>{STATUSES[k].label}</Chip>
              ))}
            </div>
            <div style={{ display: "grid", gap: 7, gridTemplateColumns: "minmax(0, 1fr)" }}>
              {shown.map((it) => (
                <button key={it.id} onClick={() => setOpen(it)} style={{ textAlign: "left", cursor: "pointer",
                  background: C.card, border: `1px solid ${C.line}`, borderRadius: 10, padding: "11px 12px",
                  display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", color: C.ink }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {label(it)} {it.vintage ? <span style={{ color: C.sub, fontWeight: 400 }}>{it.vintage}</span> : null}
                    </div>
                    <div style={{ fontFamily: MONO, fontSize: 10, color: C.mut, marginTop: 3 }}>
                      {[it.id, it.subtype, it.region || it.country, sizeTag(it),
                        it.location_type === "Rack" ? `R${it.location_row}·${it.location_pos}` : it.location_type]
                        .filter(Boolean).join(" · ")}
                    </div>
                  </div>
                  <StatusTag status={it.status} />
                </button>
              ))}
              {shown.length === 0 && <div style={{ color: C.sub, fontSize: 14, padding: "18px 2px" }}>Nothing matches.</div>}
            </div>
          </>
        )}

        {tab === "data" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div>
              <Label style={{ marginBottom: 6 }}>Import — paste cellar_import.json</Label>
              <textarea value={imp} onChange={(e) => setImp(e.target.value)} rows={7}
                placeholder='{ "v": 1, "items": [ … ] }'
                style={{ ...inputStyle, fontFamily: MONO, fontSize: 12, resize: "vertical" }} />
              <button onClick={doImport} disabled={!imp.trim()}
                style={{ marginTop: 8, minHeight: 44, padding: "0 18px", borderRadius: 10, cursor: imp.trim() ? "pointer" : "default",
                  background: imp.trim() ? C.acc : "transparent", border: `1px solid ${imp.trim() ? C.acc : C.line}`,
                  color: imp.trim() ? C.accInk : C.mut, fontFamily: "var(--fBody)", fontSize: 15, fontWeight: 600 }}>
                Merge by id
              </button>
              <div style={{ fontFamily: MONO, fontSize: 10, color: C.mut, marginTop: 6 }}>
                Matching ids are updated in place; new ids are appended. Nothing is deleted.
              </div>
            </div>
            <div>
              <Label style={{ marginBottom: 6 }}>Export</Label>
              <textarea readOnly value={JSON.stringify({ v: 1, exported: todayISO(), items }, null, 2)} rows={9}
                onFocus={(e) => e.target.select()}
                style={{ ...inputStyle, fontFamily: MONO, fontSize: 11, resize: "vertical" }} />
            </div>
          </div>
        )}

        {open && <BottleSheet item={open} onClose={() => setOpen(null)} onSave={saveItem} />}

        {toast && (
          <div style={{ position: "fixed", left: "50%", bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", transform: "translateX(-50%)", zIndex: 130,
            background: C.card, border: `1px solid var(--${toast.ok ? "good" : "bad"})`, color: C.ink,
            borderRadius: 10, padding: "10px 16px", fontSize: 14, maxWidth: "92vw" }}>{toast.t}</div>
        )}
      </div>
    </div>
  );
}

return { Cellar, STATUSES, byDrinkOrder, label };
})();
