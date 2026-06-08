export type ToastType = "ok" | "err";

export type StoreLike = {
  user: { name: string; email: string };
  team: { id: string; name: string; tier: string };
  cars: any[];
  events: any[];
  stages: any[];
  parts: any[];
  failures: any[];
  consumables: any[];
  safety: any[];
  inventory: any[];
  equipment: any[];
};

export const STORAGE_KEY = "stagetrack_v2";

export function uid() {
  return `x${Math.random().toString(36).slice(2, 9)}`;
}

export function cloneSeed<T>(seed: T): T {
  return JSON.parse(JSON.stringify(seed));
}

export function loadStore<T>(): T | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveStore<T>(data: T) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function fmtTime(ms?: number | null) {
  if (!ms) return "—";
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  return `${h > 0 ? `${h}:` : ""}${h > 0 ? String(m % 60).padStart(2, "0") : m % 60}:${String(s % 60).padStart(2, "0")}`;
}

export function lifeOf(used: number, interval: number) {
  const pct = Math.min(100, Math.round((used / interval) * 100));
  if (pct >= 90) return { pct, level: "crit" as const, bar: "pr", dot: "wd-crit", label: "REPLACE" };
  if (pct >= 70) return { pct, level: "warn" as const, bar: "pa", dot: "wd-warn", label: "DUE SOON" };
  return { pct, level: "ok" as const, bar: "pg", dot: "wd-ok", label: "OK" };
}

export function expiry(dt?: string) {
  if (!dt) return { cls: "ex-ok", label: "Not set" };
  const days = Math.round((new Date(dt).getTime() - new Date().getTime()) / 86400000);
  if (days < 0) return { cls: "ex-expired", label: `EXPIRED ${Math.abs(days)}d ago` };
  if (days < 30) return { cls: "ex-crit", label: `${days}d remaining` };
  if (days < 90) return { cls: "ex-warn", label: `${days}d remaining` };
  return { cls: "ex-ok", label: dt };
}

