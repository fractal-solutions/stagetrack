import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  LifeCell,
  Modal,
  SectionHeader,
  Select,
} from "../components/ui";
import { lifeOf, uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

export function PartsPage({ store, carId, setPage, setModal, updateStore, notify, highlightPartId, setHighlightPart, setRestockPart }: PageProps) {
  const car = store.cars.find((c: any) => c.id === carId) || store.cars[0];
  const parts = store.parts.filter((p: any) => p.carId === car.id);
  const failures = store.failures.filter((f: any) => f.carId === car.id);
  const [sys, setSys] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState({
    name: "",
    sys: "Suspension",
    pn: "",
    sup: "",
    int: 1000,
    used: 0,
  });

  const setField = (key: string) => (value: any) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const sysList = ["All"].concat(Array.from(new Set(parts.map((p: any) => p.sys) as string[])));
  const filtered = sys === "All" ? parts : parts.filter((p: any) => p.sys === sys);

  // Handle highlight from car diagram
  useEffect(() => {
    if (!highlightPartId) return;
    // Find the matching part — by name or by system
    const match = parts.find((p: any) =>
      p.name.toLowerCase() === highlightPartId.toLowerCase() ||
      p.sys.toLowerCase() === highlightPartId.toLowerCase()
    );
    if (match) {
      // Auto-select the correct system tab
      setSys(match.sys);
      setHighlightId(match.id);
      // Scroll to the part after a tick
      requestAnimationFrame(() => {
        const el = document.getElementById(`part-${match.id}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      // Clear highlight after 3s
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightId(null);
        setHighlightPart?.(null);
      }, 3000);
    } else {
      // If it's a system name, just filter to that system
      const sysMatch = sysList.find(s => s.toLowerCase() === highlightPartId.toLowerCase());
      if (sysMatch) setSys(sysMatch);
      setHighlightPart?.(null);
    }
    return () => { if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current); };
  }, [highlightPartId]);

  function getSuggested(name: string) {
    const wf = failures.filter(
      (f: any) =>
        f.mode === "wear" &&
        f.int &&
        f.part.toLowerCase().indexOf(name.split(" ")[0].toLowerCase()) >= 0
    );
    if (!wf.length) return null;
    return Math.round(Math.min(...wf.map((f: any) => f.int)) * 0.8);
  }

  function addPart() {
    updateStore((s) => ({
      ...s,
      parts: s.parts.concat([{ ...form, id: uid(), carId: car.id }]),
    }));
    setShowAdd(false);
    notify("Part added", form.name);
  }

  function replacePart(id: string) {
    const part = parts.find((p: any) => p.id === id);
    if (!part) return;

    // Check inventory
    const invItem = store.inventory.find((inv: any) => inv.pn && part.pn && inv.pn === part.pn);
    const stock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0;
    if (stock <= 0) {
      notify("No stock available", `${part.name} (PN: ${part.pn || "—"}) is not in inventory`, "err");
      return;
    }

    const isEngine = part.sys === "Engine";
    const isGearbox = part.sys === "Gearbox";

    updateStore((s) => {
      const updatedParts = s.parts.map((p: any) => (p.id === id ? { ...p, used: 0 } : p));
      const updatedCars = s.cars.map((c: any) => {
        if (c.id !== car.id) return c;
        return { ...c, engEq: isEngine ? 0 : c.engEq, gbEq: isGearbox ? 0 : c.gbEq };
      });
      const updatedInventory = s.inventory.map((inv: any) => {
        if (inv.pn && part.pn && inv.pn === part.pn && inv.rCar + inv.mCar + inv.van + inv.pool > 0) {
          const deductAmount = 1;
          if (inv.rCar >= deductAmount) return { ...inv, rCar: inv.rCar - deductAmount };
          if (inv.mCar >= deductAmount) return { ...inv, mCar: inv.mCar - deductAmount };
          if (inv.van >= deductAmount) return { ...inv, van: inv.van - deductAmount };
          return { ...inv, pool: inv.pool - deductAmount };
        }
        return inv;
      });
      // Log the replacement
      const log = s.replacements || [];
      const updatedLog = [...log, {
        id: uid(),
        partId: part.id,
        partName: part.name,
        partPn: part.pn || "",
        sys: part.sys,
        carId: car.id,
        carName: `${car.make} ${car.model} #${car.number}`,
        usedAtReplacement: part.used,
        interval: part.int,
        date: new Date().toISOString(),
        stockAfter: stock - 1,
      }];
      return { ...s, parts: updatedParts, cars: updatedCars, inventory: updatedInventory, replacements: updatedLog };
    });
    notify("Part replaced", `${part.name} — stock deducted, wear reset`, "ok", true);
  }

  return (
    <div>
      <div className="parts-header">
        <div className="tabs parts-tabs">
          {sysList.map((s) => (
            <div
              key={s}
              className={`tab parts-tab${sys === s ? " active" : ""}`}
              onClick={() => setSys(s)}
            >
              {s}
            </div>
          ))}
        </div>
        <Button icon="plus" red onClick={() => {
          setForm({ name: "", sys: "Suspension", pn: "", sup: "", int: 1000, used: 0 });
          setShowAdd(true);
        }}>
          Add Part
        </Button>
      </div>

      {/* Desktop view: Table layout */}
      <div className="parts-desktop-table">
        <Card>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Part No.</th>
                  <th>Supplier</th>
                  <th>Stock</th>
                  <th>Used</th>
                  <th>Interval</th>
                  <th>Remaining</th>
                  <th>Life</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p: any) => {
                  const l = lifeOf(p.used, p.int);
                  const rem = p.int - p.used;
                  const sug = getSuggested(p.name);
                  const isHighlighted = highlightId === p.id;
                  const invItem = store.inventory.find((inv: any) => inv.pn && p.pn && inv.pn === p.pn);
                  const stock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0;
                  return (
                    <tr key={p.id} id={`part-${p.id}`} style={isHighlighted ? { background: "rgba(34,197,94,.1)", transition: "background 0.3s", boxShadow: "inset 0 0 0 2px rgba(34,197,94,.3)" } : {}}>
                      <td>
                        <div className="tb">{p.name}</div>
                        <div style={{ fontSize: 10, color: "var(--text3)" }}>{p.sys}</div>
                      </td>
                      <td className="tm" style={{ fontSize: 11 }}>{p.pn || "—"}</td>
                      <td style={{ fontSize: 12 }}>{p.sup || "—"}</td>
                      <td>
                        {p.pn ? (
                          stock > 0 ? (
                            <Badge tone="green">{stock} in stock</Badge>
                          ) : (
                            <Badge tone="red">No stock</Badge>
                          )
                        ) : (
                          <span style={{ fontSize: 10, color: "var(--text3)" }}>—</span>
                        )}
                      </td>
                      <td className="tm">{p.used}</td>
                      <td>
                        <span className="tm">{p.int}</span>
                        {sug && sug !== p.int && (
                          <div style={{ fontSize: 10, color: "var(--teal)", marginTop: 2 }}>
                            Suggested: {sug}
                          </div>
                        )}
                      </td>
                      <td className="tm" style={{ color: rem < 100 ? "var(--red)" : rem < 300 ? "var(--amber)" : "var(--text2)" }}>
                        {rem}
                      </td>
                      <td style={{ minWidth: 110 }}>
                        <LifeCell used={p.used} interval={p.int} />
                      </td>
                      <td>
                        <Badge tone={l.level === "crit" ? "red" : l.level === "warn" ? "amber" : "green"}>
                          {l.label}
                        </Badge>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 4 }}>
                          {stock > 0 ? (
                            <Button small onClick={() => replacePart(p.id)}>Replace</Button>
                          ) : (
                            <Button small onClick={() => { setRestockPart?.({ name: p.name, pn: p.pn || "", sup: p.sup || "" }); setPage("inventory"); }} style={{ color: "var(--amber)", border: "1px solid rgba(245,158,11,.3)", background: "none" }}>Restock</Button>
                          )}
                          <Button
                            small
                            className="btn-text"
                            style={{ color: "var(--red)", background: "none", border: "none" }}
                            onClick={() => setModal({ type: "failure", data: { part: p.name, carId: car.id } })}
                          >
                            Fail
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Mobile view: Card layout */}
      <div className="parts-mobile-list">
        {filtered.map((p: any) => {
          const l = lifeOf(p.used, p.int);
          const rem = p.int - p.used;
          const sug = getSuggested(p.name);
          const isHighlighted = highlightId === p.id;
          return (
            <div key={p.id} id={`part-${p.id}`} className="part-card" style={isHighlighted ? { background: "rgba(34,197,94,.08)", border: "1px solid rgba(34,197,94,.3)", transition: "all 0.3s" } : {}}>
              <div className="part-card-header">
                <div>
                  <div className="part-card-name">{p.name}</div>
                  <div className="part-card-sys">{p.sys}</div>
                </div>
                <Badge tone={l.level === "crit" ? "red" : l.level === "warn" ? "amber" : "green"}>
                  {l.label}
                </Badge>
              </div>

              {(p.pn || p.sup) && (
                <div className="part-card-meta">
                  {p.pn && (
                    <div>
                      <span className="meta-label">Part No: </span>
                      <span className="meta-val">{p.pn}</span>
                    </div>
                  )}
                  {p.sup && (
                    <div>
                      <span className="meta-label">Supplier: </span>
                      <span className="meta-val">{p.sup}</span>
                    </div>
                  )}
                  {p.pn && (
                    <div>
                      <span className="meta-label">Stock: </span>
                      <span className="meta-val" style={{ color: (() => { const invItem = store.inventory.find((inv: any) => inv.pn && p.pn && inv.pn === p.pn); const stock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0; return stock > 0 ? "var(--green)" : "var(--red)"; })() }}>
                        {(() => { const invItem = store.inventory.find((inv: any) => inv.pn && p.pn && inv.pn === p.pn); return invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0; })()} units
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="part-card-life">
                <div className="life-stats">
                  <div>
                    <span className="meta-label">Used: </span>
                    <span className="meta-val">{p.used} Eq.km</span>
                  </div>
                  <div>
                    <span className="meta-label">Interval: </span>
                    <span className="meta-val">{p.int} Eq.km</span>
                  </div>
                </div>
                <div className="life-progress-wrapper">
                  <LifeCell used={p.used} interval={p.int} />
                </div>
                <div className="remaining-text" style={{ color: rem < 100 ? "var(--red)" : rem < 300 ? "var(--amber)" : "var(--text2)" }}>
                  {rem} Eq.km remaining
                </div>
                {sug && sug !== p.int && (
                  <div className="suggested-text">
                    💡 Suggested safe interval: <strong>{sug} Eq.km</strong> (from failure history)
                  </div>
                )}
              </div>

              <div className="part-card-actions">
                {(() => { const invItem = store.inventory.find((inv: any) => inv.pn && p.pn && inv.pn === p.pn); const stock = invItem ? invItem.rCar + invItem.mCar + invItem.van + invItem.pool : 0; return stock > 0 ? (
                  <Button small onClick={() => replacePart(p.id)}>Replace</Button>
                ) : (
                  <Button small onClick={() => { setRestockPart?.({ name: p.name, pn: p.pn || "", sup: p.sup || "" }); setPage("inventory"); }} style={{ color: "var(--amber)", border: "1px solid rgba(245,158,11,.3)", background: "none" }}>Restock</Button>
                ); })()}
                <Button
                  small
                  style={{ color: "var(--red)", border: "1px solid var(--border)", background: "none" }}
                  onClick={() => setModal({ type: "failure", data: { part: p.name, carId: car.id } })}
                >
                  Log Failure
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <Modal title="Add Part" onClose={() => setShowAdd(false)} onSave={addPart}>
          <div className="fg2">
            <Input label="Part name" value={form.name} onChange={setField("name")} />
            <Select
              label="System"
              value={form.sys}
              onChange={setField("sys")}
              options={["Suspension", "Drivetrain", "Brakes", "Engine", "Gearbox", "Cooling", "Fuel", "Electrical", "Tyres", "Body/Safety", "Custom"]}
            />
            <Input label="Part number" value={form.pn} onChange={setField("pn")} />
            <Input label="Supplier" value={form.sup} onChange={setField("sup")} />
            <Input label="Interval (Eq.km)" type="number" value={form.int} onChange={(v) => setField("int")(parseInt(v) || 1000)} />
            <Input label="Current Eq.km used" type="number" value={form.used} onChange={(v) => setField("used")(parseInt(v) || 0)} />
          </div>
        </Modal>
      )}

      {/* Replacement Log */}
      {((store as any).replacements || []).length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <SectionHeader title="Replacement Log" right={<Badge tone="teal">{((store as any).replacements || []).length} replacement{((store as any).replacements || []).length !== 1 ? "s" : ""}</Badge>} />
          <div className="tbl-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Part</th>
                  <th>System</th>
                  <th>Car</th>
                  <th>Used at Replacement</th>
                  <th>Interval</th>
                  <th>Stock After</th>
                </tr>
              </thead>
              <tbody>
                {[...(store as any).replacements || []].reverse().map((r: any) => (
                  <tr key={r.id}>
                    <td data-label="Date" className="tm" style={{ fontSize: 11 }}>{new Date(r.date).toLocaleDateString()}</td>
                    <td data-label="Part" className="tb">{r.partName}</td>
                    <td data-label="System"><Badge tone="gray">{r.sys}</Badge></td>
                    <td data-label="Car" style={{ fontSize: 11 }}>{r.carName}</td>
                    <td data-label="Used" className="tm">{r.usedAtReplacement} Eq.km</td>
                    <td data-label="Interval" className="tm">{r.interval} Eq.km</td>
                    <td data-label="Stock">
                      <Badge tone={r.stockAfter > 0 ? "green" : "red"}>{r.stockAfter}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
