import { useState, useRef, useEffect } from "react";
import ScriptView from "./ScriptView";

const API = "https://ash-impact-server.onrender.com"; // "http://localhost:3000";
const BYPASS_PROMPT_GENERATION = false;
const DEV_TEST_PROMPT = `an instructor and a student are cave diving underwater when a shark passes by and in panic, the student accidentally kicks up silt, reducing visibility and making it difficult to see the guideline. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create this scenario, ensuring the interaction focuses on the instructor guiding the student to remain calm, use touch contact, and follow proper procedures to safely navigate back to clearer water.`;
// `an astronaut is having trouble getting back into his spaceship while on a "walk" to fix an outer part of the ship. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create it and base it on that`;
//  "A person hiking in the mountains finds an injured skier";

function listen(
  jobId: string,
  onData: (d: any) => void,
  onFail: (m: string) => void,
  onProgress?: (d: any) => void,
) {
  const es = new EventSource(`${API}/api/videos/${jobId}/events`);
  let done = false;

  es.onmessage = (e) => {
    const d = JSON.parse(e.data);

    // streaming events from /api/prompts: not the final result yet
    if (d.type === "delta" || d.type === "snapshot") {
      onProgress?.(d);
      return;
    }

    done = true;
    es.close();
    onData(d);
  };

  es.onerror = () => {
    if (done) return;
    es.close();
    onFail("Connection lost");
  };
}

export default function GenerateModule() {
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"prompt" | "video">("prompt");
  // const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [video, setVideo] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const [streamText, setStreamText] = useState("");
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(
    BYPASS_PROMPT_GENERATION ? DEV_TEST_PROMPT : null,
  );
  const [sent, setSent] = useState(false);
  const previewRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = previewRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [streamText]);

  // Modal: close on Escape and lock background scrolling while it's open
  useEffect(() => {
    if (!showPrompt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPrompt(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showPrompt]);

  async function post(path: string, body: object) {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("Failed to start");
    return (await res.json()).jobId as string;
  }

  async function generatePrompt() {
    setBusy(true);
    setPhase("prompt");
    setError(null);
    setGeneratedPrompt(null);
    setShowPrompt(false);
    setStreamText(""); // reset the live text for a new run
    console.log("in 1");
    try {
      const jobId = await post("/api/prompts", { topic });
      listen(
        jobId,
        (data) => {
          if (data.status === "completed") {
            setGeneratedPrompt(data.prompt);
            console.log("in 2");
          } else {
            console.log("in 3");
            setError(data.error || "Prompt generation failed");
          }
          setBusy(false);
        },
        (m) => {
          console.log("in 4");
          setError(m);
          setBusy(false);
        },
        (d) => {
          console.log("in 5");
          setStreamText((t) => (d.type === "snapshot" ? d.text : t + d.text));
        },
      );
    } catch (err: any) {
      console.log("in 6");
      setError(err.message);
      setBusy(false);
    }
  }

  async function createVideo() {
    setBusy(true);
    setPhase("video");
    setError(null);
    console.log("in generated prompt creation");
    const promptRemix = `${generatedPrompt}- double check any videos created are animated well, with relevant information. Please remix https://play.nesoi.ai/863638af-8d2f-4072-929f-bc160dd76366 to create it and base it on that`;
    console.log(promptRemix);
    try {
      await post("/api/videos", {
        topic,
        prompt: promptRemix,
      });
      setSent(true); // server accepted the job, so we're done here
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setVideo(null);
    setTopic("");
    setError(null);
    setGeneratedPrompt(BYPASS_PROMPT_GENERATION ? DEV_TEST_PROMPT : null);
    setShowPrompt(false);
    setPhase("prompt");
    setSent(false);
  }

  // Once a script exists (and hasn't been sent), the main button becomes "Create video"
  const readyToCreate =
    !!generatedPrompt && !sent && !(busy && phase === "prompt");

  if (video) {
    /* ...your existing player markup, unchanged... */
  }

  return (
    <div>
      <div className="prompt">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !busy && topic.trim()) generatePrompt();
          }}
          placeholder="e.g. Responding to a disclosure of domestic abuse"
          disabled={busy}
          aria-label="Situation to practise"
        />
        {readyToCreate ? (
          <button className="btn" disabled={busy} onClick={createVideo}>
            {busy ? "Sending…" : "Create video from this prompt"}
          </button>
        ) : (
          <button
            className="btn"
            disabled={busy || !topic.trim()}
            onClick={generatePrompt}
          >
            {busy && phase === "prompt" ? "Writing…" : "send"}
          </button>
        )}
      </div>
      {busy && (
        <div className="working" role="status" aria-live="polite">
          <div className="working-head">
            <span className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              {phase === "prompt"
                ? "Writing your script…"
                : "Sending to the video builder…"}
            </span>
          </div>

          {phase === "prompt" && streamText && (
            <pre className="working-preview" ref={previewRef}>
              {streamText}
            </pre>
          )}
        </div>
      )}

      {generatedPrompt && !busy && !sent && (
        <div className="prompt-actions">
          <button
            className="btn btn-glow"
            onClick={() => setShowPrompt((s) => !s)}
          >
            {showPrompt
              ? "Hide AI generated prompt"
              : "View AI generated prompt"}
          </button>
        </div>
      )}

      {sent && (
        <div className="sent-notice" role="status">
          <svg
            className="sent-icon"
            viewBox="0 0 24 24"
            width="28"
            height="28"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="11" fill="#22c55e" />
            <path
              d="M7 12.5l3.2 3.2L17 9"
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <strong>Sent!</strong>
            <p>
              Please note, it can take 15–30 minutes to prepare your interactive
              video.
            </p>
            <button className="btn btn-ghost btn-sm" onClick={reset}>
              Create another
            </button>
          </div>
        </div>
      )}

      {showPrompt && generatedPrompt && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPrompt(false);
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="script-modal-title"
          >
            <header className="modal-head">
              <h2 id="script-modal-title">AI generated prompt</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowPrompt(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </header>
            <div className="modal-body">
              <ScriptView
                value={generatedPrompt}
                onChange={setGeneratedPrompt}
              />
            </div>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}
