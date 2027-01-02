/// <reference types="vite/client" />
import type { Profile } from "./model";

// These source files are validated by the repository's official-list and
// official-programs tests. Import local data only, never the server-side jobs.
type Deadline = { kind: string; date?: string; month_day?: string };
type Base = {
  id: string;
  title: string;
  sponsor: string;
  url: string;
  checked_at: string;
  stages: string[];
  description: string;
  deadline: Deadline;
};
type Award = Base & {
  application_fee_cents?: number | null;
  award: { text: string | null };
  rules: {
    state: string | null;
    min_gpa: number | null;
    fields: string[];
    citizenship: string | null;
    first_generation: boolean;
    military_family: boolean;
    needs_fafsa: boolean;
    other: string | null;
  };
};
type Experience = Base & {
  kind: string;
  states: string[];
  remote: boolean;
  paid: boolean;
  pay_text: string | null;
  who_text: string | null;
};
const experiences = import.meta.glob<Experience[]>("../../../data/programs/*.json", {
  eager: true,
  import: "default",
});
const awards = import.meta.glob<Award[]>("../../../data/scholarships/*.json", { eager: true, import: "default" });
export const allRecords: (Experience | Award)[] = [
  ...Object.values(experiences).flat(),
  ...Object.values(awards).flat(),
];
export const records = allRecords.filter((x) => x.stages.includes("high_school"));
export const laterRecords = allRecords.filter((x) => !x.stages.includes("high_school"));

