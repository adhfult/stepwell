import {
  sample,
  rank,
  matches,
  goals,
  questions,
  opportunities,
} from "./plan.mjs";
import { summarize, solve, letters, bonuses } from "./math.mjs";
const records = await fetch("opportunities.json").then((r) => r.json());
const $ = (s) => document.querySelector(s);
const key = "stepwell-local-v1";
let p = JSON.parse(localStorage.getItem(key)) || structuredClone(sample);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const tabs = [
  "My plan",
  "Grades",
  "Interest quiz",
  "Programs",
  "Opportunities",
  "Profile",
];
const link = (i, label = tabs[i]) => `<a href="#${i}">${label}</a>`;
const pick = (label, name, items, value = p[name]) =>
  `<label>${label}<select name="${name}">${items.map((x) => `<option ${x == value ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
const field = (label, name, value, attrs = "") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" required ${attrs}></label>`;
const fmt = (n) => (n == null ? "—" : n.toFixed(2));
const day = (d) => d.toLocaleDateString("sv-SE");
const date = new Date();
const week = new Date(date);
week.setDate(date.getDate() - ((date.getDay() + 6) % 7));
const save = () => localStorage.setItem(key, JSON.stringify(p));
const list = (rows, fn) => rows.map(fn).join("");
function profile() {
  return `<h1>Student profile</h1><form class="grid">
 ${field("First name or nickname", "name", p.name, 'maxlength="30" pattern=".*\\S.*"')}
 ${pick("Grade", "grade", [9, 10, 11, 12])}
 ${field("Graduation year", "year", p.year, 'type="number" min="2026" max="2050"')}
 ${pick("State", "state", "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" "))}
 ${pick("School type", "school", ["Public", "Private", "Homeschool", "Other"])}
 ${pick("Interests", "interest", ["STEM + Business", "STEM", "Business", "Health", "Arts"])}
 ${pick("Target path", "goal", goals)}
 ${pick("Main constraint", "constraint", ["Flexible", "Budget", "Local", "Time"])}
 <button>Save profile</button></form>`;
}
function quiz() {
  return `<h1>Interest quiz</h1><form>${list(questions, ([q, ...options], i) => pick(q, i, options, options[p.answers[i]]))}<button>Show my three paths</button></form>`;
}
function row(c, i) {
  return `<div class="course">${field("Class", "name", c.name, 'maxlength="55" pattern=".*\\S.*"')}
 ${pick("Grade", "grade", letters, c.grade)}${pick("Level", "level", Object.keys(bonuses), c.level)}
 ${field("Credits", "credit", c.credit, 'type="number" min=".01" step=".01" max="100"')}
 <button type="button" aria-label="Remove class" data-remove="${i}">×</button></div>`;
}
function grades() {
  return `<h1>Grades & goals</h1><form id="grades"><h2>Transcript</h2>
 <p>Use final grades. Honors adds 0.5 and AP, IB or dual enrollment adds 1 point for passing grades.</p>
 <section>${list(p.courses, row)}</section><button type="button" id="add">+ Add class</button>
 <h2>Target calculator</h2><div class="grid">
 ${field("Target GPA · unweighted", "target", p.target, 'type="number" min="0" max="4" step=".01"')}
 ${field("Future credits", "remaining", p.remaining, 'type="number" min=".01" max="500" step=".01"')}</div>
 <output aria-live="polite"></output><button>Save grades & goal</button></form>`;
}
function readGrades() {
  const f = $("form");
  if (!f.checkValidity()) return;
  const data = new FormData(f);
  const courses = [...f.querySelectorAll(".course")].map((el) => {
    const [name, grade, level, credit] = el.querySelectorAll("input,select");
    return {
      name: name.value,
      grade: grade.value,
      level: level.value,
      credit: +credit.value,
    };
  });
  return {
    courses,
    target: +data.get("target"),
    remaining: +data.get("remaining"),
  };
}
function calculate() {
  const d = readGrades();
  if (!d) {
    $("output").textContent = "Complete all fields to calculate.";
    return;
  }
  const s = summarize(d.courses);
  const { required, letter } = solve(s, d.target, d.remaining);
  $("output").innerHTML =
    `<b>${fmt(s.gpa)} unweighted · ${fmt(s.weighted)} weighted · ${+s.credits.toFixed(2)} credits</b><br>` +
    (!letter
      ? "Above 4.00 required. Try more credits or a lower goal."
      : required === 0
        ? "Already secured mathematically. Passing requirements still apply."
        : `Average at least ${(Math.ceil(required * 100 - 1e-8) / 100).toFixed(2)} over your future credits. A consistent grade of ${letter} or higher works.`);
}
function programs() {
  return `<h1>Your three paths</h1><p>Based on your last quiz and profile. ${link(2, "Retake quiz →")}</p>
 ${list(rank(p), ({ name, reason }, i) => {
   const m = matches(p)[i];
   return `<article><small>PATH 0${i + 1}</small><h2>${name}</h2><p>${reason}</p><b>${m.title}</b><p>${m.reason} ${m.tip}</p></article>`;
 })}<p>Illustrative program types, not specific campus offerings or admissions estimates.</p>`;
}
function options(items) {
  return `<h1>Opportunities</h1><p>Possible matches only. Older records may have changed. Verify dates, fees and eligibility with each sponsor.</p>
 ${list(
   items,
   (
     x,
   ) => `<article><small>Deadline · ${x.deadline.date || (x.rules ? "Usually September 30 · confirm cycle" : "Rolling")}</small>
 <h2>${x.title}</h2><p>${x.rules ? "Senior scholarship · minimum 3.0 GPA · citizen or eligible noncitizen." : x.states.length ? "Illinois STEM experience for your class." : x.paid ? "Paid STEM research for upper grades." : "Volunteer option open to high school students."}</p>
 <b>Eligibility</b><p>${x.who_text || x.rules.other}</p>
 <p>Fee · ${x.rules ? "No application fee listed" : "Unverified"} &nbsp; · &nbsp; Checked ${x.checked_at} ${date - new Date(x.checked_at) > 90 * 86400000 ? " · Recheck needed" : ""}</p>
 <a href="${x.url}" target="_blank" rel="noopener noreferrer">Official source ↗</a></article>`,
 )}`;
}
function home(s, items) {
  const m = matches(p)[0];
  const tasks = [
    [4, "Check eligibility for " + items[0].title],
    [
      1,
      s.credits
        ? "Review your " + fmt(p.target) + " GPA goal"
        : "Enter your first class",
    ],
    [3, "Explore " + m.title],
  ].map(([tab, title], i) => {
    const due = new Date(week);
    due.setDate(
      week.getDate() + Math.max((date.getDay() + 6) % 7, [1, 3, 6][i]),
    );
    const id = day(week) + title;
    return { tab, title, due, id, done: p.done[id] };
  });
  const count = tasks.filter((t) => t.done).length;
  return `<div class="hero"><small>CLASS OF ${p.year} &nbsp; / &nbsp; GRADE ${p.grade}</small>
 <h1>Hi, ${esc(p.name)}!</h1><p>${count === 3 ? "All done for this week." : "Here’s your plan for the week."}</p></div>
 <div class="columns"><article><small>WEEK OF ${week.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small>
 <h2>Weekly actions <span>${count} of 3</span></h2><progress max="3" value="${count}"></progress>
 ${list(tasks, ({ title, tab, id, done, due }, i) => `<div class="task"><input type="checkbox" aria-label="Complete action ${i + 1}" data-task="${esc(id)}" ${done ? "checked" : ""}><div>${link(tab, title)}<p>You · Due ${due.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p></div></div>`)}
 </article><aside><article><small>UNWEIGHTED GPA</small><h1>${fmt(s.gpa)} <em>/ 4.00</em></h1>
 <p>Weighted ${fmt(s.weighted)} · Goal ${fmt(p.target)}</p>${link(1, "Plan grades →")}</article>
 <article><small>TOP INTEREST</small><h2>${rank(p)[0].name}</h2>${link(3, "See all three paths →")}</article></aside></div>`;
}
function render() {
  const i = /^#[0-5]$/.test(location.hash) ? Number(location.hash.slice(1)) : 0;
  const s = summarize(p.courses);
  const items = opportunities(p, records, s.gpa, day(date));
  $("#profile").textContent = p.name + " · Edit profile";
  $("nav").innerHTML = list(tabs.slice(0, 5), (t, j) => link(j));
  if (i < 5) $("nav").children[i].setAttribute("aria-current", "page");
  $("main").innerHTML = [
    () => home(s, items),
    grades,
    quiz,
    programs,
    () => options(items),
    profile,
  ][i]();
  if (i === 1) {
    calculate();
    $("form").oninput = calculate;
    $("#add").onclick = () => {
      $("section").insertAdjacentHTML(
        "beforeend",
        row({ name: "", grade: "A", level: "Standard", credit: 1 }, 0),
      );
      $("section").lastElementChild.querySelector("input").focus();
      calculate();
    };
    $("section").onclick = (e) => {
      if (e.target.matches("[data-remove]")) {
        e.target.closest(".course").remove();
        calculate();
      }
    };
  }
  if ($("form"))
    $("form").onsubmit = (e) => {
      e.preventDefault();
      const data = new FormData(e.target);
      if (i === 1) Object.assign(p, readGrades());
      if (i === 2)
        p.answers = questions.map((q, j) => q.indexOf(data.get(String(j))) - 1);
      if (i === 5)
        Object.assign(p, Object.fromEntries(data), { year: +data.get("year") });
      save();
      location.hash = i === 2 ? "3" : "0";
    };
  document.querySelectorAll("[data-task]").forEach(
    (box) =>
      (box.onchange = () => {
        p.done[box.dataset.task] = box.checked;
        save();
        render();
      }),
  );
}
$("#profile").onclick = () => (location.hash = "5");
$("#reset").onclick = () => {
  if (confirm("Replace your local plan with the sample student?")) {
    p = structuredClone(sample);
    save();
    location.hash = "0";
    render();
  }
};
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
render();
