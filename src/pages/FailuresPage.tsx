import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SectionHeader,
  Textarea,
} from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function FailuresPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const failures = store.failures.filter((entry: any) => entry.carId === car.id);
  const parts = store.parts.filter((entry: any) => entry.carId === car.id);
  const [showAdd, setShowAdd] = useState(false);

  const activeEvent = store.events.find((e: any) => e.carId === carId && e.status === "active");
  const activeStages = activeEvent
    ? store.stages.filter((s: any) => s.evId === activeEvent.id && !s.cancelled && s.type === "ss").sort((a: any, b: any) => a.ord - b.ord)
    : [];
  const lastLogged = [...activeStages].reverse().find((s: any) => s.ms !== null && s.ms !== undefined);
  const nextStage = activeStages.find((s: any) => s.ms === null || s.ms === undefined);
  const currentStageName = lastLogged ? `${lastLogged.tc} — ${lastLogged.name}` : nextStage ? `${nextStage.tc} — ${nextStage.name}` : "";

  const defaultForm = { part: "", mode: "wear", stage: currentStageName, eq: car.totalEq ?? 0, notes: "" };
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    setForm({ part: "", mode: "wear", stage: currentStageName, eq: car.totalEq ?? 0, notes: "" });
  }, [carId]);

  function add() {
    updateStore((current) => ({
      ...current,
      failures: current.failures.concat([
        { ...form, id: uid(), carId: car.id, int: form.mode === "wear" ? parseFloat(String(form.eq)) : null, date: new Date().toISOString().slice(0, 10) },
      ]),
    }));
    setShowAdd(false);
    notify("Failure logged", form.part);
  }

  const wearMap: Record<string, number[]> = {};
  failures
    .filter((entry: any) => entry.mode === "wear" && entry.int)
    .forEach((entry: any) => {
      if (!wearMap[entry.part]) wearMap[entry.part] = [];
      wearMap[entry.part].push(entry.int);
    });

  const modeTone: Record<string, "amber" | "red" | "blue"> = { wear: "amber", impact: "red", preventive: "blue" };

  return (
    <div>
      <SectionHeader gap title={`${failures.length} failure records`} right={<Button icon="plus" red onClick={() => { setForm({ part: "", mode: "wear", stage: currentStageName, eq: car.totalEq ?? 0, notes: "" }); setShowAdd(true); }}>Log Failure</Button>} />
      <Card className="gap">
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Part</th>
                <th>Mode</th>
                <th>Stage</th>
                <th>Eq.km</th>
                <th>Interval</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {failures.map((entry: any) => (
                <tr key={entry.id}>
                  <td data-label="Date" className="tm" style={{ fontSize: 11 }}>{entry.date}</td>
                  <td data-label="Part" className="tb">{entry.part}</td>
                  <td data-label="Mode"><Badge tone={modeTone[entry.mode] || "gray"}>{entry.mode.toUpperCase()}</Badge></td>
                  <td data-label="Stage" style={{ fontSize: 12 }}>{entry.stage || "—"}</td>
                  <td data-label="Eq.km" className="tm">{entry.eq ? `${entry.eq} Eq.km` : "—"}</td>
                  <td data-label="Interval" className="tm" style={{ color: entry.mode === "wear" ? "var(--amber)" : "var(--text3)" }}>{entry.int ? `${entry.int} Eq.km` : entry.mode === "impact" ? "N/A (impact)" : "—"}</td>
                  <td data-label="Notes" style={{ fontSize: 11, maxWidth: 200, color: "var(--text2)" }}>{entry.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {Object.keys(wearMap).length > 0 ? (
        <Card>
          <SectionHeader title="Interval Learning — Wear Failures" right={<Badge tone="teal">AI-derived safe intervals</Badge>} />
          <div className="tbl-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Records</th>
                  <th>Shortest</th>
                  <th>Average</th>
                  <th>Safe Interval (×0.8)</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(wearMap).map(([part, values]) => {
                  const minimum = Math.min(...values);
                  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
                  const safe = Math.round(minimum * 0.8);
                  return (
                    <tr key={part}>
                      <td data-label="Part" className="tb">{part}</td>
                      <td data-label="Records" className="tm">{values.length}</td>
                      <td data-label="Shortest" className="tm">{minimum} Eq.km</td>
                      <td data-label="Average" className="tm">{average} Eq.km</td>
                      <td data-label="Safe interval" className="tm" style={{ color: "var(--green)", fontWeight: 600 }}>{safe} Eq.km</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
      {showAdd ? (
        <Modal title="Log Failure / Removal" onClose={() => setShowAdd(false)} onSave={add} saveLabel="Log Failure">
          <Input label="Part name" value={form.part} onChange={(value) => setForm((prev) => ({ ...prev, part: value }))} list="part-list-f" />
          <datalist id="part-list-f">
            {parts.map((entry: any) => (
              <option key={entry.id} value={entry.name} />
            ))}
          </datalist>
          <div className="form-row">
            <label className="form-label">Failure mode</label>
            <div className="rg">
              {(["wear", "impact", "preventive"] as const).map((mode) => (
                <div key={mode} className={`rp ${form.mode === mode ? `rp-${mode}` : ""}`} onClick={() => setForm((prev) => ({ ...prev, mode }))}>
                  {mode === "wear" ? "Wear / Fatigue" : mode === "impact" ? "Impact / Damage" : "Preventive"}
                </div>
              ))}
            </div>
          </div>
          <div className="fg2">
            <Input label="Stage / location" value={form.stage} onChange={(value) => setForm((prev) => ({ ...prev, stage: value }))} />
            <Input label="Eq.km at failure" type="number" value={String(form.eq)} onChange={(value) => setForm((prev) => ({ ...prev, eq: parseFloat(value) || 0 }))} />
          </div>
          <Textarea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: value }))} />
          {form.mode === "impact" ? (
            <div style={{ background: "rgba(211,47,47,.07)", border: "1px solid rgba(211,47,47,.25)", borderRadius: 4, padding: "8px 12px", fontSize: 12, color: "var(--red)", marginTop: 4 }}>
              Impact failures are excluded from interval learning calculations.
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}
