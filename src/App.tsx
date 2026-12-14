// import { useState } from "react";
// import GenerateModule from "./components/GenerateModule";
// import Library from "./components/Library";
// import Login from "./components/auth/Login";
// import { useLibrary } from "./hooks/useLibrary";
// import Landing from "./components/Landing";
// import "./dashboard.css";

// type View = "create" | "library";

// const ALL = "all";
// const APP_NAME = "General & Emergency Mental Health Training"; // TODO: replace with your product name

// const NAV: { id: View; label: string }[] = [
//   { id: "create", label: "Create prompt" },
//   { id: "library", label: "Library" },
// ];

// function App() {
//   const [isLoggedIn, setIsLoggedIn] = useState(false);
//   const [email, setEmail] = useState("");
//   const [view, setView] = useState<View>("create");
//   const [folderId, setFolderId] = useState<string>(ALL);
//   const [showLogin, setShowLogin] = useState(false);

//   const { lib, error, refresh } = useLibrary();

//   if (!isLoggedIn) {
//     if (!showLogin) {
//       return (
//         <Landing appName={APP_NAME} onLoginClick={() => setShowLogin(true)} />
//       );
//     }
//     return (
//       <Login
//         onBack={() => setShowLogin(false)}
//         onLogin={(e) => {
//           setEmail(e);
//           setIsLoggedIn(true);
//         }}
//       />
//     );
//   }

//   function logout() {
//     setIsLoggedIn(false);
//     setShowLogin(false); // back to the landing page
//     setEmail("");
//     setView("create");
//     setFolderId(ALL);
//   }

//   // If the selected folder disappears after a refresh, fall back to "All"
//   const activeFolder = lib.folders.find((f) => f.id === folderId);
//   const activeFolderId = activeFolder ? activeFolder.id : ALL;

//   function selectFolder(id: string) {
//     setFolderId(id);
//     setView("library");
//   }

//   const countFor = (id: string) =>
//     lib.videos.filter((v) => v.folder_id === id).length;

//   const displayName = email || "Guest";

//   return (
//     <div className="app-shell">
//       <header className="topbar">
//         <span className="topbar-brand">{APP_NAME}</span>

//         <div className="topbar-user">
//           <span className="avatar" aria-hidden="true">
//             {displayName.charAt(0).toUpperCase()}
//           </span>
//           <span className="topbar-email">{displayName}</span>
//           <button className="btn btn-ghost btn-sm" onClick={logout}>
//             Log out
//           </button>
//         </div>
//       </header>

//       <div className="shell">
//         <aside className="sidebar">
//           <nav aria-label="Main">
//             <ul className="nav-list">
//               {NAV.map((item) => (
//                 <li key={item.id}>
//                   <button
//                     className="nav-item"
//                     aria-current={view === item.id ? "page" : undefined}
//                     onClick={() => setView(item.id)}
//                   >
//                     {item.label}
//                   </button>

//                   {item.id === "library" && (
//                     <ul className="nav-sublist" aria-label="Folders">
//                       <li>
//                         <button
//                           className="nav-subitem"
//                           aria-current={
//                             view === "library" && activeFolderId === ALL
//                               ? "page"
//                               : undefined
//                           }
//                           onClick={() => selectFolder(ALL)}
//                         >
//                           <span>All</span>
//                           <span className="nav-count">{lib.videos.length}</span>
//                         </button>
//                       </li>
//                       {lib.folders.map((f) => (
//                         <li key={f.id}>
//                           <button
//                             className="nav-subitem"
//                             aria-current={
//                               view === "library" && activeFolderId === f.id
//                                 ? "page"
//                                 : undefined
//                             }
//                             onClick={() => selectFolder(f.id)}
//                           >
//                             <span
//                               className="folder-dot"
//                               style={{ background: f.color }}
//                               aria-hidden="true"
//                             />
//                             <span className="nav-subitem-label" dir="auto">
//                               {f.name}
//                             </span>
//                             <span className="nav-count">{countFor(f.id)}</span>
//                           </button>
//                         </li>
//                       ))}
//                     </ul>
//                   )}
//                 </li>
//               ))}
//             </ul>
//           </nav>
//         </aside>

//         <main className="content">
//           <section hidden={view !== "create"}>
//             <header className="app-header">
//               <h1 className="app-title">Create a training video</h1>
//               <p className="app-subtitle">
//                 Describe a difficult situation your team needs to prepare for.
//                 We'll build an interactive video they can practise with.
//               </p>
//             </header>
//             <GenerateModule />
//           </section>

//           <section hidden={view !== "library"}>
//             <Library
//               lib={lib}
//               error={error}
//               onRefresh={refresh}
//               folder={activeFolder ?? null}
//             />
//           </section>
//         </main>
//       </div>
//     </div>
//   );
// }

// export default App;

import { useState } from "react";
import type { ReactNode } from "react";
import GenerateModule from "./components/GenerateModule";
import Library from "./components/Library";
import Explore from "./components/Explore";
import Users from "./components/Users";
import Login from "./components/auth/Login";
import type { Role } from "./components/auth/Login";
import { useLibrary } from "./hooks/useLibrary";
import Landing from "./components/Landing";
import "./dashboard.css";

