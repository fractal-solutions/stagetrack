import { useState } from "react";
import { Input, Modal, Select, Textarea } from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function FailureModal({
  carId,
  data,
  onClose,
  store,
  updateStore,
  notify,
}: {
  carId: string;
  data?: any;
  onClose: () => void;
  store: PageProps["store"];
  updateStore: PageProps["updateStore"];
  notify: PageProps["notify"];
}) {
  const car = store.cars.find((c: any) => c.id === carId) ?? store.cars[0];
  const activeEvent = store.events.find((e: any) => e.carId === carId && e.status === "active");
  const activeStages = activeEvent
    ? store.stages
        .filter((s: any) => s.evId === activeEvent.id && !s.cancelled)
        .sort((a: any, b: any) => a.ord - b.ord)
    : [];
  // Current stage = last logged stage or next un-logged SS
  const lastLoggedStage = [...activeStages].reverse().find((s: any) => s.ms !== null && s.ms !== undefined);
  const nextStage = activeStages.find((s: any) => s.type === "ss" && (s.ms === null || s.ms === undefined));
  const currentStageName = lastLoggedStage?.tc
    ? `${lastLoggedStage.tc} — ${lastLoggedStage.name}`
    : nextStage?.tc
    ? `${nextStage.tc} — ${nextStage.name}`
    : "";

  const stageOptions = activeStages
    .filter((s: any) => s.type === "ss")
    .map((s: any) => `${s.tc} — ${s.name}`);

  const [form, setForm] = useState({
    part: data?.part || "",
    mode: "wear",
    stage: currentStageName,
    eq: car.totalEq ?? 0,
    notes: "",
  });

  function save() {
    updateStore((current) => ({
      ...current,
      failures: current.failures.concat([
        {
          ...form,
          id: uid(),
          carId,
          int: form.mode === "wear" ? parseFloat(String(form.eq)) : null,
          date: new Date().toISOString().slice(0, 10),
        },
      ]),
    }));
    onClose();
    notify("Failure logged", form.part);
  }

  return (
    <Modal title="Log Failure" onClose={onClose} onSave={save} saveLabel="Log Failure">
      <Input label="Part name" value={form.part} onChange={(value) => setForm((prev) => ({ ...prev, part: value }))} />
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
        {stageOptions.length > 0 ? (
          <Select
            label="Stage / location"
            value={form.stage}
            onChange={(value) => setForm((prev) => ({ ...prev, stage: value }))}
            options={["(custom)", ...stageOptions]}
          />
        ) : (
          <Input label="Stage / location" value={form.stage} onChange={(value) => setForm((prev) => ({ ...prev, stage: value }))} />
        )}
        <Input
          label="Eq.km at failure"
          type="number"
          value={String(form.eq)}
          onChange={(value) => setForm((prev) => ({ ...prev, eq: parseFloat(value) || 0 }))}
        />
      </div>
      {car.totalEq != null && (
        <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 8 }}>
          Current car Eq.km: <strong style={{ color: "var(--amber)" }}>{car.totalEq}</strong>
        </div>
      )}
      <Textarea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: value }))} />
    </Modal>
  );
}
