import { memo, useEffect, useState } from "react";
import { lifeOf } from "../lib/stagetrack";

export const CarDiagram = memo(function CarDiagram({
  parts,
  onZoneClick,
}: {
  parts: any[];
  onZoneClick: (system: string, partName?: string) => void;
}) {
  const [scanY, setScanY] = useState(-20);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let frame: number;
    let start = performance.now();
    const animate = (now: number) => {
      const elapsed = (now - start) / 1000;
      const cycle = elapsed % 4.5;
      if (cycle < 2.5) {
        setScanY(-20 + (cycle / 2.5) * 490);
      } else {
        setScanY(-20);
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  function getSystemInfo(sys: string) {
    const sysParts = parts.filter((p: any) => p.sys.toLowerCase() === sys);
    const levels = sysParts.map((p: any) => lifeOf(p.used, p.int).level);
    const worst = levels.includes("crit") ? "crit" : levels.includes("warn") ? "warn" : "ok";
    const colorMap = { ok: "#22c55e", warn: "#f59e0b", crit: "#ef4444" };
    const fillMap = {
      ok: "rgba(34,197,94,0.08)",
      warn: "rgba(245,158,11,0.12)",
      crit: "rgba(239,68,68,0.15)",
    };
    const glowMap = {
      ok: "rgba(34,197,94,0.25)",
      warn: "rgba(245,158,11,0.3)",
      crit: "rgba(239,68,68,0.4)",
    };
    const critCount = sysParts.filter((p: any) => lifeOf(p.used, p.int).level === "crit").length;
    const avgPct = sysParts.length > 0
      ? Math.round(sysParts.reduce((s: number, p: any) => s + lifeOf(p.used, p.int).pct, 0) / sysParts.length)
      : 0;
    return { color: colorMap[worst], fill: fillMap[worst], glow: glowMap[worst], level: worst, critCount, parts: sysParts, avgPct };
  }

  const eng = getSystemInfo("engine");
  const gbx = getSystemInfo("gearbox");
  const sus = getSystemInfo("suspension");
  const brk = getSystemInfo("brakes");
  const drv = getSystemInfo("drivetrain");

  const CX = 200;
  const FRONT_AXLE = 108;
  const REAR_AXLE = 340;
  const BODY_W = 96;
  const CABIN_W = 78;
  const ARCH_W = 108;

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 560, margin: "0 auto" }}>
      <svg
        viewBox="0 0 400 460"
        style={{ width: "100%", height: "auto", filter: mounted ? "none" : "blur(4px)", transition: "filter 0.6s" }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="softGlow">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="critGlow">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feFlood floodColor="#ef4444" floodOpacity="0.3" result="c" />
            <feComposite in="c" in2="b" operator="in" result="d" />
            <feMerge><feMergeNode in="d" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="warnGlow">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feFlood floodColor="#f59e0b" floodOpacity="0.25" result="c" />
            <feComposite in="c" in2="b" operator="in" result="d" />
            <feMerge><feMergeNode in="d" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="bodyShadow">
            <feGaussianBlur stdDeviation="6" />
            <feOffset dx="0" dy="2" />
            <feFlood floodColor="#000" floodOpacity="0.15" />
            <feComposite in2="SourceAlpha" operator="in" />
          </filter>

          <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--bg3)" />
            <stop offset="35%" stopColor="var(--bg5)" />
            <stop offset="65%" stopColor="var(--bg5)" />
            <stop offset="100%" stopColor="var(--bg3)" />
          </linearGradient>
          <linearGradient id="glassGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--bg5)" stopOpacity="0.3" />
            <stop offset="50%" stopColor="var(--bg4)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--bg5)" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="wheelGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--bg5)" />
            <stop offset="100%" stopColor="var(--bg3)" />
          </linearGradient>
          <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--red)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--red)" stopOpacity="0.07" />
            <stop offset="100%" stopColor="var(--red)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hoodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--text)" stopOpacity="0.04" />
            <stop offset="100%" stopColor="var(--text)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="spineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--border2)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--border2)" stopOpacity="0.1" />
          </linearGradient>

          <clipPath id="bodyClip">
            <path d={BODY_PATH} />
          </clipPath>
        </defs>

        {/* Background grid */}
        <g opacity="0.04" clipPath="url(#bodyClip)">
          {Array.from({ length: 12 }, (_, i) => 100 + i * 20).map(x => (
            <line key={`v${x}`} x1={x} y1="0" x2={x} y2="460" stroke="var(--text)" strokeWidth="0.25" />
          ))}
          {Array.from({ length: 13 }, (_, i) => 30 + i * 35).map(y => (
            <line key={`h${y}`} x1="70" y1={y} x2="330" y2={y} stroke="var(--text)" strokeWidth="0.25" />
          ))}
          <line x1={CX} y1="0" x2={CX} y2="460" stroke="var(--red)" strokeWidth="0.35" strokeDasharray="6,10" opacity="0.35" />
        </g>

        {/* Scan line */}
        <rect x="70" y={scanY} width="260" height="35" fill="url(#scanGrad)" clipPath="url(#bodyClip)" />
        <line x1="70" y1={scanY + 17} x2="330" y2={scanY + 17} stroke="var(--red)" strokeWidth="0.4" opacity="0.2" clipPath="url(#bodyClip)" />

        {/* ── CAR BODY SHADOW ── */}
        <path d={BODY_PATH} fill="#000" opacity="0.08" transform="translate(3, 5)" />

        {/* ── CAR BODY ── */}
        <path d={BODY_PATH} fill="url(#bodyGrad)" stroke="var(--border2)" strokeWidth="1.4" strokeLinejoin="round" />

        {/* Hood highlight gradient */}
        <path d={BODY_PATH} fill="url(#hoodGrad)" clipPath="url(#bodyClip)" />

        {/* ═══ BODY DETAIL — RALLY SPEC ═══ */}

        {/* Front splitter / lip */}
        <path d={`M${CX - 72},28 L${CX + 72},28`} stroke="var(--border)" strokeWidth="0.8" opacity="0.4" />
        <path d={`M${CX - 78},32 L${CX + 78},32`} stroke="var(--border)" strokeWidth="0.5" opacity="0.25" />

        {/* Front bumper intake */}
        <rect x={CX - 50} y="30" width="100" height="6" rx="2" fill="var(--bg3)" stroke="var(--border)" strokeWidth="0.5" opacity="0.35" />
        {/* Intake slats */}
        {[-36, -20, -4, 12, 28].map(x => (
          <line key={`slat${x}`} x1={CX + x} y1="31" x2={CX + x} y2="35" stroke="var(--border2)" strokeWidth="0.4" opacity="0.3" />
        ))}

        {/* Air dam / canard hints */}
        <path d={`M${CX - 82},38 L${CX - 90},42 L${CX - 86},46`} fill="none" stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />
        <path d={`M${CX + 82},38 L${CX + 90},42 L${CX + 86},46`} fill="none" stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />

        {/* Hood scoop — rally air intake */}
        <path
          d={`M${CX - 18},52 L${CX + 18},52 L${CX + 14},68 L${CX - 14},68 Z`}
          fill="var(--bg3)" stroke="var(--border)" strokeWidth="0.6" opacity="0.45"
        />
        <path
          d={`M${CX - 12},54 L${CX + 12},54 L${CX + 9},66 L${CX - 9},66 Z`}
          fill="none" stroke="var(--border2)" strokeWidth="0.3" opacity="0.3"
        />
        {/* Scoop inner shadow */}
        <line x1={CX - 8} y1="56" x2={CX + 8} y2="56" stroke="var(--border2)" strokeWidth="0.25" opacity="0.2" />

        {/* Hood creases — center ridge */}
        <line x1={CX} y1="26" x2={CX} y2="90" stroke="var(--border2)" strokeWidth="0.35" opacity="0.2" />
        {/* Hood panel lines */}
        <path d={`M${CX - 56},50 Q${CX - 30},46 ${CX - 18},52`} fill="none" stroke="var(--border)" strokeWidth="0.35" opacity="0.25" />
        <path d={`M${CX + 56},50 Q${CX + 30},46 ${CX + 18},52`} fill="none" stroke="var(--border)" strokeWidth="0.35" opacity="0.25" />

        {/* Fender vents — front */}
        <g opacity="0.35">
          <path d={`M${CX - 96},64 L${CX - 88},60 L${CX - 88},72 L${CX - 96},68 Z`} fill="var(--bg3)" stroke="var(--border)" strokeWidth="0.5" />
          {[62, 65, 68].map(y => (
            <line key={`fv${y}`} x1={CX - 95} y1={y} x2={CX - 89} y2={y - 1} stroke="var(--border2)" strokeWidth="0.3" opacity="0.5" />
          ))}
          <path d={`M${CX + 96},64 L${CX + 88},60 L${CX + 88},72 L${CX + 96},68 Z`} fill="var(--bg3)" stroke="var(--border)" strokeWidth="0.5" />
          {[62, 65, 68].map(y => (
            <line key={`fv${y}r`} x1={CX + 95} y1={y} x2={CX + 89} y2={y - 1} stroke="var(--border2)" strokeWidth="0.3" opacity="0.5" />
          ))}
        </g>

        {/* Headlights — aggressive slanted */}
        <g>
          <path d={`M${CX - 72},38 Q${CX - 64},32 ${CX - 46},34 L${CX - 44},48 Q${CX - 56},52 ${CX - 72},46 Z`} fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.7" />
          <ellipse cx={CX - 58} cy={41} rx="6" ry="3" fill="var(--text)" opacity="0.05" />
          <path d={`M${CX + 72},38 Q${CX + 64},32 ${CX + 46},34 L${CX + 44},48 Q${CX + 56},52 ${CX + 72},46 Z`} fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.7" />
          <ellipse cx={CX + 58} cy={41} rx="6" ry="3" fill="var(--text)" opacity="0.05" />
        </g>

        {/* Windshield — proper rake */}
        <path
          d={`M${CX - CABIN_W},148 Q${CX - 10},132 ${CX + 10},132 L${CX + CABIN_W},148 L${CX + CABIN_W - 4},168 L${CX},174 L${CX - CABIN_W + 4},168 Z`}
          fill="url(#glassGrad)" stroke="var(--border2)" strokeWidth="0.8"
        />
        {/* Windshield reflection streak */}
        <path d={`M${CX - 70},154 L${CX - 5},140 L${CX - 2},148 L${CX - 68},162 Z`} fill="var(--text)" opacity="0.025" />
        {/* Wiper blades hint */}
        <line x1={CX - 4} y1="146" x2={CX - 30} y2="154" stroke="var(--border2)" strokeWidth="0.3" opacity="0.2" />
        <line x1={CX + 4} y1="146" x2={CX + 30} y2="154" stroke="var(--border2)" strokeWidth="0.3" opacity="0.2" />

        {/* Roof — with roof scoop */}
        <rect x={CX - CABIN_W + 8} y="174" width={(CABIN_W - 8) * 2} height={REAR_AXLE - 100 - 174} rx="3" fill="var(--bg4)" stroke="var(--border)" strokeWidth="0.3" opacity="0.15" />
        {/* Roof scoop — rally air intake */}
        <rect x={CX - 12} y="180" width="24" height="16" rx="3" fill="var(--bg3)" stroke="var(--border)" strokeWidth="0.5" opacity="0.4" />
        <rect x={CX - 8} y="182" width="16" height="10" rx="2" fill="none" stroke="var(--border2)" strokeWidth="0.3" opacity="0.3" />
        {/* Roof ribs */}
        {[196, 212, 228].map(y => (
          <line key={`rr${y}`} x1={CX - CABIN_W + 12} y1={y} x2={CX + CABIN_W - 12} y2={y} stroke="var(--border)" strokeWidth="0.2" opacity="0.12" />
        ))}

        {/* Door shut lines */}
        <path d={`M${CX - BODY_W + 4},120 L${CX - CABIN_W - 2},152 L${CX - CABIN_W - 2},${REAR_AXLE - 52}`} fill="none" stroke="var(--border)" strokeWidth="0.5" opacity="0.3" />
        <path d={`M${CX + BODY_W - 4},120 L${CX + CABIN_W + 2},152 L${CX + CABIN_W + 2},${REAR_AXLE - 52}`} fill="none" stroke="var(--border)" strokeWidth="0.5" opacity="0.3" />

        {/* Door handle hints */}
        <rect x={CX - CABIN_W - 6} y="230" width="8" height="2" rx="1" fill="var(--border)" opacity="0.2" />
        <rect x={CX + CABIN_W - 2} y="230" width="8" height="2" rx="1" fill="var(--border)" opacity="0.2" />

        {/* Side skirt line */}
        <line x1={CX - BODY_W + 2} y1="128" x2={CX - BODY_W + 2} y2={REAR_AXLE - 30} stroke="var(--border2)" strokeWidth="0.3" opacity="0.15" />
        <line x1={CX + BODY_W - 2} y1="128" x2={CX + BODY_W - 2} y2={REAR_AXLE - 30} stroke="var(--border2)" strokeWidth="0.3" opacity="0.15" />

        {/* C-pillar */}
        <path d={`M${CX - CABIN_W + 2},${REAR_AXLE - 56} L${CX - BODY_W + 4},${REAR_AXLE - 32}`} fill="none" stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />
        <path d={`M${CX + CABIN_W - 2},${REAR_AXLE - 56} L${CX + BODY_W - 4},${REAR_AXLE - 32}`} fill="none" stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />

        {/* Rear window */}
        <path
          d={`M${CX - CABIN_W + 2},${REAR_AXLE - 56} L${CX},${REAR_AXLE - 62} L${CX + CABIN_W - 2},${REAR_AXLE - 56} L${CX + CABIN_W + 4},${REAR_AXLE - 34} L${CX},${REAR_AXLE - 28} L${CX - CABIN_W - 4},${REAR_AXLE - 34} Z`}
          fill="url(#glassGrad)" stroke="var(--border2)" strokeWidth="0.8"
        />

        {/* Rear deck */}
        <path d={`M${CX - CABIN_W + 4},${REAR_AXLE - 28} L${CX + CABIN_W - 4},${REAR_AXLE - 28}`} fill="none" stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />

        {/* ═══ REAR WING / SPOILER ═══ */}
        <g opacity="0.6">
          {/* Wing end plates */}
          <rect x={CX - 78} y={REAR_AXLE + 10} width="4" height="22" rx="1" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.6" />
          <rect x={CX + 74} y={REAR_AXLE + 10} width="4" height="22" rx="1" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.6" />
          {/* Wing element */}
          <path d={`M${CX - 76},${REAR_AXLE + 14} Q${CX},${REAR_AXLE + 8} ${CX + 76},${REAR_AXLE + 14} L${CX + 76},${REAR_AXLE + 20} Q${CX},${REAR_AXLE + 14} ${CX - 76},${REAR_AXLE + 20} Z`} fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.6" />
          {/* Gurney flap */}
          <line x1={CX - 74} y1={REAR_AXLE + 20} x2={CX + 74} y2={REAR_AXLE + 20} stroke="var(--border2)" strokeWidth="0.5" opacity="0.4" />
          {/* Wing mounts */}
          <line x1={CX - 30} y1={REAR_AXLE - 8} x2={CX - 76} y2={REAR_AXLE + 14} stroke="var(--border2)" strokeWidth="0.4" opacity="0.3" />
          <line x1={CX + 30} y1={REAR_AXLE - 8} x2={CX + 76} y2={REAR_AXLE + 14} stroke="var(--border2)" strokeWidth="0.4" opacity="0.3" />
        </g>

        {/* Tail lights — wraparound */}
        <g>
          <rect x={CX - 80} y={REAR_AXLE + 38} width="28" height="5" rx="2" fill="rgba(239,68,68,0.25)" stroke="rgba(239,68,68,0.45)" strokeWidth="0.6" />
          <rect x={CX + 52} y={REAR_AXLE + 38} width="28" height="5" rx="2" fill="rgba(239,68,68,0.25)" stroke="rgba(239,68,68,0.45)" strokeWidth="0.6" />
          <rect x={CX - 76} y={REAR_AXLE + 39} width="20" height="3" rx="1" fill="rgba(239,68,68,0.12)" />
          <rect x={CX + 56} y={REAR_AXLE + 39} width="20" height="3" rx="1" fill="rgba(239,68,68,0.12)" />
          {/* Centre light bar */}
          <line x1={CX - 50} y1={REAR_AXLE + 40} x2={CX + 50} y2={REAR_AXLE + 40} stroke="rgba(239,68,68,0.15)" strokeWidth="0.5" />
        </g>

        {/* Rear diffuser */}
        <g opacity="0.3">
          <path d={`M${CX - 50},${REAR_AXLE + 52} L${CX + 50},${REAR_AXLE + 52}`} stroke="var(--border2)" strokeWidth="0.5" />
          {[-36, -24, -12, 0, 12, 24, 36].map(x => (
            <line key={`diff${x}`} x1={CX + x} y1={REAR_AXLE + 52} x2={CX + x - 2} y2={REAR_AXLE + 60} stroke="var(--border2)" strokeWidth="0.3" opacity="0.5" />
          ))}
        </g>

        {/* Boot/trunk line */}
        <line x1={CX - 68} y1={REAR_AXLE + 30} x2={CX + 68} y2={REAR_AXLE + 30} stroke="var(--border)" strokeWidth="0.4" opacity="0.25" />

        {/* Side mirrors — aerodynamic */}
        <g>
          <path d={`M${CX - ARCH_W - 16},160 L${CX - ARCH_W - 2},156 L${CX - ARCH_W - 2},168 L${CX - ARCH_W - 16},172 Z`} fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.7" />
          <path d={`M${CX - ARCH_W - 14},163 L${CX - ARCH_W - 4},160 L${CX - ARCH_W - 4},166 L${CX - ARCH_W - 14},169 Z`} fill="var(--bg5)" opacity="0.4" />
          <path d={`M${CX + ARCH_W + 16},160 L${CX + ARCH_W + 2},156 L${CX + ARCH_W + 2},168 L${CX + ARCH_W + 16},172 Z`} fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.7" />
          <path d={`M${CX + ARCH_W + 14},163 L${CX + ARCH_W + 4},160 L${CX + ARCH_W + 4},166 L${CX + ARCH_W + 14},169 Z`} fill="var(--bg5)" opacity="0.4" />
        </g>

        {/* ═══ WHEELS ═══ */}
        {([
          { x: CX - ARCH_W - 6, y: FRONT_AXLE - 24, id: "FL" },
          { x: CX + ARCH_W - 20, y: FRONT_AXLE - 24, id: "FR" },
          { x: CX - ARCH_W - 6, y: REAR_AXLE - 24, id: "RL" },
          { x: CX + ARCH_W - 20, y: REAR_AXLE - 24, id: "RR" },
        ]).map((w) => {
          const WW = 26, WH = 48;
          const cx = w.x + WW / 2, cy = w.y + WH / 2;
          return (
            <g key={`wh-${w.id}`}>
              <rect x={w.x} y={w.y} width={WW} height={WH} rx="8" fill="url(#wheelGrad)" stroke="var(--border2)" strokeWidth="1.4" />
              <rect x={w.x + 2} y={w.y + 2} width={WW - 4} height={WH - 4} rx="6" fill="none" stroke="var(--border)" strokeWidth="0.3" opacity="0.3" />
              <rect x={w.x + 4} y={w.y + 4} width={WW - 8} height={WH - 8} rx="4" fill="none" stroke="var(--border)" strokeWidth="0.25" opacity="0.2" />
              {/* 5-spoke pattern */}
              {[0, 72, 144, 216, 288].map(angle => {
                const rad = (angle * Math.PI) / 180;
                const ix = cx + Math.cos(rad) * 4, iy = cy + Math.sin(rad) * 4;
                const ox = cx + Math.cos(rad) * 9, oy = cy + Math.sin(rad) * 9;
                return <line key={angle} x1={ix} y1={iy} x2={ox} y2={oy} stroke="var(--border2)" strokeWidth="0.5" opacity="0.35" />;
              })}
              <circle cx={cx} cy={cy} r="3" fill="var(--bg4)" stroke="var(--border2)" strokeWidth="0.5" />
              <circle cx={cx} cy={cy} r="1.2" fill="var(--border2)" opacity="0.25" />
            </g>
          );
        })}

        {/* ═══ DIMENSION ANNOTATIONS ═══ */}
        <g opacity="0.28" fontFamily="var(--fm)" fontSize="5" fill="var(--text3)">
          <line x1="58" y1={FRONT_AXLE} x2="58" y2={REAR_AXLE} stroke="var(--text3)" strokeWidth="0.4" strokeDasharray="2,3" />
          <line x1="54" y1={FRONT_AXLE} x2="62" y2={FRONT_AXLE} stroke="var(--text3)" strokeWidth="0.35" />
          <line x1="54" y1={REAR_AXLE} x2="62" y2={REAR_AXLE} stroke="var(--text3)" strokeWidth="0.35" />
          <text x="48" y={(FRONT_AXLE + REAR_AXLE) / 2} textAnchor="middle" transform={`rotate(-90,48,${(FRONT_AXLE + REAR_AXLE) / 2})`}>WB 2640mm</text>

          <line x1="348" y1="24" x2="348" y2={REAR_AXLE + 62} stroke="var(--text3)" strokeWidth="0.4" strokeDasharray="2,3" />
          <line x1="344" y1="24" x2="352" y2="24" stroke="var(--text3)" strokeWidth="0.35" />
          <line x1="344" y1={REAR_AXLE + 62} x2="352" y2={REAR_AXLE + 62} stroke="var(--text3)" strokeWidth="0.35" />
          <text x="358" y={24 + (REAR_AXLE + 62 - 24) / 2} textAnchor="middle" transform={`rotate(90,358,${24 + (REAR_AXLE + 62 - 24) / 2})`}>OAL 4350mm</text>
        </g>

        {/* ═══ BRAKES ═══ */}
        {[
          { cx: CX - ARCH_W + 4, cy: FRONT_AXLE, id: "FL" },
          { cx: CX + ARCH_W - 4, cy: FRONT_AXLE, id: "FR" },
          { cx: CX - ARCH_W + 4, cy: REAR_AXLE, id: "RL" },
          { cx: CX + ARCH_W - 4, cy: REAR_AXLE, id: "RR" },
        ].map((b) => (
          <g key={`brk-${b.id}`} onClick={() => onZoneClick("brakes")} style={{ cursor: "pointer" }}>
            <circle cx={b.cx} cy={b.cy} r="10" fill={brk.fill} stroke={brk.color} strokeWidth="1.1" filter={brk.level === "crit" ? "url(#critGlow)" : undefined} />
            <circle cx={b.cx} cy={b.cy} r="7.5" fill="none" stroke={brk.color} strokeWidth="0.35" opacity="0.3" />
            <circle cx={b.cx} cy={b.cy} r="4" fill="none" stroke={brk.color} strokeWidth="0.3" opacity="0.2" />
            {[0, 60, 120, 180, 240, 300].map(angle => {
              const rad = (angle * Math.PI) / 180;
              return <circle key={angle} cx={b.cx + Math.cos(rad) * 5.5} cy={b.cy + Math.sin(rad) * 5.5} r="0.6" fill={brk.color} opacity="0.22" />;
            })}
            <rect x={b.cx - 2} y={b.cy - 11} width="4" height="6" rx="1" fill={brk.color} opacity="0.2" />
          </g>
        ))}

        {/* Brake label */}
        <g opacity="0.5">
          <line x1={CX + ARCH_W + 16} y1={FRONT_AXLE} x2={CX + ARCH_W + 28} y2={FRONT_AXLE} stroke={brk.color} strokeWidth="0.4" opacity="0.5" />
          <text x={CX + ARCH_W + 32} y={FRONT_AXLE - 2} fill={brk.color} fontSize="5.5" fontWeight="700" fontFamily="var(--fb)" letterSpacing="1.5">BRAKES</text>
          {brk.avgPct > 0 && <text x={CX + ARCH_W + 32} y={FRONT_AXLE + 6} fill={brk.color} fontSize="4.5" fontFamily="var(--fm)" opacity="0.7">{brk.avgPct}% life</text>}
        </g>

        {/* ═══ SUSPENSION — at each wheel, inboard ═══ */}
        {([
          { cx: CX - ARCH_W + 8, cy: FRONT_AXLE - 22, id: "FL", s: -1 },
          { cx: CX + ARCH_W - 8, cy: FRONT_AXLE - 22, id: "FR", s: 1 },
          { cx: CX - ARCH_W + 8, cy: REAR_AXLE + 22, id: "RL", s: -1 },
          { cx: CX + ARCH_W - 8, cy: REAR_AXLE + 22, id: "RR", s: 1 },
        ]).map((s) => (
          <g key={`sus-${s.id}`} onClick={() => onZoneClick("suspension")} style={{ cursor: "pointer" }}>
            <rect x={s.cx - 2.5} y={s.cy - 10} width="5" height="20" rx="1.5" fill={sus.fill} stroke={sus.color} strokeWidth="0.7" strokeDasharray={sus.level === "crit" ? "3,2" : "none"} filter={sus.level === "crit" ? "url(#critGlow)" : sus.level === "warn" ? "url(#warnGlow)" : undefined} />
            {[-5, -1, 3, 7].map(dy => (
              <line key={dy} x1={s.cx - 4} y1={s.cy + dy} x2={s.cx + 4} y2={s.cy + dy - 1.2} stroke={sus.color} strokeWidth="0.35" opacity="0.3" />
            ))}
            <rect x={s.cx - 3.5} y={s.cy - 11} width="7" height="2" rx="0.8" fill={sus.color} opacity="0.2" />
            <rect x={s.cx - 2.5} y={s.cy + 9} width="5" height="1.5" rx="0.5" fill={sus.color} opacity="0.15" />
            <line x1={s.cx} y1={s.cy + 10.5} x2={s.cx + s.s * 14} y2={s.cy + 16} stroke={sus.color} strokeWidth="0.4" opacity="0.2" strokeDasharray="1.5,2" />
          </g>
        ))}

        {/* Suspension label */}
        <g opacity="0.5">
          <line x1={CX + ARCH_W + 16} y1={REAR_AXLE} x2={CX + ARCH_W + 28} y2={REAR_AXLE} stroke={sus.color} strokeWidth="0.4" opacity="0.5" />
          <text x={CX + ARCH_W + 32} y={REAR_AXLE - 2} fill={sus.color} fontSize="5.5" fontWeight="700" fontFamily="var(--fb)" letterSpacing="1.5">SUSP.</text>
          {sus.avgPct > 0 && <text x={CX + ARCH_W + 32} y={REAR_AXLE + 6} fill={sus.color} fontSize="4.5" fontFamily="var(--fm)" opacity="0.7">{sus.avgPct}% life</text>}
        </g>

        {/* ═══ ENGINE ═══ */}
        <g onClick={() => onZoneClick("engine")} style={{ cursor: "pointer" }}>
          <rect x={CX - 42} y="34" width="84" height="50" rx="5" fill={eng.fill} stroke={eng.color} strokeWidth="1.4" strokeDasharray={eng.level === "crit" ? "5,3" : "none"} filter={eng.level === "crit" ? "url(#critGlow)" : eng.level === "warn" ? "url(#warnGlow)" : undefined} />
          <rect x={CX - 34} y="40" width="26" height="16" rx="2" fill="none" stroke={eng.color} strokeWidth="0.45" opacity="0.3" />
          <rect x={CX + 8} y="40" width="26" height="16" rx="2" fill="none" stroke={eng.color} strokeWidth="0.45" opacity="0.3" />
          <line x1={CX - 34} y1="56" x2={CX + 34} y2="56" stroke={eng.color} strokeWidth="0.35" opacity="0.2" />
          <rect x={CX - 26} y="60" width="52" height="7" rx="2.5" fill="none" stroke={eng.color} strokeWidth="0.35" opacity="0.2" />
          <circle cx={CX + 28} cy="42" r="2" fill="var(--bg4)" stroke={eng.color} strokeWidth="0.35" opacity="0.35" />
          <text x={CX} y="52" textAnchor="middle" fill={eng.color} fontSize="6.5" fontWeight="700" fontFamily="var(--fb)" letterSpacing="1.5">ENGINE</text>
          {eng.critCount > 0 && (
            <g>
              <circle cx={CX + 38} cy="38" r="7" fill={eng.color} filter="url(#softGlow)">
                <animate attributeName="opacity" values="1;0.5;1" dur="1.5s" repeatCount="indefinite" />
              </circle>
              <text x={CX + 38} y="41" textAnchor="middle" fill="white" fontSize="6.5" fontWeight="700" fontFamily="var(--fb)">{eng.critCount}</text>
            </g>
          )}
          {eng.parts.slice(0, 3).map((p: any, i: number) => (
            <text key={p.name} x={CX} y={88 + i * 7} textAnchor="middle" fill="var(--text3)" fontSize="4.5" fontFamily="var(--fm)" opacity="0.55" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("engine", p.name); }}>
              {p.name.length > 28 ? p.name.slice(0, 28) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* ═══ GEARBOX ═══ */}
        <g onClick={() => onZoneClick("gearbox")} style={{ cursor: "pointer" }}>
          <rect x={CX - 28} y="88" width="56" height="26" rx="3.5" fill={gbx.fill} stroke={gbx.color} strokeWidth="1.4" strokeDasharray={gbx.level === "crit" ? "4,2" : "none"} filter={gbx.level === "crit" ? "url(#critGlow)" : gbx.level === "warn" ? "url(#warnGlow)" : undefined} />
          <circle cx={CX - 12} cy="101" r="4.5" fill="none" stroke={gbx.color} strokeWidth="0.4" opacity="0.25" />
          <circle cx={CX + 3} cy="101" r="4" fill="none" stroke={gbx.color} strokeWidth="0.4" opacity="0.25" />
          <circle cx={CX + 14} cy="101" r="3" fill="none" stroke={gbx.color} strokeWidth="0.4" opacity="0.25" />
          <line x1={CX} y1="114" x2={CX} y2="118" stroke={gbx.color} strokeWidth="0.4" opacity="0.25" />
          <circle cx={CX} cy="120" r="1" fill={gbx.color} opacity="0.2" />
          <text x={CX} y="100" textAnchor="middle" fill={gbx.color} fontSize="6" fontWeight="700" fontFamily="var(--fb)" letterSpacing="1.5">GEARBOX</text>
          {gbx.critCount > 0 && (
            <g>
              <circle cx={CX + 24} cy="92" r="6" fill={gbx.color} filter="url(#softGlow)">
                <animate attributeName="opacity" values="1;0.5;1" dur="1.5s" repeatCount="indefinite" />
              </circle>
              <text x={CX + 24} y="95" textAnchor="middle" fill="white" fontSize="5.5" fontWeight="700" fontFamily="var(--fb)">{gbx.critCount}</text>
            </g>
          )}
          {gbx.parts.slice(0, 2).map((p: any, i: number) => (
            <text key={p.name} x={CX} y={126 + i * 7} textAnchor="middle" fill="var(--text3)" fontSize="4.5" fontFamily="var(--fm)" opacity="0.55" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("gearbox", p.name); }}>
              {p.name.length > 30 ? p.name.slice(0, 30) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* ═══ DRIVETRAIN ═══ */}
        <g onClick={() => onZoneClick("drivetrain")} style={{ cursor: "pointer" }}>
          <rect x={CX - 7} y="124" width="14" height={REAR_AXLE - 132} rx="3.5" fill={drv.fill} stroke={drv.color} strokeWidth="1.1" strokeDasharray={drv.level === "crit" ? "4,2" : "none"} filter={drv.level === "crit" ? "url(#critGlow)" : drv.level === "warn" ? "url(#warnGlow)" : undefined} />
          <line x1={CX} y1="130" x2={CX} y2={REAR_AXLE - 12} stroke={drv.color} strokeWidth="0.35" opacity="0.2" strokeDasharray="4,4" />
          {[145, 230, REAR_AXLE - 16].map(y => (
            <g key={`uj${y}`}>
              <circle cx={CX} cy={y} r="2.5" fill="none" stroke={drv.color} strokeWidth="0.35" opacity="0.25" />
              <circle cx={CX} cy={y} r="0.7" fill={drv.color} opacity="0.18" />
            </g>
          ))}
          <ellipse cx={CX} cy={REAR_AXLE - 8} rx="11" ry="5.5" fill={drv.fill} stroke={drv.color} strokeWidth="0.6" opacity="0.4" />
          <text x={CX + 14} y={(124 + REAR_AXLE - 132) / 2 + 124} fill={drv.color} fontSize="5.5" fontWeight="700" fontFamily="var(--fb)" letterSpacing="1.5" transform={`rotate(-90,${CX + 14},${(124 + REAR_AXLE - 132) / 2 + 124})`}>DRIVETRAIN</text>
          {drv.critCount > 0 && (
            <g>
              <circle cx={CX + 10} cy={235} r="6" fill={drv.color} filter="url(#softGlow)">
                <animate attributeName="opacity" values="1;0.5;1" dur="1.5s" repeatCount="indefinite" />
              </circle>
              <text x={CX + 10} y={238} textAnchor="middle" fill="white" fontSize="5.5" fontWeight="700" fontFamily="var(--fb)">{drv.critCount}</text>
            </g>
          )}
          {drv.parts.slice(0, 4).map((p: any, i: number) => (
            <text key={p.name} x={CX + 12} y={175 + i * 9} fill="var(--text3)" fontSize="4.5" fontFamily="var(--fm)" opacity="0.55" style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); onZoneClick("drivetrain", p.name); }}>
              {p.name.length > 24 ? p.name.slice(0, 24) + "…" : p.name}
            </text>
          ))}
        </g>

        {/* Orientation labels */}
        <g opacity="0.3">
          <text x={CX} y="12" textAnchor="middle" fill="var(--text3)" fontSize="6" fontWeight="600" fontFamily="var(--fb)" letterSpacing="4">FRONT</text>
          <line x1={CX - 32} y1="16" x2={CX + 32} y2="16" stroke="var(--text3)" strokeWidth="0.25" opacity="0.5" />
          <text x={CX} y={REAR_AXLE + 78} textAnchor="middle" fill="var(--text3)" fontSize="6" fontWeight="600" fontFamily="var(--fb)" letterSpacing="4">REAR</text>
          <line x1={CX - 32} y1={REAR_AXLE + 74} x2={CX + 32} y2={REAR_AXLE + 74} stroke="var(--text3)" strokeWidth="0.25" opacity="0.5" />
        </g>

        {/* Corner markers */}
        <g opacity="0.2">
          <path d="M70,20 L70,28 M70,20 L78,20" stroke="var(--text3)" strokeWidth="0.4" fill="none" />
          <path d="M330,20 L330,28 M330,20 L322,20" stroke="var(--text3)" strokeWidth="0.4" fill="none" />
          <path d={`M70,${REAR_AXLE + 62} L70,${REAR_AXLE + 54} M70,${REAR_AXLE + 62} L78,${REAR_AXLE + 62}`} stroke="var(--text3)" strokeWidth="0.4" fill="none" />
          <path d={`M330,${REAR_AXLE + 62} L330,${REAR_AXLE + 54} M330,${REAR_AXLE + 62} L322,${REAR_AXLE + 62}`} stroke="var(--text3)" strokeWidth="0.4" fill="none" />
        </g>
      </svg>

      {/* Legend */}
      <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 12, padding: "8px 0", borderTop: "1px solid var(--border)" }}>
        {[
          { color: "#22c55e", label: "OK", s: "solid" },
          { color: "#f59e0b", label: "Warning", s: "solid" },
          { color: "#ef4444", label: "Critical", s: "dashed" },
        ].map(({ color, label, s }) => (
          <span key={label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "var(--text3)", fontFamily: "var(--fm)" }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: `${color}20`, border: `1.5px ${s} ${color}`, display: "inline-block", boxShadow: `0 0 4px ${color}30` }} />
            {label}
          </span>
        ))}
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "var(--text3)", fontFamily: "var(--fm)" }}>
          <span style={{ width: 10, height: 2, background: "var(--red)", display: "inline-block", opacity: 0.5 }} />
          Scan
        </span>
      </div>
    </div>
  );
});

