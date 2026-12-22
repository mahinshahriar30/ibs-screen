import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { T } from "./text.js";
import { evaluate, RULES_VERSION } from "./rules.js";
import Admin from "./Admin.jsx";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
const Q = "ibs-unsent";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(Q)) || [];
  } catch {
    return [];
  }
};
const write = (v) => {
  try {
    localStorage.setItem(Q, JSON.stringify(v));
  } catch {}
};
async function flush() {
  for (const item of read()) {
    try {
      const r = await fetch(API + "/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (r.ok || r.status === 400)
        write(read().filter((x) => x.id !== item.id));
    } catch {
      return;
    }
  }
}
const start = {
  consent: false,
  adult: false,
  share: false,
  age: "",
  gender: "",
  place: "",
  safety: [],
  pain: "",
  features: [],
  recent: "",
  onset: "",
  hard: "",
  loose: "",
};
const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

function App() {
  const [lang, setLang] = useState("en");
  const [step, setStep] = useState(0);
  const [a, setA] = useState(start);
  const t = (k) => T[k][lang === "en" ? 0 : 1];
  useEffect(() => {
    fetch(API + "/health").catch(() => {});
    flush();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    window.scrollTo(0, 0);
  }, [lang, step]);
  const set = (k, v) => setA((p) => ({ ...p, [k]: v }));
  const toggle = (k, v) =>
    setA((p) => ({
      ...p,
      [k]:
        v === "none"
          ? ["none"]
          : p[k].includes(v)
            ? p[k].filter((x) => x !== v)
            : [...p[k].filter((x) => x !== "none"), v],
    }));
  const Opt = ({ on, onClick, children }) => (
    <button type="button" className="opt" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
  const one = (k, list) =>
    list.map(([v, label]) => (
      <Opt key={v} on={a[k] === v} onClick={() => set(k, v)}>
        {t(label)}
      </Opt>
    ));
  const many = (k, list) =>
    [...list, "none"].map((v) => (
      <Opt key={v} on={a[k].includes(v)} onClick={() => toggle(k, v)}>
        {t(v)}
      </Opt>
    ));
  const under = a.age !== "" && +a.age < 18;
  const out = step === 7 ? evaluate(a) : null;
  const ready = [
    a.consent && a.adult,
    +a.age >= 18 && +a.age <= 100 && a.gender && a.place,
    a.safety.length,
    a.pain,
    a.features.length,
    a.recent && a.onset,
    a.hard && a.loose,
  ][step];

  function next() {
    if (step === 6 && a.share) {
      const { consent, share, adult, ...answers } = a;
      write([
        ...read(),
        {
          id: newId(),
          lang,
          rulesVersion: RULES_VERSION,
          answers,
          ...evaluate(a),
        },
      ]);
      flush();
    }
    setStep(step + 1);
  }
  const title =
    step === 7
      ? t({ positive: "posT", negative: "negT", urgent: "urgT" }[out.result])
      : step === 0
        ? "IBS-Screen"
        : t(["", "about", "safetyT", "painT", "featT", "durT", "stoolT"][step]);

  return (
    <main className={out ? out.result : ""}>
      <header>
        <div className="lang">
          {[
            ["en", "English"],
            ["bn", "বাংলা"],
          ].map(([v, l]) => (
            <button
              key={v}
              aria-pressed={lang === v}
              onClick={() => setLang(v)}
            >
              {l}
            </button>
          ))}
        </div>
        {step > 1 && step < 7 && (
          <small>
            {lang === "en"
              ? `Step ${step - 1} of 5`
              : `ধাপ ${(step - 1).toLocaleString("bn-BD")}/৫`}
          </small>
        )}
        <h1>{title}</h1>
      </header>
      <section>
        {step === 0 && (
          <>
            <p>{t("intro")}</p>
            <p className="note">{t("notice")}</p>
            <Opt on={a.consent} onClick={() => set("consent", !a.consent)}>
              {t("consent")}
            </Opt>
            <Opt on={a.adult} onClick={() => set("adult", !a.adult)}>
              {t("adult")}
            </Opt>
            <Opt on={a.share} onClick={() => set("share", !a.share)}>
              {t("share")}
            </Opt>
          </>
        )}
        {step === 1 && (
          <>
            <label>
              <h2>{t("age")}</h2>
              <input
                type="number"
                inputMode="numeric"
                value={a.age}
                onChange={(e) => set("age", e.target.value)}
              />
            </label>
            {under && (
              <p className="note" role="alert">
                {t("under")}
              </p>
            )}
            <h2>{t("gender")}</h2>
            {one("gender", [
              ["male", "male"],
              ["female", "female"],
            ])}
            <h2>{t("place")}</h2>
            {one("place", [
              ["university", "university"],
              ["medical", "medical"],
            ])}
          </>
        )}
        {step === 2 && (
          <>
            <h2>{t("safetyQ")}</h2>
            {many("safety", ["blood", "weight", "night", "fever", "family"])}
          </>
        )}
        {step === 3 && (
          <>
            <h2>{t("painQ")}</h2>
            {one("pain", [
              ["<1", "p0"],
              ["1", "p1"],
              ["2-3", "p2"],
              ["4-6", "p4"],
              ["daily", "p7"],
            ])}
          </>
        )}
        {step === 4 && (
          <>
            <h2>{t("featQ")}</h2>
            {many("features", ["d1", "d2", "d3"])}
          </>
        )}
        {step === 5 && (
          <>
            <h2>{t("recentQ")}</h2>
            {one("recent", [
              ["yes", "yes"],
              ["no", "no"],
            ])}
            <h2>{t("onsetQ")}</h2>
            {one("onset", [
              ["yes", "yes"],
              ["no", "no"],
            ])}
          </>
        )}
        {step === 6 && (
          <>
            <div className="bristol">
              {[1, 2, 6, 7].map((n) => (
                <figure key={n}>
                  <i className={"s" + n} />
                  <figcaption>{t("t" + n)}</figcaption>
                </figure>
              ))}
            </div>
            <h2>{t("hardQ")}</h2>
            {one("hard", [
              ["low", "low"],
              ["high", "high"],
            ])}
            <h2>{t("looseQ")}</h2>
            {one("loose", [
              ["low", "low"],
              ["high", "high"],
            ])}
          </>
        )}
        {out?.result === "positive" && (
          <>
            <p className="box">{t("pos")}</p>
            <h2>
              {t("subtype")}: {out.subtype}
            </h2>
            <p>
              {t("met").replace(
                "{n}",
                lang === "en"
                  ? out.features
                  : out.features.toLocaleString("bn-BD"),
              )}
            </p>
            <p className="note">{t("posNext")}</p>
          </>
        )}
        {out?.result === "negative" && (
          <>
            <p className="box">{t("neg")}</p>
            <h2>{t("r_" + out.reason)}</h2>
            <p>{t("negNote")}</p>
            <p className="note">{t("again")}</p>
          </>
        )}
        {out?.result === "urgent" && (
          <>
            <p className="box">
              {t("urg")} {out.alarms.map(t).join(", ")}
            </p>
            <h2>{t("appt")}</h2>
            <p>{t("urgNote")}</p>
            <p className="note">{t("noIbs")}</p>
          </>
        )}
      </section>
      <footer>
        {step < 7 ? (
          <>
            <button className="go" disabled={!ready} onClick={next}>
              {t(step === 0 ? "begin" : step === 6 ? "see" : "next")}
            </button>
            {step > 0 && (
              <button className="link" onClick={() => setStep(step - 1)}>
                {t("back")}
              </button>
            )}
          </>
        ) : (
          <>
            {out.result !== "negative" && (
              <button className="go" onClick={() => window.print()}>
                {t("pdf")}
              </button>
            )}
            <button
              className={out.result === "negative" ? "go" : "link"}
              onClick={() => {
                setA(start);
                setStep(0);
              }}
            >
              {t("done")}
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")).render(
  location.hash === "#admin" ? <Admin api={API} /> : <App />,
);