export const SEED: StoreLike = {
  user: { name: "Rally Driver", email: "driver@stagetrack.app" },
  team: { id: "t1", name: "Tarmac Motorsport", tier: "duo" },
  cars: [
    {
      id: "c1",
      teamId: "t1",
      make: "Subaru",
      model: "WRX STI",
      year: 2020,
      number: "47",
      cls: "GR N5",
      engine: "EJ20T",
      disp: "2.0L Turbo",
      gbox: "Sequential 6-spd",
      tank: 80,
      lL100: 22,
      ssL100: 50,
      engEq: 847,
      gbEq: 2140,
      engHr: 312,
      totalEq: 847,
      grav: 70,
      tarm: 20,
      snow: 0,
      notes: "Safari spec. Upgraded air filter for fesh-fesh.",
    },
    {
      id: "c2",
      teamId: "t1",
      make: "Subaru",
      model: "WRX STI",
      year: 2021,
      number: "55",
      cls: "GR N5",
      engine: "EJ20T",
      disp: "2.0L Turbo",
      gbox: "Sequential 6-spd",
      tank: 80,
      lL100: 22,
      ssL100: 50,
      engEq: 1204,
      gbEq: 3450,
      engHr: 400,
      totalEq: 1204,
      grav: 60,
      tarm: 30,
      snow: 10,
      notes: "European spec. Shared pool with Car 47.",
    },
    {
      id: "c3",
      teamId: "t1",
      make: "Ford",
      model: "Escort Mk2",
      year: 1980,
      number: "11",
      cls: "Historic Group 4",
      engine: "BDG/BDT",
      disp: "1.8L Pinto OHC (BDG)",
      gbox: "Hewland 5-spd Dog Engagement",
      tank: 100,
      lL100: 22.2,
      ssL100: 50,
      engEq: 3240,
      gbEq: 1800,
      engHr: 188,
      totalEq: 3240,
      grav: 80,
      tarm: 15,
      snow: 5,
      notes:
        "Full Group 4 historic spec. Fully seam-welded shell. BDG engine built by Brian Hart Engineering. Bilstein dampers. 4.5km/L liaison, 2km/L competitive. ZF limited-slip diff.",
    },
  ],
  events: [
    {
      id: "ev1",
      carId: "c1",
      name: "Safari Rally Kenya 2026",
      country: "Kenya",
      surface: "Gravel/Fesh-fesh",
      start: "2026-03-12",
      end: "2026-03-15",
      status: "active",
      mult: 2.5,
      ssKm: 313.99,
      liKm: 823.35,
      eqKm: 1607,
    },
  ],
  stages: [
    { id: "s1", evId: "ev1", tc: "TC0", name: "Parc Ferme OUT", type: "tc", km: 0, eq: 0, ord: 1 },
    { id: "s2", evId: "ev1", tc: "TC1", name: "Liaison to Camp Moran", type: "liaison", km: 40.82, eq: 40.82, ord: 2 },
    { id: "s3", evId: "ev1", tc: "SS1", name: "Camp Moran 1", type: "ss", km: 24.35, eq: 60.88, ord: 3, ms: null },
    { id: "s4", evId: "ev1", tc: "TC2", name: "Liaison to Mzabibu", type: "liaison", km: 44.65, eq: 44.65, ord: 4 },
    { id: "s5", evId: "ev1", tc: "SS2", name: "Mzabibu 1", type: "ss", km: 8.86, eq: 22.15, ord: 5, ms: 1122400 },
    { id: "s6", evId: "ev1", tc: "Flexi-A", name: "Flexi Service — WRTI Naivasha", type: "service", km: 0, eq: 0, ord: 6 },
    { id: "s7", evId: "ev1", tc: "SS4", name: "Loldia 1", type: "ss", km: 18.95, eq: 47.38, ord: 7, ms: null },
    { id: "s8", evId: "ev1", tc: "SS5", name: "Kengen Geothermal 1", type: "ss", km: 13.16, eq: 32.9, ord: 8, ms: null },
    { id: "s9", evId: "ev1", tc: "SS6", name: "Kedong 1", type: "ss", km: 13.79, eq: 34.48, ord: 9, ms: null },
    { id: "s10", evId: "ev1", tc: "SVC-B", name: "Service B — WRTI Naivasha", type: "service", km: 0, eq: 0, ord: 10 },
    { id: "s11", evId: "ev1", tc: "SS7", name: "Kedong 2", type: "ss", km: 13.79, eq: 34.48, ord: 11, ms: null },
    { id: "s12", evId: "ev1", tc: "SS8", name: "Kengen Geothermal 2", type: "ss", km: 13.16, eq: 32.9, ord: 12, ms: null },
    { id: "s13", evId: "ev1", tc: "SS9", name: "Loldia 2", type: "ss", km: 18.95, eq: 47.38, ord: 13, ms: null },
    { id: "s14", evId: "ev1", tc: "SS10", name: "Mzabibu 2", type: "ss", km: 8.86, eq: 22.15, ord: 14, ms: null },
    { id: "s15", evId: "ev1", tc: "SVC-C", name: "Service C — WRTI Naivasha", type: "service", km: 0, eq: 0, ord: 15 },
    { id: "s16", evId: "ev1", tc: "SS11", name: "Soysambu 1", type: "ss", km: 24.94, eq: 62.35, ord: 16, ms: null },
    { id: "s17", evId: "ev1", tc: "SS12", name: "Elmenteita 1 (Live TV)", type: "ss", km: 18.01, eq: 45.03, ord: 17, ms: null },
    { id: "s18", evId: "ev1", tc: "SS13", name: "Sleeping Warrior 1", type: "ss", km: 18.41, eq: 46.03, ord: 18, ms: null },
    { id: "s19", evId: "ev1", tc: "SS16", name: "Sleeping Warrior 2 (shortened)", type: "ss", km: 13.89, eq: 34.73, ord: 19, ms: null, note: "Shortened per Bulletin 7" },
    { id: "s20", evId: "ev1", tc: "SS20", name: "Hell's Gate (Power Stage)", type: "ss", km: 10.48, eq: 26.2, ord: 20, ms: null },
  ],
  parts: [
    { id: "p1", carId: "c1", name: "Front shock absorber LH", sys: "Suspension", pn: "SHK-F-LH-001", sup: "Reiger", int: 1200, used: 680 },
    { id: "p2", carId: "c1", name: "Front shock absorber RH", sys: "Suspension", pn: "SHK-F-RH-001", sup: "Reiger", int: 1200, used: 1148 },
    { id: "p3", carId: "c1", name: "Front wheel bearing LH", sys: "Drivetrain", pn: "WB-F-LH-001", sup: "SKF", int: 650, used: 643 },
    { id: "p4", carId: "c1", name: "Front wheel bearing RH", sys: "Drivetrain", pn: "WB-F-RH-001", sup: "SKF", int: 650, used: 610 },
    { id: "p5", carId: "c1", name: "Rear wheel bearing LH", sys: "Drivetrain", pn: "WB-R-LH-001", sup: "FAG", int: 800, used: 310 },
    { id: "p6", carId: "c1", name: "Front brake pads", sys: "Brakes", pn: "BP-F-001", sup: "Ferodo DS2500", int: 400, used: 387 },
    { id: "p7", carId: "c1", name: "Rear brake pads", sys: "Brakes", pn: "BP-R-001", sup: "Ferodo DS2500", int: 500, used: 210 },
    { id: "p8", carId: "c1", name: "Front ARB drop link LH", sys: "Suspension", pn: "ARB-DL-F-001", sup: "Whiteline", int: 600, used: 580 },
    { id: "p9", carId: "c1", name: "Engine (rebuild)", sys: "Engine", pn: "ENG-ASM-001", sup: "Subaru Sport", int: 10000, used: 847 },
    { id: "p10", carId: "c1", name: "Gearbox service", sys: "Gearbox", pn: "GB-ASM-001", sup: "Albins", int: 3000, used: 2140 },
    { id: "p11", carId: "c1", name: "CV boot front LH", sys: "Drivetrain", pn: "CVB-F-LH-001", sup: "GKN", int: 1000, used: 840 },
    { id: "p12", carId: "c1", name: "Air filter", sys: "Engine", pn: "ENG-AF-001", sup: "ITG", int: 500, used: 247 },
    { id: "p13", carId: "c1", name: "Front brake disc LH", sys: "Brakes", pn: "BD-F-LH-001", sup: "Brembo", int: 2000, used: 847 },
    { id: "p14", carId: "c1", name: "Rear shock absorber LH", sys: "Suspension", pn: "SHK-R-LH-001", sup: "Reiger", int: 1400, used: 420 },
  ],
  failures: [
    { id: "f1", carId: "c1", part: "Front ARB link LH", mode: "impact", stage: "SS-3", eq: 310, int: null, notes: "Hit rock on crest — link bent", date: "2026-04-18" },
    { id: "f2", carId: "c1", part: "Front wheel bearing LH", mode: "wear", stage: "Post-service", eq: 820, int: 820, notes: "End of service life", date: "2026-03-15" },
    { id: "f3", carId: "c1", part: "Rear driveshaft CV boot", mode: "wear", stage: "Post-event", eq: 990, int: 990, notes: "", date: "2025-11-20" },
    { id: "f4", carId: "c1", part: "Front shock absorber RH", mode: "impact", stage: "SS-6", eq: 580, int: null, notes: "Rock strike on landing — body contact", date: "2025-07-14" },
  ],
  consumables: [
    { id: "k1", carId: "c1", name: "Engine Oil 5W-40", cat: "Engine Oil", pn: "OIL-ENG", sup: "Castrol", spec: "Castrol Edge 5W-40", grade: "5W-40", intEq: 2000, lastEq: 1340, stockL: 6, minL: 6 },
    { id: "k2", carId: "c1", name: "Gearbox Oil", cat: "Gearbox Oil", pn: "OIL-GB", sup: "Motul", spec: "Motul Gear 300 75W-90", grade: "75W-90", intEq: 3000, lastEq: 2140, stockL: 3, minL: 6 },
    { id: "k3", carId: "c1", name: "Front Diff Oil", cat: "Diff Oil", pn: "OIL-DIFF-F", sup: "Motul", spec: "Motul Gear 300 75W-90", grade: "75W-90", intEq: 1500, lastEq: 1480, stockL: 1.2, minL: 1.2 },
    { id: "k4", carId: "c1", name: "Rear Diff Oil", cat: "Diff Oil", pn: "OIL-DIFF-R", sup: "Motul", spec: "Motul Gear 300 75W-90", grade: "75W-90", intEq: 1500, lastEq: 1250, stockL: 1.2, minL: 1.2 },
    { id: "k5", carId: "c1", name: "Brake Fluid DOT 5.1", cat: "Brake Fluid", pn: "FLD-BRK", sup: "Castrol", spec: "Castrol SRF Racing", grade: "DOT 5.1", intEq: null, perEv: true, stockL: 0.5, minL: 1 },
    { id: "k6", carId: "c1", name: "Coolant", cat: "Coolant", pn: "FLD-CLT", sup: "Comma", spec: "Comma Xstream G48 50:50", grade: "G48", intEq: 5000, lastEq: 2200, stockL: 8, minL: 8 },
  ],
  safety: [
    { id: "sa1", carId: "c1", name: "Driver Harness Sparco 6pt", cat: "Harness", serial: "SP-2021-0847", homo: "FIA 8853-2016", mfg: "2021-03-01", exp: "2026-03-01" },
    { id: "sa2", carId: "c1", name: "Co-driver Harness Sparco 6pt", cat: "Harness", serial: "SP-2022-1024", homo: "FIA 8853-2016", mfg: "2022-06-01", exp: "2027-06-01" },
    { id: "sa3", carId: "c1", name: "Driver Helmet Bell HP77", cat: "Helmet", serial: "BL-HP77-3341", homo: "FIA 8860-2018", mfg: "2022-01-01", exp: "2027-01-01" },
    { id: "sa4", carId: "c1", name: "Driver Suit Sparco X-Light", cat: "Suit", serial: "SP-XL-4421", homo: "FIA 8856-2018", mfg: "2021-06-01", exp: "2026-06-01" },
    { id: "sa5", carId: "c1", name: "Roll Cage FIA Passport", cat: "Cage", serial: "CAGE-47-001", homo: "FIA App J", mfg: "2020-01-01", exp: "2025-12-31" },
    { id: "sa6", carId: "c1", name: "Fire Suppression System", cat: "Fire System", serial: "FS-2023-0044", homo: "FIA 8865-2015", mfg: "2023-08-01", exp: "2025-08-01" },
    { id: "sa7", carId: "c1", name: "Competition Licence Driver", cat: "Licence", serial: "KMF-2026-0147", homo: "KMF/FIA", mfg: "2026-01-01", exp: "2026-12-31" },
    { id: "sa8", carId: "c1", name: "FIA Fuel Cell Bladder ATL", cat: "Fuel Cell", serial: "ATL-BLD-47", homo: "FIA FT3.5", mfg: "2019-01-01", exp: "2029-01-01" },
    { id: "sa9", carId: "c1", name: "HANS Device Driver", cat: "HANS", serial: "HANS-2022-884", homo: "FIA 8858-2010", mfg: "2022-03-01", exp: "2027-03-01" },
  ],
  inventory: [
    { id: "i1", tId: "t1", name: "Wheel bearing (front)", pn: "WB-F-001", sup: "SKF", rCar: 0, mCar: 1, van: 2, pool: 2, min: 4 },
    { id: "i2", tId: "t1", name: "Brake pads (front)", pn: "BP-F-001", sup: "Ferodo DS2500", rCar: 1, mCar: 0, van: 2, pool: 0, min: 4 },
    { id: "i3", tId: "t1", name: "ARB drop link front", pn: "ARB-DL-001", sup: "Whiteline", rCar: 2, mCar: 0, van: 4, pool: 0, min: 4 },
    { id: "i4", tId: "t1", name: "Front shock absorber", pn: "SHK-F-001", sup: "Reiger", rCar: 0, mCar: 0, van: 1, pool: 1, min: 2 },
    { id: "i5", tId: "t1", name: "CV boot kit front", pn: "CVB-F-001", sup: "GKN", rCar: 0, mCar: 1, van: 2, pool: 1, min: 4 },
    { id: "i6", tId: "t1", name: "Engine oil 5W-40 (L)", pn: "OIL-ENG-5W40", sup: "Castrol", rCar: 0, mCar: 0, van: 12, pool: 0, min: 18 },
    { id: "i7", tId: "t1", name: "Gearbox oil 75W-90 (L)", pn: "OIL-GB", sup: "Motul", rCar: 0, mCar: 0, van: 3, pool: 0, min: 9 },
    { id: "i8", tId: "t1", name: "Brake fluid DOT5.1 (L)", pn: "FLD-BRK", sup: "Castrol SRF", rCar: 1, mCar: 0, van: 1, pool: 0, min: 2 },
  ],
  equipment: [
    { id: "eq1", tId: "t1", cat: "SE-07", name: "Torque wrench 0-100 Nm", pn: "TW-100-001", sup: "Snap-on", serial: "SO-TW-4421", loc: "Service Van", insp: "2026-08-01", cert: "CERT-2025-441" },
    { id: "eq2", tId: "t1", cat: "SE-08", name: "Torque wrench 100-400 Nm", pn: "TW-400-001", sup: "Norbar", serial: "NB-TW-1847", loc: "Service Van", insp: "2026-08-01", cert: "CERT-2025-442" },
    { id: "eq3", tId: "t1", cat: "SE-10", name: "Timing light", pn: "TLIGHT-001", sup: "Sealey", serial: "SY-TL-0091", loc: "Service Van", insp: "2027-01-01", cert: "" },
    { id: "eq4", tId: "t1", cat: "SE-01", name: "Hydraulic floor jack 3T", pn: "JACK-HYD-3T-001", sup: "Sealey", serial: "SY-J3T-2201", loc: "Service Van", insp: "2026-11-01", cert: "" },
    { id: "eq5", tId: "t1", cat: "SE-02", name: "Hi-lift jack", pn: "JACK-HL-001", sup: "Hi-Lift", serial: "HL-48-0047", loc: "Rally Car", insp: "", cert: "" },
    { id: "eq6", tId: "t1", cat: "SE-21", name: "Tyre pressure gauge", pn: "TPGAUGE-001", sup: "Longacre", serial: "LA-TP-3301", loc: "Service Van", insp: "2026-09-01", cert: "CERT-2026-101" },
    { id: "eq7", tId: "t1", cat: "SE-31", name: "Engine crane 1T", pn: "CRANE-001", sup: "Sealey", serial: "SY-CR-0881", loc: "Workshop", insp: "2026-06-01", cert: "LOLER-2025-88" },
  ],
};

