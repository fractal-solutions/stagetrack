import { memo, useState } from "react";
import { Badge, Button, ProgressBar } from "../components/ui";
import { CarDiagram } from "../components/CarDiagram";
import { expiry, lifeOf } from "../lib/stagetrack";
import type { PageProps } from "./types";

export const DashboardPage = memo(function DashboardPage({ store, carId, setPage, setModal, setHighlightPart }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const carParts = store.parts.filter((part: any) => part.carId === car.id);
  const carSafe = store.safety.filter((entry: any) => entry.carId === car.id);
  const inv = store.inventory;
  const carEvents = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = carEvents.find((entry: any) => entry.status === "active");
  const carFailures = store.failures.filter((f: any) => f.carId === car.id);

  const critical = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "crit");
  const warnings = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "warn");
  const expiredItems = carSafe.filter((entry: any) => expiry(entry.exp).cls === "ex-expired");
  const lowInventory = inv.filter((entry: any) => entry.rCar + entry.mCar + entry.van + entry.pool < entry.min);

  const recentFailures = [...carFailures].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);

  function handleZoneClick(system: string, partName?: string) {
    if (setHighlightPart) setHighlightPart(partName || system);
    setPage("parts");
  }

  const alerts = [
    ...critical.length > 0 ? [{ tone: "red" as const, text: `${critical.length} PART(S) NEED REPLACEMENT` }] : [],
    ...expiredItems.length > 0 ? [{ tone: "red" as const, text: `${expiredItems.length} SAFETY ITEM(S) EXPIRED` }] : [],
    ...lowInventory.length > 0 ? [{ tone: "amber" as const, text: `${lowInventory.length} ITEMS LOW STOCK` }] : [],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── ALERTS ── */}
      {alerts.map((a, i) => (
        <div key={i} style={{
          background: a.tone === "red" ? "rgba(255,51,51,0.08)" : "rgba(255,170,0,0.08)",
          border: `1px solid ${a.tone === "red" ? "rgba(255,51,51,0.25)" : "rgba(255,170,0,0.25)"}`,
          borderLeft: `4px solid ${a.tone === "red" ? "var(--red)" : "var(--amber)"}`,
          borderRadius: 6,
          padding: "12px 16px",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 1.5,
          textTransform: "uppercase",
          fontFamily: "var(--fh)",
          color: a.tone === "red" ? "var(--red)" : "var(--amber)",
        }}>
          {a.text}
        </div>
      ))}

      {/* ── HERO BANNER: Car + Number Plate ── */}
      <div style={{
        background: "var(--bg2)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: 0,
        overflow: "hidden",
        boxShadow: "var(--card-shadow)",
      }}>
        {/* Top accent stripe */}
        <div style={{ height: 4, background: "linear-gradient(90deg, var(--red) 0%, var(--amber) 50%, var(--red) 100%)" }} />

        <div style={{ padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          {/* Left: Car identity */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* Number plate */}
            <div style={{
              background: "linear-gradient(135deg, #111 0%, #222 100%)",
              border: "2px solid var(--border2)",
              borderRadius: 8,
              padding: "8px 16px",
              minWidth: 64,
              textAlign: "center",
              boxShadow: "inset 0 2px 4px rgba(0,0,0,0.3), 0 2px 8px rgba(0,0,0,0.2)",
            }}>
              <div style={{ fontFamily: "var(--fh)", fontSize: 36, lineHeight: 1, letterSpacing: 2, color: "#fff" }}>
                {car.number}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "var(--fh)", fontSize: 28, letterSpacing: 3, textTransform: "uppercase", color: "var(--text)", lineHeight: 1.1 }}>
                {car.make} {car.model}
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--fm)", marginTop: 4, letterSpacing: 1 }}>
                {car.cls} · {car.year} · {car.engine || "—"}
              </div>
            </div>
          </div>

          {/* Right: Key metrics */}
          <div style={{ display: "flex", gap: 20 }}>
            {[
              { label: "EQ. KM", value: car.totalEq.toLocaleString(), color: "var(--blue)" },
              { label: "ENG. HRS", value: String(car.engHr), color: "var(--amber)" },
              { label: "GB. EQ.KM", value: car.gbEq.toLocaleString(), color: "var(--purple)" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ textAlign: "right" }}>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, color: "var(--text3)", fontFamily: "var(--fm)" }}>{label}</div>
                <div style={{ fontFamily: "var(--fh)", fontSize: 28, lineHeight: 1, color }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Status bar at bottom */}
        <div style={{
          display: "flex",
          borderTop: "1px solid var(--border)",
          background: "var(--bg3)",
        }}>
          {[
            { label: "PARTS", value: `${critical.length} CRIT`, color: critical.length > 0 ? "var(--red)" : "var(--green)", warn: critical.length > 0 },
            { label: "SAFETY", value: `${expiredItems.length} EXPIRED`, color: expiredItems.length > 0 ? "var(--red)" : "var(--green)", warn: expiredItems.length > 0 },
            { label: "INVENTORY", value: `${lowInventory.length} LOW`, color: lowInventory.length > 0 ? "var(--amber)" : "var(--green)", warn: lowInventory.length > 0 },
            { label: "FAILURES", value: `${carFailures.length} LOGGED`, color: "var(--text3)" },
          ].map((s, i) => (
            <div key={i} style={{
              flex: 1,
              padding: "10px 14px",
              borderRight: i < 3 ? "1px solid var(--border)" : "none",
              cursor: "pointer",
              transition: "background 0.15s",
            }}
              onClick={() => {
                if (s.label === "PARTS") setPage("parts");
                else if (s.label === "SAFETY") setPage("safety");
                else if (s.label === "INVENTORY") setPage("inventory");
                else if (s.label === "FAILURES") setPage("failures");
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--bg4)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--bg3)"; }}
            >
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, color: "var(--text3)", fontFamily: "var(--fm)" }}>{s.label}</div>
              <div style={{ fontFamily: "var(--fh)", fontSize: 16, letterSpacing: 1, color: s.color, marginTop: 2 }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── CAR DIAGRAM + HEALTH ── */}
      <div className="g2 gap">
        <div style={{
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "var(--card-shadow)",
        }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: "var(--fh)", fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: "var(--text)" }}>Vehicle Systems</span>
            <Button small onClick={() => setPage("parts")}>VIEW ALL</Button>
          </div>
          <div style={{ padding: 16 }}>
            <CarDiagram parts={carParts} onZoneClick={handleZoneClick} />
          </div>
        </div>

        {/* System health cards */}
        <div className="sys-health-grid">
          {["Engine", "Gearbox", "Suspension", "Brakes", "Drivetrain"].map((sys) => {
            const sysPartsList = carParts.filter((p: any) => p.sys === sys);
            const levels = sysPartsList.map((p: any) => lifeOf(p.used, p.int).level);
            const worst = levels.includes("crit") ? "crit" : levels.includes("warn") ? "warn" : "ok";
            const colorMap: Record<string, string> = { ok: "var(--green)", warn: "var(--amber)", crit: "var(--red)" };
            const avgPct = sysPartsList.length > 0
              ? Math.round(sysPartsList.reduce((sum: number, p: any) => sum + lifeOf(p.used, p.int).pct, 0) / sysPartsList.length)
              : 0;
            const critCount = sysPartsList.filter((p: any) => lifeOf(p.used, p.int).level === "crit").length;

            return (
              <div
                key={sys}
                onClick={() => setPage("parts")}
                style={{
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  borderLeft: `4px solid ${colorMap[worst]}`,
                  borderRadius: 8,
                  padding: "14px 18px",
                  cursor: "pointer",
                  transition: "all 0.15s",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = "translateX(4px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; }}
              >
                {/* Circular gauge */}
                <div style={{ position: "relative", width: 48, height: 48, flexShrink: 0 }}>
                  <svg viewBox="0 0 48 48" style={{ width: 48, height: 48, transform: "rotate(-90deg)" }}>
                    <circle cx="24" cy="24" r="20" fill="none" stroke="var(--bg5)" strokeWidth="4" />
                    <circle cx="24" cy="24" r="20" fill="none" stroke={colorMap[worst]} strokeWidth="4" strokeDasharray={`${(avgPct / 100) * 125.6} 125.6`} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${colorMap[worst]}40)` }} />
                  </svg>
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--fh)", fontSize: 14, color: colorMap[worst] }}>
                    {avgPct}%
                  </div>
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 16, letterSpacing: 2, color: "var(--text)", marginBottom: 2 }}>
                    {sys.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>
                    {sysPartsList.length} parts · {critCount > 0 ? `${critCount} critical` : "all OK"}
                  </div>
                  <ProgressBar pct={avgPct} />
                </div>

                <Badge tone={worst === "crit" ? "red" : worst === "warn" ? "amber" : "green"}>
                  {worst === "crit" ? "CRIT" : worst === "warn" ? "WARN" : "OK"}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── NAVIGATION TILES ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
        {[
          { id: "event", label: "ACTIVE EVENT", icon: "🏁", color: activeEvent ? "var(--green)" : "var(--text3)", sub: activeEvent ? activeEvent.name : "No event active", accent: "var(--green)" },
          { id: "parts", label: "PARTS TRACKER", icon: "🔧", color: critical.length > 0 ? "var(--red)" : "var(--green)", sub: `${critical.length} critical · ${warnings.length} warning`, accent: critical.length > 0 ? "var(--red)" : "var(--green)" },
          { id: "fuel", label: "FUEL PLANNER", icon: "⛽", color: "var(--amber)", sub: activeEvent ? `${activeEvent.ssKm} km SS` : "No event", accent: "var(--amber)" },
          { id: "consumables", label: "CONSUMABLES", icon: "🛢", color: "var(--blue)", sub: "Oils & fluids", accent: "var(--blue)" },
          { id: "safety", label: "SAFETY", icon: "🛡", color: expiredItems.length > 0 ? "var(--red)" : "var(--green)", sub: expiredItems.length > 0 ? `${expiredItems.length} expired` : "All OK", accent: "var(--red)" },
          { id: "inventory", label: "INVENTORY", icon: "📦", color: lowInventory.length > 0 ? "var(--amber)" : "var(--green)", sub: `${lowInventory.length} items below min`, accent: "var(--teal)" },
          { id: "failures", label: "FAILURE LOG", icon: "⚠", color: "var(--red)", sub: `${carFailures.length} records`, accent: "var(--red)" },
          { id: "equipment", label: "EQUIPMENT", icon: "🛠", color: "var(--purple)", sub: "Service tools", accent: "var(--purple)" },
          { id: "benchmark", label: "BENCHMARK", icon: "📊", color: "var(--blue)", sub: "Pace analysis", accent: "var(--blue)" },
          { id: "settings", label: "SETTINGS", icon: "⚙", color: "var(--text3)", sub: "Theme & profile", accent: "var(--text3)" },
        ].map((tile) => (
          <div
            key={tile.id}
            onClick={() => setPage(tile.id)}
            style={{
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              borderLeft: `3px solid ${tile.accent}`,
              borderRadius: 10,
              padding: "16px 18px",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4,0,0.2,1)",
              position: "relative",
              overflow: "hidden",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.3)";
              e.currentTarget.style.borderColor = tile.accent;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)";
              e.currentTarget.style.borderColor = "var(--border)";
            }}
          >
            {/* Background glow */}
            <div style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 80,
              height: "100%",
              background: `radial-gradient(circle at top right, ${tile.color}08, transparent 70%)`,
              pointerEvents: "none",
            }} />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ fontSize: 22 }}>{tile.icon}</span>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: tile.color,
                boxShadow: tile.color !== "var(--text3)" ? `0 0 8px ${tile.color}60` : "none",
              }} />
            </div>
            <div style={{ fontFamily: "var(--fh)", fontSize: 15, letterSpacing: 2, color: "var(--text)", marginBottom: 4 }}>
              {tile.label}
            </div>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>
              {tile.sub}
            </div>
          </div>
        ))}
      </div>

      {/* ── ACTIVE EVENT + RECENT FAILURES ── */}
      <div className="g2 gap">
        {/* Event card */}
        <div
          onClick={() => setPage("event")}
          style={{
            background: activeEvent ? "linear-gradient(135deg, var(--bg2) 0%, rgba(0,221,85,0.04) 100%)" : "var(--bg2)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 20,
            cursor: "pointer",
            boxShadow: "var(--card-shadow)",
            transition: "all 0.2s",
            position: "relative",
            overflow: "hidden",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.3)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "var(--card-shadow)"; }}
        >
          {activeEvent && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--green)" }} />}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <span style={{ fontFamily: "var(--fh)", fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: "var(--text)" }}>
              {activeEvent ? "ACTIVE EVENT" : "NO ACTIVE EVENT"}
            </span>
            {activeEvent && <Badge tone="green">LIVE</Badge>}
          </div>

          {activeEvent ? (
            <div>
              <div style={{ fontFamily: "var(--fh)", fontSize: 22, letterSpacing: 2, color: "var(--text)", marginBottom: 8 }}>
                {activeEvent.name}
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--fm)", marginBottom: 16 }}>
                {activeEvent.country} · {activeEvent.surface} · {activeEvent.start} – {activeEvent.end}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                {[
                  { label: "SS DISTANCE", value: `${activeEvent.ssKm} km`, color: "var(--red)" },
                  { label: "LIAISON", value: `${activeEvent.liKm} km`, color: "var(--blue)" },
                  { label: "EQ. WEAR", value: `${activeEvent.eqKm}`, color: "var(--amber)" },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px", borderLeft: `3px solid ${color}` }}>
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.5, color: "var(--text3)", fontFamily: "var(--fm)" }}>{label}</div>
                    <div style={{ fontFamily: "var(--fh)", fontSize: 20, color, letterSpacing: 1, marginTop: 2 }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.3 }}>🏁</div>
              <div style={{ fontSize: 12, color: "var(--text3)" }}>Tap to add an event</div>
            </div>
          )}
        </div>

        {/* Recent failures */}
        <div style={{
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "var(--card-shadow)",
        }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: "var(--fh)", fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: "var(--text)" }}>Recent Failures</span>
            <Button small onClick={() => setPage("failures")}>VIEW ALL</Button>
          </div>
          <div style={{ padding: 8 }}>
            {recentFailures.length > 0 ? recentFailures.map((f: any) => (
              <div
                key={f.id}
                onClick={() => setPage("failures")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 12px",
                  borderRadius: 8,
                  cursor: "pointer",
                  transition: "background 0.15s",
                  borderLeft: `3px solid ${f.mode === "impact" ? "var(--red)" : "var(--amber)"}`,
                  background: "var(--bg3)",
                  marginBottom: 4,
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--bg4)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--bg3)"; }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{f.part}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>{f.date} · {f.stage || "—"}</div>
                </div>
                <Badge tone={f.mode === "impact" ? "red" : "amber"}>{f.mode.toUpperCase()}</Badge>
              </div>
            )) : (
              <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text3)", fontSize: 12 }}>No failures logged</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
