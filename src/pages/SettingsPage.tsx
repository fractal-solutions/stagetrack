import { useState } from "react";
import { Button, Card, SectionHeader, Input } from "../components/ui";
import { THEMES, type ThemeId, applyTheme, setStoredTheme } from "../lib/themes";
import type { PageProps } from "./types";

const THEME_PREVIEWS: Record<ThemeId, { bg: string; fg: string; accent: string }> = {
  light: { bg: "#f5f6f8", fg: "#1a1d23", accent: "#d32f2f" },
  dark: { bg: "#1a1d24", fg: "#e8eaef", accent: "#d32f2f" },
  midnight: { bg: "#111827", fg: "#f1f5f9", accent: "#d32f2f" },
  rally: { bg: "#1a1a1a", fg: "#f5f5f5", accent: "#d32f2f" },
  forest: { bg: "#142618", fg: "#d4e8d8", accent: "#2e7d32" },
  gravel: { bg: "#362f28", fg: "#e8ddd0", accent: "#c8956a" },
  tarmac: { bg: "#22262e", fg: "#e2e6ed", accent: "#5b8def" },
  snow: { bg: "#e8edf4", fg: "#1a2332", accent: "#2563eb" },
};

export function SettingsPage({ store, updateStore, notify }: PageProps) {
  const user = store.user;
  const team = store.team;
  const [currentTheme, setCurrentTheme] = useState<ThemeId>(() => {
    try {
      const stored = localStorage.getItem("stagetrack-theme");
      if (stored && stored in THEMES) return stored as ThemeId;
    } catch {}
    return "light";
  });
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [teamName, setTeamName] = useState(team.name);

  function changeTheme(id: ThemeId) {
    setCurrentTheme(id);
    applyTheme(id);
    setStoredTheme(id);
    notify("Theme updated", THEMES[id].label);
  }

  function saveProfile() {
    updateStore((s) => ({
      ...s,
      user: { ...s.user, name: name || s.user.name, email: email || s.user.email },
      team: { ...s.team, name: teamName || s.team.name },
    }));
    notify("Profile saved");
  }

  function exportData() {
    try {
      const json = JSON.stringify(store, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `stagetrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("Exported", "Data downloaded as JSON file");
    } catch {
      notify("Export failed", "Could not generate file", "err");
    }
  }

  function resetData() {
    updateStore(() => {
      window.location.reload();
      return store;
    });
    notify("Resetting...", "Reloading with demo data");
  }

  const stats = {
    cars: store.cars.length,
    parts: store.parts.length,
    events: store.events.length,
    failures: store.failures.length,
  };

  return (
    <div>
      <SectionHeader title="Settings" />

      <Card className="gap">
        <SectionHeader title="Theme" />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
          {(Object.keys(THEMES) as ThemeId[]).map((id) => {
            const theme = THEMES[id];
            const preview = THEME_PREVIEWS[id];
            const isActive = currentTheme === id;
            return (
              <div
                key={id}
                onClick={() => changeTheme(id)}
                style={{
                  border: `2px solid ${isActive ? "var(--red)" : "var(--border)"}`,
                  borderRadius: 8,
                  padding: 10,
                  cursor: "pointer",
                  transition: "all .15s",
                  background: isActive ? "rgba(211,47,47,.06)" : "var(--bg3)",
                }}
              >
                <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
                  <div style={{ flex: 1, height: 20, borderRadius: 3, background: preview.bg, border: "1px solid rgba(128,128,128,0.15)" }} />
                  <div style={{ flex: 1, height: 20, borderRadius: 3, background: preview.fg }} />
                  <div style={{ width: 20, height: 20, borderRadius: 3, background: preview.accent }} />
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: isActive ? "var(--red)" : "var(--text)" }}>{theme.label}</div>
                {isActive && <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 1, textTransform: "uppercase", letterSpacing: 1 }}>Active</div>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="gap">
        <SectionHeader title="Profile" />
        <div className="fg2">
          <Input label="Your name" value={name} onChange={setName} />
          <Input label="Email" value={email} onChange={setEmail} />
        </div>
        <Input label="Team name" value={teamName} onChange={setTeamName} />
        <div style={{ marginTop: 12 }}>
          <Button red onClick={saveProfile}>Save Profile</Button>
        </div>
      </Card>

      <div className="g2 gap">
        <Card>
          <SectionHeader title="Data" />
          <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 12, lineHeight: 1.6 }}>
            All data is stored locally in your browser. Export to back up your data.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Button onClick={exportData} style={{ width: "100%", justifyContent: "center" }}>Export JSON</Button>
            <Button style={{ color: "var(--red)", borderColor: "rgba(211,47,47,.3)", width: "100%", justifyContent: "center" }} onClick={resetData}>Reset to Demo</Button>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Database" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              { label: "Cars", value: stats.cars },
              { label: "Parts", value: stats.parts },
              { label: "Events", value: stats.events },
              { label: "Failures", value: stats.failures },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 5, padding: "8px 10px", textAlign: "center" }}>
                <div style={{ fontSize: 9, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>{label}</div>
                <div style={{ fontFamily: "var(--fh)", fontSize: 20, color: "var(--text)", marginTop: 2 }}>{value}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeader title="About" />
        <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.8 }}>
          <strong style={{ color: "var(--text)" }}>STAGETRACK</strong> — Rally Parts & Operations Management<br />
          Version 0.1.0 · Built with Bun + React + Tailwind<br />
          <span style={{ color: "var(--text3)" }}>Local-first. No data leaves your device.</span>
        </div>
      </Card>
    </div>
  );
}
