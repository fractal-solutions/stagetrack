import { useEffect, useRef, useState, type ReactNode } from "react";
import { Badge, Button, Icon, Toast } from "./components/ui";
import { cloneSeed, expiry, fmtTime, lifeOf, SEED, type StoreLike } from "./lib/stagetrack";
import { loadStore, saveStore } from "./lib/api";
import { applyTheme, getStoredTheme } from "./lib/themes";
import {
  BenchmarkPage,
  CarsPage,
  ConsumablesPage,
  DashboardPage,
  EquipmentPage,
  EventPage,
  FailuresPage,
  FailureModal,
  FuelPage,
  InventoryPage,
  LoginPage,
  PartsPage,
  SafetyPage,
  SettingsPage,
  type PageProps,
} from "./pages";
import "./index.css";

type ModalState = { type: "failure"; data?: any } | null;
type ToastState = { title: string; sub?: string; type: "ok" | "err"; undo?: () => void } | null;
type PageId =
  | "dashboard"
  | "cars"
  | "event"
  | "parts"
  | "failures"
  | "consumables"
  | "safety"
  | "inventory"
  | "fuel"
  | "equipment"
  | "benchmark"
  | "settings";

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: "Dashboard",
  cars: "My Cars",
  event: "Active Event",
  parts: "Parts Tracker",
  failures: "Failure Log",
  consumables: "Consumables & Oils",
  safety: "Safety & Expiry",
  inventory: "Inventory",
  fuel: "Fuel Planner",
  equipment: "Service Equipment",
  benchmark: "Benchmark",
  settings: "Settings",
};

const NAV_GROUPS: Array<{ label: string; items: Array<{ id: PageId; icon: string; label: string }> }> = [
  { label: "Overview", items: [{ id: "dashboard", icon: "dash", label: "Dashboard" }, { id: "cars", icon: "car", label: "My Cars" }] },
  { label: "Event", items: [{ id: "event", icon: "ev", label: "Active Event" }, { id: "fuel", icon: "fuel", label: "Fuel Planner" }] },
  {
    label: "Parts & Safety",
    items: [
      { id: "parts", icon: "part", label: "Parts Tracker" },
      { id: "failures", icon: "fail", label: "Failure Log" },
      { id: "consumables", icon: "oil", label: "Consumables" },
      { id: "safety", icon: "safe", label: "Safety & Expiry" },
    ],
  },
  {
    label: "Logistics",
    items: [
      { id: "inventory", icon: "inv", label: "Inventory" },
      { id: "equipment", icon: "tool", label: "Service Equip." },
      { id: "benchmark", icon: "bch", label: "Benchmark" },
    ],
  },
];

const BOTTOM_NAV_ITEMS: Array<{ id: PageId; icon: string; label: string }> = [
  { id: "dashboard", icon: "dash", label: "Home" },
  { id: "cars", icon: "car", label: "Fleet" },
  { id: "event", icon: "ev", label: "Event" },
  { id: "fuel", icon: "fuel", label: "Fuel" },
  { id: "parts", icon: "part", label: "Parts" },
  { id: "settings", icon: "settings", label: "Settings" },
];

