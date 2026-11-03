// Cellar origin map (ported from the standalone home-inventory OriginMap): Europe view on the built-in relief image,
// world view on a stylised outline; dots sized by bottle count, tap to list the bottles from that origin.
const LOS_CM = (() => {
const REGION_COORDS = {
  bordeaux: [44.8, -0.6], burgundy: [47.0, 4.8], bourgogne: [47.0, 4.8], champagne: [49.1, 4.0],
  loire: [47.4, 0.7], rhone: [44.9, 4.9], "côtes du rhône": [44.9, 4.9], alsace: [48.3, 7.4],
  provence: [43.5, 6.0], languedoc: [43.4, 3.0], beaujolais: [46.1, 4.7], chablis: [47.8, 3.8],
  tuscany: [43.4, 11.3], toscana: [43.4, 11.3], piedmont: [44.7, 8.0], piemonte: [44.7, 8.0],
  veneto: [45.5, 11.5], sicily: [37.5, 14.0], sicilia: [37.5, 14.0], puglia: [40.8, 17.0],
  umbria: [42.9, 12.5], "alto adige": [46.5, 11.3], friuli: [46.0, 13.2], abruzzo: [42.2, 14.0],
  rioja: [42.4, -2.5], "ribera del duero": [41.6, -3.9], priorat: [41.2, 0.8],
  "rías baixas": [42.4, -8.7], jerez: [36.7, -6.1], sherry: [36.7, -6.1], navarra: [42.7, -1.6],
  douro: [41.1, -7.8], porto: [41.1, -7.8], port: [41.1, -7.8], alentejo: [38.6, -7.9], madeira: [32.7, -16.9],
  mosel: [49.9, 6.9], rheingau: [50.0, 8.0], pfalz: [49.4, 8.2], baden: [48.5, 7.9],
  franken: [49.8, 10.0], rheinhessen: [49.8, 8.2], nahe: [49.8, 7.7], ahr: [50.5, 7.1],
  wachau: [48.4, 15.4], burgenland: [47.7, 16.7], kamptal: [48.5, 15.7], tokaj: [48.1, 21.4],
  santorini: [36.4, 25.4], napa: [38.5, -122.3], sonoma: [38.4, -122.7], "paso robles": [35.6, -120.7],
  willamette: [45.2, -123.1], "columbia valley": [46.5, -119.5], "finger lakes": [42.6, -76.9],
  mendoza: [-33.0, -68.8], salta: [-25.0, -65.5], maipo: [-33.7, -70.8], colchagua: [-34.6, -71.2],
  casablanca: [-33.3, -71.4], barossa: [-34.5, 139.0], "mclaren vale": [-35.2, 138.5],
  yarra: [-37.7, 145.5], "margaret river": [-33.9, 115.1], coonawarra: [-37.3, 140.8],
  marlborough: [-41.5, 173.9], "central otago": [-45.0, 169.2], "hawke's bay": [-39.6, 176.8],
  stellenbosch: [-33.9, 18.9], swartland: [-33.3, 18.7], ningxia: [38.5, 106.2],
  speyside: [57.5, -3.2], islay: [55.7, -6.2], highlands: [57.0, -4.5], campbeltown: [55.4, -5.6],
  kentucky: [38.0, -84.9], tennessee: [35.9, -86.6], jalisco: [20.7, -103.4], oaxaca: [17.1, -96.7],
  cognac: [45.7, -0.3], armagnac: [43.9, 0.2], calvados: [49.1, -0.4],
};
const COUNTRY_COORDS = {
  france: [46.6, 2.5], italy: [42.8, 12.5], spain: [40.4, -3.7], portugal: [39.5, -8.0],
  germany: [51.0, 10.0], austria: [47.6, 14.1], hungary: [47.2, 19.5], greece: [39.1, 21.8],
  "united states": [39.8, -98.6], usa: [39.8, -98.6], "united kingdom": [54.5, -3.5],
  scotland: [56.5, -4.2], ireland: [53.4, -8.2], argentina: [-38.4, -63.6], chile: [-35.7, -71.5],
  australia: [-25.3, 133.8], "new zealand": [-41.0, 174.0], "south africa": [-30.6, 22.9],
  japan: [36.2, 138.3], mexico: [23.6, -102.6], cuba: [22.0, -79.5], jamaica: [18.1, -77.3],
  barbados: [13.2, -59.5], canada: [56.1, -106.3], switzerland: [46.8, 8.2], israel: [31.4, 35.0],
  lebanon: [33.9, 35.9], georgia: [42.3, 43.4], romania: [45.9, 25.0], slovenia: [46.1, 14.8], croatia: [45.1, 15.2],
};


Object.assign(REGION_COORDS, { sachsen: [51.1, 13.6], saxony: [51.1, 13.6], "württemberg": [48.9, 9.3], wurttemberg: [48.9, 9.3], alentej: [38.6, -7.9], pomerol: [44.93, -0.2], "saint-émilion": [44.9, -0.15], mittelrhein: [50.2, 7.7], chios: [38.37, 26.0], kakheti: [41.9, 45.8], wellington: [-33.64, 19.0], nemea: [37.82, 22.66], liguria: [44.3, 8.6], saar: [49.6, 6.6], bavaria: [48.8, 11.5], bayern: [48.8, 11.5], cork: [51.9, -8.5], highland: [57.0, -4.5], newtown: [39.1, -84.85], indiana: [39.1, -84.85], "óbidos": [39.36, -9.16], obidos: [39.36, -9.16], normandy: [49.1, -0.4], normandie: [49.1, -0.4], mainz: [50.0, 8.27], niigata: [37.9, 139.0], hochheim: [50.01, 8.35], nierstein: [49.87, 8.34] });
Object.assign(COUNTRY_COORDS, { malta: [35.9, 14.4] });
const LANDMASS = [
  [[-168,66],[-158,72],[-125,70],[-95,73],[-80,73],[-60,60],[-55,50],[-65,45],[-70,42],[-75,35],[-81,25],[-97,26],[-107,23],[-115,30],[-125,40],[-125,48],[-135,58],[-150,60],[-168,66]],
  [[-81,8],[-75,11],[-60,5],[-50,0],[-35,-5],[-38,-13],[-48,-25],[-53,-34],[-58,-39],[-68,-50],[-75,-53],[-73,-45],[-71,-30],[-70,-18],[-77,-5],[-79,0],[-81,8]],
  [[-17,15],[-16,22],[-10,30],[0,36],[10,37],[25,32],[35,31],[43,12],[51,12],[41,-2],[40,-15],[35,-24],[25,-34],[18,-35],[12,-18],[9,-1],[0,5],[-8,5],[-13,10],[-17,15]],
  [[-10,36],[-9,43],[-2,48],[-5,50],[-6,58],[5,62],[15,68],[30,70],[40,66],[45,55],[40,48],[30,45],[25,40],[20,40],[15,38],[10,44],[3,42],[-2,37],[-10,36]],
  [[30,45],[45,55],[60,70],[80,74],[105,78],[130,73],[160,70],[180,66],[175,62],[160,58],[145,45],[135,35],[120,22],[105,10],[95,5],[80,8],[72,20],[60,25],[50,30],[45,38],[30,45]],
  [[113,-22],[115,-34],[129,-32],[138,-35],[147,-38],[153,-28],[148,-20],[142,-11],[132,-11],[122,-16],[113,-22]],
  [[172,-34],[174,-37],[178,-38],[176,-41],[172,-41],[170,-44],[167,-46],[170,-46],[174,-41],[172,-34]],
  [[130,32],[135,34],[140,36],[142,41],[145,44],[141,45],[138,37],[133,34],[130,32]],
  [[-5,50],[-3,54],[-5,58],[-2,58],[0,53],[1,51],[-5,50]],
];


function coordsFor(d) {
  const r = String(d.region || "").toLowerCase();
  const keys = Object.keys(REGION_COORDS).sort((a, b) => b.length - a.length);
  for (const key of keys) if (r.includes(key)) return REGION_COORDS[key];
  const c = String(d.country || "").toLowerCase();
  for (const key of Object.keys(COUNTRY_COORDS)) if (c.includes(key)) return COUNTRY_COORDS[key];
  return null;
}
return { REGION_COORDS, COUNTRY_COORDS, LANDMASS, coordsFor };
})();

