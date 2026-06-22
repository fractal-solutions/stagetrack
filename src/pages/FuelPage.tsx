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
  const [refuelType, setRefuelType] = useState<"full" | "custom">("full");
  const [customAmount, setCustomAmount] = useState("");

  if (!activeEvent) {
    return <EmptyState icon="⛽" title="No active event" />;
  }

  const stages = store.stages
    .filter((entry: any) => entry.evId === activeEvent.id && entry.km > 0)
    .sort((a: any, b: any) => a.ord - b.ord);

  const ssRate = car.ssL100 || 50;
  const liRate = car.lL100 || 22;
  const tank = car.tank || 80;

  const refuels = (activeEvent.refuels || []).sort((a: any, b: any) => new Date(a.at).getTime() - new Date(b.at).getTime());

  // Compute per-stage fuel consumption
  let cumulativeL = 0;
  let cumulativeConsumed = 0;

  // Simulate tank level: start full, consume per stage, apply refuels after all stages
  let tankLevel = tank;
  let consumedSoFar = 0;

  const sections = stages.map((stage: any) => {
    const litres = stage.type === "ss" ? (stage.km * ssRate) / 100 : (stage.km * liRate) / 100;
    cumulativeL += litres;

    const isCompleted = stage.ms != null && !stage.cancelled;
    const consumed = isCompleted ? litres : 0;
    consumedSoFar += consumed;

    return {
      ...stage,
      L: Math.round(litres * 10) / 10,
      run: Math.round(cumulativeL * 10) / 10,
      consumedL: Math.round(consumed * 10) / 10,
      consumedRun: Math.round(consumedSoFar * 10) / 10,
      isCompleted,
    };
  });

  // Apply consumed fuel to tank
  tankLevel = Math.max(0, tank - consumedSoFar);

  // Apply refuels in chronological order — each refuel brings tank up
  let totalAdded = 0;
  for (const ref of refuels) {
    if (ref.type === "full") {
      const added = tank - tankLevel;
      totalAdded += added;
      tankLevel = tank;
    } else {
      const added = Math.min(ref.amount, tank - tankLevel);
      totalAdded += added;
      tankLevel = Math.min(tank, tankLevel + ref.amount);
    }
  }

  const total = Math.round(cumulativeL * 10) / 10;
  const totalConsumed = Math.round(consumedSoFar * 10) / 10;
  const remainingFuel = Math.round(tankLevel * 10) / 10;
  const totalAvailable = Math.round((tank + totalAdded) * 10) / 10;
  const ssTotal = Math.round(sections.filter((s: any) => s.type === "ss").reduce((sum: number, s: any) => sum + s.L, 0) * 10) / 10;
  const liTotal = Math.round(sections.filter((s: any) => s.type !== "ss").reduce((sum: number, s: any) => sum + s.L, 0) * 10) / 10;
  const maxL = Math.max(...sections.map((s: any) => s.L));
  const completedStages = sections.filter((s: any) => s.isCompleted).length;
  const totalStages = sections.length;
  const progressPct = totalStages > 0 ? (completedStages / totalStages) * 100 : 0;

  // Per-stage remaining (simplified: after consumption, before refuels)
  const enrichedSections = sections.map((s) => {
    const afterConsume = Math.max(0, tank - s.consumedRun);
    return { ...s, remaining: Math.round(afterConsume * 10) / 10, isOverTank: false };
  });

  function logRefuel() {
    if (refuelType === "custom" && (!customAmount || parseFloat(customAmount) <= 0)) {
      notify("Invalid amount", "Enter a valid fuel amount", "err");
      return;
    }
    const capacity = Math.round(tankLevel * 10) / 10;
    if (refuelType === "custom") {
      const rawAmount = parseFloat(customAmount) || 0;
      const maxAdd = Math.round(Math.max(0, tank - tankLevel) * 10) / 10;
      if (maxAdd <= 0) {
        notify("Tank is full", `Tank already at ${tank}L capacity`, "err");
        return;
      }
      const amount = Math.min(rawAmount, maxAdd);
      if (rawAmount > maxAdd) {
        notify("Capped at capacity", `Added ${amount}L (tank had ${maxAdd}L free space)`, "err");
      }
      updateStore((current) => ({
        ...current,
        events: current.events.map((entry: any) =>
          entry.id === activeEvent.id
            ? { ...entry, refuels: (entry.refuels || []).concat([{ id: uid(), type: "custom", amount, at: new Date().toISOString() }]) }
            : entry
        ),
      }));
      notify("Refuel logged", `Added ${amount}L`);
    } else {
      // Fill to full
      const added = Math.round(Math.max(0, tank - tankLevel) * 10) / 10;
      updateStore((current) => ({
        ...current,
        events: current.events.map((entry: any) =>
          entry.id === activeEvent.id
            ? { ...entry, refuels: (entry.refuels || []).concat([{ id: uid(), type: "full", amount: added, at: new Date().toISOString() }]) }
            : entry
        ),
      }));
      notify("Refuel logged", added > 0 ? `Filled to ${tank}L (+${added}L)` : `Tank already at ${tank}L`);
    }
    setShowRefuel(false);
    setRefuelType("full");
    setCustomAmount("");
  }

  function removeRefuel(refuelId: string) {
    updateStore((current) => ({
      ...current,
      events: current.events.map((entry: any) =>
        entry.id === activeEvent.id
          ? { ...entry, refuels: (entry.refuels || []).filter((r: any) => r.id !== refuelId) }
          : entry
      ),
    }));
    notify("Refuel removed", undefined, "ok", true);
  }

  function printFuelPlan() {
    const win = window.open("", "_blank");
    if (!win) return;
    const rows = enrichedSections.map((s: any) => {
      const isSS = s.type === "ss";
      return `<tr${s.isCompleted ? ' style="background:#f0fdf4"' : ""}${s.cancelled ? ' style="opacity:0.4"' : ""}>
        <td style="font-weight:700;${isSS ? "color:#dc2626" : "color:#2563eb"}">${s.tc}</td>
        <td style="font-weight:600">${s.name}</td>
        <td style="text-transform:uppercase;font-size:10px;color:${isSS ? "#dc2626" : "#2563eb"}">${s.type}</td>
        <td style="text-align:right;font-family:monospace">${s.km} km</td>
        <td style="text-align:right;font-family:monospace">${s.L}L</td>
        <td style="text-align:right;font-family:monospace">${s.isCompleted ? s.consumedL + "L" : `est: ${s.run}L`}</td>
        <td style="text-align:center">${s.isCompleted ? '<span style="color:#16a34a">✓</span>' : ""}</td>
      </tr>`;
    }).join("\n");
    win.document.write(`<!DOCTYPE html><html><head><title>${activeEvent.name} — Fuel Plan</title><style>
      @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@400;500&display=swap');
      body{font-family:'DM Mono',monospace;margin:24px;color:#1a1a1a;font-size:12px}
      h1{font-family:'Bebas Neue',sans-serif;font-size:28px;letter-spacing:2px;margin:0 0 4px}
      h2{font-family:'Bebas Neue',sans-serif;font-size:18px;letter-spacing:2px;margin:24px 0 8px;border-bottom:2px solid #ddd;padding-bottom:4px}
      .summary{display:flex;gap:16px;margin:16px 0;padding:12px;background:#f8f8f8;border-radius:6px;border:1px solid #ddd}
      .summary-item{text-align:center;flex:1}
      .summary-item .label{font-size:9px;text-transform:uppercase;letter-spacing:1px;color:#888}
      .summary-item .value{font-family:'Bebas Neue',sans-serif;font-size:24px;margin-top:2px}
      table{width:100%;border-collapse:collapse;margin-bottom:16px}
      th{text-align:left;padding:6px 8px;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#888;border-bottom:2px solid #ddd;font-weight:700}
      td{padding:6px 8px;border-bottom:1px solid #eee;font-size:11px}
      .footer{margin-top:24px;padding-top:12px;border-top:1px solid #ddd;font-size:10px;color:#888}
      @media print{body{margin:12px;font-size:11px}}
    </style></head><body>
      <h1>${activeEvent.name} — FUEL PLAN</h1>
      <div style="font-size:11px;color:#666;margin-bottom:8px">${activeEvent.country} · ${activeEvent.surface} · ${activeEvent.start} – ${activeEvent.end}</div>
      <div class="summary">
        <div class="summary-item"><div class="label">SS Rate</div><div class="value" style="color:#dc2626">${ssRate} L/100</div></div>
        <div class="summary-item"><div class="label">Liaison Rate</div><div class="value" style="color:#2563eb">${liRate} L/100</div></div>
        <div class="summary-item"><div class="label">Total Fuel</div><div class="value" style="color:#d97706">${total}L</div></div>
        <div class="summary-item"><div class="label">Tank</div><div class="value">${tank}L</div></div>
        <div class="summary-item"><div class="label">Remaining</div><div class="value" style="color:${remainingFuel < 0 ? "#dc2626" : "#16a34a"}">${remainingFuel < 0 ? "EMPTY" : remainingFuel + "L"}</div></div>
        <div class="summary-item"><div class="label">Stops Needed</div><div class="value">${Math.max(0, Math.ceil(total / tank) - 1)}</div></div>
      </div>
      <h2>STAGE-BY-STAGE BREAKDOWN</h2>
      <table><thead><tr><th>TC</th><th>Name</th><th>Type</th><th>Distance</th><th>Fuel</th><th>Consumed</th><th>Done</th></tr></thead><tbody>${rows}</tbody></table>
      ${refuels.length > 0 ? `<h2>REFUEL LOG</h2><table><thead><tr><th>Type</th><th>Amount</th><th>Time</th></tr></thead><tbody>${refuels.map((r: any) => `<tr><td>${r.type === "full" ? "FULL" : "PARTIAL"}</td><td>${r.type === "full" ? `Fill to ${tank}L` : `+${r.amount}L`}</td><td>${new Date(r.at).toLocaleString()}</td></tr>`).join("")}</tbody></table>` : ""}
      <div class="footer">STAGETRACK — Rally Parts & Operations Management · Generated ${new Date().toLocaleDateString()}</div>
    </body></html>`);
    win.document.close();
    win.print();
  }

  return (
    <div>
      {/* Summary stats — compact */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 6, marginBottom: 12 }}>
        {[
          { label: "SS Rate", value: `${ssRate}`, sub: "L/100", color: "var(--red)" },
          { label: "Liaison", value: `${liRate}`, sub: "L/100", color: "var(--blue)" },
          { label: "Total", value: `${total}L`, sub: `SS:${ssTotal} · Li:${liTotal}`, color: "var(--amber)" },
          { label: "Tank", value: `${tank}L`, sub: refuels.length > 0 ? `+${Math.round(totalAdded)}L` : "capacity", color: "var(--text)" },
          { label: "Stops", value: `${Math.max(0, Math.ceil(total / tank) - 1)}`, sub: "needed", color: "var(--teal)" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 8, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>{label}</div>
            <div style={{ fontFamily: "var(--fh)", fontSize: 18, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Live Status Card — always show when there's an event */}
      <Card className="gap" style={{ borderLeft: `3px solid ${remainingFuel < 0 ? "var(--red)" : remainingFuel < 10 ? "var(--amber)" : "var(--green)"}` }}>
        <SectionHeader title="Live Fuel Status" right={<Badge tone={remainingFuel < 0 ? "red" : remainingFuel < 10 ? "amber" : "green"}>{completedStages}/{totalStages} stages</Badge>} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Available</div>
            <div style={{ fontFamily: "var(--fh)", fontSize: 22, color: "var(--text)" }}>{totalAvailable}L</div>
            <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>Tank + refuels</div>
          </div>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Consumed</div>
            <div style={{ fontFamily: "var(--fh)", fontSize: 22, color: "var(--red)" }}>{totalConsumed}L</div>
            <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>{progressPct.toFixed(0)}% of event</div>
          </div>
           <div style={{ background: "var(--bg3)", border: `1px solid ${remainingFuel < 0 ? "rgba(239,68,68,.3)" : "var(--border)"}`, borderRadius: 6, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Remaining</div>
            <div style={{ fontFamily: "var(--fh)", fontSize: 22, color: remainingFuel < 0 ? "var(--red)" : remainingFuel < 10 ? "var(--amber)" : "var(--green)" }}>
              {remainingFuel < 0 ? "EMPTY" : `${remainingFuel}L`}
            </div>
            <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>{remainingFuel < 0 ? "Refuel now!" : "In tank"}</div>
          </div>
        </div>
        <ProgressBar pct={total > 0 ? Math.min(100, (totalConsumed / total) * 100) : 0} />
        {remainingFuel < 0 && (
          <Alert tone="red" title="Tank empty!" sub={`You've used ${Math.abs(remainingFuel)}L more than available. Refuel needed.`} />
        )}
        {completedStages > 0 && remainingFuel >= 0 && remainingFuel < 10 && (
          <Alert tone="amber" title="Low fuel" sub={`${remainingFuel}L remaining — consider refueling soon.`} />
        )}
      </Card>

      {/* Stage-by-stage breakdown */}
      <Card className="gap">
        <SectionHeader
          title="Stage Breakdown"
          right={
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ fontSize: 10, color: "var(--text3)" }}>{ssRate} SS · {liRate} Liaison L/100km</div>
              <Button onClick={printFuelPlan}>Print Fuel Plan</Button>
              <Button onClick={() => setShowRefuel(true)}>⛽ Log Refuel</Button>
            </div>
          }
        />
        {enrichedSections.map((stage: any) => {
          const width = maxL > 0 ? Math.round((stage.L / maxL) * 100) : 0;
          return (
            <div
              key={stage.id}
              className="fbar-row"
              style={{
                opacity: stage.isCompleted ? 0.6 : 1,
                background: stage.isCompleted ? "var(--bg3)" : undefined,
                borderRadius: 4,
                padding: stage.isCompleted ? "6px 8px" : "2px 0",
              }}
            >
              <div className="fbar-label" style={stage.cancelled ? { opacity: 0.4, textDecoration: "line-through" } : {}}>
                <div style={{ fontSize: 11, fontWeight: stage.isCompleted ? 500 : 400 }}>
                  {stage.tc} {stage.name.length > 22 ? stage.name.slice(0, 22) + "…" : stage.name}
                </div>
                {stage.isCompleted && stage.ms != null && (
                  <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>
                    {fmtTime(stage.stageDuration)} · Event: {fmtTime(stage.ms)}
                  </div>
                )}
              </div>
              <div className="fbar-bg">
                <div
                  className={`fbar-fill ${stage.type === "ss" ? "fss" : "ftc"}`}
                  style={{ width: `${width}%` }}
                >
                  {stage.L > 3 ? `${stage.L}L` : ""}
                </div>
              </div>
              <div className="fval">{stage.L}L</div>
              <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: stage.isOverTank ? "var(--red)" : "var(--text3)", minWidth: 70, textAlign: "right" }}>
                {stage.isCompleted ? (
                  <div>
                    <div>Used: {stage.consumedL}L</div>
                    <div style={{ color: "var(--text3)" }}>Tank: {stage.remaining}L</div>
                  </div>
                ) : (
                  <div>Est: {stage.run}L</div>
                )}
              </div>
              {stage.isCompleted && <Badge tone="green">DONE</Badge>}
              {stage.isOverTank && !stage.isCompleted && <Badge tone="red">OVER</Badge>}
              {stage.cancelled && <Badge tone="gray">SKIP</Badge>}
            </div>
          );
        })}
      </Card>

      {/* Refuel Planning */}
      <Card className="gap">
        <SectionHeader title="Refuel Planning" />
        <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 12 }}>
          Tank: <strong>{tank}L</strong> · Total available: <strong style={{ color: "var(--text)" }}>{totalAvailable}L</strong> · Total needed: <strong style={{ color: total > totalAvailable ? "var(--amber)" : "var(--green)" }}>{total}L</strong>
          {total > totalAvailable && (
            <span> · Stops needed: <strong style={{ color: "var(--amber)" }}>{Math.ceil(total / tank) - 1}</strong></span>
          )}
        </div>
        {total <= totalAvailable ? (
          <div style={{ padding: 10, background: "rgba(34,197,94,.06)", border: "1px solid rgba(34,197,94,.2)", borderRadius: 6, color: "var(--green)", fontSize: 12 }}>
            ✓ Sufficient fuel for the event ({totalAvailable}L available, {total}L needed)
          </div>
        ) : (
          <Alert tone="amber" title="More fuel needed" sub={`${total}L needed but only ${totalAvailable}L available. Plan refuel stops at service parks.`} />
        )}
        {completedStages > 0 && (
          <div style={{ marginTop: 12, padding: 12, background: "var(--bg3)", borderRadius: 6, fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
            <strong>Status:</strong> {totalConsumed}L consumed, {remainingFuel}L remaining after {completedStages} stage(s).
            {remainingFuel < 0 && <span style={{ color: "var(--red)" }}> Tank is empty — refuel immediately.</span>}
            {remainingFuel >= 0 && remainingFuel < 10 && <span style={{ color: "var(--amber)" }}> Low fuel — consider refueling soon.</span>}
          </div>
        )}
      </Card>

      {/* Refuel Log — at bottom */}
      <Card>
        <SectionHeader title="Refuel Log" right={refuels.length > 0 ? <Badge tone="teal">{refuels.length} refuel{refuels.length !== 1 ? "s" : ""}</Badge> : <span style={{ fontSize: 11, color: "var(--text3)" }}>No refuels yet</span>} />
        {refuels.length > 0 ? (
          refuels.map((refuel: any) => (
            <div key={refuel.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Badge tone={refuel.type === "full" ? "green" : "blue"}>{refuel.type === "full" ? "FULL" : "PARTIAL"}</Badge>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>
                    {refuel.type === "full" ? `Filled to ${tank}L` : `+${refuel.amount}L added`}
                  </div>
                  <div style={{ fontSize: 10, color: "var(--text3)", fontFamily: "var(--fm)" }}>
                    {new Date(refuel.at).toLocaleString([], { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}
                  </div>
                </div>
              </div>
              <button className="icon-button" onClick={() => removeRefuel(refuel.id)} title="Remove refuel" style={{ color: "var(--text3)" }}>×</button>
            </div>
          ))
        ) : (
          <div style={{ padding: 16, textAlign: "center", fontSize: 12, color: "var(--text3)" }}>
            Log refuels using the button above to track fuel usage.
          </div>
        )}
      </Card>

      {/* Refuel Modal */}
      {showRefuel && (
        <Modal title="Log Refuel" onClose={() => setShowRefuel(false)} onSave={logRefuel} saveLabel="Save Refuel">
          <div className="form-row">
            <label className="form-label">Refuel type</label>
            <div className="rg">
              <div className={`rp ${refuelType === "full" ? "rp-preventive" : ""}`} onClick={() => setRefuelType("full")}>
                Fill to full ({tank}L)
              </div>
              <div className={`rp ${refuelType === "custom" ? "rp-preventive" : ""}`} onClick={() => setRefuelType("custom")}>
                Custom amount
              </div>
            </div>
          </div>
          {refuelType === "custom" && (
            <>
              <Input label={`Amount added (max ${Math.round(Math.max(0, tank - tankLevel) * 10) / 10}L)`} type="number" value={customAmount} onChange={setCustomAmount} placeholder={`0 — ${Math.round(Math.max(0, tank - tankLevel) * 10) / 10}`} />
              <div style={{ fontSize: 11, color: "var(--text3)", marginTop: -8, marginBottom: 8 }}>
                Tank: {Math.round(tankLevel * 10) / 10}L / {tank}L · Space available: {Math.round(Math.max(0, tank - tankLevel) * 10) / 10}L
              </div>
            </>
          )}
          {refuelType === "full" && (
            <div style={{ padding: 10, background: "rgba(34,197,94,.06)", border: "1px solid rgba(34,197,94,.2)", borderRadius: 6, fontSize: 12, color: "var(--green)", marginTop: 4 }}>
              {tankLevel < tank ? `Will add ${Math.round((tank - tankLevel) * 10) / 10}L to fill to ${tank}L` : `Tank is already full at ${tank}L`}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
