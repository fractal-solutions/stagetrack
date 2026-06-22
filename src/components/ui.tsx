import type { ReactNode } from "react";
import { fmtTime, lifeOf } from "../lib/stagetrack";

const ICONS: Record<string, string> = {
  dash: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  car: "M5 17H3v-5l2-5h14l2 5v5h-2M7 17v2M17 17v2",
  ev: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  part: "M12 2a4 4 0 014 4v1h1a2 2 0 012 2v9a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2h1V6a4 4 0 014-4z",
  fail: "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01",
  oil: "M12 2v6l3 3-3 3V20M8 8l-3 3 3 3M16 8l3 3-3 3",
  safe: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  inv: "M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z",
  fuel: "M3 22V6l7-4 7 4v16M9 22v-4h6v4M16 8h3a2 2 0 012 2v3a2 2 0 01-2 2h-3",
  tool: "M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z",
  bch: "M18 20v-10M12 20V4M6 20v-6",
  plus: "M12 5v14M5 12h14",
  save: "M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8",
  x: "M18 6L6 18M6 6l12 12",
  chk: "M20 6L9 17l-5-5",
  edit: "M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z",
  arr: "M15 18l-6-6 6-6",
  warn: "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  settings: "M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2zM12 15a3 3 0 100-6 3 3 0 000 6z",
};

export function Icon({ name, size = 15 }: { name: string; size?: number }) {
  const path = ICONS[name] ?? ICONS.plus;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d={path} />
    </svg>
  );
}

export function Button({
  children,
  icon,
  red,
  small,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: string;
  red?: boolean;
  small?: boolean;
  className?: string;
}) {
  return (
    <button
      {...props}
      className={[
        "btn",
        red ? "btn-red" : "",
        small ? "btn-sm" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? <Icon name={icon} size={13} /> : null}
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "gray",
  className = "",
}: {
  children: ReactNode;
  tone?: "gray" | "green" | "red" | "amber" | "blue" | "teal" | "purple";
  className?: string;
}) {
  return <span className={`badge badge-${tone} ${className}`.trim()}>{children}</span>;
}

export function Card({
  children,
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { children: ReactNode; className?: string }) {
  return (
    <div {...props} className={`card ${className}`.trim()}>
      {children}
    </div>
  );
}

export function CardSmall({
  children,
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { children: ReactNode; className?: string }) {
  return (
    <div {...props} className={`card-sm ${className}`.trim()}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  color,
  size,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
  size?: number;
}) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-val" style={{ color: color ?? "var(--text)", fontSize: size ?? 26 }}>
        {value}
      </div>
      {sub ? <div className="stat-sub">{sub}</div> : null}
    </div>
  );
}

export function SectionHeader({
  title,
  right,
  gap,
}: {
  title: string;
  right?: ReactNode;
  gap?: boolean;
}) {
  return (
    <div className={`sh ${gap ? "gap" : ""}`}>
      <span className="sh-title">{title}</span>
      {right}
    </div>
  );
}

export function Alert({
  title,
  sub,
  tone = "red",
}: {
  title: string;
  sub?: string;
  tone?: "red" | "amber";
}) {
  return (
    <div className={`alert alert-${tone}`}>
      <Icon name={tone === "amber" ? "warn" : "fail"} size={15} />
      <div>
        <div className="alert-title">{title}</div>
        {sub ? <div className="alert-sub">{sub}</div> : null}
      </div>
    </div>
  );
}

export function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  list,
  onEnter,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  placeholder?: string;
  list?: string;
  onEnter?: () => void;
}) {
  return (
    <div className="form-row">
      <label className="form-label">{label}</label>
      <input
        className="fi"
        type={type}
        value={value}
        placeholder={placeholder}
        list={list}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onEnter ? (event) => (event.key === "Enter" ? onEnter() : undefined) : undefined}
      />
    </div>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  options: Array<string | { v: string; l: string }>;
}) {
  return (
    <div className="form-row">
      <label className="form-label">{label}</label>
      <select className="fi" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const val = typeof option === "string" ? option : option.v;
          const label = typeof option === "string" ? option : option.l;
          return (
            <option key={val} value={val}>
              {label}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export function Textarea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="form-row">
      <label className="form-label">{label}</label>
      <textarea
        className="fi"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
  onSave,
  saveLabel = "Save",
  large = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSave: () => void;
  saveLabel?: string;
  large?: boolean;
}) {
  return (
    <div className="overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`modal ${large ? "modal-lg" : ""}`.trim()} onClick={(event) => event.stopPropagation()}>
        <div className="modal-title">{title}</div>
        {children}
        <div className="modal-footer">
          <Button onClick={onClose}>Cancel</Button>
          <Button red icon="save" onClick={onSave}>
            {saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProgressBar({ pct }: { pct: number }) {
  const value = Math.min(100, pct || 0);
  const tone = value >= 90 ? "pr" : value >= 70 ? "pa" : "pg";
  return (
    <div className="prog">
      <div className={`prog-fill ${tone}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function LifeCell({ used, interval }: { used: number; interval: number }) {
  const life = lifeOf(used, interval);
  return (
    <div className="lc">
      <span
        className="lp"
        style={{ color: life.level === "crit" ? "var(--red)" : life.level === "warn" ? "var(--amber)" : "var(--green)" }}
      >
        {life.pct}%
      </span>
      <div className="lb">
        <ProgressBar pct={life.pct} />
      </div>
    </div>
  );
}

export function EmptyState({
  icon = "🏁",
  title,
  action,
}: {
  icon?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-ico">{icon}</div>
      <div className="empty-title">{title}</div>
      {action}
    </div>
  );
}

export function Toast({
  title,
  sub,
  type,
  undo,
}: {
  title: string;
  sub?: string;
  type: "ok" | "err";
  undo?: () => void;
}) {
  return (
    <div className={`notif notif-${type} show`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div className="notif-title">{title}</div>
          <div className="notif-sub">{sub ?? ""}</div>
        </div>
        {undo && (
          <button
            onClick={(e) => { e.stopPropagation(); undo(); }}
            style={{
              background: "none",
              border: "1px solid var(--border2)",
              borderRadius: 4,
              padding: "4px 10px",
              color: "var(--text)",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "var(--fh)",
              letterSpacing: 1,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Undo
          </button>
        )}
      </div>
    </div>
  );
}

export function StageTime({ ms }: { ms?: number | null }) {
  return <>{fmtTime(ms)}</>;
}
