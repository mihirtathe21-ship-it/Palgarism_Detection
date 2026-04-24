import { useState, useRef, useEffect, useCallback } from "react";

const API = "http://localhost:5000/api";

/* ═══════════════════════════════════════════
   DESIGN TOKENS
═══════════════════════════════════════════ */
const C = {
  bg:       "#07080d",
  surface:  "#0d0f18",
  card:     "#131520",
  border:   "#1e2035",
  border2:  "#2a2d4a",
  accent:   "#4f7cff",
  accentLt: "#7a9fff",
  accentDim:"#4f7cff18",
  teal:     "#00c9b1",
  rose:     "#ff4f7b",
  amber:    "#ffb547",
  violet:   "#9b7fff",
  green:    "#22d591",
  text:     "#e4e6f0",
  sub:      "#9095b0",
  muted:    "#555870",
  white:    "#ffffff",
};

const SEV = {
  high:   { color: C.rose,   bg: "#ff4f7b14", label: "High Plagiarism",    icon: "⚠" },
  medium: { color: C.amber,  bg: "#ffb54714", label: "Moderate Plagiarism", icon: "△" },
  low:    { color: C.teal,   bg: "#00c9b114", label: "Low Similarity",      icon: "◇" },
  none:   { color: C.green,  bg: "#22d59114", label: "Original",            icon: "✓" },
};

/* ═══════════════════════════════════════════
   GLOBAL CSS
═══════════════════════════════════════════ */
const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,300&family=DM+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.bg}; color: ${C.text}; font-family: 'DM Sans', sans-serif; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: ${C.surface}; }
  ::-webkit-scrollbar-thumb { background: ${C.border2}; border-radius: 3px; }
  textarea, input { font-family: 'DM Sans', sans-serif; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pulse {
    0%,100% { opacity: 1; } 50% { opacity: 0.4; }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes drawBar {
    from { width: 0%; } to { width: var(--w); }
  }
  .fade-up { animation: fadeUp 0.45s cubic-bezier(.22,1,.36,1) both; }
  .nav-item:hover { background: ${C.accentDim} !important; color: ${C.accentLt} !important; }
  .nav-item:hover svg { stroke: ${C.accentLt}; }
  .btn-primary:hover { background: #3d6bff !important; box-shadow: 0 0 32px #4f7cff44 !important; transform: translateY(-1px); }
  .btn-primary:active { transform: translateY(0); }
  .chip:hover { border-color: ${C.accent} !important; color: ${C.accentLt} !important; }
  .card-hover:hover { border-color: ${C.border2} !important; }
  .tab:hover { color: ${C.text} !important; }
  textarea:focus { border-color: ${C.accent} !important; outline: none; box-shadow: 0 0 0 3px ${C.accentDim}; }
  input:focus { border-color: ${C.accent} !important; outline: none; box-shadow: 0 0 0 3px ${C.accentDim}; }
`;

/* ═══════════════════════════════════════════
   TINY COMPONENTS
═══════════════════════════════════════════ */

function Icon({ d, size = 16, stroke = C.sub, fill = "none", strokeWidth = 1.7 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}
      stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  text:    "M4 6h16M4 10h16M4 14h10",
  image:   "M3 3h18v18H3zM3 9l5-5 4 4 3-3 6 6",
  multi:   "M4 6h16M4 10h16M4 14h8M4 18h12",
  stats:   "M3 3v18h18M7 16l4-4 4 4 4-8",
  history: "M12 8v4l3 3M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z",
  home:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  search:  "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  trash:   "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  copy:    "M8 4H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z",
  check:   "M20 6L9 17l-5-5",
  close:   "M18 6L6 18M6 6l12 12",
  info:    "M12 16v-4M12 8h.01M22 12A10 10 0 112 12a10 10 0 0120 0z",
  down:    "M12 5v14M5 12l7 7 7-7",
};

function Spinner() {
  return (
    <div style={{ width:18,height:18, border:`2px solid ${C.border2}`,
      borderTopColor: C.accent, borderRadius:"50%",
      animation:"spin 0.7s linear infinite", display:"inline-block" }} />
  );
}

function Badge({ children, color = C.accent }) {
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", padding:"2px 8px",
      background: color+"18", border:`1px solid ${color}33`,
      borderRadius:20, fontSize:11, color, fontFamily:"'DM Mono',monospace",
      fontWeight:500, letterSpacing:.5
    }}>{children}</span>
  );
}

function Tooltip({ text, children }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{position:"relative",display:"inline-flex"}}
      onMouseEnter={()=>setShow(true)} onMouseLeave={()=>setShow(false)}>
      {children}
      {show && (
        <span style={{
          position:"absolute", bottom:"calc(100% + 6px)", left:"50%",
          transform:"translateX(-50%)", background:C.card,
          border:`1px solid ${C.border2}`, borderRadius:6, padding:"5px 10px",
          fontSize:11, color:C.text, whiteSpace:"nowrap", zIndex:100,
          fontFamily:"'DM Mono',monospace", pointerEvents:"none"
        }}>{text}</span>
      )}
    </span>
  );
}

/* ═══════════════════════════════════════════
   GAUGE
═══════════════════════════════════════════ */
function RadialGauge({ score, severity, size = 160 }) {
  const r = 58; const cx = 80; const circ = 2 * Math.PI * r;
  const filled = (score / 100) * circ;
  const color = SEV[severity]?.color ?? C.sub;
  return (
    <div style={{ position:"relative", width:size, height:size }}>
      <svg width={size} height={size} viewBox="0 0 160 160">
        <defs>
          <radialGradient id="gg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity=".15" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <filter id="glow2"><feGaussianBlur stdDeviation="2.5" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <circle cx={cx} cy={cx} r={r+14} fill="url(#gg)" />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={C.border} strokeWidth="10" />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={C.border2} strokeWidth="10"
          strokeDasharray="3 6" />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cx})`} filter="url(#glow2)"
          style={{ transition: "stroke-dasharray 1s cubic-bezier(.4,0,.2,1)" }} />
        <text x={cx} y={cx-8} textAnchor="middle" fill={color}
          fontSize="26" fontWeight="700" fontFamily="'Syne',sans-serif">{score}%</text>
        <text x={cx} y={cx+12} textAnchor="middle" fill={C.muted}
          fontSize="10" fontFamily="'DM Mono',monospace" letterSpacing="1">MATCH</text>
      </svg>
    </div>
  );
}

