import React, { useState } from "react";
import { supabase } from "./supabase.js";

const AUTH_REDIRECT_URL = "https://dashboard-react-build-sri-amirthaa-groups-1252.k2-techtron-sag1252.workers.dev";
export default function AuthPage({ onBack }) {
  const [mode,setMode]=useState("signin"); const [method,setMethod]=useState("email");
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [phone,setPhone]=useState(""); const [otp,setOtp]=useState("");
  const [otpSent,setOtpSent]=useState(false); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
  const run=async(fn)=>{setBusy(true);setError("");setMessage("");try{const {error}=await fn();if(error)throw error;}catch(e){setError(e.message||"Authentication failed. Please try again.");}finally{setBusy(false);}};
  const emailSubmit=async(e)=>{e.preventDefault();setBusy(true);setError("");setMessage("");try{const result=mode==="signup"?await supabase.auth.signUp({email,password,options:{emailRedirectTo:AUTH_REDIRECT_URL+"/auth"}}):await supabase.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(mode==="signup"&&!result.data.session)setMessage("Account created. Check your email to confirm your address, then sign in.");}catch(e){setError(e.message||"Authentication failed. Please try again.");}finally{setBusy(false);}};
  const google=()=>run(()=>supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:AUTH_REDIRECT_URL+"/auth/callback"}}));
  const sendOtp=(e)=>{e.preventDefault();run(async()=>{const result=await supabase.auth.signInWithOtp({phone});if(!result.error)setOtpSent(true);return result;});};
  const verifyOtp=(e)=>{e.preventDefault();run(()=>supabase.auth.verifyOtp({phone,token:otp,type:"sms"}));};
  return <div className="auth-page"><section className="auth-card"><div className="auth-brand"><img src="/sri-amirthaa-sidebar-logo-hd.png" alt="Sri Amirthaa Groups 1252"/><h1>{mode==="signin"?"Welcome back":"Create your account"}</h1><p>Sign in to continue to My User Dashboard</p></div>
  <div className="auth-tabs"><button className={mode==="signin"?"active":""} onClick={()=>{setMode("signin");setMessage("");setError("");}}>Sign in</button><button className={mode==="signup"?"active":""} onClick={()=>{setMode("signup");setMessage("");setError("");}}>Sign up</button></div>
  <div className="auth-tabs"><button className={method==="email"?"active":""} onClick={()=>{setMethod("email");setError("");setMessage("");}}>Email</button><button disabled title="Phone sign-in is not enabled in Supabase yet">Phone OTP (Unavailable)</button></div>
  {method==="email"?<form className="auth-form" onSubmit={emailSubmit}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter password" autoComplete={mode==="signin"?"current-password":"new-password"} minLength={6} required/></label><button className="auth-submit" disabled={busy}>{busy?"Please wait…":mode==="signin"?"Sign in":"Create account"}</button></form>:<form className="auth-form" onSubmit={otpSent?verifyOtp:sendOtp}><label>Phone number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+91XXXXXXXXXX" autoComplete="tel" required/></label>{otpSent&&<label>One-time password<input inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="Enter OTP" required/></label>}<button className="auth-submit" disabled={busy}>{busy?"Please wait…":otpSent?"Verify OTP":"Send OTP"}</button></form>}
  {method==="email"&&<><div className="auth-divider">OR CONTINUE WITH</div><button className="auth-google" onClick={google} disabled={busy}>Continue with Google</button></>}
  {error&&<div className="auth-message auth-error" role="alert">{error}</div>}{message&&<div className="auth-message" role="status">{message}</div>}
  <button className="auth-back" onClick={onBack}>← Back to main page</button></section></div>;
}
