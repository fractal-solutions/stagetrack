import { useState } from "react";
import { Button, Input } from "../components/ui";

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
        <div style={{ marginBottom: 24 }}>
          <div className="login-logo"><span>STAGE</span>TRACK</div>
          <div className="login-tag">Rally Parts & Operations Management</div>
          <div style={{ display: "flex", gap: 4, marginTop: 16 }}>
            <div style={{ width: 24, height: 3, borderRadius: 2, background: "var(--red)" }} />
            <div style={{ width: 16, height: 3, borderRadius: 2, background: "var(--amber)" }} />
            <div style={{ width: 8, height: 3, borderRadius: 2, background: "var(--green)" }} />
          </div>
        </div>
        <div className="tabs">
          <div className={`tab ${tab === "login" ? "active" : ""}`} onClick={() => { setTab("login"); setErr(""); }}>Sign In</div>
          <div className={`tab ${tab === "reg" ? "active" : ""}`} onClick={() => { setTab("reg"); setErr(""); }}>Register</div>
        </div>
        {err ? <div className="err-msg">{err}</div> : null}
        {tab === "login" ? (
          <div>
            <Input label="Email" value={email} onChange={setEmail} onEnter={doLogin} />
            <Input label="Password" type="password" value={pass} onChange={setPass} onEnter={doLogin} />
            <Button red style={{ width: "100%", justifyContent: "center", marginTop: 8, height: 40, fontSize: 13, fontWeight: 600, letterSpacing: 0.5 }} onClick={doLogin}>Sign In</Button>
            <div style={{ fontSize: 11, color: "var(--text3)", textAlign: "center", marginTop: 12 }}>Demo: driver@stagetrack.app / rally2026</div>
          </div>
        ) : (
          <div>
            <Input label="Your name" value={name} onChange={setName} />
            <Input label="Email" value={email} onChange={setEmail} />
            <Input label="Password" type="password" value={pass} onChange={setPass} />
            <Button red style={{ width: "100%", justifyContent: "center", marginTop: 8, height: 40, fontSize: 13, fontWeight: 600, letterSpacing: 0.5 }} onClick={doReg}>Create Account</Button>
          </div>
        )}
      </div>
    </div>
  );
}
