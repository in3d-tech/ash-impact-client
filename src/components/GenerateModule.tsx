// import { useState, useRef, useEffect } from "react";
// import ScriptView from "./ScriptView";

// const API = "http://localhost:3000"; // "https://ash-impact-server.onrender.com"; // "http://localhost:3000";
// const BYPASS_PROMPT_GENERATION = false;
// const DEV_TEST_PROMPT = `an instructor and a student are cave diving underwater when a shark passes by and in panic, the student accidentally kicks up silt, reducing visibility and making it difficult to see the guideline. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create this scenario, ensuring the interaction focuses on the instructor guiding the student to remain calm, use touch contact, and follow proper procedures to safely navigate back to clearer water.`;
// // `an astronaut is having trouble getting back into his spaceship while on a "walk" to fix an outer part of the ship. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create it and base it on that`;
// //  "A person hiking in the mountains finds an injured skier";

// const sampleBasisVideos = [
//   "6b0d479aa8db39d68ba7000f",
//   "6b1f97a70ff94e892717bc74",
//   "6b1140d8dd75ad5db5cd137e",
// ];

// /* ---------- Sample video lookup ----------
//    Pulls the title + thumbnail for each sample id out of the library.
//    Adjust the field names below if your video objects use different ones. */

// type SampleVideo = { id: string; title: string; thumbnail: string | null };

// function toSample(id: string, videos: any[]): SampleVideo {
//   const v = videos.find((x) => (x.id ?? x._id) === id);
//   return {
//     id,
//     title: v?.title ?? v?.name ?? "Untitled module",
//     thumbnail:
//       v?.thumbnail ?? v?.thumbnail_url ?? v?.thumbnailUrl ?? v?.poster ?? null,
//   };
// }

// function listen(
//   jobId: string,
//   onData: (d: any) => void,
//   onFail: (m: string) => void,
//   onProgress?: (d: any) => void,
// ) {
//   const es = new EventSource(`${API}/api/videos/${jobId}/events`);
//   let done = false;

//   es.onmessage = (e) => {
//     const d = JSON.parse(e.data);

//     // streaming events from /api/prompts: not the final result yet
//     if (d.type === "delta" || d.type === "snapshot") {
//       onProgress?.(d);
//       return;
//     }

//     done = true;
//     es.close();
//     onData(d);
//   };

//   es.onerror = () => {
//     if (done) return;
//     es.close();
//     onFail("Connection lost");
//   };
// }

// export default function GenerateModule({ videos = [] }: { videos?: any[] }) {
//   const [topic, setTopic] = useState("");
//   const [busy, setBusy] = useState(false);
//   const [phase, setPhase] = useState<"prompt" | "video">("prompt");
//   const [showPrompt, setShowPrompt] = useState(false);
//   const [video, setVideo] = useState<any>(null);
//   const [error, setError] = useState<any>(null);
//   const [streamText, setStreamText] = useState("");
//   const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(
//     BYPASS_PROMPT_GENERATION ? DEV_TEST_PROMPT : null,
//   );
//   const [sent, setSent] = useState(false);

//   // Style picker overlay (shown after pressing "send", before the script is written)
//   const [showPicker, setShowPicker] = useState(false);
//   const [selectedBasis, setSelectedBasis] = useState<string | null>(null);

//   const previewRef = useRef<HTMLPreElement>(null);

//   const samples = sampleBasisVideos.map((id) => toSample(id, videos));

//   useEffect(() => {
//     const el = previewRef.current;
//     if (el) el.scrollTop = el.scrollHeight;
//   }, [streamText]);

//   // Modals: close on Escape and lock background scrolling while one is open
//   const anyModalOpen = showPrompt || showPicker;
//   useEffect(() => {
//     if (!anyModalOpen) return;
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key !== "Escape") return;
//       setShowPrompt(false);
//       setShowPicker(false);
//     };
//     document.addEventListener("keydown", onKey);
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = "hidden";
//     return () => {
//       document.removeEventListener("keydown", onKey);
//       document.body.style.overflow = prevOverflow;
//     };
//   }, [anyModalOpen]);

//   async function post(path: string, body: object) {
//     const res = await fetch(`${API}${path}`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(body),
//     });
//     if (!res.ok) throw new Error("Failed to start");
//     return (await res.json()).jobId as string;
//   }

//   // "send" now opens the picker instead of generating straight away
//   function openPicker() {
//     if (busy || !topic.trim()) return;
//     setSelectedBasis(null);
//     setShowPicker(true);
//   }

//   function confirmPicker(basisVideoId: string | null) {
//     setShowPicker(false);
//     generatePrompt(basisVideoId);
//   }