function LOS_CellarMap({ items, label, onPick }) {
  const { useState, useMemo } = l;
  const [view, setView] = useState("germany");
  const [sel, setSel] = useState(null);
  const live = items.filter((i) => i.status !== "Opened");
  const groups = useMemo(() => {
    const m = new Map();
    live.forEach((d) => {
      const c = LOS_CM.coordsFor(d); if (!c) return;
      const key = c.join(",");
      if (!m.has(key)) m.set(key, { lat: c[0], lng: c[1], items: [], label: (d.region || d.country || "").replace(/\s*\(.*\)/, "") });
      m.get(key).items.push(d);
    });
    return [...m.values()].sort((a, b) => b.items.length - a.items.length);
  }, [items]);
  const unplaced = live.filter((d) => !LOS_CM.coordsFor(d));
  // Europe view uses the same Mercator frame as LOS_BASE (lon -16..56, lat 17..60), cropped to Europe
  const W = 1800, H = 1455, L0 = -16, L1 = 56, B0 = 17, B1 = 60;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const ex = (lng) => ((lng - L0) / (L1 - L0)) * W, ey = (lat) => ((merc(B1) - merc(lat)) / (merc(B1) - merc(B0))) * H;
  const BOX = view === "germany" ? [4.5, 15.5, 47.2, 52.8] : [-11, 48, 33.5, 60];
  const vx0 = ex(BOX[0]), vx1 = ex(BOX[1]), vy0 = ey(BOX[3]), vy1 = ey(BOX[2]);
  const inEU = (g) => g.lng >= BOX[0] && g.lng <= BOX[1] && g.lat >= BOX[2] && g.lat <= BOX[3];
  // world view
  const WW = 860, WH = 400, TOP = 80, BOT = -56;
  const px = (lng) => ((lng + 180) / 360) * WW, py = (lat) => ((TOP - lat) / (TOP - BOT)) * WH;
  const eu = view !== "world";
  const shown = eu ? groups.filter(inEU) : groups;
  const outside = eu ? groups.filter((g) => !inEU(g)) : [];
  const scale = eu ? ((vx1 - vx0) / 860) * 1.5 : 1.3;
  const dot = (g, x, y) => {
    const n = g.items.length, r = Math.min(5 + Math.sqrt(n) * 3, 18) * scale, on = sel === g;
    return (
      <g key={g.label + x} onClick={() => setSel(on ? null : g)} style={{ cursor: "pointer" }}>
        <circle cx={x} cy={y} r={r} fill={on ? "#F2C14E" : "#9E2B3E"} fillOpacity={0.88} stroke="#fff" strokeWidth={1.4 * scale} />
        <text x={x} y={y + 3.5 * scale} textAnchor="middle" fontSize={10 * scale} fontWeight="700" fill="#fff" fontFamily="ui-monospace, monospace">{n}</text>
        <text x={x} y={y - r - 4 * scale} textAnchor="middle" fontSize={10 * scale} fill="#1b1410" stroke="#fff" strokeWidth={3 * scale} paintOrder="stroke" fontFamily="system-ui, sans-serif">{g.label}</text>
      </g>
    );
  };
  const chip = (on) => ({ border: "none", borderRadius: 12, minHeight: 32, padding: "0 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", background: on ? "var(--acc)" : p.panel2, color: on ? "var(--accInk)" : p.ink });
  return (
    <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
      <div style={{ display: "flex", gap: 6 }}>{[["germany", "Germany"], ["europe", "Europe"], ["world", "World"]].map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => { setView(k); setSel(null); }} style={chip(view === k)}>{t}</button>)}</div>
      {eu ? (
        <svg viewBox={`${vx0} ${vy0} ${vx1 - vx0} ${vy1 - vy0}`} role="img" aria-label="Map of where your bottles come from" style={{ width: "100%", height: "auto", borderRadius: 12, display: "block", background: "#AAC8DE" }}>
          {typeof LOS_BASE !== "undefined" ? <image href={LOS_BASE.ter} x="0" y="0" width={W} height={H} /> : null}
          {shown.map((g) => dot(g, ex(g.lng), ey(g.lat)))}
        </svg>
      ) : (
        <svg viewBox={`0 0 ${WW} ${WH}`} role="img" aria-label="World map of where your bottles come from" style={{ width: "100%", height: "auto", borderRadius: 12, display: "block", background: "#AAC8DE" }}>
          {LOS_CM.LANDMASS.map((poly, i) => <polygon key={i} points={poly.map(([lng, lat]) => `${px(lng)},${py(lat)}`).join(" ")} fill="#D9CDB0" stroke="#B9AB8A" strokeWidth="0.8" />)}
          {shown.map((g) => dot(g, px(g.lng), py(g.lat)))}
        </svg>
      )}
      <div style={{ fontFamily: Q, fontSize: 10.5, color: p.dimmer }}>
        {groups.length} origins · {live.length - unplaced.length} of {live.length} unopened bottles placed{outside.length ? ` · ${outside.reduce((a, g) => a + g.items.length, 0)} outside this view` : ""}{unplaced.length ? ` · ${unplaced.length} without a region` : ""} · tap a dot
      </div>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{groups.map((g) => <button key={g.label + g.lat} onClick={() => setSel(sel === g ? null : g)} style={{ border: `1px solid ${sel === g ? "var(--acc)" : p.rule}`, background: sel === g ? p.camelSoft : "transparent", color: p.ink, borderRadius: 12, minHeight: 30, padding: "0 9px", fontSize: 11, cursor: "pointer" }}>{g.label} · {g.items.length}</button>)}</div>
      {sel ? (
        <div style={{ background: p.panel2, borderRadius: 12, padding: 10, display: "grid", gap: 4 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{sel.label} · {sel.items.length} bottle{sel.items.length > 1 ? "s" : ""}</div>
          {sel.items.map((it) => <button key={it.id} onClick={() => onPick(it)} style={{ textAlign: "left", border: "none", background: "none", color: p.ink, cursor: "pointer", padding: "4px 0", fontSize: 13 }}>{label(it)}{it.vintage ? ` ${it.vintage}` : ""} <span style={{ color: p.dim, fontFamily: Q, fontSize: 10 }}>· {it.subtype} · {it.status}</span></button>)}
        </div>
      ) : null}
    </div>
  );
}
