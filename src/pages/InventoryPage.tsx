import { useEffect, useState } from "react";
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

export function InventoryPage({ store, updateStore, notify, highlightPartId, setHighlightPart, restockPart, setRestockPart }: PageProps) {
  const inv = store.inventory;
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [stockTakeMode, setStockTakeMode] = useState(false);
  const [form, setForm] = useState({ name: "", pn: "", sup: "", rCar: 0, mCar: 0, van: 0, pool: 0, min: 1 });
  const [highlightId, setHighlightId] = useState<string | null>(null);

  // Handle highlight from parts restock
  useEffect(() => {
    if (!highlightPartId) return;
    setSearch(highlightPartId);
    const match = inv.find((e: any) =>
      e.name.toLowerCase().includes(highlightPartId.toLowerCase()) ||
      (e.pn && e.pn.toLowerCase().includes(highlightPartId.toLowerCase()))
    );
    if (match) {
      setHighlightId(match.id);
      requestAnimationFrame(() => {
        const el = document.getElementById(`inv-${match.id}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      setTimeout(() => { setHighlightId(null); setHighlightPart?.(null); }, 3000);
    } else {
      setHighlightPart?.(null);
    }
  }, [highlightPartId]);

  // Handle restock part — search match or open add modal pre-filled
  useEffect(() => {
    if (!restockPart) return;
    const match = inv.find((e: any) =>
      (restockPart.pn && e.pn && e.pn.toLowerCase() === restockPart.pn.toLowerCase()) ||
      e.name.toLowerCase() === restockPart.name.toLowerCase()
    );
    if (match) {
      // Found in inventory — search and highlight
      setSearch(restockPart.pn || restockPart.name);
      setHighlightId(match.id);
      requestAnimationFrame(() => {
        const el = document.getElementById(`inv-${match.id}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      setTimeout(() => { setHighlightId(null); setRestockPart?.(null); }, 3000);
      notify("Found in inventory", `${match.name} — highlighted below`);
    } else {
      // Not found — open add modal pre-filled
      setForm({
        name: restockPart.name,
        pn: restockPart.pn,
        sup: restockPart.sup,
        rCar: 0, mCar: 0, van: 0, pool: 0, min: 1,
      });
      setShowAdd(true);
      notify("Not in inventory", `Adding "${restockPart.name}" to inventory`);
    }
    setRestockPart?.(null);
  }, [restockPart]);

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

  function setStock(id: string, key: string, value: number) {
    updateStore((current) => ({
      ...current,
      inventory: current.inventory.map((entry: any) => {
        if (entry.id !== id) return entry;
        return { ...entry, [key]: Math.max(0, value) };
      }),
    }));
  }

  function deleteItem(id: string) {
    updateStore((current) => ({
      ...current,
      inventory: current.inventory.filter((entry: any) => entry.id !== id),
    }));
    notify("Item removed", undefined, "ok", true);
  }

  const locations = [
    { key: "rCar", label: "Rally Car" },
    { key: "mCar", label: "Mgmt Car" },
    { key: "van", label: "Service Van" },
    { key: "pool", label: "Pool" },
  ];

  const filtered = inv.filter((entry: any) => {
    if (filter === "low" && (entry.rCar + entry.mCar + entry.van + entry.pool) >= entry.min) return false;
    if (search) {
      const q = search.toLowerCase();
      return entry.name.toLowerCase().includes(q) || (entry.pn && entry.pn.toLowerCase().includes(q)) || (entry.sup && entry.sup.toLowerCase().includes(q));
    }
    return true;
  });

  const totalItems = inv.length;
  const lowItems = inv.filter((e: any) => e.rCar + e.mCar + e.van + e.pool < e.min).length;
  const totalStock = inv.reduce((sum: number, e: any) => sum + e.rCar + e.mCar + e.van + e.pool, 0);

  return (
    <div>
      {/* Summary */}
      <div className="g3 gap">
        <Card style={{ textAlign: "center", padding: 14 }}>
          <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>Items</div>
          <div style={{ fontFamily: "var(--fh)", fontSize: 24, color: "var(--text)" }}>{totalItems}</div>
        </Card>
        <Card style={{ textAlign: "center", padding: 14 }}>
          <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>Low Stock</div>
          <div style={{ fontFamily: "var(--fh)", fontSize: 24, color: lowItems > 0 ? "var(--red)" : "var(--green)" }}>{lowItems}</div>
        </Card>
        <Card style={{ textAlign: "center", padding: 14 }}>
          <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>Total Units</div>
          <div style={{ fontFamily: "var(--fh)", fontSize: 24, color: "var(--text)" }}>{totalStock}</div>
        </Card>
      </div>

      <div className="inventory-toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="sh-title">Inventory</span>
          <input
            className="fi"
            placeholder="Search parts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 180, height: 32, fontSize: 12, padding: "0 8px" }}
          />
          <div className="tabs" style={{ margin: 0 }}>
            <div className={`tab ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>All</div>
            <div className={`tab ${filter === "low" ? "active" : ""}`} onClick={() => setFilter("low")}>Low Stock ({lowItems})</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button onClick={() => setStockTakeMode(!stockTakeMode)} style={stockTakeMode ? { background: "var(--amber)", color: "#fff", borderColor: "var(--amber)" } : {}}>
            {stockTakeMode ? "Exit Stock Take" : "Stock Take"}
          </Button>
          <Button icon="plus" red onClick={() => setShowAdd(true)}>Add Item</Button>
        </div>
      </div>

      {stockTakeMode && (
        <Card className="gap" style={{ borderLeft: "3px solid var(--amber)", background: "rgba(245,158,11,.03)" }}>
          <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
            <strong style={{ color: "var(--amber)" }}>Stock Take Mode</strong> — Enter actual counted quantities for each location. Changes are saved immediately.
          </div>
        </Card>
      )}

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
              {filtered.map((entry: any) => {
                const total = entry.rCar + entry.mCar + entry.van + entry.pool;
                const low = total < entry.min;
                return (
                   <tr key={entry.id} id={`inv-${entry.id}`} style={highlightId === entry.id ? { background: "rgba(34,197,94,.1)", boxShadow: "inset 0 0 0 2px rgba(34,197,94,.3)" } : low ? { background: "rgba(239,68,68,.03)" } : {}}>
                    <td data-label="Part" className="tb">{entry.name}</td>
                    <td data-label="Part No." className="tm" style={{ fontSize: 11 }}>{entry.pn || "—"}</td>
                    <td data-label="Supplier" style={{ fontSize: 12 }}>{entry.sup || "—"}</td>
                    {locations.map((location) => (
                      <td key={location.key} data-label={location.label} style={{ textAlign: "center" }}>
                        {stockTakeMode ? (
                          <input
                            type="number"
                            className="fi"
                            value={entry[location.key] || 0}
                            onChange={(e) => setStock(entry.id, location.key, parseInt(e.target.value) || 0)}
                            style={{ width: 50, height: 28, fontSize: 12, textAlign: "center", padding: "0 4px" }}
                          />
                        ) : (
                          <div className="inventory-stepper">
                            <button onClick={() => adj(entry.id, location.key, -1)}>−</button>
                            <span>{entry[location.key] || 0}</span>
                            <button onClick={() => adj(entry.id, location.key, 1)}>+</button>
                          </div>
                        )}
                      </td>
                    ))}
                    <td data-label="Total" className="tm tb" style={{ textAlign: "center", color: low ? "var(--red)" : "var(--text)" }}>{total}</td>
                    <td data-label="Min" className="tm" style={{ textAlign: "center", color: "var(--text3)" }}>{entry.min}</td>
                    <td data-label="Status">
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <Badge tone={low ? "red" : "green"}>{low ? "ORDER" : "OK"}</Badge>
                        <button
                          className="icon-button"
                          style={{ color: "var(--text3)", width: 18, height: 18, fontSize: 10 }}
                          title="Remove"
                          onClick={() => { if (confirm(`Remove "${entry.name}" from inventory?`)) deleteItem(entry.id); }}
                        >×</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div style={{ padding: 24, textAlign: "center", fontSize: 12, color: "var(--text3)" }}>
            {search ? `No items matching "${search}"` : "No inventory items"}
          </div>
        )}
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
