"use client";
import { useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_VERIFY_URL || "https://cvvvwuxycxeesklhnmxd.supabase.co/functions/v1/verify-product";
type Msg = { c: "bad" | "good" | "warn"; t: string; d: string } | null;
type Done = { name: string; masked: string; date: string; emailSent: boolean };

const USED: Msg = { c: "bad", t: "PRODUCT CODE ALREADY USED", d: "This product code has already been verified. If you believe this is an error, please contact our customer support team." };
const INVALID: Msg = { c: "bad", t: "INVALID PRODUCT CODE", d: "We could not find this security code in our database. Please check the code and try again." };

async function call(body: object) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { s: r.status, d: await r.json().catch(() => ({})) };
}

export default function Home() {
  const [code, setCode] = useState("");
  const [valid, setValid] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const lock = useRef(false);

  async function check() {
    if (lock.current) return;
    setValid(""); setMsg(null);
    if (code.length !== 13) return setMsg({ c: "warn", t: "ENTER 13 DIGITS", d: "The security code must be exactly 13 digits." });
    lock.current = true; setBusy(true);
    try {
      const { s, d } = await call({ action: "check", code });
      if (s === 429) setMsg({ c: "warn", t: "TOO MANY ATTEMPTS", d: "Please wait a few minutes and try again." });
      else if (d.status === "valid") { setValid(code); setMsg({ c: "good", t: "CODE VERIFIED SUCCESSFULLY!", d: "Your product code is valid. Please provide your details to complete product authentication." }); }
      else if (d.status === "used") setMsg(USED);
      else setMsg(INVALID);
    } catch { setMsg({ c: "warn", t: "CONNECTION ERROR", d: "Please check your internet connection and try again." }); }
    lock.current = false; setBusy(false);
  }

  async function complete(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    const n = name.trim(), m = email.trim();
    if (!n) return setMsg({ c: "warn", t: "NAME REQUIRED", d: "Please enter your full name." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return setMsg({ c: "warn", t: "INVALID EMAIL", d: "Please enter a valid email address." });
    if (!agree) return setMsg({ c: "warn", t: "CONFIRMATION REQUIRED", d: "Please tick the confirmation checkbox." });
    lock.current = true; setBusy(true);
    try {
      const { s, d } = await call({ action: "complete", code: valid, name: n, email: m });
      if (d.status === "verified") { setMsg(null); setDone({ name: d.name, masked: d.masked, date: d.date, emailSent: !!d.email_sent }); }
      else if (d.status === "used") { setMsg(USED); setValid(""); }
      else if (d.status === "invalid") { setMsg(INVALID); setValid(""); }
      else if (s === 429) setMsg({ c: "warn", t: "TOO MANY ATTEMPTS", d: "Please wait a few minutes and try again." });
      else setMsg({ c: "warn", t: "SOMETHING WENT WRONG", d: "Verification was not completed. Please try again." });
    } catch { setMsg({ c: "warn", t: "CONNECTION ERROR", d: "Verification was not completed. Please try again." }); }
    lock.current = false; setBusy(false);
  }

  function reset() { setDone(null); setValid(""); setCode(""); setName(""); setEmail(""); setAgree(false); setMsg(null); window.scrollTo({ top: 0, behavior: "smooth" }); }

  return (
    <>
      <header className="hero"><div className="wrap">
        <div className="brand">INDIAN ORIGINAL IMPORTER</div>
        <h1>VERIFY YOUR PRODUCT AUTHENTICITY</h1>
        <h2>Your Trust. Our Commitment. 100% Product Verification.</h2>
        <p>Verify your product using its unique 13-digit security code and ensure that you have purchased an authentic product.</p>
        <a className="btn" href="#verify">VERIFY YOUR PRODUCT</a>
      </div></header>

      <section><div className="wrap">
        <div className="sh"><h2>OUR AUTHENTIC PRODUCTS</h2><p>Explore our product range. Verify every purchase with confidence.</p></div>
        <div className="grid">
          {[1, 2, 3, 4].map((i) => (
            <div className="pc" key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/product-${i}.webp`} alt={`Product ${i}`} loading="lazy" /><span>Product {i}</span>
            </div>
          ))}
        </div>
      </div></section>

      <section id="verify"><div className="wrap"><div className="vbox">
        {!done && (<>
          <div>
            <h2>CHECK YOUR PRODUCT AUTHENTICITY</h2>
            <p className="sub">Enter the unique 13-digit security code printed beneath the scratch panel on your product packaging.</p>
            <label htmlFor="code">Step 1: Enter product code</label>
            <input id="code" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={13} autoComplete="off"
              placeholder="Enter your 13-digit security code" value={code}
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 13)); if (valid) { setValid(""); setMsg(null); } }} />
            <button className="btn full" onClick={check} disabled={busy}>{busy && !valid ? "CHECKING..." : "VERIFY CODE"}</button>
          </div>
          {msg && <div className={`msg ${msg.c}`}><b>{msg.t}</b>{msg.d}</div>}
          {valid && (
            <form onSubmit={complete} noValidate>
              <h2 style={{ marginTop: 22 }}>COMPLETE YOUR PRODUCT VERIFICATION</h2>
              <label htmlFor="nm">Full name</label>
              <input id="nm" type="text" maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              <label htmlFor="em">Email address</label>
              <input id="em" type="email" maxLength={150} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <div className="chk">
                <input type="checkbox" id="ag" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <label htmlFor="ag" style={{ margin: 0, fontSize: 13 }}>I confirm that the information provided is correct and agree to receive product verification confirmation by email.</label>
              </div>
              <button className="btn full" type="submit" disabled={busy}>{busy ? "VERIFYING..." : "COMPLETE VERIFICATION"}</button>
            </form>
          )}
        </>)}
        {done && (
          <div className="succ">
            <svg className="tick" viewBox="0 0 84 84"><circle cx="42" cy="42" r="40" /><path d="M24 44l12 12 24-26" /></svg>
            <h2>CONGRATULATIONS! YOUR PRODUCT IS VERIFIED.</h2>
            <p>Thank you for purchasing from INDIAN ORIGINAL IMPORTER!<br /><br />We are delighted to have you as our customer.<br /><br />Your product verification has been successfully completed. Thank you for trusting us and choosing authentic products.<br /><br /><b style={{ color: "var(--tx)" }}>Stay safe. Stay authentic!</b></p>
            <div className="det">
              <div><span>Customer</span><b>{done.name}</b></div>
              <div><span>Status</span><em>VERIFIED</em></div>
              <div><span>Verified on</span><b>{done.date}</b></div>
              <div><span>Code</span><b>{done.masked}</b></div>
            </div>
            {!done.emailSent && <div className="msg warn" style={{ margin: "0 0 14px" }}>Your product is verified. The confirmation email could not be sent right now.</div>}
            <button className="btn full" onClick={reset}>BACK TO HOME</button>
          </div>
        )}
      </div></div></section>

      <section className="help"><div className="wrap">
        <h3>Need help with your product verification?</h3>
        <p>Contact our customer support team for assistance with product codes and QR verification.</p>
        <p style={{ marginTop: 8 }}>Phone: [add support number] &nbsp; Email: [add support email]</p>
      </div></section>
      <footer><div className="wrap">
        <div className="brand">INDIAN ORIGINAL IMPORTER</div>
        <nav><a href="#verify">Product Authentication</a><a href="#">Contact Us</a><a href="#">Privacy Policy</a><a href="#">Terms &amp; Conditions</a></nav>
        © 2026 Indian Original Importer. All rights reserved.
      </div></footer>
    </>
  );
}
