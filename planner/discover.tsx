import { useState } from "react";
import { fields } from "../src/lib/planner/model";
import { rank, scenarios, trials } from "../src/lib/planner/paths";

import { Title, Source, navigate, type Props } from "./ui";

export function Quiz({ s, update }: Props) {
  const [answers, set] = useState<number[]>([]);
  const [index, go] = useState(0);
  const options =
    index === 7
      ? rank({ ...s, answers: answers.slice(0, 7) }).map((a) => fields.indexOf(a.field))
      : fields.map((_, i) => i);
  function next(n: number) {
    const newAnswers = [...answers.slice(0, index), n];
    if (index === 7) {
      update({ ...s, answers: newAnswers });
      navigate("Explore");
      return;
    }
    set(newAnswers);
    go(index + 1);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("h1")?.focus());
  }
  return (
    <div className="reading sheet">
      <div className="between">
        <p>Question {index + 1} of 8</p>
        <a href="#Explore">Exit quiz</a>
      </div>
      <progress value={index + 1} max="8" aria-label="Question progress" />
      <h1 tabIndex={-1}>{index === 7 ? "Which experiment would you actually try?" : scenarios[index][0]}</h1>
      <div className={index === 7 ? "stack" : "quizGrid"}>
        {options.map((n) => (
          <button key={n} className="outline answer" onClick={() => next(n)}>
            {index === 7 ? trials[n] : scenarios[index][n + 1]}
          </button>
        ))}
      </div>
      <div className="between">
        {index > 0 && (
          <button className="plain" onClick={() => go(index - 1)}>
            Back
          </button>
        )}
        <button className="plain" onClick={() => next(-1)}>
          Skip question
        </button>
      </div>
    </div>
  );
}
export function Explore({ s }: Props) {
  const count = s.answers.filter((x) => x >= 0).length;
  return (
    <>
      <Title description="Use your interests to choose an experiment. You can change your mind and retake the quiz anytime.">
        Explore three paths
      </Title>
      <div className="sheet between">
        <div>
          <h2>Interest quiz</h2>
          <p>
            {count
              ? `Your results use ${count} answers and your profile.`
              : "Eight quick choices help tailor your list."}
          </p>
        </div>
        <a className="button" href="#Quiz">
          {count ? "Retake quiz" : "Start quiz"}
        </a>
      </div>
      <details>
        <summary>How these paths are chosen</summary>
        <p>
          Each interest adds three points and each matching answer adds two. A related value and a matching
          strength each add one point per field. Your chosen focus always comes first. Ties follow the field order
          on your profile. Paths without matching evidence are labeled as examples. Question eight uses your
          profile and first seven answers.
        </p>
      </details>
      {rank(s).map((path, i) => (
        <article className="sheet" key={path.field}>
          <h2>
            {i + 1}. {path.name}
          </h2>
          <p>
            {path.score
              ? `Based on ${path.reasons.slice(0, 4).join(", ")}.`
              : "An example to broaden your options. There isn’t enough evidence for a match yet."}
          </p>
          <div className="pair">
            <div>
              <h3>Career example</h3>
              <p>{path.role}</p>
              <h3>Courses to try</h3>
              <p>{path.courses}</p>
            </div>
            <div>
              <h3>Typical preparation</h3>
              <p>{path.training}</p>
              <h3>Consider the tradeoff</h3>
              <p>{path.caution}</p>
            </div>
          </div>
          <p className="callout">
            <b>Try this for free. </b>
            {path.trial}
          </p>
          <div className="row">
            <Source href={path.url}>BLS pay and job outlook for {path.role.toLowerCase()}</Source>
            <a href={"#Programs/field-" + fields.indexOf(path.field)}>Find {path.field.toLowerCase()} programs</a>
            <a href={"#Opportunities/field-" + fields.indexOf(path.field)}>Find related opportunities</a>
          </div>
        </article>
      ))}
      <p>
        Career summaries are planning guidance. Check current training requirements, pay and outlook with the
        Bureau of Labor Statistics.
      </p>
    </>
  );
}