// Evidence copied from who_text and rules.other. A rising senior is in grade 11.
// Missing conditions remain visible in the sponsor text and never imply eligibility.
type Rule = {
  min?: number;
  max?: number;
  age?: number;
  threshold?: number;
  scale?: "weighted" | "unweighted";
  note?: string;
  effort?: string;
  noApplicationFee?: boolean;
  year?: number[];
  areas?: number[];
};
const grades: Record<string, [number, number]> = {
  "ak-rural-alaska-honors-institute": [11, 12],
  "ar-arkansas-governors-school": [11, 11],
  "ar-uark-fleischer-scholars": [11, 11],
  "ar-uark-summer-arts-workshop": [9, 11],
  "co-cu-boulder-aquetza": [9, 11],
  "ct-uconn-summer-lead": [11, 11],
  "ga-governors-honors-program": [10, 11],
  "hi-lieutenant-governor-high-school-internship": [10, 12],
  "ia-uiowa-summer-health-sciences-experience": [9, 9],
  "id-cei-summer-stem-bridge": [10, 12],
  "ks-ku-aatee-aerospace-camp": [11, 11],
  "ks-ku-fuse2-semiconductor-camp": [11, 12],
  "ky-governors-scholars-program": [11, 11],
  "la-lsuhs-summer-research-internship": [11, 12],
  "mi-harper-academy-nuclear-engineers": [11, 11],
  "ms-governors-school": [10, 11],
  "mt-montana-tech-metallurgy-summer-program": [10, 11],
  "mt-montana-tech-environmental-engineering-camp": [9, 11],
  "nc-summer-ventures-science-math": [10, 11],
  "nd-governors-school": [10, 11],
  "ne-yns-high-school-researchers": [10, 11],
  "nj-governors-school-engineering-technology": [11, 11],
  "nj-governors-school-sciences": [11, 11],
  "nm-nmt-buzzcamp": [9, 11],
  "nv-unr-cbess-student-researchers": [11, 11],
  "ok-stem-summer-academies": [9, 11],
  "or-osu-extension-internship": [11, 12],
  "pa-school-for-excellence-ag-sciences": [11, 11],
  "pa-scope-education": [10, 10],
  "ri-prepareri-internship": [11, 11],
  "sc-dnr-archaeology-internship": [11, 11],
  "wi-uw-engineering-summer-program": [10, 11],
  "wi-uw-rural-scholars": [9, 11],
  "wv-governors-honors-academy": [11, 11],
  "wv-governors-school-arts": [10, 10],
  "wv-governors-computer-science-institute": [9, 10],
  "wv-governors-school-entrepreneurship": [9, 11],
  "us-nih-summer-internship-program": [12, 12],
  "us-nlm-dsi-scholars": [12, 12],
  "us-nist-ship": [11, 12],
  "us-aeop-gems": [9, 11],
  "us-argonne-college-bound": [12, 12],
  "us-fermilab-valor-jrotc": [11, 12],
  "us-cdc-disease-detective-camp": [10, 11],
  "us-cdc-online-summer-course": [10, 11],
  "ar-access-to-acceleration-scholarship": [9, 12],
  "ga-dual-enrollment": [10, 12],
  "in-mitch-daniels-early-graduation": [9, 11],
  "ky-kees": [9, 12],
  "ky-dual-credit-scholarship": [11, 12],
  "ky-work-ready-dual-credit": [9, 12],
  "la-tops-tech-early-start": [11, 12],
  "ma-herter-memorial-scholarship": [10, 11],
  "mo-a-plus-scholarship": [9, 12],
  "nd-scholars-program": [11, 12],
  "ne-access-college-early-scholarship": [9, 12],
  "ok-oklahomas-promise": [9, 12],
  "sd-jump-start-scholarship": [9, 12],
  "tn-dual-enrollment-grant": [9, 12],
  "wa-college-bound-scholarship": [9, 12],
  "wy-hathaway-scholarship": [9, 12],
  "in-21st-century-scholars": [9, 12],
  "pv-davidson-fellows": [9, 12],
  "pv-vfw-voice-of-democracy": [9, 12],
};
const special: Record<string, Rule> = {
  "us-afrl-scholars": {
    areas: [0, 2],
    age: 16,
    note: "California placements require age 18",
    effort: "Full-time summer placement",
  },
  "us-fermilab-prism": { areas: [0, 2], year: [2027, 2028], effort: "Four weeks in person" },
  "us-fermilab-valor-jrotc": { areas: [2], note: "Illinois JROTC membership", effort: "Six weeks in Batavia" },
  "us-nist-ship": {
    areas: [0, 2],
    threshold: 3,
    scale: "unweighted",
    note: "Within 50 miles of a NIST site",
    effort: "Seven weeks on site",
  },
  "us-argonne-college-bound": {
    threshold: 3.75,
    scale: "unweighted",
    age: 18,
    note: "Local Illinois school and fall college enrollment",
  },
  "us-aeop-gems": { areas: [0, 2], note: "Virtual sessions are for middle school only" },
  "us-nih-summer-internship-program": { age: 17, areas: [3], note: "Age 18 cutoff or local exception" },
  "us-nlm-dsi-scholars": { age: 17, areas: [0, 3], note: "Age 18 cutoff or local exception" },
  "us-navy-seap": { age: 16 },
  "us-aeop-internships": { age: 14 },
  "us-smithsonian-internships": { age: 14 },
  "us-cdc-student-worksite-experience": { areas: [3, 0], effort: "Up to 180 volunteer days per year" },
  "us-cdc-disease-detective-camp": { age: 16, areas: [3] },
  "us-cdc-online-summer-course": {
    age: 16,
    areas: [3, 0],

    effort: "One week online",
  },
  "us-nps-youth-conservation-corps": { areas: [5], age: 15, effort: "Typically 8 to 10 weeks" },
  "il-youth-investment-program": { areas: [5, 1], age: 16, effort: "Ask the local partner about hours" },
  "il-chicago-youth-works": { areas: [5, 1, 4], age: 14, note: "Chicago residency", effort: "Summer placement" },
  "ny-nyc-summer-youth-employment": { age: 14, note: "New York City residency" },
  "wi-uw-engineering-summer-program": { threshold: 3, scale: "unweighted" },
  "nc-summer-ventures-science-math": {
    areas: [0, 2],
    noApplicationFee: true,
    effort: "Four weeks on campus",
  },
  "ky-governors-scholars-program": { note: "School nomination deadline comes before the state date" },
  "pv-jackie-robinson-foundation": { effort: "Test scores and CSS Profile" },
  "pv-questbridge-national-college-match": { effort: "Academic and financial records" },
  "pv-coca-cola-scholars": { areas: [1], effort: "Short first round, more materials later" },
  "pv-vfw-voice-of-democracy": { areas: [4], effort: "Recorded speech" },
  "pv-regeneron-science-talent-search": { areas: [0, 2], effort: "Original research" },
  "pv-davidson-fellows": { areas: [0, 2, 4], effort: "Completed project and supporting material" },
  "pv-gates-scholarship": { scale: "weighted" },
  "pv-jack-kent-cooke-college": { scale: "unweighted" },
  "us-army-rotc-scholarship": { scale: "unweighted" },
  "us-air-force-rotc-high-school-scholarship": { scale: "unweighted" },
  "id-opportunity-scholarship": { scale: "unweighted" },
  "il-map-grant": { effort: "Financial aid forms" },
  "il-aim-high-grant": { effort: "Check the campus requirements" },
  "us-federal-pell-grant": { effort: "Complete the FAFSA for the right year" },
  "nv-vr-summer-youth-internship": { age: 17 },
  "az-keys-research-internship": { age: 16 },
  "la-lsuhs-summer-research-internship": { age: 16 },
  "ne-yns-high-school-researchers": { age: 16 },
  "ri-prepareri-internship": { age: 16 },
  "id-cei-summer-stem-bridge": { age: 16 },
  "hi-lieutenant-governor-high-school-internship": { age: 16 },
  "wa-legislative-page-program": { age: 14 },
  "pa-scope-education": { threshold: 3 },
  "us-inl-internships": { threshold: 3 },
  "ak-rural-alaska-honors-institute": { threshold: 3 },
  "wv-governors-school-arts": { threshold: 2.2 },
  "wv-governors-computer-science-institute": { threshold: 3 },
  "wv-governors-school-entrepreneurship": { threshold: 2.5 },
};
// The September 29 descriptions explicitly mention free participation or
// covered tuition. Reassess on source updates. Other expenses may still apply.
const covered = new Set([
  "ak-rural-alaska-honors-institute",
  "ar-arkansas-governors-school",
  "ar-uark-fleischer-scholars",
  "ar-uark-summer-arts-workshop",
  "az-keys-research-internship",
  "co-csu-first-generation-business-summit",
  "co-cu-boulder-aquetza",
  "ct-uconn-summer-lead",
  "hi-uh-manoa-summer-research-institute",
  "ia-uiowa-summer-health-sciences-experience",
  "id-cei-summer-stem-bridge",
  "ks-ku-aatee-aerospace-camp",
  "ky-governors-scholars-program",
  "me-umaine-self-summer-institute",
  "mi-harper-academy-nuclear-engineers",
  "ms-governors-school",
  "mt-montana-tech-environmental-engineering-camp",
  "mt-montana-tech-metallurgy-summer-program",
  "nc-summer-ventures-science-math",
  "nd-governors-school",
  "nj-governors-school-engineering-technology",
  "nj-governors-school-sciences",
  "nm-nmt-buzzcamp",
  "nv-unr-cbess-student-researchers",
  "ok-stem-summer-academies",
  "pa-school-for-excellence-ag-sciences",
  "ri-prepareri-internship",
  "sd-sdsu-data-science-camp",
  "us-aeop-gems",
  "us-cdc-disease-detective-camp",
  "us-cdc-online-summer-course",
  "ut-summer-mathematics-program",
  "wi-uw-engineering-summer-program",
  "wi-uw-rural-scholars",
  "wv-governors-computer-science-institute",
  "wv-governors-honors-academy",
  "wv-governors-school-arts",
  "wv-governors-school-entrepreneurship",
]);
export function participationCovered(x: Base) {
  return x.checked_at === "2026-09-29" && covered.has(x.id);
}
type Guidance = { note?: string; conflict?: string; deadline?: string };

