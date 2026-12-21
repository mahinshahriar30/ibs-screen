import React, { useState } from "react";
export default function Admin({ api }) {
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  async function download() {
    setMsg("Loading (may take a minute)...");
    try {
      const r = await fetch(api + "/api/export.csv", {
        headers: { "x-admin-password": pw },
      });
      if (!r.ok)
        return setMsg(
          r.status === 401
            ? "Wrong password."
            : "Server error. Check the Render logs.",
        );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await r.blob());
      link.download = "ibs-responses.csv";
      link.click();
      setMsg(`Downloaded ${r.headers.get("x-total")} responses.`);
    } catch {
      setMsg("Cannot reach the server. Try again.");
    }
  }
  return (
    <main>
      <header>
        <h1>Research data</h1>
      </header>
      <section>
        <label>
          <h2>Admin password</h2>
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </label>
        <p role="status">{msg}</p>
      </section>
      <footer>
        <button className="go" onClick={download}>
          Download spreadsheet
        </button>
      </footer>
    </main>
  );
}
