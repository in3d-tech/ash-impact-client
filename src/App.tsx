import { useState } from "react";
import GenerateModule from "./components/GenerateModule";
import Library from "./components/Library";
import Login from "./components/auth/Login";
import { useLibrary } from "./hooks/useLibrary";
import Landing from "./components/Landing";
import "./dashboard.css";

type View = "create" | "library";

const ALL = "all";
const APP_NAME = "General & Emergency Mental Health Training"; // TODO: replace with your product name

const NAV: { id: View; label: string }[] = [
  { id: "create", label: "Create prompt" },
  { id: "library", label: "Library" },
];

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [view, setView] = useState<View>("create");
  const [folderId, setFolderId] = useState<string>(ALL);
  const [showLogin, setShowLogin] = useState(false);

  const { lib, error, refresh } = useLibrary();

  if (!isLoggedIn) {
    if (!showLogin) {
      return (
        <Landing appName={APP_NAME} onLoginClick={() => setShowLogin(true)} />
      );
    }
    return (
      <Login
        onBack={() => setShowLogin(false)}
        onLogin={(e) => {
          setEmail(e);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  function logout() {
    setIsLoggedIn(false);
    setShowLogin(false); // back to the landing page
    setEmail("");
    setView("create");
    setFolderId(ALL);
  }

  // If the selected folder disappears after a refresh, fall back to "All"
  const activeFolder = lib.folders.find((f) => f.id === folderId);
  const activeFolderId = activeFolder ? activeFolder.id : ALL;

  function selectFolder(id: string) {
    setFolderId(id);
    setView("library");
  }

  const countFor = (id: string) =>
    lib.videos.filter((v) => v.folder_id === id).length;

  const displayName = email || "Guest";

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="topbar-brand">{APP_NAME}</span>

        <div className="topbar-user">
          <span className="avatar" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </span>
          <span className="topbar-email">{displayName}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <div className="shell">
        <aside className="sidebar">
          <nav aria-label="Main">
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

                  {item.id === "library" && (
                    <ul className="nav-sublist" aria-label="Folders">
                      <li>
                        <button
                          className="nav-subitem"
                          aria-current={
                            view === "library" && activeFolderId === ALL
                              ? "page"
                              : undefined
                          }
                          onClick={() => selectFolder(ALL)}
                        >
                          <span>All</span>
                          <span className="nav-count">{lib.videos.length}</span>
                        </button>
                      </li>
                      {lib.folders.map((f) => (
                        <li key={f.id}>
                          <button
                            className="nav-subitem"
                            aria-current={
                              view === "library" && activeFolderId === f.id
                                ? "page"
                                : undefined
                            }
                            onClick={() => selectFolder(f.id)}
                          >
                            <span
                              className="folder-dot"
                              style={{ background: f.color }}
                              aria-hidden="true"
                            />
                            <span className="nav-subitem-label" dir="auto">
                              {f.name}
                            </span>
                            <span className="nav-count">{countFor(f.id)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="content">
          <section hidden={view !== "create"}>
            <header className="app-header">
              <h1 className="app-title">Create a training video</h1>
              <p className="app-subtitle">
                Describe a difficult situation your team needs to prepare for.
                We'll build an interactive video they can practise with.
              </p>
            </header>
            <GenerateModule />
          </section>

          <section hidden={view !== "library"}>
            <Library
              lib={lib}
              error={error}
              onRefresh={refresh}
              folder={activeFolder ?? null}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