function AppShell({
  store,
  carId,
  page,
  setPage,
  setCarId,
  onSignOut,
  collapsed,
  setCollapsed,
  mobileNavOpen,
  setMobileNavOpen,
  children,
}: {
  store: StoreLike;
  carId: string;
  page: PageId;
  setPage: (value: PageId) => void;
  setCarId: (value: string) => void;
  onSignOut: () => void;
  collapsed: boolean;
  setCollapsed: (value: boolean | ((value: boolean) => boolean)) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (value: boolean) => void;
  children: ReactNode;
}) {
  const car = store.cars.find((entry: any) => entry.id === carId) ?? store.cars[0];
  const criticalCount = store.parts.filter((entry: any) => entry.carId === carId && lifeOf(entry.used, entry.int).level === "crit").length;
  const expiredCount = store.safety.filter((entry: any) => entry.carId === carId && new Date(entry.exp) < new Date()).length;

  const activeEvent = store.events.find((e: any) => e.carId === carId && e.status === "active");
  const timerActive = activeEvent?.timerMode && activeEvent?.timerRunning;
  const [topbarNow, setTopbarNow] = useState(Date.now());

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => setTopbarNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timerActive]);

  const topbarTimerValue = timerActive && activeEvent?.timerStartedAt
    ? topbarNow - activeEvent.timerStartedAt
    : activeEvent?.timerElapsed || 0;

  return (
    <div className={`app-shell ${mobileNavOpen ? "nav-open" : ""}`}>
      <div className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileNavOpen ? "open" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-mark">
            <svg viewBox="0 0 24 24" width={16} height={16} fill="white" aria-hidden="true">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <div className="logo-text">
            <span>STAGE</span>TRACK
          </div>
        </div>
        <div className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-label">{group.label}</div>
              {group.items.map((entry) => {
                const badgeCount = entry.id === "parts" ? criticalCount : entry.id === "safety" ? expiredCount : 0;
                return (
                  <div
                    key={entry.id}
                    className={`nav-item ${page === entry.id ? "active" : ""}`}
                    onClick={() => {
                      setPage(entry.id);
                      setMobileNavOpen(false);
                    }}
                  >
                    <Icon name={entry.icon} size={15} />
                    <span className="nav-label-text">{entry.label}</span>
                    {badgeCount > 0 ? <span className="badge badge-red nav-badge">{badgeCount}</span> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div
            className={`nav-item ${page === "settings" ? "active" : ""}`}
            onClick={() => { setPage("settings"); setMobileNavOpen(false); }}
            style={{ marginBottom: 8, padding: "8px 12px", borderRadius: 5, borderLeft: "none" }}
          >
            <Icon name="tool" size={15} />
            <span className="nav-label-text">Settings</span>
          </div>
          <div className="sb-car" onClick={() => { setPage("cars"); setMobileNavOpen(false); }}>
            <div className="sb-car-name">
              <span className="car-dot" />
              #{car.number}
            </div>
            <div className="sb-car-detail">
              {car.make} {car.model} · {car.cls}
            </div>
          </div>
        </div>
      </div>

      {mobileNavOpen ? <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} /> : null}

      <div className="main">
        <div className="topbar">
          <button className="icon-button mobile-only" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
            <Icon name="dash" size={16} />
          </button>
          <button
            className="icon-button desktop-only"
            onClick={() => setCollapsed((current) => !current)}
            aria-label="Collapse sidebar"
          >
            <Icon name="arr" size={16} />
          </button>
          <span className="topbar-title">{PAGE_TITLES[page]}</span>
          {timerActive && activeEvent ? (
            <div className="topbar-timer" style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 8, padding: "5px 12px", background: "rgba(34,197,94,.08)", border: "1px solid rgba(34,197,94,.25)", borderRadius: 6, cursor: "pointer", boxShadow: "0 0 12px rgba(34,197,94,0.1)" }} onClick={() => setPage("event")}>
              <div className="ev-timer-dot active" style={{ width: 6, height: 6 }} />
              <span style={{ fontFamily: "var(--fh)", fontSize: 18, color: "var(--green)", letterSpacing: 2 }}>{fmtTime(topbarTimerValue)}</span>
              <span style={{ fontSize: 10, color: "var(--text3)", maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--fm)" }}>{activeEvent.name}</span>
            </div>
          ) : (
            <>
              {criticalCount > 0 ? <Badge tone="red">⚠ {criticalCount} CRITICAL</Badge> : null}
              {expiredCount > 0 ? <Badge tone="red">⚠ {expiredCount} EXPIRED</Badge> : null}
            </>
          )}
          <span className="spacer" />
          <span className="topbar-user desktop-only" style={{ fontFamily: "var(--fm)", letterSpacing: 0.5 }}>{store.user.name}</span>
          <button className="topbar-signout" type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="white" aria-hidden="true">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </button>
        </div>

        <div className="content">
          {children}
        </div>

        <div className="bottom-nav mobile-only">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const isActive = page === item.id;
            const badgeCount = item.id === "parts" ? criticalCount : 0;
            return (
              <button
                key={item.id}
                className={`bottom-nav-item ${isActive ? "active" : ""}`}
                onClick={() => setPage(item.id)}
              >
                <div className="bottom-nav-icon-wrapper">
                  <Icon name={item.icon} size={18} />
                  {badgeCount > 0 ? (
                    <span className="bottom-nav-badge">{badgeCount}</span>
                  ) : null}
                </div>
                <span className="bottom-nav-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function App() {
  const [store, setStore] = useState<StoreLike | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [page, setPage] = useState<PageId>("dashboard");
  const [carId, setCarId] = useState("c1");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [highlightPartId, setHighlightPartId] = useState<string | null>(null);
  const [restockPart, setRestockPart] = useState<{ name: string; pn: string; sup: string } | null>(null);
  const historyRef = useRef<StoreLike[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const initial = await loadStore();
        if (cancelled) return;
        setStore(initial);
      } catch {
        if (cancelled) return;
        setStore(cloneSeed(SEED));
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    applyTheme(getStoredTheme());
  }, []);

  useEffect(() => {
    if (!hydrated || !store) return;
    const timer = window.setTimeout(() => {
      void saveStore(store).catch(() => {
        // Keep the app usable if persistence temporarily fails.
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [store, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateStore = (updater: (current: StoreLike) => StoreLike) => {
    setStore((current) => {
      if (!current) return current;
      historyRef.current = [...historyRef.current.slice(-19), current];
      return updater(current);
    });
  };

  const undo = () => {
    const prev = historyRef.current.pop();
    if (prev) {
      setStore(prev);
      notify("Undone", "Last action reverted");
    }
  };

  const notify = (title: string, sub?: string, type: "ok" | "err" = "ok", withUndo = false) => {
    setToast({ title, sub, type, undo: withUndo && historyRef.current.length > 0 ? undo : undefined });
  };

  if (!store) {
    return (
      <div className="login-screen">
        <div className="login-box">
          <div className="login-logo"><span>STAGE</span>TRACK</div>
          <div className="login-tag">Loading secure rally workspace...</div>
          <div style={{ display: "flex", gap: 4, marginTop: 16 }}>
            <div style={{ width: 24, height: 3, borderRadius: 2, background: "var(--red)", animation: "badgePulse 1.5s ease-in-out infinite" }} />
            <div style={{ width: 16, height: 3, borderRadius: 2, background: "var(--amber)", animation: "badgePulse 1.5s ease-in-out infinite 0.2s" }} />
            <div style={{ width: 8, height: 3, borderRadius: 2, background: "var(--green)", animation: "badgePulse 1.5s ease-in-out infinite 0.4s" }} />
          </div>
        </div>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <>
        <LoginPage
          onLogin={(email, name) => {
            updateStore((current) => ({ ...current, user: { email, name } }));
            setLoggedIn(true);
          }}
        />
      {toast ? <Toast {...toast} undo={toast.undo} /> : null}
      </>
    );
  }

  const pageProps: PageProps = { store, carId, setCarId, setPage: setPage as (value: string) => void, setModal, updateStore, notify, highlightPartId, setHighlightPart: setHighlightPartId, restockPart, setRestockPart };

  const renderedPage: Record<PageId, JSX.Element> = {
    dashboard: <DashboardPage {...pageProps} />,
    cars: <CarsPage {...pageProps} />,
    event: <EventPage {...pageProps} />,
    parts: <PartsPage {...pageProps} />,
    failures: <FailuresPage {...pageProps} />,
    consumables: <ConsumablesPage {...pageProps} />,
    safety: <SafetyPage {...pageProps} />,
    inventory: <InventoryPage {...pageProps} />,
    fuel: <FuelPage {...pageProps} />,
    equipment: <EquipmentPage {...pageProps} />,
    benchmark: <BenchmarkPage {...pageProps} />,
    settings: <SettingsPage {...pageProps} />,
  };

  return (
    <>
      <AppShell
        store={store}
        carId={carId}
        page={page}
        setPage={setPage}
        setCarId={setCarId}
        onSignOut={() => setLoggedIn(false)}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileNavOpen={mobileNavOpen}
        setMobileNavOpen={setMobileNavOpen}
      >
        {renderedPage[page]}
      </AppShell>

      {/* Quick Action FAB */}
      {loggedIn && (
        <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 100, display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 10 }}>
          {/* Action items */}
          {fabOpen && (
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 8, alignItems: "flex-end" }}>
              {[
                { label: "Log Failure", icon: "⚠", color: "var(--red)", action: () => { setModal({ type: "failure", data: { carId } }); setFabOpen(false); } },
                { label: "Log Refuel", icon: "⛽", color: "var(--amber)", action: () => { setPage("fuel" as PageId); setFabOpen(false); setTimeout(() => { window.dispatchEvent(new CustomEvent("fab-refuel")); }, 100); } },
                { label: "Log Stage Time", icon: "⏱", color: "var(--green)", action: () => { setPage("event" as PageId); setFabOpen(false); } },
                { label: "Add Part", icon: "🔧", color: "var(--blue)", action: () => { setPage("parts" as PageId); setFabOpen(false); } },
              ].map((item, i) => (
                <div
                  key={item.label}
                  onClick={item.action}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: "var(--bg2)",
                    border: "1px solid var(--border2)",
                    borderRadius: 8,
                    padding: "8px 14px",
                    cursor: "pointer",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
                    transition: "all 0.15s",
                    animation: `fabSlideIn 0.2s cubic-bezier(0.4,0,0.2,1) ${i * 0.05}s both`,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = "translateX(-4px)"; e.currentTarget.style.borderColor = item.color; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; e.currentTarget.style.borderColor = "var(--border2)"; }}
                >
                  <span style={{ fontSize: 14 }}>{item.icon}</span>
                  <span style={{ fontFamily: "var(--fh)", fontSize: 12, letterSpacing: 1, color: "var(--text)" }}>{item.label.toUpperCase()}</span>
                </div>
              ))}
            </div>
          )}

          {/* FAB button */}
          <button
            onClick={() => setFabOpen(!fabOpen)}
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              background: fabOpen ? "var(--bg3)" : "linear-gradient(135deg, var(--red), var(--red2))",
              border: fabOpen ? "2px solid var(--border2)" : "2px solid rgba(255,51,51,0.5)",
              color: fabOpen ? "var(--text)" : "#fff",
              cursor: "pointer",
              boxShadow: fabOpen ? "0 4px 16px rgba(0,0,0,0.3)" : "0 4px 24px rgba(255,51,51,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s cubic-bezier(0.4,0,0.2,1)",
              transform: fabOpen ? "rotate(45deg)" : "none",
              fontSize: 22,
              lineHeight: 1,
            }}
          >
            +
          </button>
        </div>
      )}

      {/* FAB animation */}
      <style>{`
        @keyframes fabSlideIn {
          from { opacity: 0; transform: translateY(8px) scale(0.9); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {modal?.type === "failure" ? (
        <FailureModal
          data={modal.data}
          carId={carId}
          store={store}
          onClose={() => setModal(null)}
          updateStore={updateStore}
          notify={notify}
        />
      ) : null}
      {toast ? <Toast {...toast} /> : null}
    </>
  );
}

export default App;
