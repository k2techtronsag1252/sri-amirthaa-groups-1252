import React from "react";
import Dashboard from "./Dashboard.jsx";
import HomePage from "./HomePage.jsx";
import "./home.css";

function hasActiveSupabaseSession() {
  try {
    const stores = [window.localStorage, window.sessionStorage];
    for (const store of stores) {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (!key || !/^sb-.+-auth-token$/.test(key)) continue;
        const raw = store.getItem(key);
        if (!raw) continue;
        const session = JSON.parse(raw);
        const accessToken = session?.access_token || session?.currentSession?.access_token;
        const expiresAt = session?.expires_at || session?.currentSession?.expires_at;
        if (accessToken && (!expiresAt || Number(expiresAt) * 1000 > Date.now())) return true;
      }
    }
  } catch (error) {
    console.warn("Unable to verify customer session", error);
  }
  return false;
}

export default function App() {
  const [path, setPath] = React.useState(window.location.pathname);
  const [authenticated, setAuthenticated] = React.useState(hasActiveSupabaseSession);

  React.useEffect(() => {
    const sync = () => {
      const signedIn = hasActiveSupabaseSession();
      setAuthenticated(signedIn);
      const currentPath = window.location.pathname;
      if ((currentPath === "/dashboard" || currentPath.startsWith("/dashboard/")) && !signedIn) {
        window.history.replaceState({}, "", "/");
        setPath("/");
      } else {
        setPath(currentPath);
      }
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    sync();
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const go = (next) => {
    if (next === "/dashboard" && !hasActiveSupabaseSession()) {
      window.history.replaceState({}, "", "/");
      setPath("/");
      return;
    }
    window.history.pushState({}, "", next);
    setPath(next);
    window.scrollTo(0, 0);
  };

  const dashboardRoute = path === "/dashboard" || path.startsWith("/dashboard/");
  return dashboardRoute && authenticated
    ? <Dashboard />
    : <HomePage onDashboard={() => go("/dashboard")} />;
}
