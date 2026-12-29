import { directions } from "./directions";
import { campusPrograms } from "./campusPrograms";
import { fields, type Student, type Field, type Profile } from "./model";

const originalScenarios = [
  [
    "Which club project sounds best?",
    "Analyze game stats",
    "Run a pop-up store",
    "Build a robot",
    "Organize a health fair",
    "Make a short film",
    "Repair bikes",
  ],
  [
    "What would you do for a fundraiser?",
    "Estimate turnout",
    "Pitch sponsors",
    "Build a ticket scanner",
    "Support volunteers",
    "Design posters",
    "Set up the stage",
  ],
  [
    "Where would you spend a free afternoon?",
    "Research lab",
    "Team meeting",
    "Computer lab",
    "Community clinic",
    "Design studio",
    "Workshop",
  ],
  [
    "What kind of challenge feels satisfying?",
    "Spot a hidden pattern",
    "Negotiate a deal",
    "Debug a system",
    "Explain a difficult topic",
    "Tell a story",
    "Get a machine running",
  ],
  [
    "What result matters most to you?",
    "Clearer decisions",
    "A growing venture",
    "A tool people use",
    "Someone feels better",
    "A fresh perspective",
    "A finished installation",
  ],
  [
    "Which training would you try?",
    "Statistics class",
    "Business mentorship",
    "Engineering degree",
    "Clinical practice",
    "Portfolio workshop",
    "Paid apprenticeship",
  ],
  [
    "What tradeoff sounds manageable?",
    "Cleaning messy data",
    "Uncertain sales",
    "Repeated testing",
    "Demanding shifts",
    "Revising for feedback",
    "Physical work",
  ],
] as const;
export const scenarios = originalScenarios.map((row, i) => [...row, ...directions.map((d) => d.quiz[i])]);
export const trials = [
  "Chart a week of fictional sales and find the busiest day.",
  "Sketch a one-page budget for a school store.",
  "Write down how you would test a bus tracking app.",
  "Turn a public health fact sheet into three plain sentences.",
  "Redesign a confusing school sign on paper.",
  "Draw a parts list for a small bookshelf.",
  ...directions.map((d) => d.trial),
];
const careers = [
  [
    "Data science",
    "Data scientists",
    "Statistics, computer science",
    "Bachelor’s degree, sometimes graduate study",
    "Cleaning data can take longer than analysis.",
    "math/data-scientists",
    "Math",
  ],
  [
    "Business operations",
    "Management analysts",
    "Economics, public speaking",
    "Bachelor’s degree and related experience",
    "Client deadlines can mean travel and long hours.",
    "business-and-financial/management-analysts",
    "Organization",
  ],
  [
    "Software engineering",
    "Software developers",
    "Algebra, programming",
    "Usually a bachelor’s degree",
    "Tools change frequently and require ongoing practice.",
    "computer-and-information-technology/software-developers",
    "Math",
  ],
  [
    "Nursing",
    "Registered nurses",
    "Biology, chemistry",
    "Approved nursing program and licensure",
    "Shifts can include nights and weekends.",
    "healthcare/registered-nurses",
    "Science",
  ],
  [
    "Visual communication",
    "Graphic designers",
    "Art, media studies",
    "Often a bachelor’s degree and a portfolio",
    "Client feedback often means revising work.",
    "arts-and-design/graphic-designers",
    "Communication",
  ],
  [
    "Electrical trades",
    "Electricians",
    "Geometry, shop",
    "Usually an apprenticeship and local licensing",
    "Physical work and safety training are essential.",
    "construction-and-extraction/electricians",
    "Making things",
  ],
  ...directions.map((d) => d.career),
] as const;
const motivations: Record<Profile["values"][number], Field[]> = {
  Creativity: ["Design", "Music & performing arts", "Writing & media", "Architecture", "Food & hospitality"],
  "Helping people": ["Health", "Education", "Psychology", "Public service"],
  Discovery: ["Science & research", "Data & analytics", "Psychology", "Engineering"],
  "Hands-on work": ["Skilled trades", "Agriculture & animals", "Food & hospitality", "Engineering"],
  Leadership: ["Business", "Sports & fitness", "Public service"],
  "Protecting nature": ["Environment", "Agriculture & animals", "Science & research"],
  Fairness: ["Law & policy", "Public service", "Education"],
  Teamwork: ["Sports & fitness", "Music & performing arts", "Health", "Business"],
};
export function rank({ profile: p, answers }: Student) {
  return fields
    .map((field, i) => {
      const [name, role, courses, training, caution, slug, strength] = careers[i];
      const reasons: string[] = [];
      let score = 0;
      if (p.focus === field) reasons.push("Your chosen focus");
      if (p.interests.includes(field)) {
        score += 3;
        reasons.push("Interest in " + field.toLowerCase());
      }
      const motivation = p.values.find((v) => motivations[v].includes(field));
      if (motivation) {
        score++;
        reasons.push("You value " + motivation.toLowerCase());
      }
      if (p.strengths.includes(strength)) {
        score++;
        reasons.push("Strength in " + strength.toLowerCase());
      }
      answers.forEach((a, j) => {
        if (a === i) {
          score += 2;
          reasons.push(j === 7 ? "You picked this experiment" : scenarios[j][i + 1]);
        }
      });
      return {
        field,
        name,
        role,
        courses,
        training,
        caution,
        url: `https://www.bls.gov/ooh/${slug}.htm`,
        trial: trials[i],
        reasons,
        score,
      };
    })
    .sort((a, b) => Number(b.field === p.focus) - Number(a.field === p.focus) || b.score - a.score)
    .slice(0, 3);
}
export type Program = {
  title: string;
  school: string;
  location: string;
  route: Profile["route"];
  fields: Field[];
  url: string;
  focus: string;
};
const ui = "https://catalog.illinois.edu/undergraduate/";
const cod = "https://catalog.cod.edu/";
const mit = "https://catalog.mit.edu/degree-charts/";
const wgu = "https://www.wgu.edu/";
const [data, biz, eng, health, art, trade] = fields;
function illinois(title: string, path: string, focus: string, ...fields: Field[]): Program {
  return {
    title,
    school: "University of Illinois Urbana-Champaign",
    location: "IL",
    route: "Bachelor’s",
    fields,
    url: ui + path,
    focus,
  };
}
function dupage(title: string, route: Profile["route"], focus: string, ...fields: Field[]): Program {
  return { title, school: "College of DuPage", location: "IL", route, fields, url: cod, focus };
}
function tech(title: string, path: string, focus: string, ...fields: Field[]): Program {
  return { title, school: "MIT", location: "MA", route: "Bachelor’s", fields, url: mit + path, focus };
}
function online(title: string, path: string, focus: string, ...fields: Field[]): Program {
  return {
    title,
    school: "Western Governors University",
    location: "Online",
    route: "Bachelor’s",
    fields,
    url: wgu + path,
    focus,
  };
}
export const programs: Program[] = [
  illinois("Statistics", "las/statistics-bslas/", "Use statistical models to compare outcomes.", data, biz),
  illinois(
    "Information Sciences + Data Science",
    "ischool/information-sciences-data-science-bs/",
    "Combine computing and data analysis.",
    data,
    eng,
  ),
  illinois("Accountancy", "bus/accountancy-bs/", "Trace financial decisions through business records.", biz, data),
  illinois(
    "Computer Engineering",
    "engineering/computer-engineering-bs/",
    "Learn how hardware and software work together.",
    eng,
    trade,
  ),
  illinois("Graphic Design", "faa/graphic-design-bfa/", "Build a portfolio of visual work.", art),
  illinois(
    "Community Health",
    "ahs/community-health-bs/",
    "Explore how communities support healthy lives.",
    health,
  ),
  dupage("Accounting", "Associate", "Practice financial reporting.", biz, data),
  dupage("Nursing", "Associate", "Combine patient care with clinical training.", health),
  dupage("Graphic Design", "Associate", "Try studio-based visual problem solving.", art),
  dupage("Computer and Information Science", "Associate", "Explore applied programming.", eng, data),
  dupage("Welding", "Certificate", "Learn hands-on fabrication.", trade),
  dupage("Automotive Service Technology", "Certificate", "Practice diagnosing mechanical systems.", trade, eng),
  tech(
    "Computer Science and Engineering",
    "computer-science-engineering-course-6-3/",
    "Build software and reason about algorithms.",
    eng,
    data,
  ),
  tech("Management", "management-course-15-1/", "Study decisions in organizations.", biz),
  online(
    "Data Analytics",
    "online-it-degrees/data-analytics-bachelors-program.html",
    "Explore remote study in applied analytics.",
    data,
    biz,
  ),
  online(
    "Health Science",
    "online-nursing-health-degrees/health-science-bachelors-program.html",
    "Study health systems online. This is not a nursing license.",
    health,
  ),
  online(
    "Software Engineering",
    "online-it-degrees/software-engineering-bachelors-program.html",
    "Practice software development remotely.",
    eng,
  ),
  online(
    "Business Management",
    "online-business-degrees/business-management-bachelors-program.html",
    "Explore management through online study.",
    biz,
  ),
  {
    title: "Electrician apprenticeship search",
    school: "Apprenticeship.gov",
    location: "US",
    route: "Apprenticeship",
    fields: [trade, eng],
    url: "https://www.apprenticeship.gov/apprenticeship-job-finder",
    focus: "Search for paid local training with an employer. This directory does not guarantee an opening.",
  },
  ...campusPrograms,
  ...directions.flatMap((d) => d.programs.map(([title, path, focus]) => illinois(title, path, focus, d.field))),
];
// A subject keyword is only a prompt to explore. It cannot satisfy a prerequisite.
const subjects: Partial<Record<Field, RegExp>> = {
  "Data & analytics": /\b(statistics|stats|algebra|calculus|data science)\b/i,
  Business: /\b(economics|business|finance|accounting|marketing)\b/i,
  Engineering: /\b(physics|computer science|programming|robotics|engineering)\b/i,
  Health: /\b(anatomy|biology|chemistry|health)\b/i,
  Design: /\b(art|graphic design|drawing|media)\b/i,
  "Skilled trades": /\b(shop|woodworking|welding|automotive|electronics)\b/i,
};
export function matchPrograms(s: Student) {
  const top = rank(s),
    p = s.profile;
  return programs
    .map((program) => {
      const reasons: string[] = [],
        gaps: string[] = [];
      let score = 0;
      const fit = top.findIndex((x) => program.fields.includes(x.field) && x.score > 0);
      if (fit >= 0) {
        score += 6 - fit;
        if (top[fit].field === p.focus) {
          score += 3;
          reasons.push("Your chosen focus");
        }
        reasons.push("Related to " + top[fit].name.toLowerCase());
      } else if (program.fields.some((f) => p.interests.includes(f))) {
        score += 3;
        reasons.push("Matches another interest you chose");
      } else gaps.push("Outside your strongest interests");
      const topic = program.fields[0];
      const pattern = subjects[topic] ?? directions.find((d) => d.field === topic)?.courses;
      const related = s.book.courses.find((c) => c.grade && /^[AB]/.test(c.grade) && pattern?.test(c.name));
      if (related) {
        score += 2;
        reasons.push("Builds on your " + related.grade + " in " + related.name);
      }
      if (program.route === p.route) {
        score += 4;
        reasons.push("Matches your training preference");
      } else if (p.route !== "Undecided") gaps.push("Different training route");
      if (program.location === p.state) {
        score += p.limits.includes("Stay in state") ? 5 : 2;
        reasons.push("In your state");
      } else if (p.limits.includes("Stay in state") && !["US", "Online"].includes(program.location)) {
        score -= 8;
        gaps.push("Check travel and residency");
      }
      if (p.limits.includes("Remote study")) {
        if (program.location === "Online") {
          score += 6;
          reasons.push("Online study");
        } else {
          score -= 6;
          gaps.push("Remote access unconfirmed");
        }
      }
      if (p.limits.includes("Lower costs")) {
        if (["Certificate", "Associate", "Apprenticeship"].includes(program.route)) {
          score += 2;
          reasons.push("Compare this shorter or paid route for cost");
        }
        gaps.push("Ask for a net price after aid");
      }
      if (p.limits.includes("Flexible hours")) gaps.push("Ask about evening and part-time schedules");
      const id = ("program-" + program.school + "-" + program.title).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const quote = s.prices[id];
      let cost = "Net cost unknown";
      if (quote) {
        cost = "$" + quote.amount.toLocaleString("en-US") + " a year, entered " + quote.day;
        if (p.budget !== undefined) {
          const delta = quote.amount - p.budget;
          if (delta > 0) {
            score -= 6;
            gaps.push("Your estimate is $" + delta.toLocaleString("en-US") + " over your yearly budget");
          } else {
            reasons.push("Your estimate fits your yearly budget");
            score += 3;
          }
        }
      }
      return {
        ...program,
        id,
        score,
        reasons,
        gaps,
        cost,
        recommended: score > 0 && (fit >= 0 || !!related || program.fields.some((f) => p.interests.includes(f))),
      };
    })
    .sort((a, b) => b.score - a.score);
}
