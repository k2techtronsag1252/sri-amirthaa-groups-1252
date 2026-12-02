import React, { useMemo, useState } from "react";
import { supabase } from "./supabase.js";
import { LayoutDashboard, UserRound, MapPin, Package, Wallet, CreditCard, Heart, ShoppingCart, TicketPercent, Gift, Sprout, Bell, Headset, Settings, Info, Search, ChevronRight, LogOut, Menu, X, Plus, Trash2, ArrowLeft, ShieldCheck, PanelLeft, LogIn } from "lucide-react";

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
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const signOut = async () => { await supabase.auth.signOut(); window.location.assign("/"); };
  const [profile, setProfile] = useState(() => read("profile", { name:"", age:"", gender:"", email:"", phone:"", address:"", referral:"" }));
  const [items, setItems] = useState(() => read("items", {}));
  const [notice, setNotice] = useState("");
  const visible = useMemo(() => sections.filter(([name]) => name.toLowerCase().includes(query.toLowerCase())), [query]);
  const saveProfile = (e) => { e.preventDefault(); write("profile", profile); setNotice("Profile saved on this device."); };
  const addItem = (key, value) => { if (!value.trim()) return; const next={...items,[key]:[...(items[key]||[]),value.trim()]}; setItems(next); write("items",next); setNotice("Saved."); };
  const removeItem = (key, index) => { const next={...items,[key]:(items[key]||[]).filter((_,i)=>i!==index)}; setItems(next); write("items",next); };
  const open = (name) => { setActive(name); setMobileOpen(false); setNotice(""); };
  const field = (label, key, type="text") => <label className="field" key={key}><span>{label}</span><input type={type} value={profile[key]||""} onChange={e=>setProfile(p=>({...p,[key]:e.target.value}))}/></label>;
  const card = (title, children) => <section className="panel-card"><h3>{title}</h3>{children}</section>;
  const listEditor = (key, label) => <ListEditor items={items[key]||[]} onAdd={v=>addItem(key,v)} onRemove={i=>removeItem(key,i)} label={label}/>;
  const row = (name, description="") => <button className="action-row" key={name} onClick={()=>open(name)}><span><b>{name}</b>{description&&<small>{description}</small>}</span><ChevronRight size={18}/></button>;
  const content = () => {
    if(active==="Overview") return <>{card("Welcome to My User Dashboard",<><p className="muted">Manage your account, orders, payments and preferences from one place.</p><div className="overview-grid">{sections.filter(([n])=>n!=="Logout").map(([n,Icon])=><button className="overview-tile" key={n} onClick={()=>open(n)}><span className="tile-icon"><Icon size={19}/></span><b>{n}</b><ChevronRight size={16}/></button>)}</div></>)}</>;
    if(active==="My Profile") return card("Personal details",<form onSubmit={saveProfile}><div className="form-grid">{field("Name","name")}{field("Age","age","number")}{field("Gender","gender")}{field("Email","email","email")}{field("Phone number","phone","tel")}{field("Address","address")}{field("Refer & Earn code","referral")}</div><button className="primary-btn">Save profile</button></form>);
    if(active==="My Addresses") return card("Saved addresses",listEditor("addresses","Add a new address"));
    if(active==="My Orders") return card("Orders",<>{listEditor("orders","Add order reference")}<p className="muted">Order tracking will appear here when the order service is connected.</p></>);
    if(active==="My Wallet – 1252") return <>{card("1252 Wallet",<div className="balance"><span>Available balance</span><strong>₹0.00</strong><small>Wallet balance sync will activate with the wallet backend.</small></div>)}{card("Wallet services",<>{row("Gift Card","Buy a gift card or prepare a gift")}{row("1252's Pay Later","Eligibility, limits and dues")}</>)}</>;
    if(active==="Gift Card") return card("Gift Card",<><p className="muted">Gift card preview. Payments and delivery are not enabled yet.</p>{row("Buy Gift Card")}{row("Gift Gift Card")}</>);
    if(active==="Buy Gift Card"||active==="Gift Gift Card") return card(active,<p className="muted">This feature will be connected to the secure payment and gift-card service.</p>);
    if(active==="1252's Pay Later") return card(active,<><p className="muted">Pay Later eligibility, limits and dues will appear here after activation.</p><div className="status-line">Account status <b>Not activated</b></div></>);
    if(active==="My Payments") return card("Payment methods & history",<>{["Credit card payments","Bank details","UPI details","Payments History","Refunds","Cancellations","Daily Repayments"].map(n=>row(n))}</>);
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
    if(active==="Settings") return card("Settings & account controls",<>{["FAQ","Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy","About Us","De-activate my Account","Delete my Account"].map(n=>row(n))}</>);
    if(active==="About & Legal") return card("About Sri Amirthaa Groups 1252",<>{["About Us","Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy"].map(n=>row(n))}</>);
    if(["Terms & Conditions","Legal Policies","Privacy Policy","Affiliate Policy","Return Policy","Refund Policy","About Us","De-activate my Account","Delete my Account"].includes(active)) return card(active,<p className="muted">This information page will be published after the official policy content is approved.</p>);
    return card(active,<p className="muted">This section is ready for its service integration.</p>);
  };
  return <div className="app-shell">
    <aside className={"dash-sidebar "+(expanded?"dash-expanded":"")}>
      <button className="dash-toggle" title="Expand sidebar" onClick={()=>setExpanded(v=>!v)}><PanelLeft size={20}/></button>
      <button className={"dash-nav "+(active==="Overview"?"selected":"")} onClick={()=>open("Overview")}><LayoutDashboard size={19}/><span>Dashboard Overview</span></button>
      <div className="dash-caption">YOUR ACCOUNT</div>
      <div className="dash-nav-list">{sections.map(([name,Icon])=><button key={name} className={"dash-nav "+(active===name?"selected":"")} onClick={()=>open(name)}><Icon size={19}/><span>{name}</span>{active===name&&<i/>}</button>)}</div>
      <div className="dash-auth-actions"><button onClick={onSignIn}><LogIn size={18}/><span>Login / Sign in</span></button><button onClick={signOut}><LogOut size={18}/><span>Logout</span></button></div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="eyebrow">CUSTOMER ACCOUNT</span><h1>{active==="Overview"?"My User Dashboard":active}</h1></div><div className="top-actions"><span className="online-dot"/>Account workspace</div></header>
      <div className="page-content"><div className="welcome-strip"><div><span className="eyebrow">CUSTOMER ACCOUNT</span><h2>{active==="Overview"?"Everything in one place.":active}</h2><p>Access and manage your Sri Amirthaa account.</p></div></div>
        <div className="content-head"><div><span className="eyebrow">ACCOUNT CENTRE</span><h2>{active==="Overview"?"Your dashboard":active}</h2></div><label className="search-box"><Search size={16}/><input placeholder="Search sections" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
        {notice&&<div className="notice" role="status">{notice}</div>}{content()}
        {active==="Overview"&&query&&<div className="search-results">{visible.map(([n,Icon])=><button key={n} onClick={()=>open(n)}><Icon size={17}/>{n}<ChevronRight size={16}/></button>)}</div>}
      </div>
      <footer className="footer"><b>Sri Amirthaa Groups 1252</b><span>Customer dashboard preview · Account data in this preview is saved on this device only.</span></footer>
    </main>
  </div>;
}
function RepaymentsPanel(){
  const [records,setRecords]=useState(()=>{try{return JSON.parse(localStorage.getItem("1252-dash-react-repayments")||"[]")}catch{return []}});
  const [form,setForm]=useState({amount:"",date:"",time:"",method:"UPI",upiId:"",bankLast4:""});
  const [showForm,setShowForm]=useState(false);
  const update=(key,value)=>setForm(v=>({...v,[key]:value}));
  const save=e=>{e.preventDefault();const item={...form,amount:Number(form.amount),createdAt:new Date().toISOString()};const next=[item,...records];setRecords(next);localStorage.setItem("1252-dash-react-repayments",JSON.stringify(next));setForm({amount:"",date:"",time:"",method:"UPI",upiId:"",bankLast4:""});setShowForm(false);};
  return <div className="repayments-panel"><p className="muted">ஒவ்வொரு repayment-க்கும் ஒரே வரியில் தொகை, தேதி, நேரம், payment method மற்றும் அதற்கான விவரம் காட்டப்படும்.</p><div className="repayments-toolbar"><b>Repayment history</b><button className="primary-btn" type="button" onClick={()=>setShowForm(v=>!v)}>{showForm?"Cancel":"Add repayment"}</button></div>{showForm&&<form className="repayment-form" onSubmit={save}><label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>update("amount",e.target.value)}/></label><label>Date<input type="date" required value={form.date} onChange={e=>update("date",e.target.value)}/></label><label>Time<input type="time" required value={form.time} onChange={e=>update("time",e.target.value)}/></label><label>Payment method<select value={form.method} onChange={e=>update("method",e.target.value)}><option>UPI</option><option>Bank</option></select></label>{form.method==="UPI"?<label>UPI ID<input required placeholder="name@bank" value={form.upiId} onChange={e=>update("upiId",e.target.value)}/></label>:<label>Bank last 4 digits<input required inputMode="numeric" maxLength="4" pattern="[0-9]{4}" placeholder="1234" value={form.bankLast4} onChange={e=>update("bankLast4",e.target.value)}/></label>}<button className="primary-btn" type="submit">Save repayment</button></form>}<div className="repayments-table-wrap"><table className="repayments-table"><thead><tr><th>Amount</th><th>Date</th><th>Time</th><th>Method</th><th>UPI ID / Bank last 4</th></tr></thead><tbody>{records.length?records.map((r,i)=><tr key={r.createdAt||i}><td>₹{Number(r.amount).toLocaleString("en-IN",{minimumFractionDigits:2})}</td><td>{r.date}</td><td>{r.time}</td><td>{r.method}</td><td>{r.method==="UPI"?r.upiId:"•••• "+r.bankLast4}</td></tr>):<tr><td colSpan="5" className="repayments-empty">No repayment records available yet.</td></tr>}</tbody></table></div><p className="muted">பாதுகாப்புக்காக Bank account-ன் கடைசி 4 இலக்கங்கள் மட்டுமே காட்டப்படும். இது தற்போது preview-வில் local entry; actual payment verification/backend இணைப்பு இன்னும் செய்யப்படவில்லை.</p></div>;
}
function ListEditor({items,onAdd,onRemove,label}) {
  const [value,setValue]=useState("");
  return <><div className="saved-list">{items.length?items.map((item,i)=><div className="saved-row" key={i}><span>{item}</span><button aria-label="Remove" onClick={()=>onRemove(i)}><Trash2 size={16}/></button></div>):<div className="empty-state">No items added yet.</div>}</div><form className="add-form" onSubmit={e=>{e.preventDefault();onAdd(value);setValue("");}}><input value={value} onChange={e=>setValue(e.target.value)} placeholder={label} required/><button className="primary-btn"><Plus size={17}/> Add</button></form></>;
}
export default App;