/* ═══════════════════════════════════════════
   METRIC BAR
═══════════════════════════════════════════ */
function MetricBar({ label, value, color, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), delay + 80); return () => clearTimeout(t); }, [value, delay]);
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
        <span style={{ fontSize:12, color:C.sub, fontFamily:"'DM Mono',monospace" }}>{label}</span>
        <span style={{ fontSize:12, color, fontFamily:"'DM Mono',monospace", fontWeight:500 }}>{value}%</span>
      </div>
      <div style={{ height:5, background:C.border, borderRadius:3, overflow:"hidden" }}>
        <div style={{
          height:"100%", width:`${w}%`, background:`linear-gradient(90deg,${color}99,${color})`,
          borderRadius:3, transition:`width 0.9s cubic-bezier(.4,0,.2,1) ${delay}ms`,
          boxShadow:`0 0 12px ${color}66`
        }} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   TEXTAREA
═══════════════════════════════════════════ */
function Textarea({ label, value, onChange, placeholder, rows = 9, hint }) {
  const words = value.split(/\s+/).filter(Boolean).length;
  return (
    <div style={{ flex:1, minWidth:0 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <label style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace",
          textTransform:"uppercase", letterSpacing:1.5 }}>{label}</label>
        <span style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace" }}>
          {words}w · {value.length}c
        </span>
      </div>
      <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={rows}
        style={{
          width:"100%", background:C.surface, border:`1.5px solid ${C.border}`,
          borderRadius:10, padding:"14px 16px", color:C.text, fontSize:13.5,
          lineHeight:1.75, resize:"vertical", transition:"border-color .2s, box-shadow .2s"
        }} />
      {hint && <p style={{ fontSize:11, color:C.muted, marginTop:5 }}>{hint}</p>}
    </div>
  );
}

/* ═══════════════════════════════════════════
   IMAGE UPLOAD
═══════════════════════════════════════════ */
function ImageDrop({ label, value, onChange }) {
  const ref = useRef();
  const [drag, setDrag] = useState(false);
  const load = f => {
    const r = new FileReader(); r.onload = e => onChange(e.target.result); r.readAsDataURL(f);
  };
  return (
    <div style={{ flex:1, minWidth:0 }}>
      <div style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace",
        textTransform:"uppercase", letterSpacing:1.5, marginBottom:8 }}>{label}</div>
      <div onClick={()=>ref.current.click()}
        onDragOver={e=>{e.preventDefault();setDrag(true)}}
        onDragLeave={()=>setDrag(false)}
        onDrop={e=>{e.preventDefault();setDrag(false);load(e.dataTransfer.files[0])}}
        style={{
          border:`2px dashed ${drag?C.accent:value?C.border2:C.border}`,
          borderRadius:12, minHeight:200, display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center", cursor:"pointer",
          background: drag ? C.accentDim : C.surface,
          transition:"all .2s", position:"relative", overflow:"hidden"
        }}>
        {value ? (
          <>
            <img src={value} alt="" style={{ maxWidth:"100%", maxHeight:220,
              objectFit:"contain", borderRadius:8 }} />
            <button onClick={e=>{e.stopPropagation();onChange("")}} style={{
              position:"absolute", top:8, right:8, background:C.rose+"22",
              border:`1px solid ${C.rose}44`, color:C.rose, borderRadius:6,
              width:26, height:26, cursor:"pointer", fontSize:14, fontWeight:700
            }}>×</button>
          </>
        ) : (
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:32, marginBottom:10 }}>🖼</div>
            <div style={{ color:C.muted, fontSize:13 }}>Drop image or click to browse</div>
            <div style={{ color:C.muted, fontSize:11, marginTop:4 }}>PNG · JPG · WEBP · GIF</div>
          </div>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" style={{ display:"none" }}
        onChange={e=>load(e.target.files[0])} />
    </div>
  );
}