// ── Rally car body — wide arches, aggressive proportions ──
const CX = 200;
const FRONT_AXLE = 108;
const REAR_AXLE = 340;
const BODY_W = 96;
const CABIN_W = 78;
const ARCH_W = 108;

const BODY_PATH = [
  // Nose — rounded, aggressive
  `M${CX},18`,
  `C${CX + 18},18 ${CX + 52},22 ${CX + 70},32`,
  `C${CX + 82},40 ${CX + 88},52 ${CX + 90},64`,
  // Front arch flare
  `L${CX + ARCH_W},94`,
  `C${CX + ARCH_W + 2},102 ${CX + ARCH_W + 2},110 ${CX + ARCH_W},118`,
  // Past front wheel
  `L${CX + BODY_W},130`,
  `C${CX + BODY_W},138 ${CX + BODY_W - 2},146 ${CX + CABIN_W + 4},152`,
  // A-pillar
  `L${CX + CABIN_W},166`,
  // Roof right
  `L${CX + CABIN_W},${REAR_AXLE - 56}`,
  // C-pillar
  `L${CX + BODY_W - 4},${REAR_AXLE - 34}`,
  // Rear arch flare
  `L${CX + BODY_W},${REAR_AXLE - 24}`,
  `C${CX + ARCH_W + 2},${REAR_AXLE - 12} ${CX + ARCH_W + 2},${REAR_AXLE} ${CX + ARCH_W},${REAR_AXLE + 10}`,
  `L${CX + BODY_W},${REAR_AXLE + 24}`,
  // Rear fender to tail
  `C${CX + BODY_W - 4},${REAR_AXLE + 34} ${CX + 80},${REAR_AXLE + 44} ${CX + 72},${REAR_AXLE + 52}`,
  // Rear end
  `L${CX + 72},${REAR_AXLE + 62}`,
  `C${CX + 56},${REAR_AXLE + 68} ${CX + 18},${REAR_AXLE + 70} ${CX},${REAR_AXLE + 70}`,
  // Left side — mirror
  `C${CX - 18},${REAR_AXLE + 70} ${CX - 56},${REAR_AXLE + 68} ${CX - 72},${REAR_AXLE + 62}`,
  `L${CX - 72},${REAR_AXLE + 52}`,
  `C${CX - 80},${REAR_AXLE + 44} ${CX - BODY_W + 4},${REAR_AXLE + 34} ${CX - BODY_W},${REAR_AXLE + 24}`,
  `L${CX - ARCH_W},${REAR_AXLE + 10}`,
  `C${CX - ARCH_W - 2},${REAR_AXLE} ${CX - ARCH_W - 2},${REAR_AXLE - 12} ${CX - BODY_W},${REAR_AXLE - 24}`,
  `L${CX - BODY_W + 4},${REAR_AXLE - 34}`,
  `L${CX - CABIN_W},${REAR_AXLE - 56}`,
  `L${CX - CABIN_W},166`,
  `L${CX - CABIN_W - 4},152`,
  `C${CX - BODY_W + 2},146 ${CX - BODY_W},138 ${CX - BODY_W},130`,
  `L${CX - ARCH_W},118`,
  `C${CX - ARCH_W - 2},110 ${CX - ARCH_W - 2},102 ${CX - ARCH_W},94`,
  `L${CX - 90},64`,
  `C${CX - 88},52 ${CX - 82},40 ${CX - 70},32`,
  `C${CX - 52},22 ${CX - 18},18 ${CX},18`,
  `Z`,
].join(" ");
