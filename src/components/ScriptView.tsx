import { useState } from "react";

type Section = {
  kind: "intro" | "scene" | "other";
  title: string;
  body: string;
};

const SCENE_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*)?Scene\s+(\d+)\b/i;
const OTHER_RE =
  /^\s*(?:#{1,6}\s*)?(?:\*\*)?(Interactive production requirements|Closing reflection|Sources for clinical framing|Sources)\b/i;
const LABEL_RE =
  /^(PAUSE\s*\d*|Visual|Action|Direction|Teaching focus|Producer answer key|Learner prompt|Alternative pathway)\b\s*:?\s*(.*)$/i;
const CHOICE_RE = /^([A-Z])[.)]\s+(.*)$/;
const SPEAKER_RE = /^([A-Z][\w'’-]*(?:\s+to\s+[A-Z][\w'’-]*)?)\s+([“"].*)$/;

const clean = (s: string) =>
  s
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/, "")
    .trim();

function parse(text: string): Section[] {
  const sections: Section[] = [];
  let cur: { kind: Section["kind"]; title: string; lines: string[] } = {
    kind: "intro",
    title: "",
    lines: [],
  };
  const push = () => {
    const body = cur.lines.join("\n").trim();
    if (cur.kind !== "intro" || body) {
      sections.push({ kind: cur.kind, title: cur.title, body });
    }
  };

  for (const line of text.split("\n")) {
    if (SCENE_RE.test(line)) {
      push();
      cur = { kind: "scene", title: line.trim(), lines: [] };
    } else if (OTHER_RE.test(line)) {
      push();
      cur = { kind: "other", title: line.trim(), lines: [] };
    } else {
      cur.lines.push(line);
    }
  }
  push();
  return sections;
}

function serialize(sections: Section[]): string {
  return sections
    .map((s) => (s.kind === "intro" ? s.body : `${s.title}\n${s.body}`))
    .join("\n\n");
}

function Body({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <div className="script-body">
      {lines.map((raw, i) => {
        const line = clean(raw);

        const label = line.match(LABEL_RE);
        if (label) {
          const name = label[1].toUpperCase();
          const kind = name.startsWith("PAUSE")
            ? "pause"
            : name.startsWith("LEARNER")
              ? "prompt"
              : name.startsWith("PRODUCER")
                ? "key"
                : name.startsWith("TEACHING")
                  ? "teaching"
                  : "note";
          return (
            <div key={i} className={`script-row row-${kind}`}>
              <span className={`tag tag-${kind}`}>{label[1]}</span>
              <span className="row-text">{label[2]}</span>
            </div>
          );
        }

        const choice = line.match(CHOICE_RE);
        if (choice) {
          return (
            <div key={i} className="script-choice">
              <span className="choice-letter">{choice[1]}</span>
              <span>{choice[2]}</span>
            </div>
          );
        }

        const speaker = line.match(SPEAKER_RE);
        if (speaker) {
          return (
            <div key={i} className="script-line">
              <span className="speaker">{speaker[1]}</span>
              <span className="speech">{speaker[2]}</span>
            </div>
          );
        }

        return (
          <p key={i} className="script-plain">
            {line}
          </p>
        );
      })}
    </div>
  );
}

function SectionCard({
  section,
  onSave,
}: {
  section: Section;
  onSave: (raw: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const raw =
    section.kind === "intro"
      ? section.body
      : `${section.title}\n${section.body}`;
  const num = section.title.match(SCENE_RE)?.[1];
  const heading = clean(section.title).replace(
    /^Scene\s+\d+\s*[:\-–—]?\s*/i,
    "",
  );

  return (
    <section className={`script-card script-${section.kind}`}>
      <header className="script-card-head">
        <div className="script-card-title">
          {section.kind === "scene" && (
            <span className="scene-badge">Scene {num}</span>
          )}
          <h3>
            {section.kind === "intro"
              ? "Overview"
              : section.kind === "scene"
                ? heading
                : clean(section.title)}
          </h3>
        </div>
        {!editing && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setDraft(raw);
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
      </header>

      {editing ? (
        <>
          <textarea
            className="script-edit"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.min(30, draft.split("\n").length + 2)}
            aria-label="Edit section"
          />
          <div className="script-edit-actions">
            <button
              className="btn btn-sm"
              onClick={() => {
                onSave(draft);
                setEditing(false);
              }}
            >
              Save
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <Body text={section.body} />
      )}
    </section>
  );
}

function tabLabel(s: Section) {
  if (s.kind === "intro") return "Overview";
  if (s.kind === "scene") return `Scene ${s.title.match(SCENE_RE)?.[1] ?? ""}`;
  return clean(s.title);
}

export default function ScriptView({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [active, setActive] = useState(0);

  const sections = parse(value);
  const hasScenes = sections.some((s) => s.kind === "scene");

  // Fallback if the AI output doesn't follow the "Scene N" format
  if (!hasScenes) {
    return (
      <textarea
        className="generated-prompt"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={20}
        aria-label="AI generated prompt (editable)"
      />
    );
  }

  const current = Math.min(active, sections.length - 1);

  function saveSection(index: number, raw: string) {
    const next = sections.map((s, i) => {
      if (i !== index) return s;
      if (s.kind === "intro") return { ...s, body: raw.trim() };
      const [first, ...rest] = raw.split("\n");
      return { ...s, title: first, body: rest.join("\n").trim() };
    });
    onChange(serialize(next));
  }

  return (
    <div className="script-view">
      <div className="script-tabs" role="tablist" aria-label="Script sections">
        {sections.map((s, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === current}
            className={`script-tab ${i === current ? "active" : ""}`}
            onClick={() => setActive(i)}
          >
            {tabLabel(s)}
          </button>
        ))}
      </div>

      <SectionCard
        key={current}
        section={sections[current]}
        onSave={(r) => saveSection(current, r)}
      />

      <div className="script-nav">
        <button
          className="btn btn-ghost btn-sm"
          disabled={current === 0}
          onClick={() => setActive(current - 1)}
        >
          ← Previous
        </button>
        <span className="meta">
          {current + 1} of {sections.length}
        </span>
        <button
          className="btn btn-ghost btn-sm"
          disabled={current === sections.length - 1}
          onClick={() => setActive(current + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
