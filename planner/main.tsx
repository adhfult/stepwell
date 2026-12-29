import { resolveView } from "./routes.mjs";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { student, samples, type Student } from "../src/lib/planner/model";
import { localDay } from "../src/lib/planner/matches";
import { Colleges } from "./colleges";
import { ProfileForm } from "./profile";
import { Today, Mark, Plan } from "./today";
import { Academics } from "./academics";
import { Programs } from "./programs";
import { Explore, Quiz } from "./discover";
import { Opportunities, Directory } from "./opportunities";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/bricolage-grotesque";
import "./style.css";
import "./profile.css";

const key = "stepwell.planner.2";
function load() {
  try {
    const stored = localStorage.getItem(key);
    const raw = stored ?? sessionStorage.getItem(key);
    if (raw) return { s: student.parse(JSON.parse(raw)), remember: !!stored, warning: "" };
  } catch {
    return {
      s: samples[0],
      remember: false,
      warning: "Couldn’t read this plan. Check browser storage. You’re viewing a sample.",
    };
  }
  return { s: samples[0], remember: false, warning: "" };
}
const initial = load();
const nav = ["Today", "Academics", "Explore", "Programs", "Opportunities", "Plan"];
function App() {
  const [s, set] = useState<Student>(initial.s);
  const [remember, setRemember] = useState(initial.remember);
  const [warning, warn] = useState(initial.warning);
  const [hash, go] = useState(location.hash);
  const [today, date] = useState(localDay);
  const { tab, anchor } = resolveView(location.pathname, hash);
  function update(next: Student, persist = remember) {
    set(next);
    setRemember(persist);
    try {
      if (next === samples[0] && !persist) {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
      } else {
        const store = persist ? localStorage : sessionStorage;
        store.setItem(key, JSON.stringify(student.parse(next)));
        if (persist) sessionStorage.removeItem(key);
        else if (remember) localStorage.removeItem(key);
      }
      warn("");
    } catch {
      warn(
        "Browser storage unavailable. Changes may be lost. If clearing fails, clear site data in your browser.",
      );
    }
  }
  const props = { s, update, today };
  useEffect(() => {
    const navigate = () => go(location.hash);
    window.addEventListener("hashchange", navigate);
    const refresh = setInterval(() => date(localDay()), 30000);
    return () => {
      window.removeEventListener("hashchange", navigate);
      clearInterval(refresh);
    };
  }, []);
  useEffect(() => {
    document.title = (tab === "Plan" ? "My plan" : tab) + " | Stepwell";
    document.querySelector("main")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
  }, [tab, anchor, hash]);
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="wrap head">
          <a href="#Today" className="logo">
            <Mark />
            Stepwell
          </a>
          <nav aria-label="Main">
            {nav.map((name) => (
              <a
                key={name}
                href={"#" + name}
                aria-current={
                  tab === name ||
                  (tab === "Colleges" && name === "Programs") ||
                  (tab === "Quiz" && name === "Explore") ||
                  (tab === "Directory" && name === "Opportunities")
                    ? "page"
                    : undefined
                }
              >
                {name === "Plan" ? "My plan" : name === "Academics" ? "GPA & grades" : name}
              </a>
            ))}
          </nav>
          <a className="user" href="#Profile">
            <span aria-hidden="true">{s.profile.name.slice(0, 1).toUpperCase() || "P"}</span>Profile
          </a>
        </div>
      </header>
      <main id="content" className="wrap" tabIndex={-1}>
        {warning && (
          <p role="alert" className="warning">
            {warning}
          </p>
        )}
        {tab === "Academics" ? (
          <Academics {...props} />
        ) : tab === "Explore" ? (
          <Explore {...props} />
        ) : tab === "Quiz" ? (
          <Quiz {...props} />
        ) : tab === "Programs" ? (
          <Programs key={hash} {...props} anchor={anchor} />
        ) : tab === "Opportunities" ? (
          <Opportunities key={hash} {...props} anchor={anchor} />
        ) : tab === "Colleges" ? (
          <Colleges />
        ) : tab === "Directory" ? (
          <Directory {...props} />
        ) : tab === "Plan" ? (
          <Plan {...props} />
        ) : tab === "Profile" || tab === "Start" ? (
          <ProfileForm key={tab} {...props} fresh={tab === "Start"} remember={remember} />
        ) : tab === "Privacy" ? (
          <div className="reading sheet">
            <h1>Privacy policy</h1>
            <p>
              The local planner stores your profile, answers, grades, cost estimates, saves and actions in this
              tab’s session. If you opt in, the same information stays in this browser until you clear it. Storage
              is unencrypted. Other people using this browser profile may see it.
            </p>
            <p>
              Use a nickname. This version has no analytics or accounts. It sends no student data to a server.
              Official links open separate websites with their own privacy policies. Close other tabs before
              clearing.
            </p>
            <a href="#Profile">Manage storage and clear planner data</a>
          </div>
        ) : tab === "Terms" ? (
          <div className="reading sheet">
            <h1>Terms of service</h1>
            <p>
              This free local prototype helps you compare education choices. Your school decides how grades count.
              Sponsors decide eligibility, awards and deadlines. Verify all details with them before acting. Use
              only data you’re allowed to enter.
            </p>
          </div>
        ) : tab === "Today" ? (
          <Today {...props} />
        ) : (
          <section className="sheet">
            <h1>Page not found</h1>
            <a href="#Today">Return to Today</a>
          </section>
        )}
      </main>
      <footer>
        <div className="wrap between">
          <span>{remember ? "Remembered on this browser" : "This tab only"}</span>
          <div className="row">
            <a href="#Privacy">Privacy policy</a>
            <a href="#Terms">Terms of service</a>
          </div>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
