import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardSmall,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from "../components/ui";
import { uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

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
            <Card key={entry.id} style={{ borderColor: active ? "var(--red)" : "var(--border)", background: active ? "rgba(239,68,68,.05)" : "var(--bg2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div>
                  <div className="car-card-title" style={{ fontFamily: "var(--fh)", fontSize: 22, letterSpacing: 1 }}>
                    {entry.make} {entry.model}
                  </div>
                  <div className="car-card-sub" style={{ fontSize: 12, color: "var(--text3)" }}>
                    {entry.cls} · Car #{entry.number} · {entry.year}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  {active ? <Badge tone="green">ACTIVE</Badge> : <Button small onClick={() => setCarId(entry.id)}>Set Active</Button>}
                  <Button small icon="edit" onClick={() => startEdit(entry)} />
                </div>
              </div>
              <div className="g3" style={{ gap: 6, marginBottom: 10 }}>
                <CardSmall>
                  <div className="stat-label">Eng Eq.km</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 16 }}>{(entry.engEq || 0).toLocaleString()}</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Gb Eq.km</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 16 }}>{(entry.gbEq || 0).toLocaleString()}</div>
                </CardSmall>
                <CardSmall>
                  <div className="stat-label">Eng Hours</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 16 }}>{(entry.engHr || 0).toLocaleString()}</div>
                </CardSmall>
              </div>
              <div className="car-card-info" style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.7 }}>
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
