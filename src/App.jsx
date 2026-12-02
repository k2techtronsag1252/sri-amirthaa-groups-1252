import React from "react";
import Dashboard from "./Dashboard.jsx";
import HomePage from "./HomePage.jsx";
import AuthPage from "./AuthPage.jsx";
import { supabase } from "./supabase.js";
import "./home.css";\n\nfunction OAuthCallback({onSuccess}) {\n  const [message,setMessage]=React.useState("Google sign-in complete. Opening your dashboard…");\n  React.useEffect(()=>{let live=true; (async()=>{try{const code=new URLSearchParams(window.location.search).get("code");if(code){const {error}=await supabase.auth.exchangeCodeForSession(window.location.href);if(error)throw error;}const {data,error}=await supabase.auth.getSession();if(error)throw error;if(data.session){if(live)onSuccess();}else{throw new Error("Google returned without an active session. Please try again.");}}catch(e){if(live)setMessage(e.message||"Google sign-in could not be completed.");}})();return()=>{live=false}},[onSuccess]);\n  return <div className="auth-loading">{message}</div>;\n}

export default function App() {
  const [path, setPath] = React.useState(window.location.pathname);
  const [authenticated, setAuthenticated] = React.useState(false);
  const [authReady, setAuthReady] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const signedIn = Boolean(data.session);
      setAuthenticated(signedIn);
      setAuthReady(true);
      const current = window.location.pathname;
      if ((current === "/dashboard" || current.startsWith("/dashboard/")) && !signedIn) {
        window.history.replaceState({}, "", "/auth");
        setPath("/auth");
      } else if (current.startsWith("/auth") && signedIn) {
        window.history.replaceState({}, "", "/dashboard");
        setPath("/dashboard");
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const signedIn = Boolean(session);
      setAuthenticated(signedIn);
      if (signedIn && window.location.pathname.startsWith("/auth")) {
        window.history.replaceState({}, "", "/dashboard");
        setPath("/dashboard");
      }
      if (!signedIn && window.location.pathname.startsWith("/dashboard")) {
        window.history.replaceState({}, "", "/auth");
        setPath("/auth");
      }
    });
    const sync = () => setPath(window.location.pathname);
    window.addEventListener("popstate", sync);
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const go = (next) => {
    const destination = next === "/dashboard" && !authenticated ? "/auth" : next;
    window.history.pushState({}, "", destination);
    setPath(destination);
    window.scrollTo(0, 0);
  };

  if (!authReady) return <div className="auth-loading">Sri Amirthaa Groups 1252</div>;
  if (path === "/auth" || path.startsWith("/auth/")) {
    return <AuthPage onBack={() => go("/")} />;
  }
  if (path === "/dashboard" || path.startsWith("/dashboard/")) {
    return authenticated ? <Dashboard onSignIn={() => go("/auth")} /> : <AuthPage onBack={() => go("/")} />;
  }
  return <HomePage onDashboard={() => go("/dashboard")} />;
}
