import { lifeOf } from "../lib/stagetrack";

export function CarDiagram({
  parts,
  onZoneClick,
}: {
  parts: any[];
  onZoneClick: (system: string, partName?: string) => void;
}) {
  function getSystemInfo(sys: string) {
    const sysParts = parts.filter((p: any) => p.sys.toLowerCase() === sys);
    const levels = sysParts.map((p: any) => lifeOf(p.used, p.int).level);
    const worst = levels.includes("crit") ? "crit" : levels.includes("warn") ? "warn" : "ok";
    const colorMap = { ok: "#2e7d32", warn: "#e65100", crit: "#d32f2f" };
    const fillMap = {
      ok: "rgba(46,125,50,0.12)",
      warn: "rgba(230,81,0,0.18)",
      crit: "rgba(211,47,47,0.22)",
    };
    const critCount = sysParts.filter((p: any) => lifeOf(p.used, p.int).level === "crit").length;
    return { color: colorMap[worst], fill: fillMap[worst], level: worst, critCount, parts: sysParts };
  }

  const eng = getSystemInfo("engine");
  const gbx = getSystemInfo("gearbox");
  const sus = getSystemInfo("suspension");
  const brk = getSystemInfo("brakes");
  const drv = getSystemInfo("drivetrain");

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 520, margin: "0 auto" }}>
      <svg viewBox="0 0 300 520" style={{ width: "100%", height: "auto" }} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--bg4)" />
            <stop offset="100%" stopColor="var(--bg3)" />
          </linearGradient>
        </defs>

        {/* ═══ CAR BODY — TOP VIEW ═══ */}
        <path
          d="M150,20 C178,20 200,35 210,60 L215,90 L218,130 L220,180 L221,260 L220,340 L218,400 L214,440 L206,468 L195,482 L182,490 L150,493 L118,490 L105,482 L94,468 L86,440 L82,400 L80,340 L79,260 L80,180 L82,130 L85,90 L90,60 C100,35 122,20 150,20 Z"
          fill="url(#bodyGrad)"
          stroke="var(--border2)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Windshield */}
        <path d="M104,138 L150,124 L196,138 L198,160 L150,166 L102,160 Z" fill="var(--bg5)" stroke="var(--border)" strokeWidth="0.8" opacity="0.6" />
        {/* Rear window */}
        <path d="M102,388 L150,382 L198,388 L196,410 L150,416 L104,410 Z" fill="var(--bg5)" stroke="var(--border)" strokeWidth="0.8" opacity="0.6" />

        {/* Hood detail */}
        <line x1="108" y1="96" x2="192" y2="96" stroke="var(--border)" strokeWidth="0.6" opacity="0.4" />
        <line x1="112" y1="108" x2="188" y2="108" stroke="var(--border)" strokeWidth="0.4" opacity="0.3" />
        {/* Trunk detail */}
        <line x1="108" y1="438" x2="192" y2="438" stroke="var(--border)" strokeWidth="0.6" opacity="0.4" />

        {/* Side mirrors */}
        <rect x="74" y="146" width="14" height="9" rx="2" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1" />
        <rect x="212" y="146" width="14" height="9" rx="2" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="1" />

        {/* Headlights */}
        <ellipse cx="118" cy="28" rx="12" ry="5" fill="var(--bg5)" stroke="var(--border2)" strokeWidth="0.8" />
        <ellipse cx="182" cy="28" rx="12" ry="5" fill="var(--bg5)" stroke="var(--border2)" strokeWidth="0.8" />
        {/* Tail lights */}
        <rect x="110" y="486" width="18" height="5" rx="2" fill="rgba(211,47,47,0.25)" stroke="rgba(211,47,47,0.4)" strokeWidth="0.8" />
        <rect x="172" y="486" width="18" height="5" rx="2" fill="rgba(211,47,47,0.25)" stroke="rgba(211,47,47,0.4)" strokeWidth="0.8" />

        {/* ═══ WHEELS ═══ */}
        {[[66,108],[206,108],[66,402],[206,402]].map(([x,y],i) => (
          <g key={`wh${i}`}>
            <rect x={x} y={y} width="28" height="58" rx="9" fill="var(--bg5)" stroke="var(--border2)" strokeWidth="1.5" />
            <rect x={x+5} y={y+6} width="18" height="46" rx="4" fill="none" stroke="var(--border2)" strokeWidth="0.6" />
            <line x1={x+14} y1={y+2} x2={x+14} y2={y+56} stroke="var(--border2)" strokeWidth="0.4" opacity="0.5" />
          </g>
        ))}

        {/* ═══ BRAKES — NEAR WHEELS ═══ */}
        {[
          { cx: 80, cy: 138, id: "FL" }, { cx: 220, cy: 138, id: "FR" },
          { cx: 80, cy: 425, id: "RL" }, { cx: 220, cy: 425, id: "RR" },
        ].map((b) => (
          <g key={`brk-${b.id}`} onClick={() => onZoneClick("brakes")} style={{ cursor: "pointer" }}>
            <circle cx={b.cx} cy={b.cy} r="10" fill={brk.fill} stroke={brk.color} strokeWidth="1.2" />
            <circle cx={b.cx} cy={b.cy} r="4" fill="none" stroke={brk.color} strokeWidth="0.6" opacity="0.5" />
          </g>
        ))}
        {/* Brake label */}
        <text x="240" y="140" fill={brk.color} fontSize="7" fontWeight="600" fontFamily="var(--fb)" opacity="0.7">BRAKES</text>

        {/* ═══ SUSPENSION — CORNER ZONES ═══ */}
        {[
          { cx: 80, cy: 98, id: "FL" }, { cx: 220, cy: 98, id: "FR" },
          { cx: 80, cy: 460, id: "RL" }, { cx: 220, cy: 460, id: "RR" },
        ].map((s) => (
          <g key={`sus-${s.id}`} onClick={() => onZoneClick("suspension")} style={{ cursor: "pointer" }}>
            <circle cx={s.cx} cy={s.cy} r="15" fill={sus.fill} stroke={sus.color} strokeWidth="1.5" strokeDasharray={sus.level === "crit" ? "3,2" : "none"} filter={sus.level === "crit" ? "url(#glow)" : undefined} />
          </g>
        ))}
        {/* Suspension label */}
        <text x="240" y="100" fill={sus.color} fontSize="7" fontWeight="600" fontFamily="var(--fb)" opacity="0.7">SUSP.</text>

        {/* ═══ ENGINE — FRONT ═══ */}
        <g onClick={() => onZoneClick("engine")} style={{ cursor: "pointer" }}>
          <rect x="112" y="34" width="76" height="54" rx="6" fill={eng.fill} stroke={eng.color} strokeWidth="1.5" strokeDasharray={eng.level === "crit" ? "4,2" : "none"} filter={eng.level === "crit" ? "url(#glow)" : undefined} />
          {/* Engine block detail */}
          {[44,52,60,68,76].map(y => <line key={y} x1="120" y1={y} x2="180" y2={y} stroke={eng.color} strokeWidth="0.4" opacity="0.35" />)}
          <rect x="125" y="48" width="50" height="12" rx="2" fill="none" stroke={eng.color} strokeWidth="0.5" opacity="0.4" />
          <text x="150" y="56" textAnchor="middle" fill={eng.color} fontSize="8" fontWeight="700" fontFamily="var(--fb)">ENGINE</text>
          {eng.critCount > 0 && (
            <g><circle cx="178" cy="38" r="7" fill={eng.color}><animate attributeName="opacity" values="1;0.4;1" dur="1.5s" repeatCount="indefinite" /></circle>
            <text x="178" y="41" textAnchor="middle" fill="white" fontSize="7" fontWeight="700" fontFamily="var(--fb)">{eng.critCount}</text></g>
          )}
          {/* Part names */}
          {eng.parts.slice(0, 3).map((p: any, i: number) => (
            <text key={p.name} x="150" y={84 + i * 9} textAnchor="middle" fill="var(--text3)" fontSize="5.5" fontFamily="var(--fm)" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("engine", p.name); }}>
              {p.name.length > 24 ? p.name.slice(0, 24) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* ═══ GEARBOX ═══ */}
        <g onClick={() => onZoneClick("gearbox")} style={{ cursor: "pointer" }}>
          <rect x="122" y="100" width="56" height="30" rx="4" fill={gbx.fill} stroke={gbx.color} strokeWidth="1.5" strokeDasharray={gbx.level === "crit" ? "3,2" : "none"} filter={gbx.level === "crit" ? "url(#glow)" : undefined} />
          <text x="150" y="119" textAnchor="middle" fill={gbx.color} fontSize="8" fontWeight="700" fontFamily="var(--fb)">GEARBOX</text>
          {gbx.critCount > 0 && (
            <g><circle cx="170" cy="103" r="6" fill={gbx.color}><animate attributeName="opacity" values="1;0.4;1" dur="1.5s" repeatCount="indefinite" /></circle>
            <text x="170" y="106" textAnchor="middle" fill="white" fontSize="6" fontWeight="700" fontFamily="var(--fb)">{gbx.critCount}</text></g>
          )}
          {gbx.parts.slice(0, 2).map((p: any, i: number) => (
            <text key={p.name} x="150" y={136 + i * 9} textAnchor="middle" fill="var(--text3)" fontSize="5.5" fontFamily="var(--fm)" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("gearbox", p.name); }}>
              {p.name.length > 26 ? p.name.slice(0, 26) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* ═══ DRIVETRAIN — CENTER SPINE ═══ */}
        <g onClick={() => onZoneClick("drivetrain")} style={{ cursor: "pointer" }}>
          <rect x="142" y="140" width="16" height="240" rx="4" fill={drv.fill} stroke={drv.color} strokeWidth="1.5" strokeDasharray={drv.level === "crit" ? "3,2" : "none"} filter={drv.level === "crit" ? "url(#glow)" : undefined} />
          <line x1="150" y1="150" x2="150" y2="370" stroke={drv.color} strokeWidth="0.6" opacity="0.4" strokeDasharray="4,4" />
          <text x="150" y="265" textAnchor="middle" fill={drv.color} fontSize="7" fontWeight="700" fontFamily="var(--fb)" transform="rotate(-90, 150, 265)">DRIVETRAIN</text>
          {drv.critCount > 0 && (
            <g><circle cx="158" cy="210" r="6" fill={drv.color}><animate attributeName="opacity" values="1;0.4;1" dur="1.5s" repeatCount="indefinite" /></circle>
            <text x="158" y="213" textAnchor="middle" fill="white" fontSize="6" fontWeight="700" fontFamily="var(--fb)">{drv.critCount}</text></g>
          )}
          {drv.parts.slice(0, 4).map((p: any, i: number) => (
            <text key={p.name} x="168" y={180 + i * 10} fill="var(--text3)" fontSize="5.5" fontFamily="var(--fm)" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("drivetrain", p.name); }}>
              {p.name.length > 22 ? p.name.slice(0, 22) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* ═══ LABELS ═══ */}
        <text x="150" y="12" textAnchor="middle" fill="var(--text3)" fontSize="8" fontWeight="600" fontFamily="var(--fb)" letterSpacing="3">FRONT</text>
        <text x="150" y="514" textAnchor="middle" fill="var(--text3)" fontSize="8" fontWeight="600" fontFamily="var(--fb)" letterSpacing="3">REAR</text>
      </svg>

      {/* Legend */}
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 8, fontSize: 10, color: "var(--text3)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "#2e7d32", display: "inline-block" }} /> OK</span>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "#e65100", display: "inline-block" }} /> Warning</span>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "#d32f2f", display: "inline-block", border: "1px dashed #d32f2f" }} /> Critical</span>
      </div>
    </div>
  );
}
