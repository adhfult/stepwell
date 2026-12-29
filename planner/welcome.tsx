import { betaSeconds } from "./feedback";

export function Welcome() {
  return (
    <div className="welcome">
      <div className="hero">
        <div className="welcomeKicker">{betaSeconds ? "Private beta · Ages 13+" : "Student planner"}</div>
        <h1>Plan your next step</h1>
        <p>Try a GPA goal, discover programs and turn your interests into three or fewer actions this week.</p>
      </div>
      <div className="pair">
        <section className="sheet">
          <h2>Try a sample</h2>
          <p>
            Explore Jordan’s fictional Class of 2028 plan with courses, grades and interests in STEM and business.
          </p>
          <a className="button" href="#Today">
            Explore Jordan’s sample
          </a>
        </section>
        <section className="sheet">
          <h2>Start from scratch</h2>
          <p>
            Choose your interests and goals. You’ll start without Jordan’s grades, quiz answers or saved listings.
          </p>
          <a className="button" href="#Start">
            Create my own plan
          </a>
        </section>
      </div>
      <section className="safety">
        <h2>Keep your plan private</h2>
        <p>
          {betaSeconds
            ? "Use fictional details only. Refreshing, closing the page or ending your session clears your work. Choose End session before leaving a shared device."
            : "Use a nickname. Your plan stays in this tab unless you choose to remember it. Shared browsers can restore tabs. Clear your plan before you leave."}{" "}
          <a href="#Privacy">How privacy works</a>
        </p>
      </section>
    </div>
  );
}
