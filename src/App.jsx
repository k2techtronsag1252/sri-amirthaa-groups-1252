import React from "react";
import Dashboard from "./Dashboard.jsx";
import HomePage from "./HomePage.jsx";
import AuthPage from "./AuthPage.jsx";
import { supabase } from "./supabase.js";
import "./home.css";


function ResetPasswordPage({onSuccess}) {
  const [password,setPassword]=React.useState("");
  const [confirm,setConfirm]=React.useState("");
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState("");
  const [message,setMessage]=React.useState("");
  const submit=async(e)=>{e.preventDefault();setError("");setMessage("");
    if(password.length<8||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[0-9]/.test(password)||!/[^A-Za-z0-9]/.test(password)){setError("Use at least 8 characters with uppercase, lowercase, number and special character.");return;}
    if(password!==confirm){setError("Passwords do not match.");return;}
    setBusy(true);
    try { const result=await supabase.auth.updateUser({password:password,data:{password_set:true}}); if(result.error) throw result.error; setMessage("Password updated. You can return to your dashboard."); }
    catch(err){setError(err.message||"Password reset failed. Open the latest reset link and try again.");}
    finally {setBusy(false);}
  };
  return <div className="auth-page"><section className="auth-card"><div className="auth-brand"><h1>Set a new password</h1><p>Create a new password for your Sri Amirthaa account.</p></div><form className="auth-form" onSubmit={submit}><label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" minLength={8} required/></label><label>Confirm new password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" minLength={8} required/></label><p className="security-hint">At least 8 characters, including uppercase, lowercase, a number and a special character.</p><button className="auth-submit" disabled={busy}>{busy?"Updating…":"Update Password"}</button></form>{error&&<div className="auth-message auth-error" role="alert">{error}</div>}{message&&<div className="auth-message" role="status">{message}</div>}<button className="auth-back" onClick={onSuccess}>Return to dashboard</button></section></div>;
}

function OAuthCallback({onSuccess}) {
  const [message,setMessage]=React.useState("Completing Google sign-in…");
  React.useEffect(()=>{
    let live=true;
    (async()=>{
      try {
        const url=new URL(window.location.href);
        const hashParams=new URLSearchParams(url.hash.replace(/^#/,""));
        const providerError=url.searchParams.get("error_description")||url.searchParams.get("error")||hashParams.get("error_description")||hashParams.get("error");
        if(providerError) throw new Error(providerError);

        let session=null;
        const code=url.searchParams.get("code");
        if(code) {
          const {data,error}=await supabase.auth.exchangeCodeForSession(code);
          if(error) throw error;
          session=data?.session||null;
        } else {
          const access_token=hashParams.get("access_token");
          const refresh_token=hashParams.get("refresh_token");
          if(access_token&&refresh_token) {
            const {data,error}=await supabase.auth.setSession({access_token,refresh_token});
            if(error) throw error;
            session=data?.session||null;
          }
        }

        if(!session) {
          const {data,error}=await supabase.auth.getSession();
          if(error) throw error;
          session=data?.session||null;
        }
        if(!session) {
          const hasCode=Boolean(code);
          const hasHashTokens=Boolean(hashParams.get("access_token")&&hashParams.get("refresh_token"));
          throw new Error(hasCode||hasHashTokens
            ? "Google returned successfully, but the session could not be restored. Please retry once."
            : "Google returned without an authorization code or session. The callback URL did not contain login credentials.");
        }
        window.history.replaceState({}, "", "/auth/callback");
        if(live) onSuccess();
      } catch(e) {
        if(live) setMessage(e.message||"Google sign-in could not be completed. Please return to login and try again.");
      }
    })();
    return ()=>{live=false;};
  },[onSuccess]);
  return <div className="auth-loading" role="status">{message}</div>;
}

export default function App() {
  const [path, setPath] = React.useState(window.location.pathname);
  const [authenticated, setAuthenticated] = React.useState(false);
  const [authReady, setAuthReady] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error("Session restore failed:", error);
      const signedIn = Boolean(data?.session);
      setAuthenticated(signedIn);
      setAuthReady(true);
      const current = window.location.pathname;
      if ((current === "/dashboard" || current.startsWith("/dashboard/")) && !signedIn) {
        window.history.replaceState({}, "", "/auth");
        setPath("/auth");
      } else if (current.startsWith("/auth") && !current.startsWith("/auth/reset-password") && !current.startsWith("/auth/callback") && signedIn) {
        window.history.replaceState({}, "", "/dashboard");
        setPath("/dashboard");
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const signedIn = Boolean(session);
      setAuthenticated(signedIn);
      if (signedIn && window.location.pathname.startsWith("/auth") && !window.location.pathname.startsWith("/auth/reset-password") && !window.location.pathname.startsWith("/auth/callback")) {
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
  const finishOAuth = React.useCallback(() => {
    setAuthenticated(true);
    window.history.replaceState({}, "", "/dashboard");
    setPath("/dashboard");
    window.scrollTo(0, 0);
  }, []);

  if (!authReady) return <div className="auth-loading">Sri Amirthaa Groups 1252</div>;
  if (path === "/auth/callback") return <OAuthCallback onSuccess={finishOAuth} />;
  if (path === "/auth/reset-password") return <ResetPasswordPage onSuccess={() => go("/dashboard")} />;
  if (path === "/auth" || path.startsWith("/auth/")) {
    return <AuthPage onBack={() => go("/")} />;
  }
  if (path === "/dashboard" || path.startsWith("/dashboard/")) {
    return authenticated ? <Dashboard onSignIn={() => go("/auth")} /> : <AuthPage onBack={() => go("/")} />;
  }
  return <HomePage onDashboard={() => go("/dashboard")} />;
}
