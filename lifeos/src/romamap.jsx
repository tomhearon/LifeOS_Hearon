// Roman world map: Leaflet, live base layers with built-in offline fallback, extent by year, rich place cards.
const LOS_TILES = {
  sat: { n: "Satellite", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", max: 17, attr: "Imagery © Esri, Maxar, Earthstar Geographics", off: "sat" },
  ter: { n: "Terrain", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}", max: 13, attr: "© Esri, USGS, NOAA", off: "ter" },
  phys: { n: "Physical", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}", max: 8, attr: "© Esri, US National Park Service", off: "ter" },
  mod: { n: "Modern", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", max: 18, attr: "© OpenStreetMap contributors", off: "ter" },
};
const LOS_MAJOR = ["roma", "carthago", "alexandria", "byzantium", "londinium", "mogontiacum", "athenae", "antiochia", "lugdunum"];
function losSnap(y) {
  let s = LOS_EXT[0];
  for (const x of LOS_EXT) if (x.y <= y) s = x;
  return s;
}

function LOS_RomaMap() {
  const { useState, useEffect, useRef } = l;
  const box = useRef(null), M = useRef({});
  const [year, setYear] = useState(117);
  const [base, setBase] = useState("ter");
  const [offline, setOffline] = useState(false);
  const [sel, setSel] = useState("mogontiacum");
  const [play, setPlay] = useState(false);
  const snap = losSnap(year);
  const ok = typeof window !== "undefined" && !!window.L;

  // create the map once
  useEffect(() => {
    if (!ok || !box.current) return;
    const L = window.L;
    let map;
    try {
      map = L.map(box.current, { minZoom: 3, maxZoom: 17, maxBounds: [[0, -45], [72, 80]], worldCopyJump: false, zoomSnap: 0.5 }).fitBounds([[30, -8], [55, 38]]);
    } catch (e) { return; }
    M.current.map = map;
    M.current.marks = {};
    Object.entries(LOS_PL).forEach(([k, v]) => {
      const home = k === "mogontiacum" || k === "aquae";
      const m = L.circleMarker([v[2], v[3]], { radius: 6, weight: 2, color: "#fff", fillColor: home ? "#E07A2E" : "#8B1E2D", fillOpacity: 1 })
        .on("click", () => setSel(k))
        .bindTooltip(v[0], { permanent: LOS_MAJOR.includes(k), direction: "right", offset: [6, 0], className: "los-tip" })
        .addTo(map);
      M.current.marks[k] = m;
    });
    const t = setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 250);
    return () => { clearTimeout(t); try { map.remove(); } catch (e) {} M.current = {}; };
  }, []);

  // base layer (live tiles, or the built-in images if tiles can't load here)
  useEffect(() => {
    const map = M.current.map; if (!map) return;
    const L = window.L;
    if (M.current.base) { map.removeLayer(M.current.base); M.current.base = null; }
    const T = LOS_TILES[base];
    if (offline) {
      M.current.base = L.imageOverlay(LOS_BASE[T.off], LOS_BASE.b, { attribution: "NASA Blue Marble · Natural Earth relief (built-in)" }).addTo(map);
      map.setMaxZoom(8); map.setMaxBounds(LOS_BASE.b); map.setMinZoom(Math.max(3, map.getBoundsZoom(LOS_BASE.b, true))); map.panInsideBounds(LOS_BASE.b);
    } else {
      let good = 0, bad = 0;
      const lyr = L.tileLayer(T.url, { maxZoom: T.max, maxNativeZoom: T.max, attribution: T.attr, crossOrigin: false });
      lyr.on("tileload", () => { good++; });
      lyr.on("tileerror", () => { bad++; if (bad >= 3 && !good) setOffline(true); });
      M.current.base = lyr.addTo(map);
      map.setMaxZoom(T.max); map.setMinZoom(3); map.setMaxBounds([[0, -45], [72, 80]]);
      const t = setTimeout(() => { if (!good) setOffline(true); }, 7000);
      return () => clearTimeout(t);
    }
    M.current.base.bringToBack && M.current.base.bringToBack();
  }, [base, offline]);

  // territory for the chosen year
  useEffect(() => {
    const map = M.current.map; if (!map) return;
    const L = window.L;
    if (M.current.ext) map.removeLayer(M.current.ext);
    M.current.ext = L.geoJSON({ type: "MultiPolygon", coordinates: snap.mp }, { interactive: false, style: { color: "#7A1424", weight: 1.5, fillColor: "#B3243A", fillOpacity: 0.3 } }).addTo(map);
    Object.values(M.current.marks || {}).forEach((m) => m.bringToFront());
  }, [snap.y]);

  // selected place highlight
  useEffect(() => {
    Object.entries(M.current.marks || {}).forEach(([k, m]) => m.setStyle({ radius: k === sel ? 10 : 6, weight: k === sel ? 3 : 2 }));
  }, [sel]);

  // play through the snapshots
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => {
      setYear((y) => {
        const nx = LOS_EXT.find((x) => x.y > y);
        if (!nx) { setPlay(false); return y; }
        return nx.y;
      });
    }, 1300);
    return () => clearInterval(t);
  }, [play]);

  const near = LOS_EV.filter((e) => Math.abs(e[0] - year) <= 40).sort((a, b) => Math.abs(a[0] - year) - Math.abs(b[0] - year)).slice(0, 3).sort((a, b) => a[0] - b[0]);
  const chip = (on) => ({ border: "none", borderRadius: 12, minHeight: 32, padding: "0 11px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: on ? "var(--acc)" : p.panel2, color: on ? "var(--accInk)" : p.ink });
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <style>{`.leaflet-tooltip.los-tip{background:rgba(20,16,12,.78);color:#fff;border:none;border-radius:6px;padding:2px 6px;font:600 11px system-ui,sans-serif;box-shadow:none}.leaflet-tooltip.los-tip:before{display:none}.leaflet-container{font:12px system-ui,sans-serif;background:#AAC8DE}`}</style>
      <div role="group" aria-label="Base map" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {Object.entries(LOS_TILES).map(([k, t]) => <button key={k} aria-pressed={base === k} onClick={() => setBase(k)} style={chip(base === k)}>{t.n}</button>)}
      </div>
      {ok ? <div ref={box} style={{ height: "min(62vh, 520px)", minHeight: 320, borderRadius: 12, background: "#AAC8DE", overflow: "hidden", zIndex: 0, position: "relative" }} /> : <div style={{ padding: 20, fontSize: 13, color: p.dim }}>Map library failed to load.</div>}
      {offline ? <div style={{ fontSize: 11, color: p.dim }}>Live map tiles can't load in this view, so you're seeing the built-in satellite/relief images (zoom limited). <button onClick={() => setOffline(false)} style={{ ...fe(false, true), minHeight: 28, fontSize: 11 }}>Retry live</button></div> : null}
      <div style={{ background: p.panel2, borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <div style={{ fontFamily: li, fontSize: 22, fontWeight: 700 }}>{losYear(year)}</div>
          <div style={{ fontSize: 12, color: p.dim, flex: 1, minWidth: 160 }}>Territory shown: c. {losYear(snap.y)} · {snap.l}</div>
          <button onClick={() => { if (!play && year >= LOS_EXT[LOS_EXT.length - 1].y) setYear(-509); setPlay(!play); }} style={fe(play, true)}>{play ? "❚❚ Pause" : "▶ Play"}</button>
        </div>
        <input type="range" aria-label="Year" min={-509} max={600} step={1} value={year} onChange={(e) => { setPlay(false); setYear(Number(e.target.value)); }} style={{ width: "100%", accentColor: "#B3243A" }} />
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {LOS_EXT.map((x) => <button key={x.y} onClick={() => { setPlay(false); setYear(x.y); }} style={{ ...chip(snap.y === x.y), minHeight: 26, padding: "0 7px", fontSize: 10, fontWeight: 500 }}>{losYear(x.y)}</button>)}
        </div>
        {near.length ? <div style={{ display: "grid", gap: 3 }}>{near.map((e) => <div key={e[1]} style={{ fontSize: 12 }}><span style={{ fontFamily: Q, color: p.dim }}>{losYear(e[0])}</span> · {e[1]}{e[3] && LOS_PL[e[3]] ? <button onClick={() => setSel(e[3])} style={{ marginLeft: 6, border: "none", background: "none", color: "var(--acc)", fontSize: 12, cursor: "pointer", padding: 0 }}>{LOS_PL[e[3]][0]} →</button> : null}</div>)}</div> : null}
      </div>
      <LOS_PlaceCard k={sel} onYear={(y) => { setPlay(false); setYear(Math.max(-509, Math.min(600, y))); }} />
      <div style={{ fontSize: 10, color: p.dimmer, lineHeight: 1.5 }}>Borders are approximate snapshots, not year-by-year: Ancient World Mapping Center (60 BCE, 117 and 200 CE) and Ourednik's historical-basemaps (other dates). For provinces and roads, the Digital Atlas of the Roman Empire (imperium.ahlfeldt.se) is the best free source. Orange dots: Mainz and Wiesbaden.</div>
    </div>
  );
}

function LOS_PlaceCard({ k, onYear }) {
  const pl = LOS_PL[k];
  if (!pl) return null;
  const x = (typeof LOS_PLX !== "undefined" && LOS_PLX[k]) || {};
  const evs = LOS_EV.filter((e) => e[3] === k);
  const dates = [...(x.dates || [])];
  evs.forEach((e) => { if (!dates.some((d) => d[0] === e[0])) dates.push([e[0], e[1]]); });
  dates.sort((a, b) => a[0] - b[0]);
  const H = ({ children }) => <div style={{ fontFamily: Q, fontSize: 10, letterSpacing: "0.1em", color: p.dim, marginTop: 4 }}>{children}</div>;
  return (
    <div style={{ background: p.panel2, borderRadius: 12, padding: 12, display: "grid", gap: 6 }}>
      <div style={{ fontFamily: li, fontSize: 19, fontWeight: 600 }}>{pl[0]} <span style={{ fontSize: 13, color: p.dim, fontWeight: 400 }}>· today {pl[1]}</span></div>
      <div style={{ fontSize: 13, lineHeight: 1.55 }}>{x.sum || pl[4]}</div>
      {dates.length ? <><H>KEY DATES · TAP TO SEE THE MAP THEN</H><div style={{ display: "grid", gap: 2 }}>{dates.map((d, i) => <button key={i} onClick={() => onYear(d[0])} style={{ display: "flex", gap: 8, textAlign: "left", border: "none", background: "none", padding: "3px 0", cursor: "pointer", color: p.ink, fontSize: 13, lineHeight: 1.4 }}><span style={{ fontFamily: Q, fontSize: 11, color: "var(--acc)", minWidth: 74, flexShrink: 0 }}>{losYear(d[0])}</span><span>{d[1]}</span></button>)}</div></> : null}
      {x.people && x.people.length ? <><H>KEY FIGURES</H><div style={{ display: "grid", gap: 3 }}>{x.people.map(([n, r]) => <div key={n} style={{ fontSize: 13, lineHeight: 1.4 }}><strong>{n}</strong> — <span style={{ color: p.dim }}>{r}</span></div>)}</div></> : null}
      {x.see && x.see.length ? <><H>WHAT TO SEE TODAY</H><div style={{ display: "grid", gap: 2 }}>{x.see.map((s) => <div key={s} style={{ fontSize: 13 }}>• {s}</div>)}</div></> : null}
      {x.read ? <><H>READ</H><div style={{ fontSize: 13, fontStyle: "italic" }}>{x.read}</div></> : null}
    </div>
  );
}