//   async function generatePrompt(basisVideoId: string | null) {
//     setBusy(true);
//     setPhase("prompt");
//     setError(null);
//     setGeneratedPrompt(null);
//     setShowPrompt(false);
//     setStreamText(""); // reset the live text for a new run
//     try {
//       const jobId = await post("/api/prompts", { topic, basisVideoId });
//       listen(
//         jobId,
//         (data) => {
//           if (data.status === "completed") {
//             setGeneratedPrompt(data.prompt);
//           } else {
//             setError(data.error || "Prompt generation failed");
//           }
//           setBusy(false);
//         },
//         (m) => {
//           setError(m);
//           setBusy(false);
//         },
//         (d) => {
//           setStreamText((t) => (d.type === "snapshot" ? d.text : t + d.text));
//         },
//       );
//     } catch (err: any) {
//       setError(err.message);
//       setBusy(false);
//     }
//   }

//   async function createVideo() {
//     setBusy(true);
//     setPhase("video");
//     setError(null);
//     const promptRemix = `${generatedPrompt}- double check any videos created are animated well, with relevant information. Please remix https://play.nesoi.ai/863638af-8d2f-4072-929f-bc160dd76366 to create it and base it on that`;
//     try {
//       await post("/api/videos", {
//         topic,
//         prompt: promptRemix,
//       });
//       setSent(true); // server accepted the job, so we're done here
//     } catch (err: any) {
//       setError(err.message);
//     } finally {
//       setBusy(false);
//     }
//   }

//   function reset() {
//     setVideo(null);
//     setTopic("");
//     setError(null);
//     setGeneratedPrompt(BYPASS_PROMPT_GENERATION ? DEV_TEST_PROMPT : null);
//     setShowPrompt(false);
//     setShowPicker(false);
//     setSelectedBasis(null);
//     setPhase("prompt");
//     setSent(false);
//   }

//   // Once a script exists (and hasn't been sent), the main button becomes "Create video"
//   const readyToCreate =
//     !!generatedPrompt && !sent && !(busy && phase === "prompt");

//   if (video) {
//     /* ...your existing player markup, unchanged... */
//   }

//   return (
//     <div>
//       <div className="prompt">
//         <input
//           value={topic}
//           onChange={(e) => setTopic(e.target.value)}
//           onKeyDown={(e) => {
//             if (e.key === "Enter") openPicker();
//           }}
//           placeholder="e.g. Responding to a disclosure of domestic abuse"
//           disabled={busy}
//           aria-label="Situation to practise"
//         />
//         {readyToCreate ? (
//           <button className="btn" disabled={busy} onClick={createVideo}>
//             {busy ? "Sending…" : "Create video from this prompt"}
//           </button>
//         ) : (
//           <button
//             className="btn"
//             disabled={busy || !topic.trim()}
//             onClick={openPicker}
//           >
//             {busy && phase === "prompt" ? "Writing…" : "send"}
//           </button>
//         )}
//       </div>

//       {busy && (
//         <div className="working" role="status" aria-live="polite">
//           <div className="working-head">
//             <span className="dots" aria-hidden="true">
//               <i />
//               <i />
//               <i />
//             </span>
//             <span>
//               {phase === "prompt"
//                 ? "Writing your script…"
//                 : "Sending to the video builder…"}
//             </span>
//           </div>

//           {phase === "prompt" && streamText && (
//             <pre className="working-preview" ref={previewRef}>
//               {streamText}
//             </pre>
//           )}
//         </div>
//       )}

//       {generatedPrompt && !busy && !sent && (
//         <div className="prompt-actions">
//           <button
//             className="btn btn-glow"
//             onClick={() => setShowPrompt((s) => !s)}
//           >
//             {showPrompt
//               ? "Hide AI generated prompt"
//               : "View AI generated prompt"}
//           </button>
//         </div>
//       )}

//       {sent && (
//         <div className="sent-notice" role="status">
//           <svg
//             className="sent-icon"
//             viewBox="0 0 24 24"
//             width="28"
//             height="28"
//             aria-hidden="true"
//           >
//             <circle cx="12" cy="12" r="11" fill="#22c55e" />
//             <path
//               d="M7 12.5l3.2 3.2L17 9"
//               fill="none"
//               stroke="#fff"
//               strokeWidth="2.5"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//             />
//           </svg>
//           <div>
//             <strong>Sent!</strong>
//             <p>
//               Please note, it can take 15–30 minutes to prepare your interactive
//               video.
//             </p>
//             <button className="btn btn-ghost btn-sm" onClick={reset}>
//               Create another
//             </button>
//           </div>
//         </div>
//       )}

