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
import "./beta.css";
import { betaSeconds, Feedback, ReportContext } from "./feedback";
import { Welcome } from "./welcome";

const key = "stepwell.planner.2";
function load() {
  const empty = { s: samples[0], remember: false, warning: "", empty: true };
  if (betaSeconds) return empty;
  try {
    const stored = localStorage.getItem(key);
    const raw = stored ?? sessionStorage.getItem(key);
    if (raw) return { s: student.parse(JSON.parse(raw)), remember: !!stored, warning: "", empty: false };
  } catch {
    return {
      s: samples[0],
      remember: false,
      empty: false,
      warning: "Couldn’t read this plan. Check browser storage. You’re viewing a sample.",
    };
  }
  return empty;
}
const initial = load();
const nav = ["Today", "Academics", "Explore", "Programs", "Opportunities", "Plan"];
function App() {
  const [s, set] = useState<Student>(initial.s);
  const [remember, setRemember] = useState(initial.remember);
  const [warning, warn] = useState(initial.warning);
  const [hash, go] = useState(location.hash);
  const [today, date] = useState(localDay);
  const [empty, setEmpty] = useState(initial.empty);
  const [feedback, showFeedback] = useState<{ id: string; title: string } | null | undefined>(undefined);
  const [exit, ending] = useState("");
  const route = resolveView(location.pathname, hash);
  const welcome = empty && !hash && route.tab === "Today";
  const tab = welcome ? "Welcome" : route.tab;
  const anchor = route.anchor;
  const fresh = tab === "Start";
  const storage = betaSeconds ? "Clears on refresh" : remember ? "Remembered on this browser" : "This tab only";
  async function leave() {
    if (!exit && !confirm("End this beta session and clear all open beta plans in this browser?")) return;
    set(samples[0]);
    ending("pending");
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("stepwell-exit");
      channel.postMessage("end");
      channel.close();
    }
    try {
      const result = await fetch("/leave", { method: "POST", signal: AbortSignal.timeout(8000) });
      if (result.status !== 204) throw Error();
      location.replace("/");
    } catch {
      ending("failed");
    }
  }
  function update(next: Student, persist = remember) {
    set(next);
    const clearing = next === samples[0] && !persist;
    setEmpty(clearing);
    if (betaSeconds) return;
    try {
      if (clearing) {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
      } else {
        const store = persist ? localStorage : sessionStorage;
        store.setItem(key, JSON.stringify(student.parse(next)));
        if (persist) sessionStorage.removeItem(key);
        else if (remember) localStorage.removeItem(key);
      }
      setRemember(persist);
      warn("");
    } catch {
      warn(
        "Browser storage unavailable. Changes may be lost. If clearing fails, clear site data in your browser.",
      );
    }
  }
  const props = { s, update, today };
  useEffect(() => {
    const navigate = () => {
      showFeedback(undefined);
      go(location.hash);
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restored);
    const changed = (e: StorageEvent) => {
      if (
        !betaSeconds &&
        remember &&
        e.storageArea === localStorage &&
        (!e.key || e.key === key) &&
        e.newValue === null
      )
        location.reload();
    };
    window.addEventListener("storage", changed);
    const channel = betaSeconds && "BroadcastChannel" in window ? new BroadcastChannel("stepwell-exit") : null;
    if (channel) channel.onmessage = () => {
      set(samples[0]);
      ending("closed");
    };
    const timeout = betaSeconds ? setTimeout(() => location.replace("/"), betaSeconds * 1000) : undefined;
    window.addEventListener("hashchange", navigate);
    const refresh = setInterval(() => date(localDay()), 30000);
    return () => {
      window.removeEventListener("hashchange", navigate);
      clearInterval(refresh);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("storage", changed);
      channel?.close();
      clearTimeout(timeout);
    };
  }, [remember]);
  useEffect(() => {
    document.title = (tab === "Plan" ? "My plan" : tab) + " | Stepwell";
    document.querySelector("main")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
  }, [tab, anchor, hash]);
  const tools = (
    <div className="row">
      <button className="plain" onClick={() => showFeedback(null)}>
        Feedback
      </button>
      {betaSeconds ? (
        <button className="plain" onClick={leave}>
          End session
        </button>
      ) : (
        <a href="#Privacy">Privacy &amp; data</a>
      )}
    </div>
  );
  if (exit)
    return (
      <main className="wrap">
        <h1>{exit === "closed" ? "Beta closed in another tab" : "Ending your session"}</h1>
        {exit === "failed" && (
          <>
            <p role="alert">
              Couldn’t sign out. Retry or close all private windows and clear this site’s cookies.
            </p>
            <button onClick={leave}>Retry sign out</button>
          </>
        )}
        {exit === "closed" && <button onClick={() => location.replace("/")}>Return to Stepwell</button>}
      </main>
    );
  return (
    <ReportContext.Provider value={showFeedback}>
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
        {welcome || fresh ? (
          <div className="wrap head welcomeHeader">
            <div className="logo">
              <Mark />
              Stepwell
            </div>
            {welcome ? tools : <a href={empty ? "#" : "#Today"}>Cancel setup</a>}
          </div>
        ) : (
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
        )}
      </header>
      <main id="content" className="wrap" tabIndex={-1}>
        {!welcome && (
          <div className={"planBar screen-only" + (s.demo && !fresh ? " sample" : "")}>
            <div className="row">
              {!fresh && s.demo ? (
                <>
                  <span>
                    <b>Fictional sample</b> · {s.profile.name}
                  </span>
                  <a href="#Start">Create my own plan</a>
                </>
              ) : (
                <span>
                  <b>{fresh ? "New plan" : "Your plan"}</b> · {storage}
                </span>
              )}
            </div>
            {tools}
          </div>
        )}
        {feedback !== undefined && (
          <Feedback area={tab} listing={feedback ?? undefined} close={() => showFeedback(undefined)} />
        )}
        {warning && (
          <p role="alert" className="warning">
            {warning}
          </p>
        )}
        {welcome ? (
          <Welcome />
        ) : tab === "Academics" ? (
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
          <ProfileForm
            key={tab}
            {...props}
            fresh={fresh}
            remember={remember}
            cancel={fresh && empty ? "#" : "#Today"}
          />
        ) : tab === "Privacy" ? (
          <div className="reading sheet">
            <h1>Privacy policy</h1>
            <p>
              Use a nickname. Keep names, contact details and sensitive records out of your plan. There are no
              accounts or analytics in this planner.
            </p>
            {betaSeconds ? (
              <>
                <h2>Private beta · Ages 13+</h2>
                <p>
                  Use fictional data only. Your plan lives in page memory. Refreshing, closing the page or ending
                  your session clears it. The access cookie lasts up to two hours. Use End session before leaving a
                  shared device.
                </p>
                <p>
                  Only feedback you send is counted by day, page, issue and optional public listing ID. Counts
                  expire after 30 days. We don’t collect plan contents with reports. The host may process network
                  details such as your IP address.
                </p>
              </>
            ) : (
              <>
                <h2>On this browser</h2>
                <p>
                  Your profile, grades, quiz, costs, saves and actions stay in tab storage by default. Browsers can
                  restore tabs. Remembering a plan keeps it here until you clear it. Both kinds of storage are
                  unencrypted and readable by others using the same browser profile.
                </p>
                <p>
                  Close other tabs before clearing. The planner sends no plan or feedback to a server. Copying a
                  report puts it on your clipboard.
                </p>
                <a href="#Profile">Manage saved plans</a>
              </>
            )}
            <p>
              Official links open other websites with their own privacy policies. Delete exported files and
              printouts separately. Clearing a plan leaves submitted feedback counts unchanged.
            </p>
            <button
              className="danger"
              onClick={() => {
                if (confirm("Erase your planner data and return to the fictional sample?")) {
                  update(samples[0], false);
                  location.hash = "Today";
                }
              }}
            >
              Clear planner data
            </button>
          </div>
        ) : tab === "Terms" ? (
          <div className="reading sheet">
            <h1>Terms of service</h1>
            <p>
              This free planner helps you compare education choices. Your school decides how grades count. Sponsors
              decide eligibility, awards and deadlines. Verify all details with them before acting. Use only data
              you’re allowed to enter.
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
          <span>{storage}</span>
          <div className="row">
            <a href="#Privacy">Privacy policy</a>
            <a href="#Terms">Terms of service</a>
          </div>
        </div>
      </footer>
    </ReportContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
