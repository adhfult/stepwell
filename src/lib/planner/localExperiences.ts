import type { Match } from "./matches";

// Static directory links only. No profile values are passed to either service.
// Sources: cos-youth-programs.json DataSourceUrl and src/lib/sources/list.ts.
export const experienceDirectories = {
  youth: "https://www.careeronestop.org/LocalHelp/EmploymentAndTraining/find-youth-programs.aspx",
  federal: "https://www.usajobs.gov/",
};

export const noPastCutoffs = "Exclude past cutoffs and archives";
export function beforeCutoff(x: Match) {
  return !x.expired && !x.priorityPassed && !x.archived;
}

// A missing state tag doesn't imply that a student can participate remotely.
// Keep multi-state sites in the home group when any listed state matches.
export function locationMatches(x: Match, region: string, home: string) {
  if (!region) return true;
  if (region === "National") return x.states.length === 0;
  if (region === "Online") return x.kind === "Experience" && x.remote;
  if (region === "US sites") return x.kind === "Experience" && !x.remote && !x.states.length;
  if (region === "Other states")
    return x.kind === "Experience" && !!home && !x.remote && x.states.length > 0 && !x.states.includes(home);
  return x.states.includes(region);
}

export function experienceGroups(data: Match[], home: string) {
  const browse = data.filter((x) => x.kind === "Experience" && !x.laterStage && beforeCutoff(x));
  const locations = home ? [home, "US sites", "Online", "Other states"] : ["US sites", "Online"];
  return locations.map((region) => ({
    region,
    count: browse.filter((x) => locationMatches(x, region, home)).length,
  }));
}
