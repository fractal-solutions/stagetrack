import {
  Badge,
  Button,
  Card,
  SectionHeader,
  StatCard,
} from "../components/ui";
import { fmtTime, lifeOf } from "../lib/stagetrack";
import type { PageProps } from "./types";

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
