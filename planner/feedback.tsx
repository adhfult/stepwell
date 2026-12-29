import { createContext, useContext, useEffect, useRef, useState } from "react";
import { areas, issues } from "./feedback-options.mjs";

const beta = document.querySelector<HTMLMetaElement>('meta[name="stepwell-beta"]');
// An invalid or expired session hint must never switch on local plan storage.
export const betaSeconds = beta ? Math.max(1, Number(beta.content) || 1) : 0;
type Listing = { id: string; title: string };
export const ReportContext = createContext<(listing: Listing) => void>(() => {});

export function ReportListing({ id, title }: Listing) {
  const show = useContext(ReportContext);
  return (
    <div className="screen-only">
      <button className="plain reportLink" onClick={() => show({ id, title })} type="button">
        Report this listing
      </button>
    </div>
  );
}

export function Feedback({ area, listing, close }: { area: string; listing?: Listing; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [issue, select] = useState(listing ? "A listing was outdated" : "");
  const [status, setStatus] = useState("");
  const sending = status === "sending";
  const sent = status === "sent";
  const page = Object.hasOwn(areas, area) ? (area as keyof typeof areas) : "Unknown";
  const report = { area: page, issue, listing: listing?.id || "" };
  const summary = [areas[page], listing?.title, issue].filter(Boolean).join(" · ");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function send() {
    setStatus("sending");
    try {
      const result = await fetch("/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
        signal: AbortSignal.timeout(10000),
      });
      if (result.status === 204) setStatus("sent");
      else if (result.status === 401) setStatus("Your invitation session ended. Rejoin to send feedback.");
      else if (result.status === 429) setStatus("Feedback limit reached for this session.");
      else setStatus("We couldn’t save this report. Please try again.");
    } catch {
      setStatus("Delivery unconfirmed. Check your connection.");
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="feedback-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!sending) close();
      }}
    >
      <h2 id="feedback-heading">{listing ? "Report a listing" : "Give feedback"}</h2>
      <p>
        {areas[page]}
        {listing && (
          <>
            {" "}
            · <b>{listing.title}</b>
          </>
        )}
      </p>
      {sent ? (
        <p role="status">Thanks! Your feedback was received.</p>
      ) : (
        <>
          <label>
            What happened?
            <select
              value={issue}
              disabled={sending}
              onChange={(e) => {
                select(e.target.value);
                setStatus("");
              }}
            >
              <option value="">Choose one</option>
              {issues.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <p className="note">
            {betaSeconds
              ? "We keep daily feedback counts for 30 days. Your plan and grades stay on this device."
              : "Copy the summary to share it privately. Nothing is sent automatically."}
          </p>
          {status === "manual" ? (
            <div role="status">
              <p>Copy this summary manually.</p>
              <p className="feedbackPreview">{summary}</p>
            </div>
          ) : (
            status && <p role="status">{sending ? "Sending…" : status}</p>
          )}
        </>
      )}
      <div className="row">
        {!sent &&
          (betaSeconds ? (
            <button disabled={!issue || sending} onClick={send}>
              Send feedback
            </button>
          ) : (
            <button
              disabled={!issue}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(summary);
                  setStatus("Copied. Nothing was sent.");
                } catch {
                  setStatus("manual");
                }
              }}
            >
              Copy summary
            </button>
          ))}
        <button className="outline" disabled={sending} onClick={close}>
          {sent ? "Done" : "Close"}
        </button>
      </div>
    </dialog>
  );
}
