import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardSmall,
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatCard,
} from "../components/ui";
import { CarDiagram } from "../components/CarDiagram";
import { expiry, lifeOf } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function DashboardPage({ store, carId, setPage, setModal, setHighlightPart }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const carParts = store.parts.filter((part: any) => part.carId === car.id);
  const carCons = store.consumables.filter((entry: any) => entry.carId === car.id);
  const carSafe = store.safety.filter((entry: any) => entry.carId === car.id);
  const inv = store.inventory;
  const carEvents = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = carEvents.find((entry: any) => entry.status === "active");
  const carFailures = store.failures.filter((f: any) => f.carId === car.id);

  const critical = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "crit");
  const warnings = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "warn");
  const expiredItems = carSafe.filter((entry: any) => expiry(entry.exp).cls === "ex-expired");
  const lowInventory = inv.filter((entry: any) => entry.rCar + entry.mCar + entry.van + entry.pool < entry.min);

  const topParts = [...carParts]
    .sort((a: any, b: any) => b.used / b.int - a.used / b.int)
    .slice(0, 6);

  const recentFailures = [...carFailures].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 4);

  const consDueSoon = carCons.filter((entry: any) => {
    if (entry.perEv) return false;
    if (!entry.intEq) return false;
    const used = car.totalEq - entry.lastEq;
    const dueIn = entry.intEq - used;
    return dueIn < 300;
  });

  const [hoveredSys, setHoveredSys] = useState<string | null>(null);

  const sysParts = hoveredSys
    ? carParts.filter((p: any) => p.sys.toLowerCase() === hoveredSys)
    : [];

  function handleZoneClick(system: string, partName?: string) {
    if (setHighlightPart) setHighlightPart(partName || system);
    setPage("parts");
  }

  return (
    <div>
      {critical.length > 0 && (
        <Alert tone="red" title={`${critical.length} part(s) need immediate replacement`} sub={critical.map((part: any) => part.name).join(" · ")} />
      )}
      {expiredItems.length > 0 && (
        <Alert tone="red" title={`${expiredItems.length} safety item(s) expired`} sub={expiredItems.map((entry: any) => entry.name).join(" · ")} />
      )}
      {lowInventory.length > 0 && (
        <Alert tone="amber" title={`Low stock: ${lowInventory.length} item(s) below minimum`} sub={lowInventory.map((entry: any) => entry.name).join(" · ")} />
      )}

      {/* Stats — clickable */}
      <div className="g5 gap" style={{ marginTop: 12 }}>
        <div onClick={() => setPage("event")} style={{ cursor: "pointer" }}>
          <StatCard label="Total Eq. km" value={`${car.totalEq.toLocaleString()} km`} color="var(--blue)" sub="All events" />
        </div>
        <div onClick={() => setPage("equipment")} style={{ cursor: "pointer" }}>
          <StatCard label="Engine Hours" value={`${car.engHr} hrs`} color="var(--amber)" sub="Since rebuild" />
        </div>
        <div onClick={() => setPage("equipment")} style={{ cursor: "pointer" }}>
          <StatCard label="Gearbox Eq.km" value={car.gbEq.toLocaleString()} color="var(--purple)" sub="Since service" />
        </div>
        <div onClick={() => setPage("parts")} style={{ cursor: "pointer" }}>
          <StatCard label="Parts Critical" value={critical.length} color={critical.length > 0 ? "var(--red)" : "var(--green)"} sub={`${warnings.length} warning`} />
        </div>
        <div onClick={() => setPage("safety")} style={{ cursor: "pointer" }}>
          <StatCard label="Safety Expired" value={expiredItems.length} color={expiredItems.length > 0 ? "var(--red)" : "var(--green)"} sub="Check now" />
        </div>
      </div>

      {/* 2D Car Model */}
      <Card className="gap">
        <SectionHeader title={`${car.make} ${car.model} — #${car.number}`} right={<Badge tone="gray">{car.cls}</Badge>} />
        <CarDiagram parts={carParts} onZoneClick={handleZoneClick} />

        {/* Parts breakdown by system */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8, marginTop: 12 }}>
          {["Engine", "Gearbox", "Suspension", "Brakes", "Drivetrain"].map((sys) => {
            const sysPartsList = carParts.filter((p: any) => p.sys === sys);
            const levels = sysPartsList.map((p: any) => lifeOf(p.used, p.int).level);
            const worst = levels.includes("crit") ? "crit" : levels.includes("warn") ? "warn" : "ok";
            const colorMap = { ok: "var(--green)", warn: "var(--amber)", crit: "var(--red)" };
            const critCount = sysPartsList.filter((p: any) => lifeOf(p.used, p.int).level === "crit").length;
            const avgPct = sysPartsList.length > 0
              ? Math.round(sysPartsList.reduce((sum: number, p: any) => sum + lifeOf(p.used, p.int).pct, 0) / sysPartsList.length)
              : 0;

            return (
              <div
                key={sys}
                onClick={() => setPage("parts")}
                onMouseEnter={() => setHoveredSys(sys.toLowerCase())}
                onMouseLeave={() => setHoveredSys(null)}
                style={{
                  background: "var(--bg3)",
                  border: `1px solid ${worst === "crit" ? "rgba(239,68,68,.3)" : worst === "warn" ? "rgba(245,158,11,.3)" : "var(--border)"}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 600, color: colorMap[worst], marginBottom: 4 }}>{sys}</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>{sysPartsList.length} parts · {avgPct}% life</div>
                <ProgressBar pct={avgPct} />
                {critCount > 0 && (
                  <div style={{ fontSize: 9, color: "var(--red)", marginTop: 4, fontWeight: 500 }}>
                    {critCount} critical — tap to review
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="g2 gap">
        {/* Parts Health — clickable rows */}
        <Card>
          <SectionHeader title="Parts Health" right={<Button small onClick={() => setPage("parts")}>All →</Button>} />
          {topParts.map((part: any) => {
            const life = lifeOf(part.used, part.int);
            return (
              <div
                key={part.id}
                onClick={() => { setModal({ type: "failure", data: { part: part.name, carId: car.id } }); }}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: "1px solid var(--border)", cursor: "pointer" }}
              >
                <div className={`wd ${life.dot}`} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{part.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>{part.used} / {part.int} Eq.km</div>
                  <ProgressBar pct={life.pct} />
                </div>
                <Badge tone={life.level === "crit" ? "red" : life.level === "warn" ? "amber" : "green"}>{life.label}</Badge>
              </div>
            );
          })}
        </Card>

        {/* Event + Consumables + Safety + Failures */}
        <Card>
          <SectionHeader title={activeEvent ? activeEvent.name : "No Active Event"} right={<Button small onClick={() => setPage("event")}>Event →</Button>} />
          {activeEvent ? (
            <div>
              <div className="g3" style={{ marginBottom: 12 }}>
                <CardSmall>
                  <div className="stat-label">SS Distance</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--red)" }}>{activeEvent.ssKm} km</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Liaison</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--blue)" }}>{activeEvent.liKm} km</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Eq. Wear</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--amber)" }}>{activeEvent.eqKm}</div>
                </CardSmall>
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }}>
                {activeEvent.country} · {activeEvent.surface} · {activeEvent.start}
              </div>
            </div>
          ) : (
            <EmptyState title="No active event" action={<Button small onClick={() => setPage("event")}>Add event</Button>} />
          )}

          {consDueSoon.length > 0 && (
            <>
              <SectionHeader title="Consumables Due" right={<Button small onClick={() => setPage("consumables")}>All →</Button>} />
              {consDueSoon.slice(0, 3).map((entry: any) => {
                const used = entry.intEq ? car.totalEq - entry.lastEq : 0;
                const dueIn = entry.intEq ? Math.max(0, entry.intEq - used) : null;
                const pct = entry.intEq ? Math.min(100, Math.round((used / entry.intEq) * 100)) : 0;
                return (
                  <div
                    key={entry.id}
                    onClick={() => setPage("consumables")}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)", cursor: "pointer" }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>{entry.name}</div>
                      <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: "var(--text3)" }}>
                        {dueIn !== null ? `Due in ${dueIn} Eq.km` : "—"}
                      </div>
                      <ProgressBar pct={pct} />
                    </div>
                  </div>
                );
              })}
            </>
          )}

          <SectionHeader title="Safety & Expiry" right={<Button small onClick={() => setPage("safety")}>View →</Button>} />
          {carSafe.slice(0, 5).map((entry: any) => {
            const ex = expiry(entry.exp);
            return (
              <div
                key={entry.id}
                onClick={() => setPage("safety")}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)", cursor: "pointer" }}
              >
                <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>{entry.name}</div>
                <span className={ex.cls} style={{ fontSize: 11, fontFamily: "var(--fm)" }}>{ex.label}</span>
              </div>
            );
          })}

          {recentFailures.length > 0 && (
            <>
              <SectionHeader title="Recent Failures" right={<Button small onClick={() => setPage("failures")}>All →</Button>} />
              {recentFailures.map((f: any) => (
                <div
                  key={f.id}
                  onClick={() => setPage("failures")}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)", cursor: "pointer" }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>{f.part}</div>
                    <div style={{ fontSize: 10, color: "var(--text3)" }}>{f.date} · {f.mode}</div>
                  </div>
                  <Badge tone={f.mode === "impact" ? "red" : "amber"}>{f.mode.toUpperCase()}</Badge>
                </div>
              ))}
            </>
          )}
        </Card>
      </div>

      <Card>
        <SectionHeader title="Inventory Summary" right={<Button small onClick={() => setPage("inventory")}>Manage →</Button>} />
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Part</th>
                <th>Rally Car</th>
                <th>Mgmt Car</th>
                <th>Service Van</th>
                <th>Pool</th>
                <th>Total</th>
                <th>Min</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {inv.slice(0, 6).map((entry: any) => {
                const total = entry.rCar + entry.mCar + entry.van + entry.pool;
                const low = total < entry.min;
                return (
                  <tr key={entry.id} onClick={() => setPage("inventory")} style={{ cursor: "pointer" }}>
                    <td data-label="Part" className="tb">{entry.name}</td>
                    <td data-label="Rally Car" className="tm" style={{ textAlign: "center" }}>{entry.rCar}</td>
                    <td data-label="Mgmt Car" className="tm" style={{ textAlign: "center" }}>{entry.mCar}</td>
                    <td data-label="Service Van" className="tm" style={{ textAlign: "center" }}>{entry.van}</td>
                    <td data-label="Pool" className="tm" style={{ textAlign: "center", color: "var(--purple)" }}>{entry.pool}</td>
                    <td data-label="Total" className="tm tb" style={{ textAlign: "center", color: low ? "var(--red)" : "var(--text)" }}>{total}</td>
                    <td data-label="Min" className="tm" style={{ textAlign: "center", color: "var(--text3)" }}>{entry.min}</td>
                    <td data-label="Status"><Badge tone={low ? "red" : "green"}>{low ? "ORDER" : "OK"}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