/* ═══════════════════════════════════════════
   WORD CLOUD (visual)
═══════════════════════════════════════════ */
function WordCloud({ words, color }) {
  if (!words?.length) return null;
  const max = words[0]?.count || 1;
  return (
    <div style={{ display:"flex", flexWrap:"wrap", gap:8, padding:"4px 0" }}>
      {words.map((w, i) => {
        const ratio = w.count / max;
        const size = 11 + ratio * 8;
        const opacity = 0.4 + ratio * 0.6;
        return (
          <span key={i} style={{
            fontSize:size, color, opacity, fontFamily:"'DM Mono',monospace",
            padding:"2px 6px", background: color+"0e",
            borderRadius:4, border:`1px solid ${color}22`
          }}>{w.word}</span>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════
   RADAR CHART (SVG)
═══════════════════════════════════════════ */
function RadarChart({ metrics, color }) {
  const entries = Object.entries(metrics).filter(([,v])=>typeof v==="number");
  if (entries.length < 3) return null;
  const n = entries.length; const cx = 110; const cy = 110; const r = 80;
  const angles = entries.map((_, i) => (i / n) * Math.PI * 2 - Math.PI / 2);
  const pts = (radius) => angles.map(a => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);

  const gridLevels = [0.25, 0.5, 0.75, 1.0];
  const dataPoints = entries.map(([, v], i) => {
    const rr = (v / 100) * r;
    return [cx + rr * Math.cos(angles[i]), cy + rr * Math.sin(angles[i])];
  });

  return (
    <svg width={220} height={220} viewBox="0 0 220 220">
      {gridLevels.map((lvl, li) => {
        const gpts = pts(r * lvl);
        return <polygon key={li} points={gpts.map(p=>p.join(",")).join(" ")}
          fill="none" stroke={C.border} strokeWidth={li===3?1.5:1} opacity={li===3?.6:.3} />;
      })}
      {angles.map((a, i) => (
        <line key={i} x1={cx} y1={cy}
          x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)}
          stroke={C.border} strokeWidth="1" opacity=".5" />
      ))}
      <polygon points={dataPoints.map(p=>p.join(",")).join(" ")}
        fill={color+"25"} stroke={color} strokeWidth="2"
        style={{ transition:"all .8s" }} />
      {dataPoints.map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="4" fill={color}
          stroke={C.bg} strokeWidth="2" />
      ))}
      {angles.map((a, i) => {
        const lx = cx + (r + 20) * Math.cos(a);
        const ly = cy + (r + 20) * Math.sin(a);
        const label = entries[i][0].replace(/ /g,'\n');
        return (
          <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
            fill={C.muted} fontSize="9" fontFamily="'DM Mono',monospace">
            {label}
          </text>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════════
   RESULT PANEL
═══════════════════════════════════════════ */
function ResultPanel({ result }) {
  const sev = SEV[result.severity] ?? SEV.none;
  const metricEntries = result.metrics ? Object.entries(result.metrics) : [];
  const colors = [C.accent, C.teal, C.violet, C.amber, C.rose, C.green, "#ff8c42"];

  return (
    <div className="fade-up" style={{ marginTop:24, display:"flex", flexDirection:"column", gap:16 }}>
      {/* Top row: gauge + verdict + radar */}
      <div style={{
        display:"grid", gridTemplateColumns:"auto 1fr auto",
        gap:24, background:C.card, border:`1.5px solid ${C.border}`,
        borderRadius:16, padding:28, alignItems:"center",
        borderTop:`3px solid ${sev.color}`
      }}>
        <RadialGauge score={result.overall_score} severity={result.severity} />
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
            <span style={{ fontSize:24 }}>{sev.icon}</span>
            <span style={{ fontSize:20, fontWeight:700, fontFamily:"'Syne',sans-serif",
              color:sev.color }}>{sev.label}</span>
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:16 }}>
            <Badge color={sev.color}>{result.overall_score}% similarity</Badge>
            {result.matching_phrases?.length > 0 && (
              <Badge color={C.rose}>{result.matching_phrases.length} matching phrases</Badge>
            )}
            {result.text_stats && (
              <Badge color={C.sub}>
                {result.text_stats.doc1.words}w vs {result.text_stats.doc2.words}w
              </Badge>
            )}
          </div>
          {metricEntries.length > 0 && (
            <div style={{ maxWidth:380 }}>
              {metricEntries.map(([k,v],i) => typeof v==="number" && (
                <MetricBar key={k} label={k} value={v}
                  color={colors[i%colors.length]} delay={i*60} />
              ))}
            </div>
          )}
        </div>
        {result.metrics && Object.keys(result.metrics).length >= 3 && (
          <RadarChart metrics={result.metrics} color={sev.color} />
        )}
      </div>

      {/* Text stats */}
      {result.text_stats && (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
          {[['doc1','Document 1'], ['doc2','Document 2']].map(([key,title]) => {
            const s = result.text_stats[key];
            const docColor = key==='doc1' ? C.accent : C.violet;
            return (
              <div key={key} style={{ background:C.card, border:`1.5px solid ${C.border}`,
                borderRadius:14, padding:20, borderLeft:`3px solid ${docColor}` }}>
                <div style={{ fontSize:12, color:docColor, fontFamily:"'DM Mono',monospace",
                  marginBottom:14, fontWeight:500 }}>{title}</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
                  {[
                    ['Words', s.words], ['Sentences', s.sentences],
                    ['Flesch Score', s.flesch], ['Avg Sent Len', `${(s.words/Math.max(s.sentences,1)).toFixed(1)}w`]
                  ].map(([l,v]) => (
                    <div key={l} style={{ background:C.surface, borderRadius:8, padding:"10px 12px" }}>
                      <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
                        marginBottom:3, textTransform:"uppercase", letterSpacing:.8 }}>{l}</div>
                      <div style={{ fontSize:18, fontWeight:700, fontFamily:"'Syne',sans-serif",
                        color:C.text }}>{v}</div>
                    </div>
                  ))}
                </div>
                {s.top_words?.length > 0 && (
                  <div>
                    <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
                      marginBottom:8, textTransform:"uppercase", letterSpacing:.8 }}>Top Words</div>
                    <WordCloud words={s.top_words} color={docColor} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Matching phrases */}
      {result.matching_phrases?.length > 0 && (
        <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
          borderRadius:14, padding:22, borderLeft:`3px solid ${C.rose}` }}>
          <div style={{ fontSize:12, color:C.rose, fontFamily:"'DM Mono',monospace",
            marginBottom:14, fontWeight:500, display:"flex", alignItems:"center", gap:8 }}>
            🔗 MATCHING PHRASES ({result.matching_phrases.length})
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
            {result.matching_phrases.map((p, i) => (
              <div key={i} style={{
                background:C.rose+"0e", border:`1px solid ${C.rose}28`,
                borderRadius:8, padding:"6px 12px", fontSize:12,
                fontFamily:"'DM Mono',monospace", color:C.rose,
                display:"flex", alignItems:"center", gap:6
              }}>
                <span style={{ color:C.muted, fontSize:10 }}>{p.words}w</span>
                "{p.phrase}"
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sentence analysis */}
      {result.sentence_analysis?.length > 0 && (
        <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
          borderRadius:14, padding:22 }}>
          <div style={{ fontSize:12, color:C.sub, fontFamily:"'DM Mono',monospace",
            marginBottom:14, fontWeight:500 }}>SENTENCE ANALYSIS</div>
          <div style={{ display:"flex", flexDirection:"column", gap:6,
            maxHeight:300, overflowY:"auto" }}>
            {result.sentence_analysis.map((s, i) => {
              const c = s.flagged ? C.rose : s.similarity > 0.4 ? C.amber : C.green;
              return (
                <div key={i} style={{
                  display:"flex", gap:12, alignItems:"flex-start",
                  background: c+"0a", border:`1px solid ${c}1e`,
                  borderRadius:8, padding:"10px 14px"
                }}>
                  <div style={{ width:36, height:36, borderRadius:8, background:c+"18",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    flexShrink:0, fontSize:11, fontFamily:"'DM Mono',monospace", color:c, fontWeight:500 }}>
                    {Math.round(s.similarity*100)}%
                  </div>
                  <span style={{ fontSize:13, color: s.flagged?C.text:C.sub,
                    lineHeight:1.5, flex:1 }}>{s.sentence}</span>
                  {s.flagged && <span style={{ color:C.rose, fontSize:11,
                    fontFamily:"'DM Mono',monospace", flexShrink:0 }}>⚑ flagged</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Image metrics */}
      {result.file_sizes && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",
          gap:12 }}>
          {[
            ['Exact Match', result.exact_match ? '✓ Yes':'✗ No', result.exact_match?C.rose:C.green],
            ['Image 1', `${result.file_sizes.image1_kb} KB`, C.accent],
            ['Image 2', `${result.file_sizes.image2_kb} KB`, C.violet],
            ['DCT Hash Sim', `${result.dct_sim}%`, C.teal],
          ].map(([l,v,c]) => (
            <div key={l} style={{ background:C.card, border:`1.5px solid ${C.border}`,
              borderRadius:12, padding:"14px 16px" }}>
              <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
                marginBottom:5, textTransform:"uppercase", letterSpacing:.8 }}>{l}</div>
              <div style={{ fontSize:16, fontWeight:700, color:c,
                fontFamily:"'Syne',sans-serif" }}>{v}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MULTI-DOC RESULT
═══════════════════════════════════════════ */
function MultiResult({ data }) {
  return (
    <div className="fade-up" style={{ marginTop:24, display:"flex", flexDirection:"column", gap:12 }}>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:4 }}>
        {[
          ['Total Checked', data.total, C.accent],
          ['Highest Match', `${data.highest}%`, data.highest>=75?C.rose:data.highest>=45?C.amber:C.green],
          ['Flagged', data.results.filter(r=>r.severity==='high'||r.severity==='medium').length, C.rose],
        ].map(([l,v,c]) => (
          <div key={l} style={{ background:C.card, border:`1.5px solid ${C.border}`,
            borderRadius:12, padding:"16px 20px", textAlign:"center" }}>
            <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
              textTransform:"uppercase", letterSpacing:.8, marginBottom:6 }}>{l}</div>
            <div style={{ fontSize:26, fontWeight:800, color:c,
              fontFamily:"'Syne',sans-serif" }}>{v}</div>
          </div>
        ))}
      </div>
      {data.results.map((r, i) => {
        const sev = SEV[r.severity]??SEV.none;
        const w = r.score;
        return (
          <div key={i} className="card-hover" style={{
            background:C.card, border:`1.5px solid ${C.border}`,
            borderRadius:12, padding:"16px 20px",
            display:"flex", alignItems:"center", gap:16,
            transition:"border-color .2s"
          }}>
            <div style={{ width:40, height:40, borderRadius:10,
              background:sev.color+"18", display:"flex", alignItems:"center",
              justifyContent:"center", fontSize:18, flexShrink:0 }}>{sev.icon}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:600, fontSize:14, color:C.text,
                marginBottom:4, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {r.name}
              </div>
              <div style={{ height:4, background:C.border, borderRadius:2, overflow:"hidden" }}>
                <div style={{ height:"100%", width:`${w}%`,
                  background:`linear-gradient(90deg,${sev.color}88,${sev.color})`,
                  borderRadius:2, transition:"width .9s cubic-bezier(.4,0,.2,1)" }} />
              </div>
              <div style={{ display:"flex", gap:8, marginTop:6 }}>
                {Object.entries(r.breakdown).map(([k,v])=>(
                  <span key={k} style={{ fontSize:10, color:C.muted,
                    fontFamily:"'DM Mono',monospace" }}>{k}: {v}%</span>
                ))}
              </div>
            </div>
            <div style={{ textAlign:"right", flexShrink:0 }}>
              <div style={{ fontSize:24, fontWeight:800, color:sev.color,
                fontFamily:"'Syne',sans-serif" }}>{r.score}%</div>
              <div style={{ fontSize:11, color:C.muted }}>{r.verdict}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════
   STATS PANEL
═══════════════════════════════════════════ */
function StatsPanel() {
  const [text, setText] = useState("");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const r = await fetch(`${API}/analyze/stats`,{
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({text})
      });
      setStats(await r.json());
    } finally { setLoading(false); }
  };

  const fleschLabel = s => s>=80?"Very Easy":s>=70?"Easy":s>=60?"Standard":s>=50?"Fairly Hard":s>=30?"Hard":"Very Hard";

  return (
    <div>
      <h2 style={{ fontSize:22, fontWeight:700, fontFamily:"'Syne',sans-serif",
        color:C.text, marginBottom:6 }}>Text Statistics</h2>
      <p style={{ color:C.sub, fontSize:14, marginBottom:24 }}>
        Deep analysis of writing style, vocabulary, and readability
      </p>
      <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
        borderRadius:14, padding:24, marginBottom:20 }}>
        <Textarea label="Analyze Text" value={text} onChange={setText}
          placeholder="Paste any text to analyze its statistics..." rows={8} />
        <button onClick={analyze} disabled={!text.trim()||loading}
          className="btn-primary"
          style={{
            marginTop:14, padding:"12px 28px", background:C.accent,
            border:"none", borderRadius:10, color:"#fff", fontSize:14,
            fontWeight:600, cursor:text.trim()&&!loading?"pointer":"not-allowed",
            opacity:text.trim()&&!loading?1:.5, display:"flex",
            alignItems:"center", gap:8, transition:"all .2s"
          }}>
          {loading?<><Spinner/> Analyzing...</>:"→ Analyze Text"}
        </button>
      </div>

      {stats && !stats.error && (
        <div className="fade-up" style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:12 }}>
            {[
              ['Words', stats.words, C.accent],
              ['Unique Words', stats.unique_words, C.violet],
              ['Sentences', stats.sentences, C.teal],
              ['Characters', stats.characters, C.amber],
              ['Vocab Richness', `${stats.vocab_richness}%`, C.green],
              ['Avg Sentence', `${stats.avg_sentence_length}w`, C.sub],
              ['Flesch Score', `${stats.flesch_score}`, C.rose],
              ['Readability', fleschLabel(stats.flesch_score), C.rose],
            ].map(([l,v,c])=>(
              <div key={l} style={{ background:C.card, border:`1.5px solid ${C.border}`,
                borderRadius:12, padding:"14px 16px" }}>
                <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
                  marginBottom:5, textTransform:"uppercase", letterSpacing:.8 }}>{l}</div>
                <div style={{ fontSize:18, fontWeight:700, color:c,
                  fontFamily:"'Syne',sans-serif" }}>{v}</div>
              </div>
            ))}
          </div>
          {stats.top_words?.length>0 && (
            <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
              borderRadius:14, padding:22 }}>
              <div style={{ fontSize:12, color:C.muted, fontFamily:"'DM Mono',monospace",
                marginBottom:14, textTransform:"uppercase", letterSpacing:.8 }}>
                Top Keywords
              </div>
              <WordCloud words={stats.top_words} color={C.accent} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   HISTORY
═══════════════════════════════════════════ */
function HistoryPanel({ history, onClear }) {
  if (!history.length) return (
    <div style={{ textAlign:"center", padding:"60px 0" }}>
      <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
      <div style={{ color:C.muted, fontFamily:"'DM Mono',monospace", fontSize:13 }}>
        No scans yet. Run a detection to see history.
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <h2 style={{ fontSize:22, fontWeight:700, fontFamily:"'Syne',sans-serif", color:C.text }}>
          Scan History
        </h2>
        <button onClick={onClear} style={{ background:"transparent", border:`1px solid ${C.border2}`,
          borderRadius:8, padding:"7px 14px", color:C.muted, cursor:"pointer",
          fontSize:12, fontFamily:"'DM Mono',monospace" }}>Clear All</button>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {[...history].reverse().map((h, i) => {
          const sev = SEV[h.severity]??SEV.none;
          return (
            <div key={i} className="card-hover" style={{
              background:C.card, border:`1.5px solid ${C.border}`,
              borderRadius:12, padding:"16px 20px",
              display:"flex", alignItems:"center", gap:16,
              transition:"border-color .2s"
            }}>
              <div style={{ width:36, height:36, borderRadius:9, background:sev.color+"18",
                display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>
                {h.type==='text'?'📄':h.type==='image'?'🖼':'📚'}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, color:C.text, fontWeight:500, marginBottom:3 }}>
                  {h.type==='text'?'Text Comparison':h.type==='image'?'Image Comparison':'Multi-Document'}
                </div>
                <div style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace" }}>
                  {new Date(h.timestamp).toLocaleString()}
                </div>
              </div>
              <Badge color={sev.color}>{h.score}%</Badge>
              <div style={{ fontSize:12, color:sev.color }}>{sev.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════ */
export default function App() {
  const [page, setPage] = useState("text");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  // Text
  const [t1, setT1] = useState("");
  const [t2, setT2] = useState("");

  // Image
  const [img1, setImg1] = useState("");
  const [img2, setImg2] = useState("");

  // Multi
  const [src, setSrc] = useState("");
  const [docs, setDocs] = useState([
    {name:"Document 1",text:""},{name:"Document 2",text:""}
  ]);

  const reset = () => { setResult(null); setError(""); };

  const nav = [
    { id:"text",  icon:ICONS.text,    label:"Text Detection" },
    { id:"image", icon:ICONS.image,   label:"Image Detection" },
    { id:"multi", icon:ICONS.multi,   label:"Multi-Document" },
    { id:"stats", icon:ICONS.stats,   label:"Text Statistics" },
    { id:"history",icon:ICONS.history,label:"Scan History" },
  ];

  const canRun = page==="text" ? t1.length>20&&t2.length>20
    : page==="image" ? img1&&img2
    : src.length>20 && docs.some(d=>d.text.length>20);

  const run = async () => {
    setError(""); setResult(null); setLoading(true);
    try {
      let ep, body;
      if (page==="text")       { ep="/detect/text"; body={text1:t1,text2:t2}; }
      else if (page==="image") { ep="/detect/image"; body={image1:img1,image2:img2}; }
      else                     { ep="/detect/multi-text"; body={source:src,documents:docs}; }

      const res = await fetch(API+ep,{method:"POST",
        headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error||"Server error");

      setResult(data);
      const score = data.overall_score ?? data.highest ?? 0;
      const severity = data.severity ?? (score>=75?"high":score>=45?"medium":score>=20?"low":"none");
      setHistory(h=>[...h,{type:page,score,severity,timestamp:Date.now()}]);
    } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const SAMPLES = [
    ["🔬 Science", "The mitochondria is the powerhouse of the cell. It generates most of the cell's supply of adenosine triphosphate (ATP), used as a source of chemical energy. This process is called cellular respiration."],
    ["📰 News", "Scientists have discovered a new species of deep-sea fish in the Pacific Ocean, found at a depth of 3,000 meters below the surface. The creature has unique bioluminescent properties."],
    ["📝 Paraphrase", "Mitochondria serve as the cell's energy production center. They produce adenosine triphosphate molecules which supply chemical energy for cellular processes, in what is known as cellular respiration."],
    ["📖 Unrelated", "The history of ancient Rome spans many centuries, beginning as a small pastoral community near the Tiber River. Over centuries it grew to become one of the largest empires in the ancient world."],
  ];

  return (
    <>
      <style>{globalCSS}</style>
      <div style={{ display:"flex", minHeight:"100vh" }}>
        {/* ── SIDEBAR ── */}
        <aside style={{
          width:220, background:C.surface, borderRight:`1.5px solid ${C.border}`,
          display:"flex", flexDirection:"column", flexShrink:0,
          position:"sticky", top:0, height:"100vh"
        }}>
          <div style={{ padding:"24px 20px 20px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <div style={{ width:32, height:32, borderRadius:9,
                background:`linear-gradient(135deg,${C.accent},${C.violet})`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:15 }}>🔍</div>
              <div>
                <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800,
                  fontSize:15, color:C.white }}>PlagiarismGuard</div>
                <div style={{ fontSize:9, color:C.muted, fontFamily:"'DM Mono',monospace",
                  letterSpacing:1 }}>ML DETECTION v2</div>
              </div>
            </div>
          </div>

          <div style={{ height:"1px", background:C.border, margin:"0 16px 14px" }} />

          <nav style={{ flex:1, padding:"0 10px", display:"flex", flexDirection:"column", gap:3 }}>
            {nav.map(item => {
              const active = page===item.id;
              return (
                <button key={item.id}
                  className={active?"":"nav-item"}
                  onClick={()=>{setPage(item.id); reset();}}
                  style={{
                    display:"flex", alignItems:"center", gap:10,
                    padding:"10px 12px", borderRadius:9, border:"none",
                    background:active?C.accentDim:"transparent",
                    color:active?C.accentLt:C.sub,
                    cursor:"pointer", fontSize:13, fontWeight:active?600:400,
                    transition:"all .15s", textAlign:"left", width:"100%"
                  }}>
                  <svg width={16} height={16} viewBox="0 0 24 24" fill="none"
                    stroke={active?C.accentLt:C.muted} strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                  {item.label}
                  {item.id==="history" && history.length>0 && (
                    <span style={{ marginLeft:"auto", background:C.accent+"33",
                      color:C.accentLt, fontSize:10, borderRadius:10, padding:"1px 7px",
                      fontFamily:"'DM Mono',monospace" }}>{history.length}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div style={{ padding:"14px 16px", borderTop:`1px solid ${C.border}` }}>
            <div style={{ fontSize:10, color:C.muted, fontFamily:"'DM Mono',monospace",
              lineHeight:1.7, textTransform:"uppercase", letterSpacing:.8 }}>
              Algorithms<br/>
              <span style={{color:C.border2}}>TF-IDF · Jaccard · N-Gram</span><br/>
              <span style={{color:C.border2}}>Winnow · SeqMatch · LCS</span>
            </div>
          </div>
        </aside>

        {/* ── MAIN ── */}
        <main style={{ flex:1, overflowY:"auto", padding:"32px 36px" }}>

          {/* TEXT */}
          {page==="text" && (
            <>
              <div style={{ marginBottom:28 }}>
                <h2 style={{ fontSize:24, fontWeight:800, fontFamily:"'Syne',sans-serif",
                  color:C.text, marginBottom:6 }}>Text Plagiarism Detection</h2>
                <p style={{ color:C.sub, fontSize:14 }}>
                  7-algorithm ensemble: TF-IDF, Jaccard, N-Gram, Sequence Matcher, Fingerprinting, Sentence Overlap, Style Analysis
                </p>
              </div>

              <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
                borderRadius:16, padding:26, marginBottom:16 }}>
                <div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>
                  <Textarea label="Source Document" value={t1} onChange={setT1}
                    placeholder="Paste the original document..." />
                  <Textarea label="Comparison Document" value={t2} onChange={setT2}
                    placeholder="Paste the document to compare..." />
                </div>

                <div style={{ marginTop:16, marginBottom:16 }}>
                  <div style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace",
                    marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>Quick Samples</div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                    {SAMPLES.map(([label, text]) => (
                      <button key={label} className="chip"
                        onClick={()=> !t1?setT1(text):setT2(text)}
                        style={{
                          background:C.surface, border:`1.5px solid ${C.border}`,
                          color:C.sub, borderRadius:8, padding:"6px 12px",
                          cursor:"pointer", fontSize:12, fontFamily:"'DM Mono',monospace",
                          transition:"all .15s"
                        }}>{label}</button>
                    ))}
                    <button className="chip" onClick={()=>{setT1("");setT2("");reset();}}
                      style={{
                        background:"transparent", border:`1.5px solid ${C.border}`,
                        color:C.muted, borderRadius:8, padding:"6px 12px",
                        cursor:"pointer", fontSize:12, fontFamily:"'DM Mono',monospace",
                        transition:"all .15s"
                      }}>✕ Clear</button>
                  </div>
                </div>

                {error && (
                  <div style={{ background:C.rose+"10", border:`1px solid ${C.rose}30`,
                    borderRadius:8, padding:"11px 16px", color:C.rose,
                    fontSize:13, fontFamily:"'DM Mono',monospace", marginBottom:14 }}>
                    ⚠ {error}
                  </div>
                )}

                <button onClick={run} disabled={!canRun||loading} className="btn-primary"
                  style={{
                    width:"100%", padding:"15px", background:C.accent,
                    border:"none", borderRadius:11, color:"#fff",
                    fontSize:14, fontWeight:700, cursor:canRun&&!loading?"pointer":"not-allowed",
                    opacity:canRun&&!loading?1:.45, display:"flex",
                    alignItems:"center", justifyContent:"center", gap:10,
                    fontFamily:"'Syne',sans-serif", letterSpacing:.5,
                    transition:"all .2s", boxShadow:`0 4px 24px ${C.accent}44`
                  }}>
                  {loading?<><Spinner/> Analyzing documents...</>:"⚡ Run Detection"}
                </button>
              </div>
              {result && !result.results && <ResultPanel result={result} />}
            </>
          )}

          {/* IMAGE */}
          {page==="image" && (
            <>
              <div style={{ marginBottom:28 }}>
                <h2 style={{ fontSize:24, fontWeight:800, fontFamily:"'Syne',sans-serif",
                  color:C.text, marginBottom:6 }}>Image Plagiarism Detection</h2>
                <p style={{ color:C.sub, fontSize:14 }}>
                  SHA-256 exact matching · Byte histogram cosine · DCT hash approximation · Color moment analysis
                </p>
              </div>

              <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
                borderRadius:16, padding:26 }}>
                <div style={{ display:"flex", gap:20, flexWrap:"wrap", marginBottom:20 }}>
                  <ImageDrop label="Image 1 — Original" value={img1} onChange={setImg1} />
                  <ImageDrop label="Image 2 — Suspected Copy" value={img2} onChange={setImg2} />
                </div>

                {error && (
                  <div style={{ background:C.rose+"10", border:`1px solid ${C.rose}30`,
                    borderRadius:8, padding:"11px 16px", color:C.rose,
                    fontSize:13, fontFamily:"'DM Mono',monospace", marginBottom:14 }}>
                    ⚠ {error}
                  </div>
                )}

                <button onClick={run} disabled={!canRun||loading} className="btn-primary"
                  style={{
                    width:"100%", padding:"15px", background:C.accent,
                    border:"none", borderRadius:11, color:"#fff", fontSize:14,
                    fontWeight:700, cursor:canRun&&!loading?"pointer":"not-allowed",
                    opacity:canRun&&!loading?1:.45, display:"flex",
                    alignItems:"center", justifyContent:"center", gap:10,
                    fontFamily:"'Syne',sans-serif", transition:"all .2s",
                    boxShadow:`0 4px 24px ${C.accent}44`
                  }}>
                  {loading?<><Spinner/> Comparing images...</>:"⚡ Compare Images"}
                </button>
              </div>
              {result && <ResultPanel result={result} />}
            </>
          )}

          {/* MULTI */}
          {page==="multi" && (
            <>
              <div style={{ marginBottom:28 }}>
                <h2 style={{ fontSize:24, fontWeight:800, fontFamily:"'Syne',sans-serif",
                  color:C.text, marginBottom:6 }}>Multi-Document Scan</h2>
                <p style={{ color:C.sub, fontSize:14 }}>
                  Check one source against multiple documents simultaneously
                </p>
              </div>

              <div style={{ background:C.card, border:`1.5px solid ${C.border}`,
                borderRadius:16, padding:26 }}>
                <Textarea label="Source Document" value={src} onChange={setSrc}
                  placeholder="The document to check for plagiarism..." rows={6} />

                <div style={{ marginTop:20, marginBottom:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between",
                    alignItems:"center", marginBottom:12 }}>
                    <span style={{ fontSize:11, color:C.muted, fontFamily:"'DM Mono',monospace",
                      textTransform:"uppercase", letterSpacing:1 }}>
                      Comparison Documents ({docs.length})
                    </span>
                    <button onClick={()=>setDocs(d=>[...d,{name:`Document ${d.length+1}`,text:""}])}
                      style={{ background:C.accentDim, border:`1px solid ${C.accent}44`,
                        color:C.accentLt, borderRadius:8, padding:"6px 12px",
                        cursor:"pointer", fontSize:12, fontFamily:"'DM Mono',monospace" }}>
                      + Add Document
                    </button>
                  </div>
                  {docs.map((doc,i)=>(
                    <div key={i} style={{ background:C.surface, border:`1.5px solid ${C.border}`,
                      borderRadius:12, padding:18, marginBottom:12 }}>
                      <div style={{ display:"flex", gap:10, marginBottom:12 }}>
                        <input value={doc.name}
                          onChange={e=>setDocs(d=>d.map((x,j)=>j===i?{...x,name:e.target.value}:x))}
                          style={{ flex:1, background:C.card, border:`1.5px solid ${C.border}`,
                            borderRadius:8, padding:"8px 12px", color:C.text,
                            fontSize:13, fontFamily:"'DM Mono',monospace",
                            transition:"border-color .2s"
                          }} />
                        {docs.length>1 && (
                          <button onClick={()=>setDocs(d=>d.filter((_,j)=>j!==i))}
                            style={{ background:C.rose+"18", border:`1px solid ${C.rose}33`,
                              color:C.rose, borderRadius:8, padding:"8px 12px",
                              cursor:"pointer", fontSize:12 }}>Remove</button>
                        )}
                      </div>
                      <textarea value={doc.text}
                        onChange={e=>setDocs(d=>d.map((x,j)=>j===i?{...x,text:e.target.value}:x))}
                        placeholder={`Content of ${doc.name}...`}
                        rows={4}
                        style={{ width:"100%", background:C.card, border:`1.5px solid ${C.border}`,
                          borderRadius:8, padding:"10px 12px", color:C.text, fontSize:13,
                          resize:"vertical", lineHeight:1.6,
                          transition:"border-color .2s"
                        }} />
                    </div>
                  ))}
                </div>

                {error && (
                  <div style={{ background:C.rose+"10", border:`1px solid ${C.rose}30`,
                    borderRadius:8, padding:"11px 16px", color:C.rose,
                    fontSize:13, fontFamily:"'DM Mono',monospace", marginBottom:14 }}>
                    ⚠ {error}
                  </div>
                )}

                <button onClick={run} disabled={!canRun||loading} className="btn-primary"
                  style={{
                    width:"100%", padding:"15px", background:C.accent, border:"none",
                    borderRadius:11, color:"#fff", fontSize:14, fontWeight:700,
                    cursor:canRun&&!loading?"pointer":"not-allowed",
                    opacity:canRun&&!loading?1:.45, display:"flex",
                    alignItems:"center", justifyContent:"center", gap:10,
                    fontFamily:"'Syne',sans-serif", transition:"all .2s",
                    boxShadow:`0 4px 24px ${C.accent}44`
                  }}>
                  {loading?<><Spinner/> Scanning all documents...</>:"⚡ Run Multi-Scan"}
                </button>
              </div>
              {result?.results && <MultiResult data={result} />}
            </>
          )}

          {page==="stats" && <StatsPanel />}
          {page==="history" && (
            <HistoryPanel history={history} onClear={()=>setHistory([])} />
          )}
        </main>
      </div>
    </>
  );
}
