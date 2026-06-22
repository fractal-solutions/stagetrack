import { useEffect, useState } from "react";
import { Badge, Button, EmptyState, Input, Modal, SectionHeader, Select } from "../components/ui";
import { fmtTime, uid } from "../lib/stagetrack";
import type { PageProps } from "./types";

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
  }, [car.id]);

  const event = events.find((entry: any) => entry.id === selId);
  const stages = event ? store.stages.filter((stage: any) => stage.evId === event.id).sort((a: any, b: any) => a.ord - b.ord) : [];
  const ssStages = stages.filter((stage: any) => stage.type === "ss");
  const timerValue = timerRunning && timerStartedAt !== null ? timerNow - timerStartedAt : timerElapsed;

  const completedSS = ssStages.filter((s: any) => s.ms != null && !s.cancelled).length;
  const cancelledCount = ssStages.filter((s: any) => s.cancelled).length;
  const totalLiaisonKm = stages.filter((s: any) => s.type === "liaison" && !s.cancelled).reduce((sum: number, s: any) => sum + (s.km || 0), 0);
  const progressPct = ssStages.length > 0 ? (completedSS / ssStages.length) * 100 : 0;

  useEffect(() => {
    setTimerMode(Boolean(event?.timerMode));
    setTimerRunning(Boolean(event?.timerRunning));
    setTimerStartedAt(typeof event?.timerStartedAt === "number" ? event.timerStartedAt : null);
    setTimerElapsed(typeof event?.timerElapsed === "number" ? event.timerElapsed : 0);
    setTimerNow(Date.now());
  }, [event?.id, event?.timerMode, event?.timerRunning, event?.timerStartedAt, event?.timerElapsed]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => { setTimerNow(Date.now()); }, [timerStartedAt]);

  function splitCsvLine(line: string) {
    const cells: string[] = [];
    let current = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && line[i - 1] !== "\\") { quoted = !quoted; continue; }
      if (c === "," && !quoted) { cells.push(current.trim()); current = ""; continue; }
      current += c;
    }
    cells.push(current.trim());
    return cells;
  }

  function parseImportedStages(input: string) {
    const t = input.trim();
    if (!t) return [] as any[];
    if (t.startsWith("{") || t.startsWith("[")) {
      const p = JSON.parse(t);
      const rows = Array.isArray(p) ? p : p.stages || p.rows || [];
      return rows.map((r: any, i: number) => ({
        tc: r.tc || r.ref || r.code || `S${i + 1}`, name: r.name || r.stage || `Stage ${i + 1}`,
        type: String(r.type || r.kind || "ss").toLowerCase(), km: parseFloat(r.km ?? r.distance ?? 0) || 0,
        eq: r.eq !== undefined ? parseFloat(r.eq) || 0 : undefined, ord: parseInt(r.ord ?? String(i + 1)) || i + 1,
        note: r.note || r.notes || "", ms: r.ms ? parseInt(r.ms) || null : null,
      }));
    }
    const lines = t.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const headers = splitCsvLine(lines[0]).map((v) => v.toLowerCase());
    return lines.slice(1).map((line, i) => {
      const vals = splitCsvLine(line);
      const row: Record<string, string> = {};
      headers.forEach((h, hi) => { row[h] = vals[hi] || ""; });
      return {
        tc: row.tc || row.ref || `S${i + 1}`, name: row.name || `Stage ${i + 1}`,
        type: String(row.type || "ss").toLowerCase(), km: parseFloat(row.km || row.distance || "0") || 0,
        eq: row.eq ? parseFloat(row.eq) || 0 : undefined, ord: parseInt(row.ord || String(i + 1)) || i + 1,
        note: row.note || row.notes || "", ms: row.ms ? parseInt(row.ms) || null : null,
      };
    });
  }

  function addEvent() {
    const eq = (parseFloat(String(form.ssKm)) || 0) * (parseFloat(String(form.mult)) || 2.5) + (parseFloat(String(form.liKm)) || 0);
    const eventData = { ...form, id: uid(), carId: car.id, status: "upcoming", eqKm: Math.round(eq) };
    updateStore((s) => ({ ...s, events: s.events.concat([eventData]) }));
    setSelId(eventData.id);
    setShowAdd(false);
    notify("Event added", form.name);
  }

  function syncTimer(fields: Record<string, any>) {
    if (!event) return;
    updateStore((s) => ({
      ...s, events: s.events.map((e: any) => (e.id === event.id ? { ...e, ...fields } : e)),
    }));
  }

  function computeStageDuration(stage: any, eventMs: number) {
    const prev = stages.filter((s: any) => s.ord < stage.ord && s.ms != null && !s.cancelled).sort((a: any, b: any) => b.ord - a.ord)[0];
    return eventMs - (prev?.ms || 0);
  }

  function logTime(stage: any) {
    const [m, s] = tInput.split(":");
    const ms = Math.round(((parseFloat(m) || 0) * 60 + (parseFloat(s) || 0)) * 1000);
    const dur = computeStageDuration(stage, ms);
    const eq = stage.eq || 0;
    updateStore((c) => ({
      ...c,
      stages: c.stages.map((e: any) => e.id === stage.id ? { ...e, ms, stageDuration: dur, completedAt: new Date().toISOString() } : e),
      cars: c.cars.map((ca: any) => ca.id === car.id ? { ...ca, totalEq: (ca.totalEq || 0) + eq } : ca),
      parts: c.parts.map((p: any) => p.carId === car.id ? { ...p, used: p.used + eq } : p),
    }));
    setLogId(null); setTInput("");
    notify("Stage logged", `${stage.name}: ${fmtTime(dur)} (+${eq} Eq.km to all parts)`);
  }

  function logStageTime(stage: any, eventMs: number) {
    const dur = computeStageDuration(stage, eventMs);
    const eq = stage.eq || 0;
    updateStore((c) => ({
      ...c,
      stages: c.stages.map((e: any) => e.id === stage.id ? { ...e, ms: eventMs, stageDuration: dur, completedAt: new Date().toISOString() } : e),
      cars: c.cars.map((ca: any) => ca.id === car.id ? { ...ca, totalEq: (ca.totalEq || 0) + eq } : ca),
      parts: c.parts.map((p: any) => p.carId === car.id ? { ...p, used: p.used + eq } : p),
    }));
    notify("Stage logged", `${stage.name}: ${fmtTime(dur)} (+${eq} Eq.km to all parts)`);
  }

  function resetStage(id: string) {
    const stage = stages.find((s: any) => s.id === id);
    if (!stage) return;
    const eq = stage.eq || 0;
    updateStore((c) => ({
      ...c,
      stages: c.stages.map((e: any) => e.id === id ? { ...e, ms: null, stageDuration: null, completedAt: null } : e),
      cars: c.cars.map((ca: any) => ca.id === car.id ? { ...ca, totalEq: Math.max(0, (ca.totalEq || 0) - eq) } : ca),
      parts: c.parts.map((p: any) => p.carId === car.id ? { ...p, used: Math.max(0, p.used - eq) } : p),
    }));
    notify("Stage reset", stage.name);
  }

  function cancelStage(id: string) {
    const stage = stages.find((s: any) => s.id === id);
    const eq = stage?.eq || 0;
    updateStore((c) => ({
      ...c,
      stages: c.stages.map((e: any) => e.id === id
        ? { ...e, cancelled: true, ms: null, stageDuration: null, completedAt: null, _origKm: e._origKm ?? e.km, _origEq: e._origEq ?? e.eq, km: 0, eq: 0 } : e),
      cars: c.cars.map((ca: any) => ca.id === car.id ? { ...ca, totalEq: Math.max(0, (ca.totalEq || 0) - eq) } : ca),
      parts: c.parts.map((p: any) => p.carId === car.id ? { ...p, used: Math.max(0, p.used - eq) } : p),
    }));
    notify("Stage cancelled");
  }

  function uncancelStage(id: string) {
    const stage = stages.find((s: any) => s.id === id);
    if (!stage) return;
    updateStore((c) => ({
      ...c,
      stages: c.stages.map((e: any) => e.id === id
        ? { ...e, cancelled: false, km: e._origKm ?? e.km, eq: e._origEq ?? e.eq, _origKm: undefined, _origEq: undefined } : e),
    }));
    notify("Stage restored", stage.name);
  }

  function startTimer() {
    if (timerRunning) return;
    const startedAt = Date.now() - timerElapsed;
    setTimerStartedAt(startedAt); setTimerNow(Date.now()); setTimerRunning(true); setTimerMode(true);
    syncTimer({ timerMode: true, timerRunning: true, timerStartedAt: startedAt, timerElapsed });
  }

  function pauseTimer() {
    if (!timerRunning || timerStartedAt === null) return;
    const elapsed = Date.now() - timerStartedAt;
    setTimerElapsed(elapsed); setTimerRunning(false); setTimerNow(Date.now());
    syncTimer({ timerMode: true, timerRunning: false, timerStartedAt: null, timerElapsed: elapsed });
  }

  function resetTimer() {
    setTimerMode(false); setTimerRunning(false); setTimerStartedAt(null); setTimerElapsed(0); setTimerNow(Date.now());
    syncTimer({ timerMode: false, timerRunning: false, timerStartedAt: null, timerElapsed: 0 });
  }

  function finishEvent() {
    // Pause timer if running
    if (timerRunning && timerStartedAt !== null) {
      const elapsed = Date.now() - timerStartedAt;
      setTimerElapsed(elapsed);
      setTimerRunning(false);
      setTimerNow(Date.now());
      syncTimer({
        timerMode: true,
        timerRunning: false,
        timerStartedAt: null,
        timerElapsed: elapsed,
        status: "completed",
        completedAt: new Date().toISOString(),
      });
    } else {
      syncTimer({
        status: "completed",
        completedAt: new Date().toISOString(),
      });
    }
    notify("🏁 Event finished!", `${event?.name} — completed`);
  }

  function handleStageLog(stage: any) {
    if (timerMode && timerValue > 0) { logStageTime(stage, Math.round(timerValue)); return; }
    setLogId(stage.id); setTInput("");
  }

  function importItinerary() {
    let input: any[];
    try { input = parseImportedStages(importText); }
    catch (err) { notify("Import failed", err instanceof Error ? err.message : "Invalid data", "err"); return; }
    if (!input.length) { notify("Import failed", "Paste JSON or CSV first", "err"); return; }
    const eid = uid();
    const ns = input.map((r, i) => {
      const type = r.type === "service" ? "service" : r.type === "liaison" || r.type === "tc" ? "liaison" : "ss";
      const eq = r.eq !== undefined ? r.eq : type === "ss" ? r.km * (parseFloat(String(importForm.mult)) || 2.5) : 0;
      return { id: uid(), evId: eid, tc: r.tc, name: r.name, type, km: r.km, eq: Math.round(eq * 10) / 10, ord: r.ord || i + 1, note: r.note || "", ms: r.ms ?? null };
    });
    const teq = Math.round(ns.reduce((s, x) => s + (x.eq || 0), 0) * 10) / 10;
    const ssk = Math.round(ns.filter((x) => x.type === "ss").reduce((s, x) => s + (x.km || 0), 0) * 100) / 100;
    const lik = Math.round(ns.filter((x) => x.type !== "ss").reduce((s, x) => s + (x.km || 0), 0) * 100) / 100;
    const ed = { id: eid, carId: car.id, status: "upcoming", eqKm: teq, ssKm: ssk, liKm: lik, mult: importForm.mult, ...importForm };
    updateStore((c) => ({ ...c, events: c.events.concat([ed]), stages: c.stages.concat(ns) }));
    setSelId(eid); setShowImport(false); setImportText("");
    notify("Itinerary imported", importForm.name || "Event created");
  }

  const timerSecs = Math.floor(timerValue / 1000);
  const timerMs = String(Math.floor((timerValue % 1000) / 10)).padStart(2, "0");

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <SectionHeader title="Events" />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {events.length > 1 && (
            <select className="fi" value={selId} onChange={(e) => setSelId(e.target.value)} style={{ width: 200, height: 34, fontSize: 12, padding: "0 8px" }}>
              {events.map((ev: any) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </select>
          )}
          <Button onClick={() => setShowImport(true)}>Import</Button>
          <Button icon="plus" red onClick={() => setShowAdd(true)}>Add Event</Button>
        </div>
      </div>

      {event ? (
        <div>
          {/* Event Header Card */}
          <div className="ev-header">
            <div className="ev-header-title">{event.name}</div>
            <div className="ev-header-sub">
              <span><span className="ev-chip-dot" style={{ background: "var(--green)" }} /> {event.status.toUpperCase()}</span>
              <span>{event.country}</span>
              <span>{event.surface}</span>
              <span>{event.start} – {event.end}</span>
              <span>×{event.mult}</span>
            </div>
          </div>

          {/* Skeuomorphic Timer */}
          <div className="ev-timer-wrap event-timer-sticky">
            <div className="ev-timer-top">
              <div className="ev-timer-label">Event Stopwatch</div>
              <div className="ev-timer-status">
                <div className={`ev-timer-dot ${timerRunning ? "active" : timerMode ? "paused" : ""}`} />
                <div className="ev-timer-status-text">{timerRunning ? "Running" : timerMode ? "Paused" : "Stopped"}</div>
              </div>
            </div>

            <div className="ev-timer-display">
              <div className={`ev-timer-value ${timerRunning ? "running" : timerMode ? "paused" : ""}`}>
                {fmtTime(timerValue)}
              </div>
              <div className="ev-timer-ms">.{timerMs}</div>
            </div>

            <div className="ev-timer-progress">
              <div className="ev-timer-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="ev-timer-controls">
              {!timerRunning ? (
                <button className="ev-timer-btn ev-timer-btn-start" onClick={startTimer}>
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="5,3 19,12 5,21" /></svg>
                  Start
                </button>
              ) : (
                <button className="ev-timer-btn ev-timer-btn-pause" onClick={pauseTimer}>
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                  Pause
                </button>
              )}
              {timerMode && (
                <button className="ev-timer-btn ev-timer-btn-reset" onClick={resetTimer}>Reset</button>
              )}
              {timerMode && event?.status !== "completed" && (
                <button className="ev-timer-btn" onClick={finishEvent} style={{ background: "var(--text)", color: "var(--bg2)", border: "1px solid var(--border2)" }}>
                  🏁 Finish
                </button>
              )}
              {event?.status === "completed" && (
                <Badge tone="green" style={{ fontSize: 11, padding: "4px 10px" }}>🏁 COMPLETED</Badge>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="ev-stats">
            {[
              { label: "SS Distance", value: `${event.ssKm} km`, color: "var(--red)" },
              { label: "Liaison", value: `${totalLiaisonKm.toFixed(1)} km`, color: "var(--blue)" },
              { label: "Completed", value: `${completedSS}/${ssStages.length}`, color: "var(--green)" },
              { label: "Cancelled", value: String(cancelledCount), color: cancelledCount > 0 ? "var(--amber)" : "var(--text3)" },
              { label: "Eq.km", value: String(event.eqKm), color: "var(--amber)" },
            ].map(({ label, value, color }) => (
              <div key={label} className="ev-stat">
                <div className="ev-stat-label">{label}</div>
                <div className="ev-stat-value" style={{ color }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Itinerary */}
          <div className="ev-itinerary">
            <div className="ev-itinerary-header">
              <div className="ev-itinerary-title">Itinerary</div>
              <div className="ev-itinerary-legend">
                <div className="ev-itinerary-legend-item"><div className="ev-itinerary-legend-dot" style={{ background: "var(--red)" }} /> SS</div>
                <div className="ev-itinerary-legend-item"><div className="ev-itinerary-legend-dot" style={{ background: "var(--amber)" }} /> Service</div>
                <div className="ev-itinerary-legend-item"><div className="ev-itinerary-legend-dot" style={{ background: "var(--blue)" }} /> Liaison</div>
              </div>
            </div>

            {stages.map((stage: any) => {
              const isCompleted = stage.ms != null && !stage.cancelled;
              const isCancelled = stage.cancelled;
              const isService = stage.type === "service";
              const isSS = stage.type === "ss";

              // Service stage — full row with log capability
              if (isService) {
                return (
                  <div key={stage.id} className="ev-stage" style={isCancelled ? { opacity: 0.4 } : { background: "rgba(245,158,11,.03)" }}>
                    <div className={`ev-stage-num service ${isCompleted ? "completed" : ""}`}>
                      {isCompleted ? "✓" : "⛽"}
                    </div>
                    <div className="ev-stage-info">
                      <div className="ev-stage-name" style={{ color: "var(--amber)", fontWeight: 600, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" as const }}>
                        {stage.name}
                      </div>
                    </div>
                    <div className="ev-stage-meta">
                      <Badge tone="amber">SERVICE</Badge>
                    </div>
                    <div className="ev-stage-time">
                      {isCompleted ? (
                        <>
                          <div className="ev-stage-time-val" style={{ color: "var(--green)" }}>{fmtTime(stage.stageDuration || 0)}</div>
                          <div className="ev-stage-time-event">Event: {fmtTime(stage.ms)}</div>
                        </>
                      ) : (
                        <div style={{ fontSize: 10, color: "var(--text3)" }}>—</div>
                      )}
                    </div>
                    <div className="ev-stage-actions">
                      {!isCompleted ? (
                        <Button small onClick={() => handleStageLog(stage)}>
                          {timerMode && timerValue > 0 ? "Capture" : "Log time"}
                        </Button>
                      ) : (
                        <>
                          <Button small onClick={() => handleStageLog(stage)}>Re-log</Button>
                          <Button small onClick={() => resetStage(stage.id)} style={{ color: "var(--amber)", border: "1px solid rgba(245,158,11,.3)", background: "none" }}>Reset</Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={stage.id} className="ev-stage" style={isCancelled ? { opacity: 0.4 } : {}}>
                  <div className={`ev-stage-num ${isSS ? "ss" : "liaison"} ${isCompleted ? "completed" : ""} ${isCancelled ? "cancelled" : ""}`}>
                    {isCompleted ? "✓" : stage.tc}
                  </div>

                  <div className="ev-stage-info">
                    <div className="ev-stage-type-badge" style={{ display: "none" }}>
                      <Badge tone={isSS ? "red" : "blue"}>{isSS ? "SS" : "LC"}</Badge>
                    </div>
                    <div className={`ev-stage-name ${isCancelled ? "cancelled" : ""}`}>{stage.name}</div>
                    {stage.note && <div className="ev-stage-note">{stage.note}</div>}
                  </div>

                  <div className="ev-stage-meta">
                    <div className="ev-stage-km" style={{ color: isSS ? "var(--red)" : "var(--blue)" }}>{stage.km} km</div>
                    {isSS && <div className="ev-stage-eq">Eq: {stage.eq}</div>}
                    {!isSS && <div className="ev-stage-eq">liaison</div>}
                  </div>

                  <div className="ev-stage-time">
                    {isCompleted ? (
                      <>
                        <div className="ev-stage-time-val" style={{ color: "var(--green)" }}>{fmtTime(stage.stageDuration || 0)}</div>
                        <div className="ev-stage-time-event">Event: {fmtTime(stage.ms)}</div>
                      </>
                    ) : isCancelled ? (
                      <div style={{ fontSize: 11, color: "var(--amber)", fontWeight: 500 }}>CANCELLED</div>
                    ) : (
                      <div style={{ fontSize: 10, color: "var(--text3)" }}>—</div>
                    )}
                  </div>

                  <div className="ev-stage-actions">
                    {!isCompleted && !isCancelled && (
                      <Button small onClick={() => handleStageLog(stage)}>
                        {timerMode && timerValue > 0 ? "Capture" : "Log time"}
                      </Button>
                    )}
                    {isCompleted && (
                      <>
                        <Button small onClick={() => handleStageLog(stage)}>Re-log</Button>
                        <Button small onClick={() => resetStage(stage.id)} style={{ color: "var(--amber)", border: "1px solid rgba(245,158,11,.3)", background: "none" }}>Reset</Button>
                      </>
                    )}
                    {isCancelled && (
                      <Button small onClick={() => uncancelStage(stage.id)} style={{ color: "var(--green)", border: "1px solid rgba(34,197,94,.3)", background: "none" }}>Restore</Button>
                    )}
                    {!isCancelled && !isCompleted && (
                      <button className="icon-button" title="Cancel" onClick={() => cancelStage(stage.id)} style={{ color: "var(--text3)" }}>×</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <EmptyState icon="🏁" title="No events yet" action={<Button red onClick={() => setShowAdd(true)}>Add Event</Button>} />
      )}

      {/* Log Time Modal */}
      {logId && (() => {
        const cs = stages.find((e: any) => e.id === logId);
        if (!cs) return null;
        const [m, s] = tInput.split(":");
        const pvMs = Math.round(((parseFloat(m) || 0) * 60 + (parseFloat(s) || 0)) * 1000);
        const pvDur = computeStageDuration(cs, pvMs);
        return (
          <Modal title="Log Stage Time" onClose={() => { setLogId(null); setTInput(""); }} onSave={() => logTime(cs)} saveLabel="Log Time">
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Stage</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>{cs.tc} — {cs.name}</div>
              {cs.type === "ss" && <div style={{ fontSize: 12, color: "var(--text2)" }}><span style={{ color: "var(--red)" }}>{cs.km} km</span> · {cs.eq} Eq.km</div>}
              {cs.type === "liaison" && <div style={{ fontSize: 12, color: "var(--text2)" }}><span style={{ color: "var(--blue)" }}>{cs.km} km</span> Liaison</div>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              {timerMode && timerValue > 0 ? (
                <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>LIVE TIMER</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 26, color: "var(--green)" }}>{fmtTime(timerValue)}</div>
                  <Button small red onClick={() => { logStageTime(cs, Math.round(timerValue)); setLogId(null); setTInput(""); }} style={{ marginTop: 8, width: "100%", justifyContent: "center" }}>Use Timer</Button>
                </div>
              ) : (
                <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>MANUAL ENTRY</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.5 }}>Enter event elapsed time below.</div>
                </div>
              )}
              <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>STAGE TIME</div>
                <div style={{ fontFamily: "var(--fh)", fontSize: 26, color: tInput ? "var(--green)" : "var(--text3)" }}>{tInput ? fmtTime(pvDur) : "—"}</div>
                <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 4 }}>Duration for this stage</div>
              </div>
            </div>
            <Input label="Event Elapsed Time (MM:SS)" placeholder="e.g. 5:30" value={tInput} onChange={setTInput} />
          </Modal>
        );
      })()}

      {/* Add Event Modal */}
      {showAdd && (
        <Modal title="Add Event" onClose={() => setShowAdd(false)} onSave={addEvent}>
          <div className="fg2">
            <Input label="Event name" value={form.name} onChange={(v) => setForm((p) => ({ ...p, name: v }))} placeholder="Rally name" />
            <Input label="Country" value={form.country} onChange={(v) => setForm((p) => ({ ...p, country: v }))} placeholder="Sweden" />
            <Select label="Surface" value={form.surface} onChange={(v) => setForm((p) => ({ ...p, surface: v }))} options={["Gravel", "Asphalt", "Mixed"]} />
            <Input label="Start date" type="date" value={form.start} onChange={(v) => setForm((p) => ({ ...p, start: v }))} />
            <Input label="End date" type="date" value={form.end} onChange={(v) => setForm((p) => ({ ...p, end: v }))} />
            <Input label="Time multiplier" type="number" value={String(form.mult)} onChange={(v) => setForm((p) => ({ ...p, mult: parseFloat(v) || 1 }))} placeholder="2.5" />
          </div>
        </Modal>
      )}

      {/* Import Modal */}
      {showImport && (
        <Modal title="Import Itinerary" onClose={() => setShowImport(false)} onSave={importItinerary}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "var(--text2)", marginBottom: 8, lineHeight: 1.5 }}>Paste JSON or CSV. CSV headers: TC, Name, Type (ss/service/liaison), KM, EQ</div>
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)} className="fi" style={{ minHeight: 180, fontSize: 12, fontFamily: "var(--fm)" }}
              placeholder={"SS1,Camp Moran 1,ss,24.35,60.88\nSS2,Mzabibu 1,ss,8.86,22.15\nSERVICE,Service A,service,0,0"} />
          </div>
          <div className="fg2">
            <Input label="Event name (optional)" value={importForm.name} onChange={(v) => setImportForm((p) => ({ ...p, name: v }))} />
            <Input label="Country (optional)" value={importForm.country} onChange={(v) => setImportForm((p) => ({ ...p, country: v }))} />
            <Select label="Surface" value={importForm.surface} onChange={(v) => setImportForm((p) => ({ ...p, surface: v }))} options={["Gravel", "Asphalt", "Gravel/Fesh-fesh", "Mixed"]} />
          </div>
        </Modal>
      )}
    </div>
  );
}