// Grade ranges above include years with a concrete preparation step. The
// sponsor's rules and description distinguish that step from applying now.
// Keep recurring term and test windows as text, never as confirmed dates.
const preparation: Record<string, (p: Profile) => Guidance> = {
  "ne-access-college-early-scholarship": () => ({
    note: "Check graded dual or early enrollment at a participating college and proof of need or program eligibility",
    deadline:
      "Usually Dec 15 for fall, Feb 15 for winter, May 15 for spring and Jul 15 for summer. Confirm your term.",
  }),
  "id-armed-forces-pso-dependent": () => ({
    deadline: "Usually Jul 1 for fall, Dec 1 for spring and Apr 15 for summer. Confirm your term.",
  }),
  "nd-scholars-program": ({ grade }) => ({
    note:
      grade === 12
        ? "Check your junior-year ACT or SAT results and watch for a senior-year email"
        : "Plan for an ACT composite of at least 30 or the SAT equivalent. Only the highest scores receive awards",
    deadline:
      "No application. ACT or SAT scores must come from July 1 through June 30 of junior year. Verify the testing window.",
  }),
  "ky-kees": ({ school }) => ({
    note:
      school === "Home school"
        ? "Home school graduates earn KEES through ACT or SAT scores only"
        : "Check each high school year separately for a 2.75 GPA at a certified school. Home school and GED graduates use ACT or SAT scores only",
  }),
  "mo-a-plus-scholarship": () => ({
    note: "Ask the A+ coordinator about two years at a designated school, 95% attendance and 50 hours of unpaid tutoring or mentoring",
    deadline: "Sign the A+ agreement before graduation. Check your school’s timeline starting in grade 9.",
  }),
  "in-21st-century-scholars": () => ({
    note: "Confirm prior enrollment and Scholar Success activities. Only foster youth can join during high school",
    deadline:
      "June 30 is the grade 8 enrollment cutoff. Check the foster care exception and the separate April 15 FAFSA date.",
  }),
  "wa-college-bound-scholarship": ({ grade }) => ({
    note:
      grade === 9
        ? "Check automatic enrollment or ask about joining if newly eligible in grade 9"
        : "Confirm earlier enrollment or the foster care provision before counting on this award",
    deadline:
      "Usual signup in grades 7–8 or if newly eligible in grade 9. Check FAFSA or WASFA timing in senior year.",
  }),
  "in-mitch-daniels-early-graduation": ({ school }) => ({
    conflict:
      school === "Private" || school === "Home school"
        ? "The final two semesters require full-time attendance at an Indiana public high school"
        : undefined,
    note: "Confirm the Class of 2027 cycle, public school attendance and a Core 40 diploma by the end of grade 11, at least a year early",
  }),
  "sd-jump-start-scholarship": ({ school }) => ({
    conflict:
      school === "Private" || school === "Home school"
        ? "Graduation from a South Dakota public high school is required"
        : undefined,
    note: "Check the three-year graduation limit and two full-time semesters at a South Dakota public school. Even part of a fourth year is excluded",
  }),
  "wy-hathaway-scholarship": () => ({
    note: "Plan the Hathaway Success Curriculum with a counselor and check the test and GPA rules for each award level",
    deadline: "Ask your chosen Wyoming college for its application deadline. Check required courses early.",
  }),
  "wy-hathaway-need-based": () => ({
    note: "Qualify for Hathaway Merit first, then check FAFSA and the unmet need calculation",
  }),
  "tn-dual-enrollment-grant": ({ grade }) => ({
    note:
      grade < 11
        ? "Grades 9–10 can use this grant at a Tennessee College of Applied Technology. Other two-year and four-year colleges start in grade 11"
        : "Confirm college admission rules and the 2.0 GPA requirement for dual enrollment courses",
  }),
  "ga-dual-enrollment": ({ grade }) => ({
    note:
      grade === 10
        ? "Grade 10 is limited to career and technical courses at a technical college unless you have SAT 1200 or ACT 26. Check school and parent approval"
        : "Check school and parent approval for the course",
  }),
  "ut-summer-mathematics-program": () => ({
    note: "Cost coverage is listed for U.S. citizens, nationals and permanent residents. Check calculus readiness and arrange local housing",
  }),
};
export function earlyGuidance(id: string, profile: Profile): Guidance {
  return preparation[id]?.(profile) ?? {};
}

export const ruleIds = [
  ...new Set([...covered, ...Object.keys(grades), ...Object.keys(special), ...Object.keys(preparation)]),
];
export function ruleFor(id: string): Rule {
  const [min, max] = grades[id] ?? [];
  return { min, max, ...special[id] };
}
