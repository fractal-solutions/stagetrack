import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardSmall,
  EmptyState,
  Input,
  LifeCell,
  Modal,
  ProgressBar,
  SectionHeader,
  Select,
  StatCard,
  Textarea,
} from "./components/ui";
import { expiry, fmtTime, lifeOf, uid } from "./lib/stagetrack";

export type PageProps = {
  store: any;
  carId: string;
  setCarId: (value: string) => void;
  setPage: (value: string) => void;
  setModal: (value: any) => void;
  updateStore: (updater: (store: any) => any) => void;
  notify: (title: string, sub?: string, type?: "ok" | "err") => void;
};

export function DashboardPage({ store, carId, setPage }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const carParts = store.parts.filter((part: any) => part.carId === car.id);
  const carCons = store.consumables.filter((entry: any) => entry.carId === car.id);
  const carSafe = store.safety.filter((entry: any) => entry.carId === car.id);
  const inv = store.inventory;
  const carEvents = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = carEvents.find((entry: any) => entry.status === "active");

  const critical = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "crit");
  const warnings = carParts.filter((part: any) => lifeOf(part.used, part.int).level === "warn");
  const expiredItems = carSafe.filter((entry: any) => expiry(entry.exp).cls === "ex-expired");
  const lowInventory = inv.filter((entry: any) => entry.rCar + entry.mCar + entry.van + entry.pool < entry.min);

  const topParts = [...carParts]
    .sort((a: any, b: any) => b.used / b.int - a.used / a.int)
    .slice(0, 8);

  return (
    <div>
      {critical.length > 0 ? (
        <Alert
          tone="red"
          title={`${critical.length} part(s) need immediate replacement`}
          sub={critical.map((part: any) => part.name).join(" · ")}
        />
      ) : null}
      {expiredItems.length > 0 ? (
        <Alert
          tone="red"
          title={`${expiredItems.length} safety item(s) expired`}
          sub={expiredItems.map((entry: any) => entry.name).join(" · ")}
        />
      ) : null}
      {lowInventory.length > 0 ? (
        <Alert
          tone="amber"
          title={`Low stock: ${lowInventory.length} item(s) below minimum`}
          sub={lowInventory.map((entry: any) => entry.name).join(" · ")}
        />
      ) : null}

      <div className="g5 gap" style={{ marginTop: 12 }}>
        <StatCard label="Total Eq. km" value={`${car.totalEq.toLocaleString()} km`} color="var(--blue)" sub="All events" />
        <StatCard label="Engine Hours" value={`${car.engHr} hrs`} color="var(--amber)" sub="Since rebuild" />
        <StatCard label="Gearbox Eq.km" value={car.gbEq.toLocaleString()} color="var(--purple)" sub="Since service" />
        <StatCard
          label="Parts Critical"
          value={critical.length}
          color={critical.length > 0 ? "var(--red)" : "var(--green)"}
          sub={`${warnings.length} warning`}
        />
        <StatCard
          label="Safety Expired"
          value={expiredItems.length}
          color={expiredItems.length > 0 ? "var(--red)" : "var(--green)"}
          sub="Check now"
        />
      </div>

      <div className="g2 gap">
        <Card>
          <SectionHeader title="Parts Health" right={<Button small onClick={() => setPage("parts")}>All →</Button>} />
          {topParts.map((part: any) => {
            const life = lifeOf(part.used, part.int);
            return (
              <div
                key={part.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "7px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div className={`wd ${life.dot}`} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{part.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--fm)" }}>
                    {part.used} / {part.int} Eq.km
                  </div>
                  <ProgressBar pct={life.pct} />
                </div>
                <Badge tone={life.level === "crit" ? "red" : life.level === "warn" ? "amber" : "green"}>{life.label}</Badge>
              </div>
            );
          })}
        </Card>

        <Card>
          <SectionHeader title={activeEvent ? activeEvent.name : "No Active Event"} right={<Button small onClick={() => setPage("event")}>Event →</Button>} />
          {activeEvent ? (
            <div>
              <div className="g3" style={{ marginBottom: 12 }}>
                <CardSmall>
                  <div className="stat-label">SS Distance</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--red)" }}>{activeEvent.ssKm} km</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Liaison</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--blue)" }}>{activeEvent.liKm} km</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Eq. Wear</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--amber)" }}>{activeEvent.eqKm}</div>
                </CardSmall>
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }}>
                {activeEvent.country} · {activeEvent.surface} · {activeEvent.start}
              </div>
              <SectionHeader title="Consumables" />
              <div className="g2">
                {carCons.slice(0, 4).map((entry: any) => {
                  const used = entry.intEq ? car.totalEq - entry.lastEq : 0;
                  const dueIn = entry.intEq ? Math.max(0, entry.intEq - used) : null;
                  return (
                    <CardSmall key={entry.id}>
                      <div style={{ fontSize: 11, fontWeight: 500, color: "var(--text)", marginBottom: 3 }}>{entry.name}</div>
                      {entry.perEv ? (
                        <Badge tone="blue">Per event</Badge>
                      ) : (
                        <div>
                          <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: "var(--text3)" }}>
                            {dueIn !== null ? `Due in ${dueIn} Eq.km` : "—"}
                          </div>
                          <ProgressBar pct={entry.intEq ? Math.min(100, Math.round((used / entry.intEq) * 100)) : 0} />
                        </div>
                      )}
                    </CardSmall>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState title="No active event" action={<Button small onClick={() => setPage("event")}>Add event</Button>} />
          )}

          <SectionHeader title="Safety & Expiry" right={<Button small onClick={() => setPage("safety")}>View →</Button>} />
          {carSafe.slice(0, 5).map((entry: any) => {
            const ex = expiry(entry.exp);
            return (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>{entry.name}</div>
                <span className={ex.cls} style={{ fontSize: 11, fontFamily: "var(--fm)" }}>
                  {ex.label}
                </span>
              </div>
            );
          })}
        </Card>
      </div>

      <Card>
        <SectionHeader title="Inventory Summary" right={<Button small onClick={() => setPage("inventory")}>Manage →</Button>} />
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Part</th>
                <th>Rally Car</th>
                <th>Mgmt Car</th>
                <th>Service Van</th>
                <th>Pool</th>
                <th>Total</th>
                <th>Min</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {inv.map((entry: any) => {
                const total = entry.rCar + entry.mCar + entry.van + entry.pool;
                const low = total < entry.min;
                return (
                  <tr key={entry.id}>
                    <td data-label="Part" className="tb">{entry.name}</td>
                    <td data-label="Rally Car" className="tm" style={{ textAlign: "center" }}>{entry.rCar}</td>
                    <td data-label="Mgmt Car" className="tm" style={{ textAlign: "center" }}>{entry.mCar}</td>
                    <td data-label="Service Van" className="tm" style={{ textAlign: "center" }}>{entry.van}</td>
                    <td data-label="Pool" className="tm" style={{ textAlign: "center", color: "var(--purple)" }}>{entry.pool}</td>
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
    </div>
  );
}

export function CarsPage({ store, carId, setCarId, notify, updateStore }: PageProps) {
  const [showWizard, setShowWizard] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const TOTAL_STEPS = 4;

  const blankForm = {
    make: "",
    model: "",
    year: 2024,
    chassis: "",
    fiaGroup: "",
    number: "",
    cls: "GR N5",
    engine: "",
    disp: "",
    induction: "",
    power: "",
    powerKw: "",
    torque: "",
    fuelType: "Petrol",
    idleLph: "",
    gbox: "",
    gboxSpeeds: "5",
    tcType: "",
    diffType: "",
    tank: 80,
    lL100: 22,
    ssL100: 50,
    grav: 70,
    tarm: 20,
    snow: 0,
    mixed: 0,
    suspFront: "MacPherson strut",
    suspRear: "Multi-link",
    shockMake: "",
    springRates: "",
    tyreSize: "225/45R17",
    tyreCompoundGravel: "",
    tyreCompoundAsphalt: "",
    rimSize: "17x8",
    weightMin: "",
    weightActual: "",
    buildDate: "",
    rebuildDate: "",
    buildHistory: "",
    teamNotes: "",
    notes: "",
  };
  const [form, setForm] = useState<any>(blankForm);
  const setField = (key: string) => (value: string) => setForm((prev: any) => ({ ...prev, [key]: value }));

  function startAdd() {
    setForm(blankForm);
    setEditId(null);
    setStep(1);
    setShowWizard(true);
  }

  function startEdit(car: any) {
    setForm({ ...blankForm, ...car });
    setEditId(car.id);
    setStep(1);
    setShowWizard(true);
  }

  function save() {
    if (editId) {
      updateStore((current) => ({
        ...current,
        cars: current.cars.map((car: any) => (car.id === editId ? { ...car, ...form } : car)),
      }));
      notify("Car updated", `${form.make} ${form.model}`);
    } else {
      const newCar = { ...form, id: uid(), teamId: "t1", engEq: 0, gbEq: 0, engHr: 0, totalEq: 0 };
      updateStore((current) => ({ ...current, cars: current.cars.concat([newCar]) }));
      notify("Car added", `${form.make} ${form.model}`);
      setCarId(newCar.id);
    }
    setShowWizard(false);
    setEditId(null);
  }

  const stepLabels = ["Identity", "Drivetrain", "Fuel & Tyres", "Build Profile"];

  function renderStep() {
    if (step === 1) {
      return (
        <div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16, lineHeight: 1.6 }}>
            Start with the basics - make, model, class and car number. These are used for identification and for community benchmark matching.
          </div>
          <div className="fg2">
            <Input label="Make  (e.g. Ford, Subaru, Mitsubishi)" value={form.make} onChange={setField("make")} placeholder="Ford" />
            <Input label="Model  (e.g. Escort Mk2, WRX STI)" value={form.model} onChange={setField("model")} placeholder="Escort Mk2" />
          </div>
          <div className="fg3">
            <Input label="Build / model year" type="number" value={String(form.year)} onChange={(value) => setForm((prev: any) => ({ ...prev, year: parseInt(value) || 2024 }))} placeholder="1980" />
            <Input label="Car number" value={form.number} onChange={setField("number")} placeholder="11" />
            <Select
              label="Championship class"
              value={form.cls}
              onChange={setField("cls")}
              options={[
                "GR N5",
                "GR N4",
                "GR N3",
                "GR N2",
                "GR N1",
                "GR Rally2",
                "GR Rally3",
                "GR Rally4",
                "Group A",
                "Group B",
                "Group N",
                "Historic Group 4",
                "Historic Group 2",
                "Historic Group 1",
                "Production 4WD",
                "Production 2WD",
                "Custom / Other",
              ]}
            />
          </div>
        </div>
      );
    }

    if (step === 2) {
      return (
        <div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16, lineHeight: 1.6 }}>
            Engine and gearbox details help contextualise wear intervals and oil change schedules. Fill what you know - nothing is mandatory here.
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
            Engine
          </div>
          <div className="fg3">
            <Input label="Engine code" value={form.engine} onChange={setField("engine")} placeholder="BDG" />
            <Input label="Displacement" value={form.disp} onChange={setField("disp")} placeholder="1.8L Pinto OHC" />
            <Select label="Fuel type" value={form.fuelType} onChange={setField("fuelType")} options={["Petrol", "Diesel", "E85", "E100", "Petrol / E85"]} />
          </div>
          <div className="fg2">
            <Input label="Power output  (e.g. 240 bhp)" value={form.power} onChange={setField("power")} placeholder="240 bhp" />
            <Input label="Torque  (e.g. 320 Nm)" value={form.torque} onChange={setField("torque")} placeholder="320 Nm" />
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "16px 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
            Gearbox & Transmission
          </div>
          <div className="fg3">
            <Input label="Gearbox type  (e.g. H-pattern, Sequential)" value={form.gbox} onChange={setField("gbox")} placeholder="Hewland 5-spd Dog Engagement" />
            <Input label="Number of speeds" type="number" value={String(form.gboxSpeeds)} onChange={setField("gboxSpeeds")} placeholder="5" />
            <Input label="Transfer case type  (4WD only)" value={form.tcType} onChange={setField("tcType")} placeholder="e.g. Active / Mechanical centre diff" />
          </div>
          <Input label="Differential type  (e.g. ZF LSD, Torsen, Mechanical)" value={form.diffType} onChange={setField("diffType")} placeholder="ZF limited-slip diff" />
        </div>
      );
    }

    if (step === 3) {
      const liaisonKmPerL = form.lL100 ? Math.round((100 / form.lL100) * 10) / 10 : "—";
      const ssKmPerL = form.ssL100 ? Math.round((100 / form.ssL100) * 10) / 10 : "—";
      return (
        <div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16, lineHeight: 1.6 }}>
            Fuel consumption figures feed directly into the fuel planner for every event on this car. Enter from experience - you can update these any time as you gather more data.
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
            Fuel System
          </div>
          <div className="fg3">
            <Input label="Tank capacity  (litres)" type="number" value={String(form.tank)} onChange={(value) => setForm((prev: any) => ({ ...prev, tank: parseFloat(value) || 80 }))} placeholder="100" />
            <Input label="Liaison consumption  (L/100 km)" type="number" value={String(form.lL100)} onChange={(value) => setForm((prev: any) => ({ ...prev, lL100: parseFloat(value) || 22 }))} placeholder="22" />
            <Input label="Competitive SS consumption  (L/100 km)" type="number" value={String(form.ssL100)} onChange={(value) => setForm((prev: any) => ({ ...prev, ssL100: parseFloat(value) || 50 }))} placeholder="50" />
          </div>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 4, padding: "10px 14px", fontSize: 12, color: "var(--text2)", marginBottom: 16, lineHeight: 1.6 }}>
            📏 Equivalent: Liaison = <strong>{liaisonKmPerL}</strong> km/L · SS = <strong>{ssKmPerL}</strong> km/L
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
            Suspension
          </div>
          <div className="fg2">
            <Input label="Front suspension type" value={form.suspFront} onChange={setField("suspFront")} placeholder="MacPherson strut" />
            <Input label="Rear suspension type" value={form.suspRear} onChange={setField("suspRear")} placeholder="Multi-link" />
          </div>
          <div className="fg2">
            <Input label="Shock absorber make / model" value={form.shockMake} onChange={setField("shockMake")} placeholder="Bilstein / Reiger / Ohlins" />
            <Input label="Spring rates F/R  (e.g. 600/450 Nm/m)" value={form.springRates} onChange={setField("springRates")} placeholder="600/450 Nm/m" />
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "16px 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
            Tyres & Weight
          </div>
          <div className="fg2">
            <Input label="Default tyre size" value={form.tyreSize} onChange={setField("tyreSize")} placeholder="225/45R17" />
            <Input label="Rim size" value={form.rimSize} onChange={setField("rimSize")} placeholder="17x8" />
          </div>
          <div className="fg2">
            <Input label="Min. homologated weight  (kg)" type="number" value={String(form.weightMin || "")} onChange={setField("weightMin")} placeholder="960" />
            <Input label="Actual competition weight  (kg)" type="number" value={String(form.weightActual || "")} onChange={setField("weightActual")} placeholder="980" />
          </div>
        </div>
      );
    }

    return (
      <div>
        <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16, lineHeight: 1.6 }}>
          Surface profile is used to match your wear data against community benchmarks for similar cars on similar events. Build profile details help context wear, benchmark comparisons and future spec expansion.
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
          Identity & Build History
        </div>
        <div className="fg2">
          <Input label="Chassis / VIN" value={form.chassis} onChange={setField("chassis")} placeholder="VA-001 / WRC-21-047" />
          <Input label="FIA group / regulation class" value={form.fiaGroup} onChange={setField("fiaGroup")} placeholder="FIA Rally2 / Appendix J" />
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
          Typical Surface Profile (%) - should add to 100
        </div>
        <div className="fg2">
          <Input label="Gravel %" type="number" value={String(form.grav)} onChange={(value) => setForm((prev: any) => ({ ...prev, grav: parseInt(value) || 0 }))} placeholder="80" />
          <Input label="Tarmac / Asphalt %" type="number" value={String(form.tarm)} onChange={(value) => setForm((prev: any) => ({ ...prev, tarm: parseInt(value) || 0 }))} placeholder="15" />
          <Input label="Snow / Ice %" type="number" value={String(form.snow)} onChange={(value) => setForm((prev: any) => ({ ...prev, snow: parseInt(value) || 0 }))} placeholder="0" />
          <Input label="Mixed / Other %" type="number" value={String(form.mixed || 0)} onChange={(value) => setForm((prev: any) => ({ ...prev, mixed: parseInt(value) || 0 }))} placeholder="5" />
        </div>
        <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 4, padding: "10px 14px", fontSize: 12, marginBottom: 16 }}>
          Total:{" "}
          <strong
            style={{
              color: form.grav + form.tarm + form.snow + (form.mixed || 0) === 100 ? "var(--green)" : "var(--amber)",
            }}
          >
            {form.grav + form.tarm + form.snow + (form.mixed || 0)}%
          </strong>{" "}
          {form.grav + form.tarm + form.snow + (form.mixed || 0) === 100 ? (
            <span style={{ color: "var(--green)" }}>✓ Perfect</span>
          ) : (
            <span style={{ color: "var(--amber)" }}>— adjust to reach 100%</span>
          )}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
          Build Notes & History
        </div>
        <div className="fg2">
          <Input label="Original build date" type="date" value={form.buildDate} onChange={setField("buildDate")} />
          <Input label="Last major rebuild date" type="date" value={form.rebuildDate} onChange={setField("rebuildDate")} />
        </div>
        <div className="fg3">
          <Input label="Forced induction type" value={form.induction} onChange={setField("induction")} placeholder="Turbo / NA / Supercharged" />
          <Input label="Power output (bhp)" value={form.power} onChange={setField("power")} placeholder="240 bhp" />
          <Input label="Power output (kW)" value={form.powerKw} onChange={setField("powerKw")} placeholder="179 kW" />
        </div>
        <div className="fg3">
          <Input label="Torque (Nm)" value={form.torque} onChange={setField("torque")} placeholder="320 Nm" />
          <Input label="Idle consumption (L/hr)" value={form.idleLph} onChange={setField("idleLph")} placeholder="1.2" />
          <Input label="Preferred tyre size" value={form.tyreSize} onChange={setField("tyreSize")} placeholder="225/45R17" />
        </div>
        <div className="fg2">
          <Input label="Preferred gravel compound" value={form.tyreCompoundGravel} onChange={setField("tyreCompoundGravel")} placeholder="Soft gravel" />
          <Input label="Preferred asphalt compound" value={form.tyreCompoundAsphalt} onChange={setField("tyreCompoundAsphalt")} placeholder="Medium asphalt" />
        </div>
        <Textarea
          label="Build history — known quirks, service history, spec changes"
          rows={5}
          value={form.buildHistory}
          onChange={setField("buildHistory")}
          placeholder="e.g. Full Group 4 historic spec. BDG engine built by Brian Hart Engineering. Bilstein dampers. ZF limited-slip diff."
        />
        <Textarea
          label="Team notes — setup tips, reminders, observations"
          rows={4}
          value={form.teamNotes}
          onChange={setField("teamNotes")}
          placeholder="e.g. Stronger front spring on fesh-fesh, inspect air filter after every loop."
        />
        <Textarea
          label="Legacy notes — extra remarks visible on the car card"
          rows={4}
          value={form.notes}
          onChange={setField("notes")}
          placeholder="Keep using this for short display notes on the fleet card."
        />
      </div>
    );
  }

  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];

  return (
    <div>
      <SectionHeader
        gap
        title={`Fleet — ${store.cars.length} car(s)`}
        right={<Button icon="plus" red onClick={startAdd}>Add Car</Button>}
      />

      <div className="g2 gap">
        {store.cars.map((entry: any) => {
          const active = entry.id === carId;
          return (
            <Card key={entry.id} style={{ borderColor: active ? "var(--red)" : "var(--border)", background: active ? "rgba(211,47,47,.04)" : "var(--bg2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 24, letterSpacing: 1 }}>
                    {entry.make} {entry.model}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text3)" }}>
                    {entry.cls} · Car #{entry.number} · {entry.year}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {active ? <Badge tone="green">ACTIVE</Badge> : <Button small onClick={() => setCarId(entry.id)}>Set Active</Button>}
                  <Button small icon="edit" onClick={() => startEdit(entry)} />
                </div>
              </div>
              <div className="g3" style={{ gap: 8, marginBottom: 12 }}>
                <CardSmall>
                  <div className="stat-label">Engine Eq.km</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18 }}>{(entry.engEq || 0).toLocaleString()}</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Gearbox Eq.km</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18 }}>{(entry.gbEq || 0).toLocaleString()}</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Engine Hours</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 18 }}>{(entry.engHr || 0).toLocaleString()}</div>
                </CardSmall>
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.9 }}>
                {entry.engine ? (
                  <>
                    <span style={{ color: "var(--text2)" }}>Engine: </span>
                    {entry.engine}
                    {entry.disp ? ` · ${entry.disp}` : ""}
                    <br />
                  </>
                ) : null}
                {entry.gbox ? (
                  <>
                    <span style={{ color: "var(--text2)" }}>Gearbox: </span>
                    {entry.gbox}
                    <br />
                  </>
                ) : null}
                <span style={{ color: "var(--text2)" }}>Fuel: </span>
                {entry.lL100} L/100 liaison · {entry.ssL100} L/100 SS · Tank: {entry.tank}L
                <br />
                <span style={{ color: "var(--text2)" }}>Surface: </span>
                {entry.grav}% gravel · {entry.tarm}% tarmac{entry.snow > 0 ? ` · ${entry.snow}% snow` : ""}
                <br />
                {entry.chassis || entry.fiaGroup ? (
                  <>
                    <span style={{ color: "var(--text2)" }}>Build: </span>
                    {entry.chassis ? `Chassis ${entry.chassis}` : ""}
                    {entry.chassis && entry.fiaGroup ? " · " : ""}
                    {entry.fiaGroup || ""}
                    <br />
                  </>
                ) : null}
                {entry.induction || entry.idleLph ? (
                  <>
                    <span style={{ color: "var(--text2)" }}>Powertrain: </span>
                    {entry.induction || "NA"}
                    {entry.power ? ` · ${entry.power}` : ""}
                    {entry.powerKw ? ` / ${entry.powerKw} kW` : ""}
                    {entry.idleLph ? ` · Idle ${entry.idleLph} L/hr` : ""}
                    <br />
                  </>
                ) : null}
                {entry.notes ? (
                  <>
                    <span style={{ color: "var(--text2)" }}>Notes: </span>
                    {entry.notes.slice(0, 120)}
                    {entry.notes.length > 120 ? "…" : ""}
                  </>
                ) : null}
                {entry.chassis || entry.fiaGroup ? (
                  <>
                    <br />
                    <span style={{ color: "var(--text2)" }}>Profile: </span>
                    {entry.chassis ? `Chassis ${entry.chassis}` : ""}
                    {entry.chassis && entry.fiaGroup ? " · " : ""}
                    {entry.fiaGroup || ""}
                  </>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>

      {showWizard ? (
        <div className="overlay" onClick={(event) => event.target === event.currentTarget && (setShowWizard(false), setEditId(null))}>
          <div className="modal modal-lg" onClick={(event) => event.stopPropagation()}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontFamily: "var(--fh)", fontSize: 22, letterSpacing: 1, marginBottom: 12 }}>{editId ? "Edit Car Profile" : "Add New Car"}</div>
              <div className="wizard-steps">
                {stepLabels.map((label, index) => {
                  const idx = index + 1;
                  const done = idx < step;
                  const current = idx === step;
                  return (
                    <div key={label} className="wizard-step">
                      <div className={`wizard-step-circle ${done ? "done" : current ? "current" : ""}`}>{done ? "✓" : idx}</div>
                      <div className={`wizard-step-label ${current ? "current" : done ? "done" : ""}`}>{label}</div>
                      {idx < TOTAL_STEPS ? <div className={`wizard-step-line ${done ? "done" : ""}`} /> : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ height: 1, background: "var(--border)", margin: "0 0 20px" }} />
            {renderStep()}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, color: "var(--text3)" }}>Step {step} of {TOTAL_STEPS}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={() => (setShowWizard(false), setEditId(null))}>Cancel</Button>
                {step > 1 ? <Button onClick={() => setStep((value) => value - 1)}>← Back</Button> : null}
                {step < TOTAL_STEPS ? (
                  <Button
                    red
                    onClick={() => {
                      if (step === 1 && (!form.make || !form.model)) {
                        notify("Enter make and model to continue", "", "err");
                        return;
                      }
                      setStep((value) => value + 1);
                    }}
                  >
                    Next →
                  </Button>
                ) : (
                  <Button red icon="save" onClick={save}>{editId ? "Save Changes" : "Add Car"}</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function EventPage({ store, carId, setPage, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const events = store.events.filter((entry: any) => entry.carId === car.id);
  const [selId, setSelId] = useState((events.find((entry: any) => entry.status === "active") || events[0] || {}).id || "");
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [logId, setLogId] = useState<string | null>(null);
  const [tInput, setTInput] = useState("");
  const [form, setForm] = useState({ name: "", country: "", surface: "Gravel", start: "", end: "", mult: 2.5, ssKm: 0, liKm: 0 });
  const [importForm, setImportForm] = useState({ name: "", country: "", surface: "Gravel/Fesh-fesh", start: "", end: "", mult: 2.5 });
  const [importText, setImportText] = useState("");
  const [timerMode, setTimerMode] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null);
  const [timerElapsed, setTimerElapsed] = useState(0);
  const [timerNow, setTimerNow] = useState(Date.now());

  useEffect(() => {
    const nextId = (events.find((entry: any) => entry.status === "active") || events[0] || {}).id || "";
    setSelId(nextId);
  }, [car.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const event = events.find((entry: any) => entry.id === selId);
  const stages = event ? store.stages.filter((stage: any) => stage.evId === event.id).sort((a: any, b: any) => a.ord - b.ord) : [];
  const ssStages = stages.filter((stage: any) => stage.type === "ss");
  const timerValue = timerRunning && timerStartedAt !== null ? timerNow - timerStartedAt : timerElapsed;

  useEffect(() => {
    setTimerMode(Boolean(event?.timerMode));
    setTimerRunning(Boolean(event?.timerRunning));
    setTimerStartedAt(typeof event?.timerStartedAt === "number" ? event.timerStartedAt : null);
    setTimerElapsed(typeof event?.timerElapsed === "number" ? event.timerElapsed : 0);
    setTimerNow(Date.now());
  }, [event?.id, event?.timerMode, event?.timerRunning, event?.timerStartedAt, event?.timerElapsed]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerNow(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    setTimerNow(Date.now());
  }, [timerStartedAt]);

  function splitCsvLine(line: string) {
    const cells: string[] = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === '"' && line[index - 1] !== "\\") {
        quoted = !quoted;
        continue;
      }
      if (char === "," && !quoted) {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += char;
    }
    cells.push(current.trim());
    return cells;
  }

  function parseImportedStages(input: string) {
    const trimmed = input.trim();
    if (!trimmed) return [] as any[];

    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      const parsed = JSON.parse(trimmed);
      const rows = Array.isArray(parsed) ? parsed : parsed.stages || parsed.rows || [];
      return rows.map((row: any, index: number) => ({
        tc: row.tc || row.ref || row.code || `S${index + 1}`,
        name: row.name || row.stage || `Stage ${index + 1}`,
        type: String(row.type || row.kind || "ss").toLowerCase(),
        km: parseFloat(row.km ?? row.distance ?? row.actual_km ?? 0) || 0,
        eq: row.eq !== undefined ? parseFloat(row.eq) || 0 : undefined,
        ord: parseInt(row.ord ?? row.order ?? String(index + 1)) || index + 1,
        note: row.note || row.notes || "",
        ms: row.ms ? parseInt(row.ms) || null : null,
      }));
    }

    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const headers = splitCsvLine(lines[0]).map((value) => value.toLowerCase());
    return lines.slice(1).map((line, index) => {
      const values = splitCsvLine(line);
      const row: Record<string, string> = {};
      headers.forEach((header, headerIndex) => {
        row[header] = values[headerIndex] || "";
      });
      return {
        tc: row.tc || row.ref || row.code || `S${index + 1}`,
        name: row.name || row.stage || `Stage ${index + 1}`,
        type: String(row.type || "ss").toLowerCase(),
        km: parseFloat(row.km || row.distance || row.actual_km || "0") || 0,
        eq: row.eq ? parseFloat(row.eq) || 0 : undefined,
        ord: parseInt(row.ord || row.order || String(index + 1)) || index + 1,
        note: row.note || row.notes || "",
        ms: row.ms ? parseInt(row.ms) || null : null,
      };
    });
  }

  function addEvent() {
    const eq = (parseFloat(String(form.ssKm)) || 0) * (parseFloat(String(form.mult)) || 2.5) + (parseFloat(String(form.liKm)) || 0);
    const eventData = { ...form, id: uid(), carId: car.id, status: "upcoming", eqKm: Math.round(eq) };
    updateStore((current) => ({ ...current, events: current.events.concat([eventData]) }));
    setSelId(eventData.id);
    setShowAdd(false);
    notify("Event added", form.name);
  }

  function syncTimer(fields: Record<string, any>) {
    if (!event) return;
    updateStore((current) => ({
      ...current,
      events: current.events.map((entry: any) => (entry.id === event.id ? { ...entry, ...fields } : entry)),
    }));
  }

  function logTime(stage: any) {
    const [minsRaw, secsRaw] = tInput.split(":");
    const mins = parseFloat(minsRaw) || 0;
    const secs = parseFloat(secsRaw) || 0;
    const ms = Math.round((mins * 60 + secs) * 1000);
    updateStore((current) => ({
      ...current,
      stages: current.stages.map((entry: any) => (entry.id === stage.id ? { ...entry, ms } : entry)),
    }));
    setLogId(null);
    setTInput("");
    notify("Stage time logged", `${stage.name} — ${tInput}`);
  }

  function cancelStage(id: string) {
    updateStore((current) => ({
      ...current,
      stages: current.stages.map((entry: any) => (entry.id === id ? { ...entry, cancelled: true, km: 0, eq: 0 } : entry)),
    }));
    notify("Stage cancelled");
  }

  function startTimer() {
    if (timerRunning) return;
    const startedAt = Date.now() - timerElapsed;
    setTimerStartedAt(startedAt);
    setTimerNow(Date.now());
    setTimerRunning(true);
    setTimerMode(true);
    syncTimer({
      timerMode: true,
      timerRunning: true,
      timerStartedAt: startedAt,
      timerElapsed,
    });
  }

  function pauseTimer() {
    if (!timerRunning || timerStartedAt === null) return;
    const elapsed = Date.now() - timerStartedAt;
    setTimerElapsed(elapsed);
    setTimerRunning(false);
    setTimerNow(Date.now());
    syncTimer({
      timerMode: true,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsed: elapsed,
    });
  }

  function resetTimer() {
    setTimerMode(false);
    setTimerRunning(false);
    setTimerStartedAt(null);
    setTimerElapsed(0);
    setTimerNow(Date.now());
    syncTimer({
      timerMode: false,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsed: 0,
    });
  }

  function logStageTime(stage: any, ms: number, source: "timer" | "manual") {
    updateStore((current) => ({
      ...current,
      stages: current.stages.map((entry: any) => (entry.id === stage.id ? { ...entry, ms } : entry)),
    }));
    notify("Stage time logged", `${stage.name} — ${fmtTime(ms)}`);
  }

  function handleStageLog(stage: any) {
    if (timerMode && timerValue > 0) {
      logStageTime(stage, Math.round(timerValue), "timer");
      return;
    }
    setLogId(stage.id);
    setTInput("");
  }

  function importEvent() {
    let stagesInput: any[];
    try {
      stagesInput = parseImportedStages(importText);
    } catch (error) {
      notify("Import failed", error instanceof Error ? error.message : "Invalid itinerary data", "err");
      return;
    }

    if (!stagesInput.length) {
      notify("Import failed", "Paste JSON or CSV stage rows first", "err");
      return;
    }

    const eventId = uid();
    const normalizedStages = stagesInput.map((row, index) => {
      const type = row.type === "service" ? "service" : row.type === "liaison" || row.type === "tc" ? "liaison" : "ss";
      const eq = row.eq !== undefined ? row.eq : type === "ss" ? row.km * (parseFloat(String(importForm.mult)) || 2.5) : 0;
      return {
        id: uid(),
        evId: eventId,
        tc: row.tc,
        name: row.name,
        type,
        km: row.km,
        eq: Math.round(eq * 10) / 10,
        ord: row.ord || index + 1,
        note: row.note || "",
        ms: row.ms ?? null,
      };
    });

    const totalEq = Math.round(normalizedStages.reduce((sum, stage) => sum + (stage.eq || 0), 0) * 10) / 10;
    const ssKm = Math.round(normalizedStages.filter((stage) => stage.type === "ss").reduce((sum, stage) => sum + (stage.km || 0), 0) * 100) / 100;
    const liKm = Math.round(normalizedStages.filter((stage) => stage.type !== "ss").reduce((sum, stage) => sum + (stage.km || 0), 0) * 100) / 100;
    const eventData = {
      id: eventId,
      carId: car.id,
      status: "upcoming",
      eqKm: totalEq,
      ssKm,
      liKm,
      mult: importForm.mult,
      ...importForm,
    };

    updateStore((current) => ({
      ...current,
      events: current.events.concat([eventData]),
      stages: current.stages.concat(normalizedStages),
    }));
    setSelId(eventId);
    setShowImport(false);
    setImportText("");
    notify("Itinerary imported", importForm.name || "Event created");
  }

  return (
    <div>
      <SectionHeader
        gap
        title="Events"
        right={
          <div className="event-toolbar">
            <div className="event-status-bar">
              {events.length > 1 ? (
                <select className="fi event-select" value={selId} onChange={(event) => setSelId(event.target.value)}>
                  {events.map((entry: any) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
            <Button onClick={() => setShowImport(true)}>Import Itinerary</Button>
            <Button icon="plus" red onClick={() => setShowAdd(true)}>Add Event</Button>
          </div>
        }
      />

      {event ? (
        <div>
          <Card className="gap event-timer event-timer-sticky">
            <div className="event-status-bar">
              <div className="event-timer-display" style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                <div className="stat-label" style={{ margin: 0 }}>Event timer</div>
                <div className="timer-value" style={{ fontFamily: "var(--fh)", fontSize: 34, letterSpacing: 1, color: timerMode ? "var(--red)" : "var(--text2)" }}>
                  {fmtTime(timerValue)}
                </div>
                <Badge tone={timerMode ? "green" : "gray"}>{timerMode ? (timerRunning ? "RUNNING" : "PAUSED") : "MANUAL"}</Badge>
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)" }}>
                One stopwatch runs for the whole event. Leave it running and tap any stage row to capture the current time, or use manual entry if the timer has not been started.
              </div>
            </div>
            <div className="event-timer-controls" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              <Button red onClick={startTimer}>Start</Button>
              <Button onClick={pauseTimer} disabled={!timerRunning}>Pause</Button>
              <Button onClick={resetTimer}>Reset</Button>
            </div>
          </Card>
          <div className="g5 gap">
            <StatCard label="SS Distance" value={`${event.ssKm} km`} color="var(--red)" size={20} />
            <StatCard label="Liaison" value={`${event.liKm} km`} color="var(--blue)" size={20} />
            <StatCard label="Stages" value={`${ssStages.length} SS`} color="var(--text)" size={20} />
            <StatCard label="Completed" value={`${ssStages.filter((stage: any) => stage.ms).length}/${ssStages.length}`} color="var(--green)" size={20} />
            <StatCard label="Est. Eq.km" value={`${event.eqKm} km`} color="var(--amber)" size={20} />
          </div>
          <div className="chip-row">
            <Badge tone="gray">{event.country}</Badge>
            <Badge tone="gray">{event.surface}</Badge>
            <Badge tone="gray">
              {event.start} – {event.end}
            </Badge>
            <Badge tone={event.status === "active" ? "green" : event.status === "completed" ? "blue" : "gray"}>{event.status.toUpperCase()}</Badge>
            <Badge tone="gray">Multiplier ×{event.mult}</Badge>
          </div>
          <Card>
            <SectionHeader
              title={`Itinerary — ${event.name}`}
              right={
                <div style={{ fontSize: 11, color: "var(--text3)" }}>
                  <span style={{ color: "var(--red)" }}>■ SS</span> <span style={{ color: "var(--amber)" }}>■ Service</span> <span style={{ color: "var(--text3)" }}>■ Liaison</span>
                </div>
              }
            />
            {stages.map((stage: any) => (
              <div key={stage.id} className={`stage-row stage-${stage.type}`} style={stage.cancelled ? { opacity: 0.4 } : {}}>
                <div className="stc">{stage.tc}</div>
                <div style={{ flex: 1 }}>
                  <div className="sname" style={stage.cancelled ? { textDecoration: "line-through" } : {}}>
                    {stage.name}
                  </div>
                  {stage.note ? <div style={{ fontSize: 10, color: "var(--amber)", marginTop: 2 }}>{stage.note}</div> : null}
                </div>
                {stage.type === "ss" ? (
                  <div className="sdist">
                    <span style={{ color: "var(--red)" }}>{stage.km} km</span>
                    <small>Eq: {stage.eq} km</small>
                  </div>
                ) : null}
                {stage.type === "liaison" ? (
                  <div className="sdist">
                    <span style={{ color: "var(--blue)" }}>{stage.km} km</span>
                    <small>liaison</small>
                  </div>
                ) : null}
                {stage.type === "service" ? <div style={{ fontSize: 11, color: "var(--amber)" }}>SERVICE</div> : null}
                {!stage.cancelled ? (
                  <div style={{ minWidth: 100, textAlign: "right" }}>
                    {stage.ms ? (
                      <span style={{ fontFamily: "var(--fm)", fontSize: 12, color: "var(--green)" }}>
                        <>{fmtTime(stage.ms)}</>
                      </span>
                    ) : (
                      <Button small onClick={() => handleStageLog(stage)}>{timerMode ? "Log timer" : "Log time"}</Button>
                    )}
                  </div>
                ) : null}
                {stage.type === "ss" && !stage.cancelled ? (
                  <button
                    style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 16, padding: "0 4px" }}
                    title="Cancel stage"
                    onClick={() => cancelStage(stage.id)}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            ))}
          </Card>
        </div>
      ) : (
        <EmptyState icon="🏁" title="No events yet" action={<Button red onClick={() => setShowAdd(true)}>Add Event</Button>} />
      )}

      {logId ? (
          <Modal
          title="Log Stage Time"
          onClose={() => setLogId(null)}
          onSave={() => {
            const stage = stages.find((entry: any) => entry.id === logId);
            if (stage) logTime(stage);
          }}
          saveLabel="Log Time"
        >
          <div style={{ marginBottom: 12, color: "var(--text2)" }}>{stages.find((entry: any) => entry.id === logId)?.name ?? ""}</div>
          <Input label="Stage time (mm:ss or mm:ss.t)" value={tInput} onChange={setTInput} placeholder="e.g. 18:42" onEnter={() => {
            const stage = stages.find((entry: any) => entry.id === logId);
            if (stage) logTime(stage);
          }} />
        </Modal>
      ) : null}

      {showAdd ? (
        <Modal title="Add Rally Event" large onClose={() => setShowAdd(false)} onSave={addEvent} saveLabel="Save Event">
          <div className="fg2">
            <Input label="Event name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
            <Input label="Country" value={form.country} onChange={(value) => setForm((prev) => ({ ...prev, country: value }))} />
            <Input label="Start date" type="date" value={form.start} onChange={(value) => setForm((prev) => ({ ...prev, start: value }))} />
            <Input label="End date" type="date" value={form.end} onChange={(value) => setForm((prev) => ({ ...prev, end: value }))} />
            <Input label="Surface type" value={form.surface} onChange={(value) => setForm((prev) => ({ ...prev, surface: value }))} />
            <Input label="SS multiplier" type="number" value={String(form.mult)} onChange={(value) => setForm((prev) => ({ ...prev, mult: parseFloat(value) || 2.5 }))} />
          </div>
          <div className="fg2">
            <Input label="Total SS km" type="number" value={String(form.ssKm)} onChange={(value) => setForm((prev) => ({ ...prev, ssKm: parseFloat(value) || 0 }))} />
            <Input label="Total liaison km" type="number" value={String(form.liKm)} onChange={(value) => setForm((prev) => ({ ...prev, liKm: parseFloat(value) || 0 }))} />
          </div>
          <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 4, padding: "10px 12px", fontSize: 13, color: "var(--text2)", marginTop: 4 }}>
            Estimated Eq.km: <strong style={{ color: "var(--amber)" }}>{Math.round((parseFloat(String(form.ssKm)) || 0) * (parseFloat(String(form.mult)) || 2.5) + (parseFloat(String(form.liKm)) || 0))}</strong>
          </div>
        </Modal>
      ) : null}

      {showImport ? (
        <Modal title="Import Rally Itinerary" large onClose={() => setShowImport(false)} onSave={importEvent} saveLabel="Import Itinerary">
          <div className="fg2">
            <Input label="Event name" value={importForm.name} onChange={(value) => setImportForm((prev) => ({ ...prev, name: value }))} />
            <Input label="Country" value={importForm.country} onChange={(value) => setImportForm((prev) => ({ ...prev, country: value }))} />
            <Input label="Start date" type="date" value={importForm.start} onChange={(value) => setImportForm((prev) => ({ ...prev, start: value }))} />
            <Input label="End date" type="date" value={importForm.end} onChange={(value) => setImportForm((prev) => ({ ...prev, end: value }))} />
            <Input label="Surface type" value={importForm.surface} onChange={(value) => setImportForm((prev) => ({ ...prev, surface: value }))} />
            <Input label="SS multiplier" type="number" value={String(importForm.mult)} onChange={(value) => setImportForm((prev) => ({ ...prev, mult: parseFloat(value) || 2.5 }))} />
          </div>
          <Textarea
            label="Stage rows (JSON array/object or CSV with headers tc,name,type,km,eq,ord,note)"
            rows={12}
            value={importText}
            onChange={setImportText}
            placeholder={`tc,name,type,km,eq,ord\nSS1,Camp Moran 1,ss,24.35,60.9,1\nTC1,TC to SS2,liaison,40.82,40.82,2`}
          />
          <div style={{ fontSize: 11, color: "var(--text3)" }}>
            Tip: CSV import accepts headers like <code>tc</code>, <code>name</code>, <code>type</code>, <code>km</code>, <code>eq</code>, <code>ord</code>, <code>note</code>, or paste a JSON itinerary payload.
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function PartsPage({ store, carId, setModal, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const parts = store.parts.filter((entry: any) => entry.carId === car.id);
  const failures = store.failures.filter((entry: any) => entry.carId === car.id);
  const [sys, setSys] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", sys: "Suspension", pn: "", sup: "", int: 1000, used: 0 });

  const sysList = ["All", ...Array.from(new Set(parts.map((entry: any) => entry.sys)))];
  const filtered = sys === "All" ? parts : parts.filter((entry: any) => entry.sys === sys);

  function getSuggested(name: string) {
    const candidates = failures.filter((entry: any) => entry.mode === "wear" && entry.int && entry.part.toLowerCase().includes(name.split(" ")[0].toLowerCase()));
    if (!candidates.length) return null;
    return Math.round(Math.min(...candidates.map((entry: any) => entry.int)) * 0.8);
  }

  function addPart() {
    updateStore((current) => ({ ...current, parts: current.parts.concat([{ ...form, id: uid(), carId: car.id }]) }));
    setShowAdd(false);
    notify("Part added", form.name);
  }

  function replacePart(id: string) {
    updateStore((current) => ({ ...current, parts: current.parts.map((entry: any) => (entry.id === id ? { ...entry, used: 0 } : entry)) }));
    notify("Part replaced", "Wear counter reset");
  }

  return (
    <div>
      <div className="parts-toolbar">
        <div className="tabs" style={{ margin: 0 }}>
          {sysList.map((entry) => (
            <div key={entry} className={`tab ${sys === entry ? "active" : ""}`} onClick={() => setSys(entry)}>
              {entry}
            </div>
          ))}
        </div>
        <Button icon="plus" red onClick={() => setShowAdd(true)}>Add Part</Button>
      </div>
      <Card>
        <div className="tbl-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Part</th>
                <th>Part No.</th>
                <th>Supplier</th>
                <th>Used</th>
                <th>Interval</th>
                <th>Remaining</th>
                <th>Life</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry: any) => {
                const life = lifeOf(entry.used, entry.int);
                const rem = entry.int - entry.used;
                const suggested = getSuggested(entry.name);
                return (
                  <tr key={entry.id}>
                    <td data-label="Part">
                      <div className="tb">{entry.name}</div>
                      <div style={{ fontSize: 10, color: "var(--text3)" }}>{entry.sys}</div>
                    </td>
                    <td data-label="Part No." className="tm" style={{ fontSize: 11 }}>{entry.pn || "—"}</td>
                    <td data-label="Supplier" style={{ fontSize: 12 }}>{entry.sup || "—"}</td>
                    <td data-label="Used" className="tm">{entry.used}</td>
                    <td data-label="Interval">
                      <span className="tm">{entry.int}</span>
                      {suggested && suggested !== entry.int ? <div style={{ fontSize: 10, color: "var(--teal)", marginTop: 2 }}>Suggested: {suggested}</div> : null}
                    </td>
                    <td data-label="Remaining" className="tm" style={{ color: rem < 100 ? "var(--red)" : rem < 300 ? "var(--amber)" : "var(--text2)" }}>{rem}</td>
                    <td data-label="Life" style={{ minWidth: 110 }}><LifeCell used={entry.used} interval={entry.int} /></td>
                    <td data-label="Status"><Badge tone={life.level === "crit" ? "red" : life.level === "warn" ? "amber" : "green"}>{life.label}</Badge></td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button small onClick={() => replacePart(entry.id)}>Replace</Button>
                        <Button small style={{ color: "var(--red)" }} onClick={() => setModal({ type: "failure", data: { part: entry.name, carId: car.id } })}>Fail</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {showAdd ? (
        <Modal title="Add Part" onClose={() => setShowAdd(false)} onSave={addPart}>
          <div className="fg2">
            <Input label="Part name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
            <Select label="System" value={form.sys} onChange={(value) => setForm((prev) => ({ ...prev, sys: value }))} options={["Suspension", "Drivetrain", "Brakes", "Engine", "Gearbox", "Cooling", "Fuel", "Electrical", "Tyres", "Body/Safety", "Custom"]} />
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev) => ({ ...prev, sup: value }))} />
            <Input label="Interval (Eq.km)" type="number" value={String(form.int)} onChange={(value) => setForm((prev) => ({ ...prev, int: parseInt(value) || 1000 }))} />
            <Input label="Current Eq.km used" type="number" value={String(form.used)} onChange={(value) => setForm((prev) => ({ ...prev, used: parseInt(value) || 0 }))} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function FailuresPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const failures = store.failures.filter((entry: any) => entry.carId === car.id);
  const parts = store.parts.filter((entry: any) => entry.carId === car.id);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ part: "", mode: "wear", stage: "", eq: car.totalEq, notes: "" });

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
      <SectionHeader gap title={`${failures.length} failure records`} right={<Button icon="plus" red onClick={() => setShowAdd(true)}>Log Failure</Button>} />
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

export function ConsumablesPage({ store, carId, updateStore, notify }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const consumables = store.consumables.filter((entry: any) => entry.carId === car.id);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", cat: "Engine Oil", pn: "", sup: "", spec: "", grade: "", intEq: 2000, lastEq: 0, stockL: 0, minL: 0 });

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
    updateStore((current) => ({
      ...current,
      consumables: current.consumables.map((item: any) => (item.id === entry.id ? { ...item, lastEq: car.totalEq } : item)),
    }));
    notify("Service recorded", entry.name);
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
            <Input label="Name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
            <Select label="Category" value={form.cat} onChange={(value) => setForm((prev) => ({ ...prev, cat: value }))} options={catOpts} />
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev) => ({ ...prev, sup: value }))} />
            <Input label="Product spec (e.g. Castrol Edge 5W-40)" value={form.spec} onChange={(value) => setForm((prev) => ({ ...prev, spec: value }))} />
            <Input label="Grade / standard" value={form.grade} onChange={(value) => setForm((prev) => ({ ...prev, grade: value }))} />
            <Input label="Interval (Eq.km)" type="number" value={String(form.intEq || "")} onChange={(value) => setForm((prev) => ({ ...prev, intEq: parseInt(value) || null }))} />
            <Input label="Last serviced (Eq.km)" type="number" value={String(form.lastEq || 0)} onChange={(value) => setForm((prev) => ({ ...prev, lastEq: parseInt(value) || 0 }))} />
            <Input label="Stock (litres)" type="number" value={String(form.stockL || 0)} onChange={(value) => setForm((prev) => ({ ...prev, stockL: parseFloat(value) || 0 }))} />
            <Input label="Min. stock (litres)" type="number" value={String(form.minL || 0)} onChange={(value) => setForm((prev) => ({ ...prev, minL: parseFloat(value) || 0 }))} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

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
    notify("Removed");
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
          <Input label="Part name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
          <div className="fg2">
            <Input label="Part number" value={form.pn} onChange={(value) => setForm((prev) => ({ ...prev, pn: value }))} />
            <Input label="Supplier" value={form.sup} onChange={(value) => setForm((prev) => ({ ...prev, sup: value }))} />
            <Input label="Rally Car qty" type="number" value={String(form.rCar)} onChange={(value) => setForm((prev) => ({ ...prev, rCar: parseInt(value) || 0 }))} />
            <Input label="Mgmt Car qty" type="number" value={String(form.mCar)} onChange={(value) => setForm((prev) => ({ ...prev, mCar: parseInt(value) || 0 }))} />
            <Input label="Service Van qty" type="number" value={String(form.van)} onChange={(value) => setForm((prev) => ({ ...prev, van: parseInt(value) || 0 }))} />
            <Input label="Shared Pool qty" type="number" value={String(form.pool)} onChange={(value) => setForm((prev) => ({ ...prev, pool: parseInt(value) || 0 }))} />
            <Input label="Min. total stock" type="number" value={String(form.min)} onChange={(value) => setForm((prev) => ({ ...prev, min: parseInt(value) || 1 }))} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function FuelPage({ store, carId }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const events = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = events.find((entry: any) => entry.status === "active") || events[0];
  if (!activeEvent) {
    return <EmptyState icon="⛽" title="No active event" />;
  }

  const stages = store.stages.filter((entry: any) => entry.evId === activeEvent.id && !entry.cancelled && entry.km > 0).sort((a: any, b: any) => a.ord - b.ord);
  const ssRate = car.ssL100 || 50;
  const liRate = car.lL100 || 22;
  const tank = car.tank || 80;
  let run = 0;
  const sections = stages.map((stage: any) => {
    const litres = stage.type === "ss" ? (stage.km * ssRate) / 100 : (stage.km * liRate) / 100;
    run += litres;
    return { ...stage, L: Math.round(litres * 10) / 10, run: Math.round(run * 10) / 10 };
  });
  const total = Math.round(run * 10) / 10;
  const ssTotal = Math.round(sections.filter((stage: any) => stage.type === "ss").reduce((sum: number, stage: any) => sum + stage.L, 0) * 10) / 10;
  const liTotal = Math.round(sections.filter((stage: any) => stage.type !== "ss").reduce((sum: number, stage: any) => sum + stage.L, 0) * 10) / 10;
  const maxL = Math.max(...sections.map((stage: any) => stage.L));

  return (
    <div>
      <div className="g5 gap">
        <StatCard label="SS Rate" value={`${ssRate} L/100`} color="var(--red)" size={20} />
        <StatCard label="Liaison Rate" value={`${liRate} L/100`} color="var(--blue)" size={20} />
        <StatCard label="Total Fuel" value={`${total}L`} color="var(--amber)" size={20} sub={`SS: ${ssTotal}L  Liaison: ${liTotal}L`} />
        <StatCard label="Tank Size" value={`${tank}L`} color="var(--text)" size={20} />
        <StatCard label="Refuel Stops" value={Math.max(0, Math.ceil(total / tank) - 1)} color="var(--teal)" size={20} />
      </div>
      <Card className="gap">
        <SectionHeader title={`Fuel per section — ${activeEvent.name}`} right={<div style={{ fontSize: 11, color: "var(--text3)" }}>{car.ssL100} L/100 SS · {car.lL100} L/100 liaison</div>} />
        {sections.map((stage: any) => {
          const width = Math.round((stage.L / maxL) * 100);
          const over = stage.run > tank;
          return (
            <div key={stage.id} className="fbar-row">
              <div className="fbar-label">{stage.tc} {stage.name.slice(0, 20)}</div>
              <div className="fbar-bg">
                <div className={`fbar-fill ${stage.type === "ss" ? "fss" : "ftc"}`} style={{ width: `${width}%` }}>{stage.L > 3 ? `${stage.L}L` : ""}</div>
              </div>
              <div className="fval">{stage.L}L</div>
              <div style={{ fontSize: 10, fontFamily: "var(--fm)", color: over ? "var(--red)" : "var(--text3)", minWidth: 65 }}>{stage.run}L</div>
              {over ? <Badge tone="red">OVER TANK</Badge> : null}
            </div>
          );
        })}
      </Card>
      <Card>
        <SectionHeader title="Refuel planning" />
        <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 12 }}>
          Tank: {tank}L · Refuel stops needed: <strong style={{ color: "var(--amber)" }}>{Math.max(0, Math.ceil(total / tank) - 1)}</strong>
        </div>
        {total <= tank ? (
          <div style={{ color: "var(--green)", fontSize: 13 }}>✓ Full event fits within tank — no refuel required</div>
        ) : (
          <Alert tone="amber" title="Refuel required during event" sub={`Total fuel needed: ${total}L exceeds tank capacity of ${tank}L. Plan refuel stops at service parks.`} />
        )}
      </Card>
    </div>
  );
}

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
    notify("Removed");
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

export function BenchmarkPage({ store, carId }: PageProps) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const events = store.events.filter((entry: any) => entry.carId === car.id);
  const activeEvent = events.find((entry: any) => entry.status === "active") || events[0];
  const activeStages = activeEvent
    ? store.stages.filter((stage: any) => stage.evId === activeEvent.id && stage.type === "ss")
    : [];
  const loggedStages = activeStages.filter((stage: any) => stage.ms).sort((a: any, b: any) => a.ord - b.ord);
  const paceSamples = loggedStages.map((stage: any) => ({
    stage,
    pace: Math.round((stage.ms || 0) / Math.max(stage.km || 1, 1)),
  }));
  const avgPace = paceSamples.length ? Math.round(paceSamples.reduce((sum: number, sample: any) => sum + sample.pace, 0) / paceSamples.length) : null;
  const bestStage = [...paceSamples].sort((a: any, b: any) => a.pace - b.pace)[0];
  const criticalParts = store.parts.filter((entry: any) => entry.carId === car.id && lifeOf(entry.used, entry.int).level === "crit");
  const community = [
    { part: "Front wheel bearing", yours: 650, avg: 780, min: 420 },
    { part: "Brake pads (front)", yours: 400, avg: 385, min: 200 },
    { part: "Front ARB drop link", yours: 600, avg: 720, min: 310 },
    { part: "Shock absorber (front)", yours: 1200, avg: 1100, min: 650 },
    { part: "Gearbox service", yours: 3000, avg: 2800, min: 1500 },
  ];
  const stages = [
    { stage: "SS2 Mzabibu", yours: "18:42", med: "19:05", pct: "Top 35%" },
    { stage: "SS5 Kengen", yours: "—", med: "10:45", pct: null },
    { stage: "SS11 Soysambu", yours: "—", med: "20:15", pct: null },
  ];

  return (
    <div>
      <Card className="gap" style={{ background: "rgba(21,101,192,.04)", borderColor: "rgba(21,101,192,.2)" }}>
        <div style={{ fontSize: 13, color: "var(--text2)" }}>
          <strong style={{ color: "var(--blue)" }}>Benchmarking</strong> — This view now blends live event logs with the car’s maintenance history, so the numbers stay tied to the workflow you are actually using. Community aggregation can layer in later without changing the layout.
        </div>
      </Card>
      <div className="g4 gap">
        <StatCard label="Logged SS" value={`${loggedStages.length}/${activeStages.length || 0}`} color="var(--red)" size={20} sub={activeEvent ? activeEvent.name : "No event selected"} />
        <StatCard label="Avg Pace" value={avgPace !== null ? `${fmtTime(avgPace)}/km` : "—"} color="var(--blue)" size={20} sub="From logged stages" />
        <StatCard label="Fastest SS" value={bestStage ? fmtTime(bestStage.stage.ms) : "—"} color="var(--green)" size={20} sub={bestStage ? bestStage.stage.name : "Log a stage" } />
        <StatCard label="Critical Parts" value={criticalParts.length} color={criticalParts.length ? "var(--red)" : "var(--green)"} size={20} sub="Parts at replace level" />
      </div>
      <div className="g2 gap">
        <Card>
          <SectionHeader title="Part Intervals vs Community" />
          <div className="tbl-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Your interval</th>
                  <th>Class avg</th>
                  <th>Class min</th>
                  <th>Comparison</th>
                </tr>
              </thead>
              <tbody>
                {community.map((entry) => {
                  const diff = Math.round(((entry.yours - entry.avg) / entry.avg) * 100);
                  return (
                    <tr key={entry.part}>
                      <td data-label="Part" className="tb">{entry.part}</td>
                      <td data-label="Your interval" className="tm">{entry.yours} Eq.km</td>
                      <td data-label="Class avg" className="tm">{entry.avg} Eq.km</td>
                      <td data-label="Class min" className="tm" style={{ color: "var(--text3)" }}>{entry.min} Eq.km</td>
                      <td data-label="Comparison"><Badge tone={diff >= 0 ? "green" : "amber"}>{`${diff >= 0 ? "+" : ""}${diff}% vs avg`}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <SectionHeader title={activeEvent ? `Stage Times — ${activeEvent.name}` : "Stage Times"} />
          <div className="tbl-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Your time</th>
                  <th>Pace / km</th>
                  <th>Delta</th>
                </tr>
              </thead>
              <tbody>
                {loggedStages.length > 0 ? (
                  loggedStages.map((entry: any) => {
                    const pace = Math.round((entry.ms || 0) / Math.max(entry.km || 1, 1));
                    const delta = avgPace ? Math.round(((pace - avgPace) / avgPace) * 100) : 0;
                    return (
                      <tr key={entry.id}>
                        <td data-label="Stage" className="tb">{entry.name}</td>
                        <td data-label="Your time" className="tm" style={{ color: "var(--green)" }}>{fmtTime(entry.ms)}</td>
                        <td data-label="Pace / km" className="tm">{fmtTime(pace)}/km</td>
                        <td data-label="Delta">
                          {avgPace ? (
                            <Badge tone={delta <= 0 ? "green" : "amber"}>{`${delta <= 0 ? "+" : ""}${delta}% vs avg`}</Badge>
                          ) : (
                            <span style={{ color: "var(--text3)", fontSize: 11 }}>Need more logs</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td data-label="Stage" colSpan={4} style={{ color: "var(--text3)", fontSize: 12 }}>
                      Log stage times from the active event to see pace and trend analysis here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 12 }}>Stage pace is calculated from the current event’s live logs, so benchmark data updates as soon as you log a time.</div>
        </Card>
      </div>
    </div>
  );
}

export function LoginPage({ onLogin }: { onLogin: (email: string, name: string) => void }) {
  const [tab, setTab] = useState<"login" | "reg">("login");
  const [email, setEmail] = useState("driver@stagetrack.app");
  const [pass, setPass] = useState("rally2026");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  function doLogin() {
    if (!email || !pass) {
      setErr("Enter email and password.");
      return;
    }
    onLogin(email, name || "Rally Driver");
  }

  function doReg() {
    if (!email || !pass || !name) {
      setErr("All fields required.");
      return;
    }
    onLogin(email, name);
  }

  return (
    <div className="login-screen">
      <div className="login-box">
        <div className="login-logo"><span>STAGE</span>TRACK</div>
        <div className="login-tag">Rally Parts & Operations Management</div>
        <div className="tabs">
          <div className={`tab ${tab === "login" ? "active" : ""}`} onClick={() => { setTab("login"); setErr(""); }}>Sign In</div>
          <div className={`tab ${tab === "reg" ? "active" : ""}`} onClick={() => { setTab("reg"); setErr(""); }}>Register</div>
        </div>
        {err ? <div className="err-msg">{err}</div> : null}
        {tab === "login" ? (
          <div>
            <Input label="Email" value={email} onChange={setEmail} onEnter={doLogin} />
            <Input label="Password" type="password" value={pass} onChange={setPass} onEnter={doLogin} />
            <Button red style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={doLogin}>Sign In</Button>
            <div style={{ fontSize: 11, color: "var(--text3)", textAlign: "center", marginTop: 12 }}>Demo: driver@stagetrack.app / rally2026</div>
          </div>
        ) : (
          <div>
            <Input label="Your name" value={name} onChange={setName} />
            <Input label="Email" value={email} onChange={setEmail} />
            <Input label="Password" type="password" value={pass} onChange={setPass} />
            <Button red style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={doReg}>Create Account</Button>
          </div>
        )}
      </div>
    </div>
  );
}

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
