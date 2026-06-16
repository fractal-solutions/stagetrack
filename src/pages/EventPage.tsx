import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  Select,
  StatCard,
} from "../components/ui";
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

    // Calculate stage duration: time elapsed since last completed stage
    const previousCompletedStage = stages
      .filter((s: any) => s.ord < stage.ord && s.ms !== null && s.ms !== undefined && !s.cancelled)
      .sort((a: any, b: any) => b.ord - a.ord)[0];

    const previousMs = previousCompletedStage?.ms || 0;
    const stageDuration = ms - previousMs;
    const stageEq = stage.eq || 0;

    updateStore((current) => ({
      ...current,
      stages: current.stages.map((entry: any) =>
        entry.id === stage.id
          ? { ...entry, ms, stageDuration, completedAt: new Date().toISOString() }
          : entry
      ),
      cars: current.cars.map((c: any) =>
        c.id === car.id ? { ...c, totalEq: (c.totalEq || 0) + stageEq } : c
      ),
    }));
    setLogId(null);
    setTInput("");

    const stageTimeDisplay = fmtTime(stageDuration);
    notify("Stage logged", `${stage.name}: ${stageTimeDisplay} (Event timer: ${tInput})`);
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
    // Calculate stage duration: time elapsed since last completed stage
    const previousCompletedStage = stages
      .filter((s: any) => s.ord < stage.ord && s.ms !== null && s.ms !== undefined && !s.cancelled)
      .sort((a: any, b: any) => b.ord - a.ord)[0];

    const previousMs = previousCompletedStage?.ms || 0;
    const stageDuration = ms - previousMs;
    const stageEq = stage.eq || 0;

    updateStore((current) => ({
      ...current,
      stages: current.stages.map((entry: any) =>
        entry.id === stage.id
          ? { ...entry, ms, stageDuration, completedAt: new Date().toISOString() }
          : entry
      ),
      cars: current.cars.map((c: any) =>
        c.id === car.id ? { ...c, totalEq: (c.totalEq || 0) + stageEq } : c
      ),
    }));

    const stageTimeDisplay = fmtTime(stageDuration);
    notify("Stage logged", `${stage.name}: ${stageTimeDisplay} (Event timer: ${fmtTime(ms)})`);
  }

  function handleStageLog(stage: any) {
    if (timerMode && timerValue > 0) {
      logStageTime(stage, Math.round(timerValue), "timer");
      return;
    }
    setLogId(stage.id);
    setTInput("");
  }

  function importItinerary() {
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
                  <div style={{ minWidth: 120, textAlign: "right" }}>
                    {stage.ms ? (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                        <span style={{ fontFamily: "var(--fh)", fontSize: 13, fontWeight: 600, color: "var(--green)" }}>
                          {fmtTime(stage.stageDuration || 0)}
                        </span>
                        <span style={{ fontFamily: "var(--fm)", fontSize: 11, color: "var(--text3)" }}>
                          Event: {fmtTime(stage.ms)}
                        </span>
                      </div>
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
        (() => {
          const currentStage = stages.find((entry: any) => entry.id === logId);
          const previousCompletedStage = stages
            .filter((s: any) => s.ord < currentStage?.ord && s.ms !== null && s.ms !== undefined && !s.cancelled)
            .sort((a: any, b: any) => b.ord - a.ord)[0];
          const [minsRaw, secsRaw] = tInput.split(":");
          const mins = parseFloat(minsRaw) || 0;
          const secs = parseFloat(secsRaw) || 0;
          const previewMs = Math.round((mins * 60 + secs) * 1000);
          const previewStageDuration = previewMs - (previousCompletedStage?.ms || 0);
          return (
            <Modal
              title="Log Stage Time"
              onClose={() => { setLogId(null); setTInput(""); }}
              onSave={() => {
                if (currentStage) logTime(currentStage);
              }}
              saveLabel="Log Time"
            >
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 13, color: "var(--text3)", marginBottom: 4 }}>STAGE</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>
                  {currentStage?.tc} — {currentStage?.name}
                </div>
                {currentStage?.type === "ss" && (
                  <div style={{ fontSize: 12, color: "var(--text2)" }}>
                    <span style={{ color: "var(--red)" }}>{currentStage?.km} km</span> SS · {currentStage?.eq} Eq.km
                  </div>
                )}
                {currentStage?.type === "liaison" && (
                  <div style={{ fontSize: 12, color: "var(--text2)" }}>
                    <span style={{ color: "var(--blue)" }}>{currentStage?.km} km</span> Liaison
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                {timerMode && timerValue > 0 ? (
                  <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                    <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>EVENT TIMER</div>
                    <div style={{ fontFamily: "var(--fh)", fontSize: 24, color: "var(--amber)", fontWeight: 600 }}>
                      {fmtTime(timerValue)}
                    </div>
                    <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 4 }}>Tap "Use Timer" to capture</div>
                    <Button small red onClick={() => { if (currentStage) { logStageTime(currentStage, Math.round(timerValue), "timer"); setLogId(null); setTInput(""); } }} style={{ marginTop: 8, width: "100%" }}>
                      Use Timer ({fmtTime(timerValue)})
                    </Button>
                  </div>
                ) : (
                  <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                    <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>MANUAL ENTRY</div>
                    <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.5 }}>
                      Enter the event elapsed time below.
                    </div>
                  </div>
                )}
                <div style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, padding: 12 }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", fontWeight: 500, marginBottom: 6 }}>STAGE TIME</div>
                  <div style={{ fontFamily: "var(--fh)", fontSize: 24, color: "var(--green)", fontWeight: 600 }}>
                    {tInput ? fmtTime(previewStageDuration) : "—"}
                  </div>
                  <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 4 }}>This stage only</div>
                </div>
              </div>

              <Input
                label="Event Elapsed Time (MM:SS)"
                placeholder="5:30"
                value={tInput}
                onChange={setTInput}
              />
            </Modal>
          );
        })
      ) : null}

      {showAdd ? (
        <Modal title="Add Event" onClose={() => setShowAdd(false)} onSave={addEvent}>
          <div className="fg2">
            <Input label="Event name" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} placeholder="Rally name" />
            <Input label="Country" value={form.country} onChange={(value) => setForm((prev) => ({ ...prev, country: value }))} placeholder="Sweden" />
            <Select label="Surface" value={form.surface} onChange={(value) => setForm((prev) => ({ ...prev, surface: value }))} options={["Gravel", "Asphalt", "Mixed"]} />
            <Input label="Start date" type="date" value={form.start} onChange={(value) => setForm((prev) => ({ ...prev, start: value }))} />
            <Input label="End date" type="date" value={form.end} onChange={(value) => setForm((prev) => ({ ...prev, end: value }))} />
            <Input label="Time multiplier" type="number" step="0.1" value={String(form.mult)} onChange={(value) => setForm((prev) => ({ ...prev, mult: parseFloat(value) || 1 }))} placeholder="2.5" />
          </div>
        </Modal>
      ) : null}

      {showImport ? (
        <Modal title="Import Itinerary" onClose={() => setShowImport(false)} onSave={importItinerary}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "var(--text2)", marginBottom: 8 }}>Paste your event details and itinerary below. Format: Event name, country, surface, start, end, multiplier, then stages with: TC, Name, Type (ss/service/liaison), Distance, EQ km</div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="EVENT,Sweden,Gravel,2024-08-01,2024-08-03,2.5&#10;SS1,Test Stage,ss,15.2,50&#10;LC1,Liaison,liaison,8&#10;SERVICE,Service,service,0,0"
              style={{ width: "100%", minHeight: 200, fontSize: 12, fontFamily: "var(--fm)", padding: 8, border: "1px solid var(--border)", borderRadius: 4, color: "var(--text)" }}
            />
          </div>
          <div className="fg2">
            <Input label="Event name override (optional)" value={importForm.name} onChange={(value) => setImportForm((prev) => ({ ...prev, name: value }))} placeholder="Leave blank to use imported name" />
            <Input label="Country override (optional)" value={importForm.country} onChange={(value) => setImportForm((prev) => ({ ...prev, country: value }))} />
            <Select label="Surface" value={importForm.surface} onChange={(value) => setImportForm((prev) => ({ ...prev, surface: value }))} options={["Gravel", "Asphalt", "Gravel/Fesh-fesh", "Mixed"]} />
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
