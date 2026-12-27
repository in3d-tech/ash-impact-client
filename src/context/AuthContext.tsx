import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { authApi, setSessionExpiredHandler } from "../api/auth";
import type { User } from "../api/auth";
import { initShop, resetShop } from "../hooks/useShop";

type AuthValue = {
  user: User | null; // null = logged out
  isAdmin: boolean; // only decides what to show; the server does the real check
  checkingSession: boolean; // true until we know whether a saved login still works
  signIn: (user: User) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const signIn = useCallback((u: User) => {
    initShop(u); // likes / cart / purchased come with the user
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    authApi.logout(); // forgets the saved token
    resetShop();
    setUser(null);
  }, []);

  // Stay logged in across page reloads
  useEffect(() => {
    setSessionExpiredHandler(signOut);
    authApi
      .me()
      .then((u) => {
        if (u) signIn(u);
      })
      .catch(() => {}) // server unreachable: show the landing page
      .finally(() => setCheckingSession(false));
  }, [signIn, signOut]);

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      checkingSession,
      signIn,
      signOut,
    }),
    [user, checkingSession, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** For components that only render while logged in: never null. */
export function useUser() {
  const { user } = useAuth();
  if (!user) throw new Error("useUser needs a logged-in user");
  return user;
}
