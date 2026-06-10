import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
} from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function InventoryPage({ store, updateStore, notify }: PageProps) {
  const inv = store.inventory;
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ name: "", pn: "", sup: "", rCar: 0, mCar: 0, van: 0, pool: 0, min: 1 });

  function add() {
    updateStore((current) => ({ ...current, inventory: current.inventory.concat([{ ...form, id: uid(), tId: "t1" }]) }));
    setShowAdd(false);
    notify("Inventory item added", form.name);
  }

  function adj(id: string, key: string, delta: number) {
    updateStore((current) => ({
      ...current,
      inventory: current.inventory.map((entry: any) => {
        if (entry.id !== id) return entry;
        return { ...entry, [key]: Math.max(0, (entry[key] || 0) + delta) };
      }),
    }));
  }

  const shown = filter === "low" ? inv.filter((entry: any) => entry.rCar + entry.mCar + entry.van + entry.pool < entry.min) : inv;
  const locations = [
    { key: "rCar", label: "Rally Car" },
    { key: "mCar", label: "Mgmt Car" },
    { key: "van", label: "Service Van" },
    { key: "pool", label: "Pool" },
  ];

  return (
    <div>
      <div className="inventory-toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="sh-title">Inventory</span>
          <div className="tabs" style={{ margin: 0 }}>
            <div className={`tab ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>All</div>
            <div className={`tab ${filter === "low" ? "active" : ""}`} onClick={() => setFilter("low")}>Low Stock</div>
          </div>
        </div>
        <Button icon="plus" red onClick={() => setShowAdd(true)}>Add Item</Button>
      </div>
      <Card>
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Part</th>
                <th>Part No.</th>
                <th>Supplier</th>
                {locations.map((location) => (
                  <th key={location.key} style={{ textAlign: "center" }}>{location.label}</th>
                ))}
                <th style={{ textAlign: "center" }}>Total</th>
                <th style={{ textAlign: "center" }}>Min</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((entry: any) => {
                const total = entry.rCar + entry.mCar + entry.van + entry.pool;
                const low = total < entry.min;
                return (
                  <tr key={entry.id}>
                    <td data-label="Part" className="tb">{entry.name}</td>
                    <td data-label="Part No." className="tm" style={{ fontSize: 11 }}>{entry.pn || "—"}</td>
                    <td data-label="Supplier" style={{ fontSize: 12 }}>{entry.sup || "—"}</td>
                    {locations.map((location) => (
                      <td key={location.key} data-label={location.label} style={{ textAlign: "center" }}>
                        <div className="inventory-stepper">
                          <button onClick={() => adj(entry.id, location.key, -1)}>−</button>
                          <span>{entry[location.key] || 0}</span>
                          <button onClick={() => adj(entry.id, location.key, 1)}>+</button>
                        </div>
                      </td>
                    ))}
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
      {showAdd ? (
        <Modal title="Add Inventory Item" onClose={() => setShowAdd(false)} onSave={add}>
          <Input label="Part name" value={form.name} onChange={(value) => setForm((prev: any) => ({ ...prev, name: value }))} />
          <div className="fg2">
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev: any) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev: any) => ({ ...prev, sup: value }))} />
            <Input label="Rally Car qty" type="number" value={String(form.rCar)} onChange={(value) => setForm((prev: any) => ({ ...prev, rCar: parseInt(value) || 0 }))} />
            <Input label="Mgmt Car qty" type="number" value={String(form.mCar)} onChange={(value) => setForm((prev: any) => ({ ...prev, mCar: parseInt(value) || 0 }))} />
            <Input label="Service Van qty" type="number" value={String(form.van)} onChange={(value) => setForm((prev: any) => ({ ...prev, van: parseInt(value) || 0 }))} />
            <Input label="Shared Pool qty" type="number" value={String(form.pool)} onChange={(value) => setForm((prev: any) => ({ ...prev, pool: parseInt(value) || 0 }))} />
            <Input label="Min. total stock" type="number" value={String(form.min)} onChange={(value) => setForm((prev: any) => ({ ...prev, min: parseInt(value) || 1 }))} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
