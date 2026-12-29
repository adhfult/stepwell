// A direction after high school can be explored without choosing a credential.
export const plans = [
  "Still exploring",
  "Go to college",
  "Train in a trade",
  "Start working",
  "Start a business",
  "Create or perform",
  "Compete in sports",
  "Do research",
  "Serve my community",
  "Explore military service",
  "Take a gap year",
  "Study or work abroad",
  "Follow my own path",
] as const;

export const nextMoves: Record<(typeof plans)[number], string> = {
  "Still exploring": "Name one thing you would like to try this month.",
  "Go to college": "Compare one admission requirement at two schools.",
  "Train in a trade": "Find a trade and check when you can start paid training.",
  "Start working": "Pick a job and name one skill you can practice this week.",
  "Start a business": "Describe one customer, their problem and a way to test your idea for free.",
  "Create or perform": "Choose one piece for your portfolio or audition and plan one revision.",
  "Compete in sports": "Write two questions for a coach about training and academic eligibility.",
  "Do research": "Turn one curiosity into a question you could investigate at school.",
  "Serve my community": "Identify one local need and a group already working on it.",
  "Explore military service":
    "List questions about service commitments, training and alternatives for a counselor.",
  "Take a gap year": "Outline one goal, a monthly cost and a return plan for a gap year.",
  "Study or work abroad": "Pick a destination and check its language and travel requirements.",
  "Follow my own path": "Break your idea into one small experiment and one question.",
};

export const experiences = [
  "Research",
  "Program",
  "Funding",
  "Award",
  "Internship",
  "Competition",
  "Workshop",
] as const;
export const strengths = [
  "Math",
  "Science",
  "Communication",
  "Making things",
  "Organization",
  "Teaching",
  "Debate",
  "Listening",
  "Observation",
  "Performing",
  "Writing",
  "Athletics",
  "Animal care",
  "Helping others",
  "Spatial thinking",
] as const;
export const values = [
  "Creativity",
  "Helping people",
  "Discovery",
  "Hands-on work",
  "Leadership",
  "Protecting nature",
  "Fairness",
  "Teamwork",
] as const;
