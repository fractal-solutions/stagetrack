import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatCard,
  Alert,
  Modal,
  Input,
} from "../components/ui";
import { fmtTime, uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function FuelPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const events = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = events.find((entry: any) => entry.status === "active") || events[0];
  const [showRefuel, setShowRefuel] = useState(false);
  const [refuelType, setRefuelType] = useState<"full" | "custom" | any>("full");
  const [customAmount, setCustomAmount] = useState("");

  if (!activeEvent) {
    return <EmptyState icon="⛽" title="No active event" />;
  }

  const stages = store.stages.filter((entry: any) => entry.evId === activeEvent.id && !entry.cancelled && entry.km > 0).sort((a: any, b: any) => a.ord - b.ord);
  const ssRate = car.ssL100 || 50;
  const liRate = car.lL100 || 22;
  const tank = car.tank || 80;

  // Get refuel history for this event (chronological order)
  const refuels = (activeEvent.refuels || []).sort((a: any, b: any) => new Date(a.at).getTime() - new Date(b.at).getTime());

  let run = 0;
  let consumedRun = 0;
  let cumulativeConsumed = 0;

  const sections = stages.map((stage: any) => {
    const litres = stage.type === "ss" ? (stage.km * ssRate) / 100 : (stage.km * liRate) / 100;
    run += litres;
    const consumed = stage.ms ? litres : 0;
    cumulativeConsumed += consumed;
    consumedRun += consumed;
    return {
      ...stage,
      L: Math.round(litres * 10) / 10,
      run: Math.round(run * 10) / 10,
      consumedL: Math.round(consumed * 10) / 10,
      consumedRun: Math.round(cumulativeConsumed * 10) / 10,
    };
  });

  const total = Math.round(run * 10) / 10;
  const totalConsumed = Math.round(consumedRun * 10) / 10;

  // Compute fuel level: start full, apply all refuels chronologically, subtract consumed
  let fuelLevel = tank;
  for (const ref of refuels) {
    fuelLevel = ref.type === "full" ? tank : Math.min(tank, fuelLevel + ref.amount);
  }
  const remainingFuel = Math.round((fuelLevel - totalConsumed) * 10) / 10;

  function logRefuel() {
    if (refuelType === "custom" && (!customAmount || parseFloat(customAmount) <= 0)) {
      notify("Invalid amount", "Enter a valid fuel amount", "err");
      return;
    }
    const amount = refuelType === "full" ? tank : parseFloat(customAmount) || 0;
    updateStore((current) => ({
      ...current,
      events: current.events.map((entry: any) =>
        entry.id === activeEvent.id
          ? {
              ...entry,
              refuels: (entry.refuels || []).concat([
                { id: uid(), type: refuelType, amount, at: new Date().toISOString() },
              ]),
            }
          : entry
      ),
    }));
    setShowRefuel(false);
    setRefuelType("full");
    setCustomAmount("");
    notify("Refuel logged", `${refuelType === "full" ? "Filled to full" : `Added ${customAmount}L`}`);
  }
  const ssTotal = Math.round(sections.filter((stage: any) => stage.type === "ss").reduce((sum: number, stage: any) => sum + stage.L, 0) * 10) / 10;
  const liTotal = Math.round(sections.filter((stage: any) => stage.type !== "ss").reduce((sum: number, stage: any) => sum + stage.L, 0) * 10) / 10;
  const maxL = Math.max(...sections.map((stage: any) => stage.L));
  const completedStages = sections.filter((stage: any) => stage.ms).length;
  const totalStages = sections.length;
  const progressPct = totalStages > 0 ? (completedStages / totalStages) * 100 : 0;

  return (
    <div>
      <div className="g5 gap">
        <StatCard label="SS Rate" value={`${ssRate} L/100`} color="var(--red)" size={20} />
        <StatCard label="Liaison Rate" value={`${liRate} L/100`} color="var(--blue)" size={20} />
        <StatCard label="Total Fuel" value={`${total}L`} color="var(--amber)" size={20} sub={`SS: ${ssTotal}L  Liaison: ${liTotal}L`} />
        <StatCard label="Tank Size" value={`${tank}L`} color="var(--text)" size={20} />
        <StatCard label="Refuel Stops" value={Math.max(0, Math.ceil(total / tank) - 1)} color="var(--teal)" size={20} />
      </div>

      {completedStages > 0 && (
        <Card className="gap">
          <SectionHeader title={`Event Progress — ${completedStages}/${totalStages} stages`} />
          {refuels.length > 0 && (
            <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12, marginBottom: 16 }}>
              <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 8 }}>REFUEL HISTORY</div>
              {refuels.map((refuel: any) => (
                <div key={refuel.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ color: "var(--text2)" }}>
                    {new Date(refuel.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — {refuel.type === "full" ? "Filled to full" : `+${refuel.amount}L`}
                  </div>
                  <Badge tone="teal">{refuel.type === "full" ? "FULL" : "PARTIAL"}</Badge>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
              <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 4 }}>CONSUMED</div>
              <div style={{ fontFamily: "var(--fh)", fontSize: 20, fontWeight: 600, color: "var(--red)" }}>
                {totalConsumed}L
              </div>
              <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>
                {progressPct.toFixed(0)}% of event
              </div>
            </div>
            <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
              <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 4 }}>REMAINING</div>
              <div
                style={{
                  fontFamily: "var(--fh)",
                  fontSize: 20,
                  fontWeight: 600,
                  color: remainingFuel < 0 ? "var(--red)" : remainingFuel < 10 ? "var(--amber)" : "var(--green)",
                }}
              >
                {remainingFuel < 0 ? "—" : remainingFuel}L
              </div>
              <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>
                {remainingFuel < 0 ? "Refuel needed" : "Available"}
              </div>
            </div>
            <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
              <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 4 }}>PROJECTED</div>
              <div style={{ fontFamily: "var(--fh)", fontSize: 20, fontWeight: 600, color: "var(--text2)" }}>
                {total}L
              </div>
              <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>Total event</div>
            </div>
          </div>
          <ProgressBar pct={Math.min(100, (consumedRun / total) * 100)} />
        </Card>
      )}

      <Card className="gap">
        <SectionHeader title={`Fuel per section — ${activeEvent.name}`} right={<div style={{ fontSize: 11, color: "var(--text3)" }}>{car.ssL100} L/100 SS · {car.lL100} L/100 liaison</div>} />
        <div style={{ marginBottom: 12 }}>
          <Button onClick={() => setShowRefuel(true)} style={{ width: "100%" }}>⛽ Log Refuel</Button>
        </div>
        {sections.map((stage: any) => {
          const width = Math.round((stage.L / maxL) * 100);
          const over = stage.run > tank;
          const isCompleted = stage.ms !== null && stage.ms !== undefined;
          return (
            <div key={stage.id} className="fbar-row" style={isCompleted ? { opacity: 0.6, background: "var(--bg3)", borderRadius: 4, padding: 4 } : {}}>
              <div className="fbar-label">
                <div style={{ fontSize: 11, fontWeight: isCompleted ? 500 : 400 }}>
                  {stage.tc} {stage.name.slice(0, 20)}
                </div>
                {isCompleted && (
                  <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>
                    {fmtTime(stage.stageDuration)} · Event: {fmtTime(stage.ms)}
                  </div>
                )}
              </div>
              <div className="fbar-bg">
                <div className={`fbar-fill ${stage.type === "ss" ? "fss" : "ftc"}`} style={{ width: `${width}%` }}>{stage.L > 3 ? `${stage.L}L` : ""}</div>
              </div>
              <div className="fval">{stage.L}L</div>
              <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: over ? "var(--red)" : "var(--text3)", minWidth: 65 }}>
                {isCompleted ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                    <div>Used: {stage.consumedL}L</div>
                    <div style={{ color: "var(--text3)" }}>Run: {stage.consumedRun}L</div>
                  </div>
                ) : (
                  <div>Est: {stage.run}L</div>
                )}
              </div>
              {over ? <Badge tone="red">OVER TANK</Badge> : null}
              {isCompleted && <Badge tone="green">DONE</Badge>}
            </div>
          );
        })}
      </Card>
      <Card>
        <SectionHeader title="Refuel planning" />
        <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 12 }}>
          Tank: {tank}L · Refuel stops needed: <strong style={{ color: "var(--amber)" }}>{Math.max(0, Math.ceil(total / tank) - 1)}</strong>
        </div>
        {total <= tank ? (
          <div style={{ color: "var(--green)", fontSize: 13 }}>✓ Full event fits within tank — no refuel required</div>
        ) : (
          <Alert tone="amber" title="Refuel required during event" sub={`Total fuel needed: ${total}L exceeds tank capacity of ${tank}L. Plan refuel stops at service parks.`} />
        )}
        {completedStages > 0 && remainingFuel >= 0 && (
          <div style={{ marginTop: 12, padding: 12, background: "var(--bg3)", borderRadius: 6, fontSize: 12, color: "var(--text2)" }}>
            <strong style={{ color: "var(--green)" }}>Current status:</strong> {totalConsumed}L used, {remainingFuel}L remaining in tank after {completedStages} stage(s).
          </div>
        )}
      </Card>

      {showRefuel && (
        <Modal title="Log Refuel" onClose={() => setShowRefuel(false)} onSave={logRefuel} saveLabel="Save Refuel">
          <div className="form-row">
            <label className="form-label">Refuel type</label>
            <div className="rg">
              <div className={`rp ${refuelType === "full" ? "rp-preventive" : ""}`} onClick={() => setRefuelType("full")}>Fill to full ({tank}L)</div>
              <div className={`rp ${refuelType === "custom" ? "rp-preventive" : ""}`} onClick={() => setRefuelType("custom")}>Custom amount</div>
            </div>
          </div>
          {refuelType === "custom" && (
            <Input label="Amount added (litres)" type="number" value={customAmount} onChange={setCustomAmount} />
          )}
        </Modal>
      )}
    </div>
  );
}
