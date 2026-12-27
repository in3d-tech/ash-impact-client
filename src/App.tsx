import { useState } from "react";
import Dashboard from "./components/Dashboard";
import Login from "./components/auth/Login";
import Landing from "./components/Landing";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LibraryProvider } from "./context/LibraryContext";
import { PricesProvider } from "./context/PricesContext";
import "./dashboard.css";

const APP_NAME = "General & Emergency Mental Health Training"; // TODO: replace with your product name

function LoggedOut() {
  const { signIn } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  if (!showLogin) {
    return (
      <Landing appName={APP_NAME} onLoginClick={() => setShowLogin(true)} />
    );
  }
  return <Login onBack={() => setShowLogin(false)} onLogin={signIn} />;
}

function Screens() {
  const { user, checkingSession } = useAuth();

  if (checkingSession) return null; // brief; avoids flashing the landing page
  if (!user) return <LoggedOut />;

  // Logging out unmounts all of this, which resets tabs, folders and the library
  return (
    <LibraryProvider>
      <PricesProvider>
        <Dashboard appName={APP_NAME} />
      </PricesProvider>
    </LibraryProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Screens />
    </AuthProvider>
  );
}
