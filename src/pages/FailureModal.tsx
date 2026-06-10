import { useState } from "react";
import { Input, Modal, Textarea } from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function FailureModal({ carId, data, onClose, updateStore, notify }: { carId: string; data?: any; onClose: () => void; updateStore: PageProps["updateStore"]; notify: PageProps["notify"] }) {
  const [form, setForm] = useState({ part: data?.part || "", mode: "wear", stage: "", eq: 0, notes: "" });

  function save() {
    updateStore((current) => ({
      ...current,
      failures: current.failures.concat([
        { ...form, id: uid(), carId, int: form.mode === "wear" ? parseFloat(String(form.eq)) : null, date: new Date().toISOString().slice(0, 10) },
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
        <Input label="Stage / location" value={form.stage} onChange={(value) => setForm((prev) => ({ ...prev, stage: value }))} />
        <Input label="Eq.km at failure" type="number" value={String(form.eq)} onChange={(value) => setForm((prev) => ({ ...prev, eq: parseFloat(value) || 0 }))} />
      </div>
      <Textarea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: value }))} />
    </Modal>
  );
}
