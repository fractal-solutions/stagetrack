import { useState } from "react";
import { Button, Input } from "../components/ui";

export function LoginPage({ onLogin }: { onLogin: (email: string, name: string) => void }) {
  const [tab, setTab] = useState<"login" | "reg">("login");
  const [email, setEmail] = useState("driver@stagetrack.app");
  const [pass, setPass] = useState("rally2026");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  function doLogin() {
    if (!email || !pass) { setErr("Enter email and password."); return; }
    onLogin(email, name || "Rally Driver");
  }

  function doReg() {
    if (!email || !pass || !name) { setErr("All fields required."); return; }
    onLogin(email, name);
  }

  return (
    <div className="login-screen">
      <div className="login-box">
        {/* Racing stripe header */}
        <div style={{ position: "relative", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 6 }}>
            <div className="login-logo" style={{ marginBottom: 0 }}><span>STAGE</span>TRACK</div>
          </div>
          <div className="login-tag">Rally Parts & Operations Management</div>
          <div style={{ display: "flex", gap: 3, marginTop: 20 }}>
            <div style={{ width: 40, height: 3, borderRadius: 2, background: "var(--red)", boxShadow: "0 0 8px rgba(239,68,68,0.3)" }} />
            <div style={{ width: 24, height: 3, borderRadius: 2, background: "var(--amber)" }} />
            <div style={{ width: 12, height: 3, borderRadius: 2, background: "var(--green)" }} />
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <div className={`tab ${tab === "login" ? "active" : ""}`} onClick={() => { setTab("login"); setErr(""); }}>SIGN IN</div>
          <div className={`tab ${tab === "reg" ? "active" : ""}`} onClick={() => { setTab("reg"); setErr(""); }}>REGISTER</div>
        </div>

        {err && <div className="err-msg">{err}</div>}

        {tab === "login" ? (
          <div>
            <Input label="Email" value={email} onChange={setEmail} onEnter={doLogin} />
            <Input label="Password" type="password" value={pass} onChange={setPass} onEnter={doLogin} />
            <button
              onClick={doLogin}
              style={{
                width: "100%",
                marginTop: 12,
                height: 44,
                background: "linear-gradient(135deg,#ef4444,#dc2626)",
                border: "1px solid rgba(239,68,68,0.5)",
                borderRadius: 6,
                color: "#fff",
                fontFamily: "var(--fh)",
                fontSize: 18,
                letterSpacing: 3,
                textTransform: "uppercase",
                cursor: "pointer",
                boxShadow: "0 2px 16px rgba(239,68,68,0.3)",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 4px 24px rgba(239,68,68,0.45)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 2px 16px rgba(239,68,68,0.3)"; e.currentTarget.style.transform = "none"; }}
            >
              Start Engine
            </button>
            <div style={{ fontSize: 11, color: "var(--text3)", textAlign: "center", marginTop: 14, fontFamily: "var(--fm)", letterSpacing: 0.5 }}>
              Demo: driver@stagetrack.app / rally2026
            </div>
          </div>
        ) : (
          <div>
            <Input label="Your name" value={name} onChange={setName} />
            <Input label="Email" value={email} onChange={setEmail} />
            <Input label="Password" type="password" value={pass} onChange={setPass} />
            <button
              onClick={doReg}
              style={{
                width: "100%",
                marginTop: 12,
                height: 44,
                background: "linear-gradient(135deg,#ef4444,#dc2626)",
                border: "1px solid rgba(239,68,68,0.5)",
                borderRadius: 6,
                color: "#fff",
                fontFamily: "var(--fh)",
                fontSize: 18,
                letterSpacing: 3,
                textTransform: "uppercase",
                cursor: "pointer",
                boxShadow: "0 2px 16px rgba(239,68,68,0.3)",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 4px 24px rgba(239,68,68,0.45)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 2px 16px rgba(239,68,68,0.3)"; e.currentTarget.style.transform = "none"; }}
            >
              Create Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
