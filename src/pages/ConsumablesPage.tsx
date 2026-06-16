import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SectionHeader,
  Select,
} from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function ConsumablesPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const consumables = store.consumables.filter((entry: any) => entry.carId === car.id);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", cat: "Engine Oil", pn: "", sup: "", spec: "", grade: "", intEq: 2000, lastEq: 0, stockL: 0, minL: 0 } as any);

  function save() {
    if (editId) {
      updateStore((current) => ({
        ...current,
        consumables: current.consumables.map((entry: any) => (entry.id === editId ? { ...entry, ...form } : entry)),
      }));
      notify("Updated", form.name);
    } else {
      updateStore((current) => ({ ...current, consumables: current.consumables.concat([{ ...form, id: uid(), carId: car.id }]) }));
      notify("Consumable added", form.name);
    }
    setShowAdd(false);
    setEditId(null);
  }

  function markServiced(entry: any) {
    // Check inventory stock
    const invItem = store.inventory.find((inv: any) => inv.pn && entry.pn && inv.pn === entry.pn);
    const stock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0;

    updateStore((current) => {
      const updatedConsumables = current.consumables.map((item: any) =>
        item.id === entry.id ? { ...item, lastEq: car.totalEq } : item
      );
      // Deduct from inventory if stock available
      let updatedInventory = current.inventory;
      if (stock > 0 && invItem) {
        updatedInventory = current.inventory.map((inv: any) => {
          if (inv.id !== invItem.id) return inv;
          if (inv.rCar > 0) return { ...inv, rCar: inv.rCar - 1 };
          if (inv.mCar > 0) return { ...inv, mCar: inv.mCar - 1 };
          if (inv.van > 0) return { ...inv, van: inv.van - 1 };
          return { ...inv, pool: inv.pool - 1 };
        });
      }
      return { ...current, consumables: updatedConsumables, inventory: updatedInventory };
    });
    notify("Service recorded", stock > 0 ? `${entry.name} — 1 unit deducted from stock` : `${entry.name} — no stock to deduct`);
  }

  const catOpts = ["Engine Oil", "Gearbox Oil", "Diff Oil", "Brake Fluid", "Clutch Fluid", "Coolant", "Power Steering", "Air Filter", "Grease", "Other"];

  return (
    <div>
      <SectionHeader gap title="Consumables & Oils" right={<Button icon="plus" red onClick={() => { setForm({ name: "", cat: "Engine Oil", pn: "", sup: "", spec: "", grade: "", intEq: 2000, lastEq: 0, stockL: 0, minL: 0 }); setShowAdd(true); setEditId(null); }}>Add</Button>} />
      <Card>
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Consumable</th>
                <th>Part No.</th>
                <th>Supplier</th>
                <th>Spec</th>
                <th>Interval</th>
                <th>Used</th>
                <th>Due in</th>
                <th>Stock</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {consumables.map((entry: any) => {
                const used = entry.intEq ? car.totalEq - entry.lastEq : 0;
                const dueIn = entry.intEq ? Math.max(0, entry.intEq - used) : null;
                const pct = entry.intEq ? Math.min(100, Math.round((used / entry.intEq) * 100)) : 0;
                const tone = dueIn !== null ? (dueIn < 100 ? "crit" : dueIn < 300 ? "warn" : "ok") : "ok";
                const stockLow = entry.stockL < entry.minL;
                return (
                  <tr key={entry.id}>
                    <td data-label="Consumable">
                      <div className="tb">{entry.name}</div>
                      <div style={{ fontSize: 10, color: "var(--text3)" }}>{entry.cat}</div>
                    </td>
                    <td data-label="Part No." className="tm" style={{ fontSize: 11 }}>{entry.pn || "—"}</td>
                    <td data-label="Supplier" style={{ fontSize: 12 }}>{entry.sup || "—"}</td>
                    <td data-label="Spec">
                      {entry.spec ? (
                        <div>
                          <div style={{ fontSize: 11 }}>{entry.spec}</div>
                          <div style={{ fontSize: 10, color: "var(--text3)" }}>{entry.grade}</div>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label="Interval" className="tm">{entry.perEv ? "Per event" : entry.intEq ? `${entry.intEq} Eq.km` : "—"}</td>
                    <td data-label="Used" className="tm">{entry.perEv ? "—" : `${used} Eq.km`}</td>
                    <td data-label="Due in" className="tm" style={{ color: tone === "crit" ? "var(--red)" : tone === "warn" ? "var(--amber)" : "var(--text2)" }}>{dueIn !== null ? `${dueIn} Eq.km` : "—"}</td>
                    <td data-label="Stock">
                      {entry.stockL}L <span style={{ color: "var(--text3)", fontSize: 10 }}>/ {entry.minL}L</span>
                      {stockLow ? <Badge tone="red">LOW</Badge> : null}
                      {entry.pn && (() => {
                        const invItem = store.inventory.find((inv: any) => inv.pn && inv.pn === entry.pn);
                        const invStock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0;
                        return invStock > 0 ? (
                          <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Inv: {invStock} units</div>
                        ) : entry.pn ? (
                          <div style={{ fontSize: 10, color: "var(--red)", marginTop: 2 }}>No inv. stock</div>
                        ) : null;
                      })()}
                    </td>
                    <td data-label="Status"><Badge tone={tone === "crit" ? "red" : tone === "warn" ? "amber" : "green"}>{tone === "crit" ? "OVERDUE" : tone === "warn" ? "DUE SOON" : "OK"}</Badge></td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button small onClick={() => markServiced(entry)}>✓ Service</Button>
                        <Button small icon="edit" onClick={() => { setForm({ ...entry }); setEditId(entry.id); setShowAdd(false); }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {showAdd || editId ? (
        <Modal title={editId ? "Edit Consumable" : "Add Consumable"} large onClose={() => { setShowAdd(false); setEditId(null); }} onSave={save}>
          <div className="fg2">
            <Input label="Name" value={form.name} onChange={(value) => setForm((prev: any) => ({ ...prev, name: value }))} />
            <Select label="Category" value={form.cat} onChange={(value) => setForm((prev: any) => ({ ...prev, cat: value }))} options={catOpts} />
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev: any) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev: any) => ({ ...prev, sup: value }))} />
            <Input label="Product spec (e.g. Castrol Edge 5W-40)" value={form.spec} onChange={(value) => setForm((prev: any) => ({ ...prev, spec: value }))} />
            <Input label="Grade / standard" value={form.grade} onChange={(value) => setForm((prev: any) => ({ ...prev, grade: value }))} />
            <Input label="Interval (Eq.km)" type="number" value={String(form.intEq || "")} onChange={(value) => setForm((prev: any) => ({ ...prev, intEq: parseInt(value) || null }))} />
            <Input label="Last serviced (Eq.km)" type="number" value={String(form.lastEq || 0)} onChange={(value) => setForm((prev: any) => ({ ...prev, lastEq: parseInt(value) || 0 }))} />
            <Input label="Stock (litres)" type="number" value={String(form.stockL || 0)} onChange={(value) => setForm((prev: any) => ({ ...prev, stockL: parseFloat(value) || 0 }))} />
            <Input label="Min. stock (litres)" type="number" value={String(form.minL || 0)} onChange={(value) => setForm((prev: any) => ({ ...prev, minL: parseFloat(value) || 0 }))} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
