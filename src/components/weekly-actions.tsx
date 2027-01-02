import { buttonClass } from "./button-styles";
import type { WeeklyAction } from "@/lib/plan/weekly";

export function WeeklyActions({
  actions,
  onChange,
}: {
  actions: WeeklyAction[];
  onChange: (form: FormData) => void | Promise<void>;
}) {
  const count = actions.filter((a) => a.done).length;
  return (
    <section aria-labelledby="weekly-heading" className="mb-8 max-w-2xl border-t-4 border-primary bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="weekly-heading" className="font-heading text-xl font-bold">
          This week
        </h2>
        <span role="status" className="font-bold text-primary">
          {count} of {actions.length} done
        </span>
      </div>
      <p className="mt-2 text-sm text-muted">
        Up to three steps from your plan. Listing reviews renew on Monday, Eastern time.
      </p>
      {!actions.length && <p className="mt-4">Save a current listing or add a step to get started.</p>}
      <ol className="mt-4 divide-y divide-border-subtle">
        {actions.map((a) => (
          <li key={a.source + a.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="min-w-0 flex-1 basis-64 wrap-anywhere">
              <h3 className="font-bold">
                {a.done && <span className="text-primary">Done · </span>}
                {a.title}
              </h3>
              <p className="text-sm">{a.detail}</p>
              {a.date && (
                <p className="text-sm text-muted">
                  {a.source === "item" ? "Due" : "Listed deadline"} · {a.date}
                </p>
              )}
            </div>
            <form action={onChange}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="source" value={a.source} />
              <input type="hidden" name="intent" value={a.done ? "undo" : "done"} />
              <button type="submit" className={buttonClass(a.done ? "quiet" : "secondary")}>
                {a.done ? "Undo" : "Mark done"}
                <span className="sr-only"> {a.title}</span>
              </button>
            </form>
          </li>
        ))}
      </ol>
    </section>
  );
}
