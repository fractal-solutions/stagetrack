import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SectionHeader,
  Textarea,
  Select,
} from "../components/ui";
import { expiry, uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function EquipmentPage({ store, updateStore, notify }: PageProps) {
  const equip = store.equipment || [];
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", cat: "", pn: "", sup: "", serial: "", loc: "Service Van", insp: "", cert: "", notes: "" });
  const locations = ["Service Van", "Rally Car", "Management Car", "Workshop"];

  function add() {
    updateStore((current) => ({ ...current, equipment: (current.equipment || []).concat([{ ...form, id: uid(), tId: "t1" }]) }));
    setShowAdd(false);
    notify("Equipment added", form.name);
  }

  function remove(id: string) {
    updateStore((current) => ({ ...current, equipment: (current.equipment || []).filter((entry: any) => entry.id !== id) }));
    notify("Removed", undefined, "ok", true);
  }

  const sorted = equip.slice().sort((a: any, b: any) => {
    if (!a.insp) return 1;
    if (!b.insp) return -1;
    return new Date(a.insp).getTime() - new Date(b.insp).getTime();
  });

  return (
    <div>
      <SectionHeader gap title="Service Equipment & Workshop Tools" right={<Button icon="plus" red onClick={() => setShowAdd(true)}>Add Equipment</Button>} />
      <Card>
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Cat.</th>
                <th>Part No.</th>
                <th>Supplier</th>
                <th>Serial</th>
                <th>Location</th>
                <th>Next Inspection</th>
                <th>Cal. Cert</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((entry: any) => {
                const ex = entry.insp ? expiry(entry.insp) : { cls: "ex-ok", label: "Not set" };
                return (
                  <tr key={entry.id}>
                    <td data-label="Equipment" className="tb">{entry.name}</td>
                    <td data-label="Cat." className="tm" style={{ fontSize: 11 }}>{entry.cat || "—"}</td>
                    <td data-label="Part No." className="tm" style={{ fontSize: 11 }}>{entry.pn || "—"}</td>
                    <td data-label="Supplier" style={{ fontSize: 12 }}>{entry.sup || "—"}</td>
                    <td data-label="Serial" className="tm" style={{ fontSize: 11 }}>{entry.serial || "—"}</td>
                    <td data-label="Location"><Badge tone="gray">{entry.loc || "—"}</Badge></td>
                    <td data-label="Next Inspection"><span className={ex.cls} style={{ fontSize: 11, fontFamily: "var(--fm)" }}>{entry.insp ? ex.label : "—"}</span></td>
                    <td data-label="Cal. Cert" style={{ fontSize: 11, color: "var(--text2)" }}>{entry.cert || "—"}</td>
                    <td data-label="Actions"><Button small style={{ color: "var(--red)" }} onClick={() => remove(entry.id)}>Remove</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {showAdd ? (
        <Modal title="Add Service Equipment" large onClose={() => setShowAdd(false)} onSave={add}>
          <div className="fg2">
            <Input label="Equipment name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
            <Input label="Catalogue ID (e.g. SE-07)" value={form.cat} onChange={(value) => setForm((prev) => ({ ...prev, cat: value }))} />
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev) => ({ ...prev, sup: value }))} />
            <Input label="Serial number" value={form.serial} onChange={(value) => setForm((prev) => ({ ...prev, serial: value }))} />
            <Select label="Location" value={form.loc} onChange={(value) => setForm((prev) => ({ ...prev, loc: value }))} options={locations} />
            <Input label="Next inspection date" type="date" value={form.insp} onChange={(value) => setForm((prev) => ({ ...prev, insp: value }))} />
            <Input label="Calibration cert ref" value={form.cert} onChange={(value) => setForm((prev) => ({ ...prev, cert: value }))} />
          </div>
          <Textarea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: value }))} />
        </Modal>
      ) : null}
    </div>
  );
}
