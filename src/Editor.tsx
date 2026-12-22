import { useState } from "react";
import { practiceCases, type Incident } from "./incidents";
import { fresh, move, utc, validate, type Attempt } from "./engine";
import { Workspace } from "./Workspace";
import { Results } from "./Results";
import { Modal } from "./shared";

// Imported only from the development branch of the entry point. No disk writes.
const sample = { ...practiceCases[0], id: "draft" };
export default function Editor() {
  const [raw, setRaw] = useState(() => JSON.stringify(sample, null, 2));
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{ c: Incident; a: Attempt } | null>(
    null,
  );
  const [help, setHelp] = useState(false);
  function check(mode: "validate" | "play" | "export") {
    try {
      const c: Incident = JSON.parse(raw);
      validate([c]);
      if (!/^[a-z][a-z0-9-]*$/.test(c.id))
        throw Error("Use a lowercase slug as the incident ID.");
      setMessage("Valid incident · " + c.title);
      if (mode === "play") {
        setPreview({ c, a: fresh(c, utc(), true) });
        window.scrollTo(0, 0);
      }
      if (mode === "export") {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(c, null, 2)], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = c.id + ".json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      setMessage("Invalid draft · " + String(error));
    }
  }
  function back() {
    setPreview(null);
  }
  if (preview) {
    const { a, c } = preview;
    if (a.result)
      return (
        <Results a={a} c={c} shift wins={0} home={back} reset={back} editor />
      );
    return (
      <>
        <Workspace
          a={a}
          c={c}
          back={back}
          help={() => setHelp(true)}
          dispatch={(m) => {
            const next = move(c, a, m);
            setPreview({ a: next, c });
            if (next.result) window.scrollTo(0, 0);
          }}
        />
        {help && (
          <Modal title="Preview" close={() => setHelp(false)}>
            <p>
              Reveal up to six clues, cite two and submit both choices. This
              session never writes to the game’s storage.
            </p>
          </Modal>
        )}
      </>
    );
  }
  return (
    <main className="wrap results">
      <small className="amber">DEVELOPMENT ONLY</small>
      <h1>Incident editor</h1>
      <p>
        Edit a full Incident object or paste an existing JSON draft. Preview is
        isolated. Download your draft before leaving this page.
      </p>
      <textarea
        aria-label="Incident JSON"
        value={raw}
        spellCheck={false}
        onChange={(e) => {
          setRaw(e.target.value);
          setMessage("");
        }}
        style={{
          width: "100%",
          height: "50vh",
          font: "14px/1.5 var(--mono)",
          padding: 14,
          margin: "14px 0",
          background: "#191d22",
        }}
      />
      <div className="packs">
        <button onClick={() => check("validate")}>Validate</button>
        <button onClick={() => check("export")}>Download JSON</button>
        <button className="primary" onClick={() => check("play")}>
          Play draft
        </button>
      </div>
      <p role="status">{message}</p>
    </main>
  );
}