type Section = "explore" | "mine" | "users";
type View = "create" | "library";

const ALL = "all";
const APP_NAME = "General & Emergency Mental Health Training"; // TODO: replace with your product name

// Fixed tabs under the top bar. adminOnly items are hidden for regular users.
const SECTIONS: { id: Section; label: string; adminOnly?: boolean }[] = [
  { id: "explore", label: "Explore courses" },
  { id: "mine", label: "My courses" },
  { id: "users", label: "Users", adminOnly: true },
];

// Sidebar inside "My courses". adminOnly items are hidden for regular users.
const NAV: { id: View; label: string; adminOnly?: boolean }[] = [
  { id: "create", label: "Create prompt", adminOnly: true },
  { id: "library", label: "Library" },
];

/* ---------- Small top-bar icons ---------- */

const svgProps = {
  viewBox: "0 0 24 24",
  width: 20,
  height: 20,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const HeartIcon = () => (
  <svg {...svgProps}>
    <path d="M19.5 12.6 12 20l-7.5-7.4A4.9 4.9 0 0 1 12 6.1a4.9 4.9 0 0 1 7.5 6.5Z" />
  </svg>
);
const CartIcon = () => (
  <svg {...svgProps}>
    <circle cx="9" cy="20" r="1.3" />
    <circle cx="18" cy="20" r="1.3" />
    <path d="M2.5 3.5h2.6l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1l1.7-6.8H6" />
  </svg>
);
const BellIcon = () => (
  <svg {...svgProps}>
    <path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9Z" />
    <path d="M10.3 20.5a1.9 1.9 0 0 0 3.4 0" />
  </svg>
);

function IconButton({
  label,
  count = 0,
  onClick,
  children,
}: {
  label: string;
  count?: number;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={onClick}
      aria-label={count ? `${label} (${count})` : label}
      title={label}
    >
      {children}
      {count > 0 && (
        <span className="icon-badge" aria-hidden="true">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [section, setSection] = useState<Section>("explore");
  const [view, setView] = useState<View>("library");
  const [folderId, setFolderId] = useState<string>(ALL);
  const [showLogin, setShowLogin] = useState(false);
  // TEMPORARY: picked on the login screen. Replace with the real role from your auth.
  const [role, setRole] = useState<Role>("user");
  const isAdmin = role === "admin";

  // TODO: fill these from the server once liked / cart / notifications exist
  const likedCount = 0;
  const cartCount = 0;
  const notificationCount = 0;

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
        onLogin={(e, r) => {
          setEmail(e);
          setRole(r);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  function logout() {
    setIsLoggedIn(false);
    setShowLogin(false); // back to the landing page
    setEmail("");
    setRole("user");
    setSection("explore");
    setView("library");
    setFolderId(ALL);
  }

  const sections = SECTIONS.filter((s) => !s.adminOnly || isAdmin);
  const navItems = NAV.filter((item) => !item.adminOnly || isAdmin);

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
      {/* Top bar + course tabs stay fixed at the top together */}
      <div className="app-top">
        <header className="topbar">
          <span className="topbar-brand">{APP_NAME}</span>

          <div className="topbar-user">
            <div className="topbar-icons">
              <IconButton
                label="Liked"
                count={likedCount}
                onClick={() => {
                  // TODO: open liked courses
                }}
              >
                <HeartIcon />
              </IconButton>
              <IconButton
                label="Cart"
                count={cartCount}
                onClick={() => {
                  // TODO: open cart
                }}
              >
                <CartIcon />
              </IconButton>
              <IconButton
                label="Notifications"
                count={notificationCount}
                onClick={() => {
                  // TODO: open notifications
                }}
              >
                <BellIcon />
              </IconButton>
            </div>

            <span className="avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="topbar-email">{displayName}</span>
            <span
              className="role-pill"
              title="Temporary: chosen at login for testing"
            >
              {isAdmin ? "Admin" : "Learner"}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        <nav className="course-tabs" aria-label="Courses">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              className="course-tab"
              aria-current={section === s.id ? "page" : undefined}
              onClick={() => setSection(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>
      </div>

      {/* ---------- Explore courses: all videos + search, no sidebar ---------- */}
      <main className="content explore-page" hidden={section !== "explore"}>
        <Explore lib={lib} error={error} onRefresh={refresh} />
      </main>

      {/* ---------- Users (admin only) ---------- */}
      {isAdmin && (
        <main className="content users-page" hidden={section !== "users"}>
          <Users />
        </main>
      )}

      {/* ---------- My courses: the existing sidebar + library ----------
          Kept mounted (just hidden) so a script being written in
          "Create prompt" isn't lost when switching tabs. */}
      <div className="shell" hidden={section !== "mine"}>
        <aside className="sidebar">
          <nav aria-label="My courses">
            <ul className="nav-list">
              {navItems.map((item) => (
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
          {isAdmin && (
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
          )}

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
