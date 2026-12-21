import { useState } from "react";
import GenerateModule from "./GenerateModule";
import PendingCourses from "./PendingCourses";
import EditModules from "./EditModules";
import "./create-courses.css";

type View = "generate" | "edit" | "pending";

const NAV: { id: View; label: string }[] = [
  { id: "generate", label: "Generate prompt" },
  { id: "edit", label: "Edit modules" },
  { id: "pending", label: "Pending courses" },
];

/**
 * Admin-only "Create courses" top tab.
 * Renders the sidebar + content; App.tsx wraps it in the same <div className="shell">
 * as "My courses", so both pages share one layout.
 */
export default function CreateCourses({
  videos = [],
  onRefresh,
  refreshing = false,
}: {
  videos?: any[];
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const [view, setView] = useState<View>("generate");

  return (
    <>
      <aside className="sidebar">
        <nav aria-label="Create courses">
          <ul className="nav-list">
            {NAV.map((item) => (
              <li key={item.id}>
                <button
                  className="nav-item"
                  aria-current={view === item.id ? "page" : undefined}
                  onClick={() => setView(item.id)}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="content">
        {/* Kept mounted (just hidden) so a script that's still being written
            isn't lost when you look at the other tabs */}
        <section hidden={view !== "generate"}>
          <header className="app-header">
            <h1 className="app-title">Create a training video</h1>
            <p className="app-subtitle">
              Describe a difficult situation your team needs to prepare for.
              We'll build an interactive video they can practise with.
            </p>
          </header>
          <GenerateModule
            videos={videos}
            onViewPending={() => setView("pending")}
          />
        </section>

        {/* Also kept mounted, so an edit being typed survives a tab switch */}
        <section hidden={view !== "edit"}>
          <EditModules
            videos={videos}
            onRefresh={onRefresh}
            refreshing={refreshing}
            onViewPending={() => setView("pending")}
          />
        </section>

        {view === "pending" && (
          <section>
            <PendingCourses />
          </section>
        )}
      </main>
    </>
  );
}