//       {/* ---------- Style picker overlay ---------- */}
//       {showPicker && (
//         <div
//           className="modal-backdrop"
//           onMouseDown={(e) => {
//             if (e.target === e.currentTarget) setShowPicker(false);
//           }}
//         >
//           <div
//             className="modal basis-modal"
//             role="dialog"
//             aria-modal="true"
//             aria-labelledby="basis-modal-title"
//             aria-describedby="basis-modal-desc"
//           >
//             <header className="modal-head">
//               <h2 id="basis-modal-title">Choose a starting style</h2>
//               <button
//                 className="btn btn-ghost btn-sm"
//                 onClick={() => setShowPicker(false)}
//                 aria-label="Close"
//               >
//                 ✕
//               </button>
//             </header>

//             <div className="modal-body">
//               <p id="basis-modal-desc" className="basis-intro">
//                 For the best results, pick an existing module for Nessa to model
//                 yours on. She'll follow its structure, pacing and look. Or skip
//                 this step and Nessa will design something a little more
//                 original.
//               </p>

//               <ul className="basis-grid" role="list">
//                 {samples.map((s) => {
//                   const selected = selectedBasis === s.id;
//                   return (
//                     <li key={s.id}>
//                       <button
//                         type="button"
//                         className="basis-card"
//                         aria-pressed={selected}
//                         onClick={() => setSelectedBasis(selected ? null : s.id)}
//                       >
//                         <span className="basis-thumb">
//                           {s.thumbnail ? (
//                             <img src={s.thumbnail} alt="" loading="lazy" />
//                           ) : (
//                             <span className="basis-thumb-empty" />
//                           )}
//                           {selected && (
//                             <span className="basis-check" aria-hidden="true">
//                               ✓
//                             </span>
//                           )}
//                         </span>
//                         <span className="basis-title" dir="auto">
//                           {s.title}
//                         </span>
//                       </button>
//                     </li>
//                   );
//                 })}
//               </ul>
//             </div>

//             <footer className="basis-actions">
//               <button
//                 className="btn btn-ghost"
//                 onClick={() => confirmPicker(null)}
//               >
//                 Skip, create something new
//               </button>
//               <button
//                 className="btn"
//                 disabled={!selectedBasis}
//                 onClick={() => confirmPicker(selectedBasis)}
//               >
//                 Use this style
//               </button>
//             </footer>
//           </div>
//         </div>
//       )}

//       {showPrompt && generatedPrompt && (
//         <div
//           className="modal-backdrop"
//           onMouseDown={(e) => {
//             if (e.target === e.currentTarget) setShowPrompt(false);
//           }}
//         >
//           <div
//             className="modal"
//             role="dialog"
//             aria-modal="true"
//             aria-labelledby="script-modal-title"
//           >
//             <header className="modal-head">
//               <h2 id="script-modal-title">AI generated prompt</h2>
//               <button
//                 className="btn btn-ghost btn-sm"
//                 onClick={() => setShowPrompt(false)}
//                 aria-label="Close"
//               >
//                 ✕
//               </button>
//             </header>
//             <div className="modal-body">
//               <ScriptView
//                 value={generatedPrompt}
//                 onChange={setGeneratedPrompt}
//               />
//             </div>
//           </div>
//         </div>
//       )}

//       {error && <p className="error">{error}</p>}
//     </div>
//   );
// }

import { useState, useRef, useEffect } from "react";
import ScriptView from "./ScriptView";
import { API, apiFetch } from "../api/client";

const BYPASS_PROMPT_GENERATION = false;
const DEV_TEST_PROMPT = `an instructor and a student are cave diving underwater when a shark passes by and in panic, the student accidentally kicks up silt, reducing visibility and making it difficult to see the guideline. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create this scenario, ensuring the interaction focuses on the instructor guiding the student to remain calm, use touch contact, and follow proper procedures to safely navigate back to clearer water.`;
// `an astronaut is having trouble getting back into his spaceship while on a "walk" to fix an outer part of the ship. Please remix https://play.nesoi.ai/c48e9c32-0642-4eb1-affe-e10cf60479ec to create it and base it on that`;
//  "A person hiking in the mountains finds an injured skier";

const sampleBasisVideos = [
  "6b0d479aa8db39d68ba7000f",
  "6b1f97a70ff94e892717bc74",
  "6b1140d8dd75ad5db5cd137e",
];

/* ---------- Sample video lookup ----------
   Pulls the title + thumbnail for each sample id out of the library.
   Adjust the field names below if your video objects use different ones. */

type SampleVideo = { id: string; title: string; thumbnail: string | null };

