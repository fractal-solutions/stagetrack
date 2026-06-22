import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SectionHeader,
  Select,
  StatCard,
  Textarea,
} from "../components/ui";
import { expiry, uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function SafetyPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const items = store.safety.filter((entry: any) => entry.carId === car.id).slice().sort((a: any, b: any) => new Date(a.exp).getTime() - new Date(b.exp).getTime());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", cat: "Harness", serial: "", homo: "", mfg: "", exp: "", notes: "" });
  const now = new Date();

  function add() {
    updateStore((current) => ({ ...current, safety: current.safety.concat([{ ...form, id: uid(), carId: car.id }]) }));
    setShowAdd(false);
    notify("Safety item added", form.name);
  }

  function remove(id: string) {
    updateStore((current) => ({ ...current, safety: current.safety.filter((entry: any) => entry.id !== id) }));
    notify("Removed", undefined, "ok", true);
  }

  const cats = ["Harness", "Helmet", "Suit", "Gloves", "Boots", "HANS", "Cage", "Fire System", "Extinguisher", "Fuel Cell", "Licence", "Vehicle Cert", "Other"];

  return (
    <div>
      <SectionHeader gap title="Safety Items & Homologation Expiry" right={<Button icon="plus" red onClick={() => setShowAdd(true)}>Add Item</Button>} />
      <div className="g4 gap">
        {[
          ["Expired", items.filter((entry: any) => new Date(entry.exp) < now).length, "var(--red)"],
          ["Due < 30 days", items.filter((entry: any) => { const days = (new Date(entry.exp).getTime() - now.getTime()) / 86400000; return days >= 0 && days < 30; }).length, "var(--amber)"],
          ["Due 30-90 days", items.filter((entry: any) => { const days = (new Date(entry.exp).getTime() - now.getTime()) / 86400000; return days >= 30 && days < 90; }).length, "var(--amber)"],
          ["OK", items.filter((entry: any) => (new Date(entry.exp).getTime() - now.getTime()) / 86400000 >= 90).length, "var(--green)"],
        ].map(([label, value, color]) => (
          <StatCard key={String(label)} label={String(label)} value={value as number} color={String(color)} size={24} />
        ))}
      </div>
      <Card>
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Serial</th>
                <th>Homologation No.</th>
                <th>Mfg Date</th>
                <th>Expiry</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((entry: any) => {
                const ex = expiry(entry.exp);
                return (
                  <tr key={entry.id}>
                    <td data-label="Item" className="tb">{entry.name}</td>
                    <td data-label="Category"><Badge tone="gray">{entry.cat}</Badge></td>
                    <td data-label="Serial" className="tm" style={{ fontSize: 11 }}>{entry.serial || "—"}</td>
                    <td data-label="Homologation" style={{ fontSize: 11, color: "var(--text2)" }}>{entry.homo || "—"}</td>
                    <td data-label="Mfg date" className="tm" style={{ fontSize: 11 }}>{entry.mfg || "—"}</td>
                    <td data-label="Expiry" className="tm" style={{ fontSize: 11 }}>{entry.exp}</td>
                    <td data-label="Status"><span className={ex.cls} style={{ fontSize: 11, fontWeight: 600 }}>{ex.label}</span></td>
                    <td data-label="Actions"><Button small style={{ color: "var(--red)" }} onClick={() => remove(entry.id)}>Remove</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {showAdd ? (
        <Modal title="Add Safety Item" onClose={() => setShowAdd(false)} onSave={add}>
          <div className="fg2">
            <Input label="Item name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
            <Select label="Category" value={form.cat} onChange={(value) => setForm((prev) => ({ ...prev, cat: value }))} options={cats} />
            <Input label="Serial number" value={form.serial} onChange={(value) => setForm((prev) => ({ ...prev, serial: value }))} />
            <Input label="FIA homologation no." value={form.homo} onChange={(value) => setForm((prev) => ({ ...prev, homo: value }))} />
            <Input label="Manufacture date" type="date" value={form.mfg} onChange={(value) => setForm((prev) => ({ ...prev, mfg: value }))} />
            <Input label="Expiry date" type="date" value={form.exp} onChange={(value) => setForm((prev) => ({ ...prev, exp: value }))} />
          </div>
          <Textarea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: value }))} />
        </Modal>
      ) : null}
    </div>
  );
}
