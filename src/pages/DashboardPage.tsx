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
import { expiry, lifeOf } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function DashboardPage({ store, carId, setPage }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const carParts = store.parts.filter((part: any) => part.carId === car.id);
  const carCons = store.consumables.filter((entry: any) => entry.carId === car.id);
  const carSafe = store.safety.filter((entry: any) => entry.carId === car.id);
  const inv = store.inventory;
  const carEvents = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = carEvents.find((entry: any) => entry.status === "active");

  const critical = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "crit");
  const warnings = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "warn");
  const expiredItems = carSafe.filter((entry: any) => expiry(entry.exp).cls === "ex-expired");
  const lowInventory = inv.filter((entry: any) => entry.rCar + entry.mCar + entry.van + entry.pool < entry.min);

  const topParts = [...carParts]
    .sort((a: any, b: any) => b.used / b.int - a.used / a.int)
    .slice(0, 8);

  return (
    <div>
      {critical.length > 0 ? (
        <Alert
          tone="red"
          title={`${critical.length} part(s) need immediate replacement`}
          sub={critical.map((part: any) => part.name).join(" · ")}
        />
      ) : null}
      {expiredItems.length > 0 ? (
        <Alert
          tone="red"
          title={`${expiredItems.length} safety item(s) expired`}
          sub={expiredItems.map((entry: any) => entry.name).join(" · ")}
        />
      ) : null}
      {lowInventory.length > 0 ? (
        <Alert
          tone="amber"
          title={`Low stock: ${lowInventory.length} item(s) below minimum`}
          sub={lowInventory.map((entry: any) => entry.name).join(" · ")}
        />
      ) : null}

      <div className="g5 gap" style={{ marginTop: 12 }}>
        <StatCard label="Total Eq. km" value={`${car.totalEq.toLocaleString()} km`} color="var(--blue)" sub="All events" />
        <StatCard label="Engine Hours" value={`${car.engHr} hrs`} color="var(--amber)" sub="Since rebuild" />
        <StatCard label="Gearbox Eq.km" value={car.gbEq.toLocaleString()} color="var(--purple)" sub="Since service" />
        <StatCard
          label="Parts Critical"
          value={critical.length}
          color={critical.length > 0 ? "var(--red)" : "var(--green)"}
          sub={`${warnings.length} warning`}
        />
        <StatCard
          label="Safety Expired"
          value={expiredItems.length}
          color={expiredItems.length > 0 ? "var(--red)" : "var(--green)"}
          sub="Check now"
        />
      </div>

      <div className="g2 gap">
        <Card>
          <SectionHeader title="Parts Health" right={<Button small onClick={() => setPage("parts")}>All →</Button>} />
          {topParts.map((part: any) => {
            const life = lifeOf(part.used, part.int);
            return (
              <div
                key={part.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "7px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div className={`wd ${life.dot}`} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{part.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>
                    {part.used} / {part.int} Eq.km
                  </div>
                  <ProgressBar pct={life.pct} />
                </div>
                <Badge tone={life.level === "crit" ? "red" : life.level === "warn" ? "amber" : "green"}>{life.label}</Badge>
              </div>
            );
          })}
        </Card>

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
              <SectionHeader title="Consumables" />
              <div className="g2">
                {carCons.slice(0, 4).map((entry: any) => {
                  const used = entry.intEq ? car.totalEq - entry.lastEq : 0;
                  const dueIn = entry.intEq ? Math.max(0, entry.intEq - used) : null;
                  return (
                    <CardSmall key={entry.id}>
                      <div style={{ fontSize: 11, fontWeight: 500, color: "var(--text)", marginBottom: 3 }}>{entry.name}</div>
                      {entry.perEv ? (
                        <Badge tone="blue">Per event</Badge>
                      ) : (
                        <div>
                          <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: "var(--text3)" }}>
                            {dueIn !== null ? `Due in ${dueIn} Eq.km` : "—"}
                          </div>
                          <ProgressBar pct={entry.intEq ? Math.min(100, Math.round((used / entry.intEq) * 100)) : 0} />
                        </div>
                      )}
                    </CardSmall>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState title="No active event" action={<Button small onClick={() => setPage("event")}>Add event</Button>} />
          )}

          <SectionHeader title="Safety & Expiry" right={<Button small onClick={() => setPage("safety")}>View →</Button>} />
          {carSafe.slice(0, 5).map((entry: any) => {
            const ex = expiry(entry.exp);
            return (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>{entry.name}</div>
                <span className={ex.cls} style={{ fontSize: 11, fontFamily: "var(--fm)" }}>
                  {ex.label}
                </span>
              </div>
            );
          })}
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
              {inv.map((entry: any) => {
                const total = entry.rCar + entry.mCar + entry.van + entry.pool;
                const low = total < entry.min;
                return (
                  <tr key={entry.id}>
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