function toSample(id: string, videos: any[]): SampleVideo {
  const v = videos.find((x) => (x.id ?? x._id) === id);
  return {
    id,
    title: v?.title ?? v?.name ?? "Untitled module",
    thumbnail:
      v?.thumbnail ?? v?.thumbnail_url ?? v?.thumbnailUrl ?? v?.poster ?? null,
  };
}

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

export default function GenerateModule({
  videos = [],
  onViewPending,
}: {
  videos?: any[];
  onViewPending?: () => void;
}) {
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"prompt" | "video">("prompt");
  const [showPrompt, setShowPrompt] = useState(false);
  const [video, setVideo] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const [streamText, setStreamText] = useState("");
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(
    BYPASS_PROMPT_GENERATION ? DEV_TEST_PROMPT : null,
  );
  const [sent, setSent] = useState(false);

  // Style picker overlay (shown after pressing "send", before the script is written)
  const [showPicker, setShowPicker] = useState(false);
  const [selectedBasis, setSelectedBasis] = useState<string | null>(null);

  const previewRef = useRef<HTMLPreElement>(null);

  const samples = sampleBasisVideos.map((id) => toSample(id, videos));

  useEffect(() => {
    const el = previewRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [streamText]);

  // Modals: close on Escape and lock background scrolling while one is open
  const anyModalOpen = showPrompt || showPicker;
  useEffect(() => {
    if (!anyModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setShowPrompt(false);
      setShowPicker(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [anyModalOpen]);

  // Sends the login token (these routes are admin-only) and surfaces the server's error message
  async function post(path: string, body: object) {
    const data = await apiFetch<{ jobId: string }>(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return data.jobId;
  }

  // "send" now opens the picker instead of generating straight away
  function openPicker() {
    if (busy || !topic.trim()) return;
    setSelectedBasis(null);
    setShowPicker(true);
  }

  function confirmPicker(basisVideoId: string | null) {
    setShowPicker(false);
    generatePrompt(basisVideoId);
  }

  async function generatePrompt(basisVideoId: string | null) {
    setBusy(true);
    setPhase("prompt");
    setError(null);
    setGeneratedPrompt(null);
    setShowPrompt(false);
    setStreamText(""); // reset the live text for a new run
    try {
      const jobId = await post("/api/prompts", { topic, basisVideoId });
      listen(
        jobId,
        (data) => {
          if (data.status === "completed") {
            setGeneratedPrompt(data.prompt);
          } else {
            setError(data.error || "Prompt generation failed");
          }
          setBusy(false);
        },
        (m) => {
          setError(m);
          setBusy(false);
        },
        (d) => {
          setStreamText((t) => (d.type === "snapshot" ? d.text : t + d.text));
        },
      );
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function createVideo() {
    setBusy(true);
    setPhase("video");
    setError(null);
    const promptRemix = `${generatedPrompt}- double check any videos created are animated well, with relevant information. Please remix https://play.nesoi.ai/863638af-8d2f-4072-929f-bc160dd76366 to create it and base it on that`;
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
    setShowPicker(false);
    setSelectedBasis(null);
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
            if (e.key === "Enter") openPicker();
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
            onClick={openPicker}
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
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-ghost btn-sm" onClick={reset}>
                Create another
              </button>
              {onViewPending && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={onViewPending}
                >
                  View pending courses
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- Style picker overlay ---------- */}
      {showPicker && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPicker(false);
          }}
        >
          <div
            className="modal basis-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="basis-modal-title"
            aria-describedby="basis-modal-desc"
          >
            <header className="modal-head">
              <h2 id="basis-modal-title">Choose a starting style</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowPicker(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </header>

            <div className="modal-body">
              <p id="basis-modal-desc" className="basis-intro">
                For the best results, pick an existing module for Nessa to model
                yours on. She'll follow its structure, pacing and look. Or skip
                this step and Nessa will design something a little more
                original.
              </p>

              <ul className="basis-grid" role="list">
                {samples.map((s) => {
                  const selected = selectedBasis === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        className="basis-card"
                        aria-pressed={selected}
                        onClick={() => setSelectedBasis(selected ? null : s.id)}
                      >
                        <span className="basis-thumb">
                          {s.thumbnail ? (
                            <img src={s.thumbnail} alt="" loading="lazy" />
                          ) : (
                            <span className="basis-thumb-empty" />
                          )}
                          {selected && (
                            <span className="basis-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </span>
                        <span className="basis-title" dir="auto">
                          {s.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <footer className="basis-actions">
              <button
                className="btn btn-ghost"
                onClick={() => confirmPicker(null)}
              >
                Skip, create something new
              </button>
              <button
                className="btn"
                disabled={!selectedBasis}
                onClick={() => confirmPicker(selectedBasis)}
              >
                Use this style
              </button>
            </footer>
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
