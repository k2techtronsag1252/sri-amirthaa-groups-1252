import React, { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase.js";
import { LayoutDashboard, UserRound, MapPin, Package, Wallet, CreditCard, Heart, ShoppingCart, TicketPercent, Gift, Sprout, Bell, Headset, Settings, Info, ChevronRight, LogOut, Menu, X, Plus, Trash2, ArrowLeft, ShieldCheck, PanelLeft, LockKeyhole, KeyRound, Mail } from "lucide-react";
import AdminDashboard from "./AdminDashboard.jsx";

const sections = [
  ["My Profile", UserRound], ["My Addresses", MapPin], ["My Orders", Package],
  ["My Wallet – 1252", Wallet], ["My Payments", CreditCard], ["Wishlist & Saved Items", Heart],
  ["My Cart", ShoppingCart], ["Offers & Coupons", TicketPercent], ["Refer & Earn", Gift],
  ["Grow & Earn with Us", Sprout], ["Notifications", Bell], ["Help & Support", Headset],
  ["Settings", Settings], ["About & Legal", Info]
];
const storageKey = "1252-dash-react-";
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(storageKey + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(storageKey + key, JSON.stringify(value));
function App({ onSignIn = () => window.location.assign('/auth') }) {
  const [active, setActive] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const sidebarTouchStart = useRef(null);
  const handleSidebarTouchStart = e => { sidebarTouchStart.current = e.touches[0].clientX; };
  const handleSidebarTouchEnd = e => { if (sidebarTouchStart.current === null) return; const delta = e.changedTouches[0].clientX - sidebarTouchStart.current; if (delta > 35) setExpanded(true); else if (delta < -35) setExpanded(false); sidebarTouchStart.current = null; };
  const signOut = async () => { await supabase.auth.signOut(); window.location.assign("/"); };
  const [profile, setProfile] = useState(() => read("profile", { name:"", age:"", gender:"", email:"", phone:"", address:"", referral:"", avatar:"", emailVerified:false }));
  const [accountRole, setAccountRole] = useState("customer");
  const [phoneStatus, setPhoneStatus] = useState("pending");
  const [savedPhone, setSavedPhone] = useState("");
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneFeedback, setPhoneFeedback] = useState("");
  const [phoneError, setPhoneError] = useState("");
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (!active || error || !data?.user) return;
      const user = data.user;
      const metadata = user.user_metadata || {};
      const { data: savedProfile, error: profileLoadError } = await supabase.from("profiles").select("phone,phone_verification_status").eq("id", user.id).maybeSingle();
      if (!profileLoadError && savedProfile) {
        setProfile(current => ({ ...current, phone: savedProfile.phone || "" }));
        setSavedPhone(savedProfile.phone || "");
        setPhoneStatus(savedProfile.phone_verification_status || "pending");
      }
      const isBootstrapAdmin = user.id === "2034ef5d-b7d5-4c75-a3f0-cabd2f205006" && user.email?.toLowerCase() === "eprojects1252@gmail.com";
      if (["super_admin","staff"].includes(user.app_metadata?.role)) {
        setAccountRole(user.app_metadata.role);
      } else if (isBootstrapAdmin) {
        const { data: activation, error: activationError } = await supabase.functions.invoke("bootstrap-super-admin", { method: "POST" });
        if (!activationError && activation?.success && activation?.role === "super_admin") {
          setAccountRole("super_admin");
        } else {
          console.error("Initial Super Admin activation did not complete:", activationError || activation);
          setAccountRole("customer");
        }
      } else {
        setAccountRole("customer");
      }
      setProfile(current => ({
        ...current,
        name: metadata.full_name || metadata.name || current.name || user.email?.split("@")[0] || "",
        email: user.email || current.email,
        avatar: metadata.avatar_url || metadata.picture || current.avatar || "",
        emailVerified: Boolean(user.email_confirmed_at)
      }));
    });
    return () => { active = false; };
  }, []);
  const [items, setItems] = useState(() => read("items", {}));
  const [notice, setNotice] = useState("");
  const [passwordSet, setPasswordSet] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const saveProfile = (e) => { e.preventDefault(); const localProfile = { ...profile, phone: "" }; write("profile", localProfile); setNotice("Profile details saved on this device. Phone number must be submitted separately for admin verification."); };
  const submitPhoneVerification = async () => {
    setPhoneFeedback(""); setPhoneError("");
    const digits = String(profile.phone || "").replace(/\\D/g, "");
    if (digits.length < 10 || digits.length > 15) { setPhoneError("Enter a valid phone number (10 to 15 digits)."); return; }
    if (phoneStatus === "pending" && profile.phone === savedPhone && savedPhone) {
      setPhoneFeedback("Your request is already pending with Admin."); return;
    }
    setPhoneBusy(true);
    try {
      const { data, error } = await supabase.rpc("submit_phone_verification_request", { p_phone: profile.phone });
      if (error) throw error;
      const updated = Array.isArray(data) ? data[0] : data;
      setPhoneStatus(updated?.phone_verification_status || "pending");
      setSavedPhone(profile.phone);
      setPhoneFeedback("Request sent to Admin. Awaiting verification.");
    } catch (err) {
      setPhoneError(err.message || "Request failed. Please retry.");
    } finally { setPhoneBusy(false); }
  };
  const savePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage(""); setPasswordError("");
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[^A-Za-z0-9]/.test(newPassword)) {
      setPasswordError("Use at least 8 characters with uppercase, lowercase, number and special character."); return;
    }
    if (newPassword !== confirmPassword) { setPasswordError("New password and confirmation do not match."); return; }
    setPasswordBusy(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error("Please sign in again.");
      if (passwordSet) {
        if (!currentPassword) throw new Error("Enter your current password.");
        if (!user.email) throw new Error("Current-password verification is unavailable for this account. Use Forgot Password recovery.");
        const { error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
        if (verifyError) throw new Error("Current password is incorrect.");
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword, data: { password_set: true } });
      if (error) throw error;
      setPasswordSet(true); setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPasswordMessage(passwordSet ? "Password updated successfully." : "Password created successfully.");
    } catch (err) { setPasswordError(err.message || "Could not update password. Please try again."); }
    finally { setPasswordBusy(false); }
  };
  const sendPasswordReset = async () => {
    setPasswordMessage(""); setPasswordError("");
    if (!profile.email) { setPasswordError("A verified email address is required for password recovery."); return; }
    setPasswordBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(profile.email, { redirectTo: window.location.origin + "/auth/reset-password" });
      if (error) throw error;
      setPasswordMessage("Password reset link sent. Check your email inbox and spam folder.");
    } catch (err) { setPasswordError(err.message || "Could not send password reset email."); }
    finally { setPasswordBusy(false); }
  };
  const addItem = (key, value) => { if (!value.trim()) return; const next={...items,[key]:[...(items[key]||[]),value.trim()]}; setItems(next); write("items",next); setNotice("Saved."); };
  const removeItem = (key, index) => { const next={...items,[key]:(items[key]||[]).filter((_,i)=>i!==index)}; setItems(next); write("items",next); };
  const open = (name) => { setActive(name); setMobileOpen(false); setNotice(""); };
  const field = (label, key, type="text") => <label className="field" key={key}><span>{label}</span><input type={type} value={profile[key]||""} onChange={e=>setProfile(p=>({...p,[key]:e.target.value}))}/></label>;
  const card = (title, children) => <section className="panel-card"><h3>{title}</h3>{children}</section>;
  const listEditor = (key, label) => <ListEditor items={items[key]||[]} onAdd={v=>addItem(key,v)} onRemove={i=>removeItem(key,i)} label={label}/>;
  const row = (name, description="") => <button className="action-row" key={name} onClick={()=>open(name)}><span><b>{name}</b>{description&&<small>{description}</small>}</span><ChevronRight size={18}/></button>;
  const content = () => {
    if(active==="Overview") return <>{card("Welcome to My User Dashboard",<><p className="muted">Manage your account, orders, payments and preferences from one place.</p><div className="overview-grid">{sections.filter(([n])=>n!=="Logout").map(([n,Icon])=><button className="overview-tile" key={n} onClick={()=>open(n)}><span className="tile-icon"><Icon size={19}/></span><b>{n}</b><ChevronRight size={16}/></button>)}</div></>)}</>;
    if(active==="My Profile") return card("Personal details",<><div className="profile-identity">{profile.avatar?<img src={profile.avatar} alt="Google profile" className="profile-avatar"/>:<div className="profile-avatar profile-avatar-fallback">{(profile.name||profile.email||"U").slice(0,1).toUpperCase()}</div>}<div><strong>{profile.name || "Name not available"}</strong><div>{profile.email || "Email not available"}</div><span className={profile.emailVerified?"profile-verified":"profile-unverified"}>{profile.emailVerified?"✓ Google email verified":"Email verification pending"}</span></div></div><form onSubmit={saveProfile}><div className="form-grid">{field("Name","name")}{field("Age","age","number")}{field("Gender","gender")}{field("Email","email","email")}<label className="field"><span>Phone number</span><input type="tel" value={profile.phone||""} onChange={e=>{setProfile(p=>({...p,phone:e.target.value}));setPhoneFeedback("");setPhoneError("");}} placeholder="Enter mobile number" autoComplete="tel"/></label>{field("Address","address")}{field("Refer & Earn code","referral")}</div><div className="phone-verification-box"><div className="phone-verification-status"><span>Phone verification</span><strong className={"phone-request-status "+phoneStatus}>{phoneStatus==="pending"?"Pending":phoneStatus==="manual_verified"?"Manually verified":phoneStatus==="otp_verified"?"OTP verified":"Rejected"}</strong></div><button type="button" className="primary-btn phone-request-btn" onClick={submitPhoneVerification} disabled={phoneBusy||phoneStatus==="manual_verified"||phoneStatus==="otp_verified"||(phoneStatus==="pending"&&Boolean(savedPhone)&&profile.phone===savedPhone)}>{phoneBusy?"Sending request…":phoneStatus==="manual_verified"||phoneStatus==="otp_verified"?"Phone verified":phoneStatus==="pending"&&savedPhone&&profile.phone===savedPhone?"Request pending with Admin":phoneStatus==="rejected"?"Resend verification request":"Send verification request"}</button>{phoneFeedback&&<p className="phone-request-feedback" role="status">{phoneFeedback}</p>}{phoneError&&<p className="security-error" role="alert">{phoneError}</p>}<small>Phone number is submitted to Admin for review. It is not marked verified until Admin approves it.</small></div><button className="primary-btn">Save other profile details</button></form></>);
    if(active==="My Addresses") return card("Saved addresses",listEditor("addresses","Add a new address"));
    if(active==="My Orders") return card("Orders",<>{listEditor("orders","Add order reference")}<p className="muted">Order tracking will appear here when the order service is connected.</p></>);
    if(active==="My Wallet – 1252") return <>{card("1252 Wallet",<div className="balance"><span>Available balance</span><strong>₹0.00</strong><small>Wallet balance sync will activate with the wallet backend.</small></div>)}{card("Wallet services",<>{row("Gift Card","Buy a gift card or prepare a gift")}{row("1252's Pay Later","Eligibility, limits and dues")}</>)}</>;
    if(active==="Gift Card") return card("Gift Card",<><p className="muted">Gift card preview. Payments and delivery are not enabled yet.</p>{row("Buy Gift Card")}{row("Gift Gift Card")}</>);
    if(active==="Buy Gift Card"||active==="Gift Gift Card") return card(active,<p className="muted">This feature will be connected to the secure payment and gift-card service.</p>);
    if(active==="1252's Pay Later") return card(active,<><p className="muted">Pay Later eligibility, limits and dues will appear here after activation.</p><div className="status-line">Account status <b>Not activated</b></div></>);
    if(active==="My Payments") return card("Payment methods & history",<>{["Credit card payments","Bank details","UPI details","Payments History","Refunds","Cancellations","Repayments"].map(n=>row(n))}</>);
    if(["Credit card payments","Bank details","UPI details"].includes(active)) return card(active,<><p className="muted">Payment details are not collected in this preview. Never enter a full card number or CVV here.</p><div className="status-line">Secure payment integration <b>Pending</b></div></>);
    if(active==="Repayments") return card("Repayment records",<RepaymentsPanel/>);
    if(["Payments History","Refunds","Cancellations"].includes(active)) return card(active,<><ListEditor items={items[active]||[]} onAdd={v=>addItem(active,v)} onRemove={i=>removeItem(active,i)} label="Add reference or request"/><p className="muted">Preview entries only; no transaction is confirmed.</p></>);
    if(active==="Wishlist & Saved Items") return card("Saved products",listEditor("wishlist","Add a product"));
    if(active==="My Cart") return card("Shopping cart",listEditor("cart","Add a product"));
    if(active==="Offers & Coupons") return card("Offers and coupon codes",listEditor("coupons","Add a coupon code"));
    if(active==="Refer & Earn") return card("Referral programme",<><p className="muted">Your referral code and rewards will appear here when the referral service is connected.</p>{field("Referral code","referral")}</>);
    if(active==="Grow & Earn with Us") return card("Grow with 1252",<>{["Affiliate Program","Sell on 1252’s Grow with us","To Claim Francis"].map(n=>row(n))}</>);
    if(["Affiliate Program","Sell on 1252’s Grow with us","To Claim Francis"].includes(active)) return card(active,<p className="muted">Information and account actions for this programme will appear here when the service is connected.</p>);
    if(active==="Notifications") return card("Notifications",<div className="empty-state"><Bell size={24}/><b>You’re all caught up</b><span>New account updates will appear here.</span></div>);
    if(active==="Help & Support") return card("Help & Support",<>{row("FAQ")}{row("Contact Support")}</>);
    if(active==="FAQ"||active==="Contact Support") return card(active,<p className="muted">Support content and contact channels will be published here.</p>);
    if(active==="Settings") return card("Settings & account controls",<>{row("Security","Set or change your password and recover access")}{["FAQ","Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy","About Us","De-activate my Account","Delete my Account"].map(n=>row(n))}</>);
    if(active==="Security") return card("Password & account security",<div className="security-panel">
      <div className="security-status"><span className="security-status-icon"><ShieldCheck size={20}/></span><div><b>Password status</b><small>{passwordSet ? "A password is configured for this account." : "No password is set yet. Create one to sign in with your email and password."}</small></div><strong className={passwordSet?"security-ready":"security-pending"}>{passwordSet?"Set":"Not set"}</strong></div>
      <form className="security-form" onSubmit={savePassword}>
        <h4><KeyRound size={17}/>{passwordSet?"Change Password":"Set Password"}</h4>
        {passwordSet && <label>Current password<input type="password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} autoComplete="current-password" required/></label>}
        <label>New password<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} autoComplete="new-password" minLength={8} required/></label>
        <label>Confirm new password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} required/></label>
        <p className="security-hint">At least 8 characters, including uppercase, lowercase, a number and a special character.</p>
        <button className="primary-btn" disabled={passwordBusy}>{passwordBusy?"Please wait…":passwordSet?"Update Password":"Create Password"}</button>
      </form>
      <div className="security-recovery"><div><b><Mail size={16}/> Forgot Password?</b><small>Send a secure password-reset link to {profile.email || "your registered email"}.</small></div><button className="secondary-btn" type="button" onClick={sendPasswordReset} disabled={passwordBusy}>Send Reset Link</button></div>
      {passwordError&&<p className="security-error" role="alert">{passwordError}</p>}
      {passwordMessage&&<p className="security-success" role="status">{passwordMessage}</p>}
    </div>);
    if(active==="About & Legal") return card("About Sri Amirthaa Groups 1252",<>{["About Us","Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy"].map(n=>row(n))}</>);
    if(["Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy","About Us","De-activate my Account","Delete my Account"].includes(active)) return card(active,<p className="muted">This information page will be published after the official policy content is approved.</p>);
    return card(active,<p className="muted">This section is ready for its service integration.</p>);
  };
  if (["super_admin","staff"].includes(accountRole)) return <AdminDashboard onSignOut={signOut} adminEmail={profile.email} />;
  return <div className="app-shell">
    <aside className={"dash-sidebar "+(expanded?"dash-expanded":"")} onTouchStart={handleSidebarTouchStart} onTouchEnd={handleSidebarTouchEnd}>
      <button className="dash-toggle" title="Expand sidebar" onClick={()=>setExpanded(v=>!v)}><PanelLeft size={20}/></button>
      <button className="dash-nav dash-home-link" onClick={()=>window.location.assign("/")}><ArrowLeft size={19}/><span>Main Page</span></button>
      <button className={"dash-nav "+(active==="Overview"?"selected":"")} onClick={()=>open("Overview")}><LayoutDashboard size={19}/><span>Dashboard Overview</span></button>
      <div className="dash-caption">YOUR ACCOUNT</div>
      <div className="dash-nav-list">{sections.map(([name,Icon])=><button key={name} className={"dash-nav "+(active===name?"selected":"")} onClick={()=>open(name)}><Icon size={19}/><span>{name}</span>{active===name&&<i/>}</button>)}</div>
      <div className="dash-auth-actions"><button onClick={signOut}><LogOut size={18}/><span>Logout</span></button></div>
    </aside>
    <main className="main-area">
      <div className="page-content">
        <div className="content-head"><div><span className="eyebrow">ACCOUNT CENTRE</span><h2>{active==="Overview"?"Your dashboard":active}</h2></div></div>
        {notice&&<div className="notice" role="status">{notice}</div>}{content()}
      </div>
      <footer className="footer"><b>Sri Amirthaa Groups 1252</b><span>Customer dashboard preview · Account data in this preview is saved on this device only.</span></footer>
    </main>
  </div>;
}
function RepaymentsPanel(){
  const [records,setRecords]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let alive=true;
    supabase.from("admin_payment_records").select("id,amount,payment_date,payment_time,method,upi_id,bank_last4").order("payment_date",{ascending:false}).then(({data,error})=>{
      if(!alive)return;
      if(error)setError(error.message);else setRecords(data||[]);
      setLoading(false);
    });
    return ()=>{alive=false;};
  },[]);
  return <div className="repayments-panel"><p className="muted">நிர்வாகம் உங்கள் account-க்கு சேர்த்த repayment பதிவுகள் இங்கே காட்டப்படும்.</p>{error&&<p className="security-error">{error}</p>}<div className="repayments-table-wrap"><table className="repayments-table"><thead><tr><th>Amount</th><th>Date</th><th>Time</th><th>Payment method</th><th>UPI ID / Bank last 4 digits</th></tr></thead><tbody>{loading?<tr><td colSpan="5" className="repayments-empty">Loading repayment records…</td></tr>:records.length?records.map(r=><tr key={r.id}><td>₹{Number(r.amount).toLocaleString("en-IN",{minimumFractionDigits:2})}</td><td>{r.payment_date}</td><td>{String(r.payment_time||"").slice(0,5)}</td><td>{r.method}</td><td>{r.method==="UPI"?r.upi_id:"•••• "+r.bank_last4}</td></tr>):<tr><td colSpan="5" className="repayments-empty">No repayment records available yet.</td></tr>}</tbody></table></div><p className="muted">UPI பதிவில் UPI ID மட்டும்; Bank transfer-ல் கடைசி 4 இலக்கங்கள் மட்டும் காட்டப்படும்.</p></div>;
}
function ListEditor({items,onAdd,onRemove,label}) {
  const [value,setValue]=useState("");
  return <><div className="saved-list">{items.length?items.map((item,i)=><div className="saved-row" key={i}><span>{item}</span><button aria-label="Remove" onClick={()=>onRemove(i)}><Trash2 size={16}/></button></div>):<div className="empty-state">No items added yet.</div>}</div><form className="add-form" onSubmit={e=>{e.preventDefault();onAdd(value);setValue("");}}><input value={value} onChange={e=>setValue(e.target.value)} placeholder={label} required/><button className="primary-btn"><Plus size={17}/> Add</button></form></>;
}
export default App;