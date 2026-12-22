import { useState } from "react";
import { Modal } from "./shared";
export function Tutorial({ close }: { close: () => void }) {
  const [step, set] = useState(0);
  const [hint, say] = useState("");
  function next() {
    say("");
    set(step + 1);
  }
  return (
    <Modal title="First call" close={close}>
      <div className="lesson">
        <small className="amber">
          Training · {Math.min(step + 1, 4)}/4 · No score
        </small>
        <p>
          A bakery’s pickup screen stopped showing new orders. Customers can
          still pay. Find where the order stops moving.
        </p>
        {step === 0 ? (
          <>
            <h3>1. Investigate</h3>
            <p>
              Each new query costs one credit. Try the service that passes paid
              orders to the screen.
            </p>
            <button onClick={next}>Read dispatch logs · 1 credit</button>
          </>
        ) : (
          <pre>
            08:10 Payment accepted #82{"\n"}08:10 Dispatch paused: maintenance
            {"\n"}08:11 Display connected · waiting
          </pre>
        )}
        {step === 1 && (
          <>
            <h3>2. Diagnose</h3>
            <p>Which explanation fits all three lines?</p>
            <button
              onClick={() => say("Payment succeeded. Look at the next line.")}
            >
              Payments are down
            </button>
            <button onClick={next}>Dispatch is paused</button>
          </>
        )}
        {step === 2 && (
          <>
            <h3>3. Cite evidence</h3>
            <p>
              Reference a clue that directly supports your diagnosis. In the
              daily game you can pin clues and cite two for points.
            </p>
            <button onClick={next}>Cite dispatch logs</button>
          </>
        )}
        {step === 3 && (
          <>
            <h3>4. Mitigate</h3>
            <p>
              Maintenance is over. Which action will get orders moving safely?
            </p>
            <button onClick={next}>Resume dispatch and check the queue</button>
            <button
              onClick={() =>
                say(
                  "The display is already connected. It needs an upstream order.",
                )
              }
            >
              Restart the display
            </button>
          </>
        )}
        {step === 4 && (
          <>
            <h3 className="good">✓ Resolved</h3>
            <p>
              Maintenance paused dispatch. Once resumed, the queued orders
              reached the screen. In a daily incident you get six queries and
              one final submission.
            </p>
            <button className="primary" onClick={close}>
              Back to daily
            </button>
          </>
        )}
        <div role="status">{hint}</div>
      </div>
    </Modal>
  );
}
