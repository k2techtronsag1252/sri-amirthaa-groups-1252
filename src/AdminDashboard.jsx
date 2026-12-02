import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase.js";
import { LayoutDashboard, Users, ShoppingBag, Package, Store, CreditCard, Wallet, TicketPercent, Sprout, CalendarCheck, UserCog, Headset, FileText, ChartNoAxesCombined, Settings, ShieldCheck, LogOut, Plus, Upload, ChevronRight, Crown, IndianRupee, PanelLeft, Pencil, Trash2, X } from "lucide-react";

const MENU = [
  ["Dashboard Overview", LayoutDashboard],
  ["Customer Management", Users],
  ["Orders Management", ShoppingBag],
  ["Products & Categories", Package],
  ["E-commerce Shop Management", Store],
  ["Payments Management", CreditCard],
  ["Repayments Management", Wallet],
  ["1252 Wallet Management", Wallet],
  ["Offers & Coupon Management", TicketPercent],
  ["Affiliate & Grow with Us", Sprout],
  ["Service Bookings Management", CalendarCheck],
  ["Staff / Worker Management", UserCog],
  ["Customer Support & Complaints", Headset],
  ["Website Content Management", FileText],
  ["Reports & Analytics", ChartNoAxesCombined],
  ["Subscription Plan Management", Crown],
  ["Admin Settings & Security", ShieldCheck]
];
const readStore = (key) => { try { return JSON.parse(localStorage.getItem("1252-admin-" + key) || "[]"); } catch { return []; } };
const saveStore = (key, value) => localStorage.setItem("1252-admin-" + key, JSON.stringify(value));

export default function AdminDashboard({ onSignOut, adminEmail }) {
  const [active, setActive] = useState("Dashboard Overview");
  const [records, setRecords] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [customerQuery, setCustomerQuery] = useState("");
  const [verificationBusy, setVerificationBusy] = useState("");
  const updatePhoneVerification = async (profile, status) => {
    const labels = { manual_verified: "Manually Verified", rejected: "Rejected", pending: "Pending" };
    const promptResult = status === "manual_verified" ? window.prompt("Verification note (optional):", "Phone number checked by admin/staff") : status === "rejected" ? window.prompt("Reason for rejection (optional):", "") : "";
    if (promptResult === null) return;
    const note = promptResult || "";
    setVerificationBusy(profile.id);
    const { data, error } = await supabase.rpc("admin_set_phone_verification", {
      p_customer_id: profile.id, p_status: status, p_note: note
    });
    if (error) setNotice("Phone verification update failed: " + error.message);
    else {
      setCustomers(current => current.map(p => p.id === profile.id ? { ...p, phone_verification_status: data.phone_verification_status, phone_verified_at: data.phone_verified_at, phone_verified_by: data.phone_verified_by, phone_verification_note: data.phone_verification_note } : p));
      setNotice("Customer phone status updated: " + labels[status] + ".");
    }
    setVerificationBusy("");
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data: people, error: peopleError }, { data: payments, error: paymentsError }] = await Promise.all([
        supabase.from("profiles").select("id,email,full_name,phone,avatar_url,created_at,last_sign_in_at,account_role,phone_verification_status,phone_verified_at,phone_verified_by,phone_verification_note").eq("account_role","customer").order("created_at", { ascending: false }),
        supabase.from("admin_payment_records").select("id,customer_id,customer_email,amount,payment_date,payment_time,method,upi_id,bank_last4,created_at").order("created_at", { ascending: false })
      ]);
      if (!alive) return;
      if (peopleError) setNotice("Customer records could not be loaded: " + peopleError.message); else setCustomers(people || []);
      if (paymentsError) setNotice("Payment records could not be loaded: " + paymentsError.message);
      else setRecords((payments || []).map(p => ({ id:p.id, customer:p.customer_email, amount:p.amount, date:p.payment_date, time:String(p.payment_time || "").slice(0,5), method:p.method, upiId:p.upi_id || "", bankLast4:p.bank_last4 || "" })));
      setCustomerLoading(false);
    })();
    return () => { alive = false; };
  }, []);
  const [plans, setPlans] = useState(readStore("plans"));
  const [assignments, setAssignments] = useState(readStore("subscriptions"));
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0,10));
  const [time, setTime] = useState(new Date().toTimeString().slice(0,5));
  const [method, setMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("");
  const [bankLast4, setBankLast4] = useState("");
  const [planName, setPlanName] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [planDuration, setPlanDuration] = useState("");
  const [planCreditLimit, setPlanCreditLimit] = useState("");
  const [planBenefits, setPlanBenefits] = useState([""]);
  const [planDescription, setPlanDescription] = useState("");
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [assignEmail, setAssignEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const currentIcon = MENU.find(([name]) => name === active)?.[1] || LayoutDashboard;
  const Icon = currentIcon;
  const stats = useMemo(() => [
    ["Total Customers", String(customers.length), Users], ["Total Orders", "—", ShoppingBag],
    ["Total Revenue", "—", IndianRupee], ["Recorded Payments", String(records.length), Wallet]
  ], [records.length, customers.length]);

  const addRepayment = async (e) => {
    e.preventDefault();
    if (!customer.trim() || !amount || Number(amount) <= 0) { setNotice("Customer and a valid amount are required."); return; }
    const matchedCustomer = customers.find(p => p.id === customer.trim() || p.email?.toLowerCase() === customer.trim().toLowerCase());
    if (!matchedCustomer) { setNotice("Customer not found. Enter an existing registered customer email or ID."); return; }
    if (method === "UPI" && !upiId.trim()) { setNotice("Enter the UPI ID for this UPI repayment."); return; }
    if (method === "Bank Transfer" && !/^\\d{4}$/.test(bankLast4)) { setNotice("Enter only the last 4 bank digits."); return; }
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) { setNotice("Admin session expired. Sign in again."); return; }
    const { data: inserted, error } = await supabase.from("admin_payment_records").insert({ customer_id: matchedCustomer.id, customer_email: matchedCustomer.email || customer.trim(), amount: Number(amount), payment_date: date, payment_time: time, method, upi_id: method === "UPI" ? upiId.trim() : null, bank_last4: method === "Bank Transfer" ? bankLast4 : null, created_by: user.id }).select("id,customer_email,amount,payment_date,payment_time,method,upi_id,bank_last4").single();
    if (error) { setNotice("Payment record was not saved: " + error.message); return; }
    setRecords(current => [{ id:inserted.id, customer:inserted.customer_email, amount:inserted.amount, date:inserted.payment_date, time:String(inserted.payment_time).slice(0,5), method:inserted.method, upiId:inserted.upi_id || "", bankLast4:inserted.bank_last4 || "" }, ...current]);
    setCustomer(""); setAmount(""); setUpiId(""); setBankLast4(""); setNotice("Payment record saved to Supabase and linked to the customer's account.");
  };
  const resetPlanForm = () => { setPlanName(""); setPlanPrice(""); setPlanDuration(""); setPlanCreditLimit(""); setPlanBenefits([""]); setPlanDescription(""); setEditingPlanId(null); };
  const addBenefit = () => setPlanBenefits(current => [...current, ""]);
  const updateBenefit = (index, value) => setPlanBenefits(current => current.map((benefit, i) => i === index ? value : benefit));
  const removeBenefit = (index) => setPlanBenefits(current => current.filter((_, i) => i !== index));
  const savePlan = (e) => {
    e.preventDefault();
    if (!planName.trim() || planPrice === "" || Number(planPrice) < 0 || !planDuration || Number(planDuration) <= 0) { setNotice("Enter plan name, valid price and validity."); return; }
    const planData = { name: planName.trim(), price: Number(planPrice), duration: Number(planDuration), creditLimit: planCreditLimit.trim(), description: planDescription.trim(), benefits: planBenefits.map(x => x.trim()).filter(Boolean) };
    const next = editingPlanId === null ? [...plans, { id: Date.now(), ...planData }] : plans.map(p => p.id === editingPlanId ? { ...p, ...planData } : p);
    setPlans(next); saveStore("plans", next); const wasEditing = editingPlanId !== null; resetPlanForm();
    setNotice(wasEditing ? "Plan updated in Preview on this device." : "Plan added to Preview on this device.");
  };
  const editPlan = (plan) => {
    setEditingPlanId(plan.id); setPlanName(plan.name || ""); setPlanPrice(String(plan.price ?? ""));
    setPlanDuration(String(plan.duration ?? "")); setPlanCreditLimit(String(plan.creditLimit ?? plan.credit_limit ?? "")); setPlanDescription(plan.description || "");
    setPlanBenefits((plan.benefits || []).length ? [...plan.benefits] : [""]); setNotice("");
  };
  const removePlan = (id) => {
    if (!window.confirm("Remove this subscription plan?")) return;
    const next = plans.filter(p => p.id !== id); setPlans(next); saveStore("plans", next);
    if (editingPlanId === id) resetPlanForm();
    setNotice("Plan removed from this Preview device.");
  };
  const activatePlan = (e) => {
    e.preventDefault();
    const plan = plans.find(p => String(p.id) === selectedPlan);
    if (!plan || !assignEmail.trim()) { setNotice("Choose a plan and enter the customer's email."); return; }
    const next = [{ id: Date.now(), email: assignEmail.trim(), plan: plan.name, status: "Preview activation" }, ...assignments];
    setAssignments(next); saveStore("subscriptions", next); setAssignEmail(""); setNotice("Preview assignment saved on this device. It is not yet activated in the customer's live account.");
  };
  const row = (label, value) => <div className="admin-data-row"><span>{label}</span><b>{value}</b></div>;

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <div className="admin-brand"><span className="admin-brand-icon"><ShieldCheck size={22}/></span><div><b>SRI AMIRTHAA</b><small>GROUPS 1252 · ADMIN</small></div></div>
      <div className="admin-nav-label">ADMINISTRATION</div>
      <nav className="admin-nav">{MENU.map(([name, MenuIcon]) => <button key={name} className={active===name?"active":""} onClick={()=>{setActive(name);setNotice("");setNavOpen(false);}}><MenuIcon size={17}/><span>{name}</span>{active===name&&<ChevronRight size={15}/>}</button>)}</nav>

    </aside>
    <main className="admin-main">
      <header className="admin-topbar"><button className="admin-mobile-menu" aria-label="Open administration menu" onClick={()=>setNavOpen(true)}><PanelLeft size={19}/></button><div><span className="admin-kicker">SUPER ADMIN WORKSPACE</span><h1>{active}</h1></div></header>
      <div className="admin-content">
        {notice && <div className="admin-notice">{notice}</div>}
        {active === "Dashboard Overview" && <>
          <div className="admin-welcome"><div><span>CONTROL CENTRE</span><h2>Welcome, Super Admin</h2><p>Manage Sri Amirthaa Groups 1252 from one place.</p><small className="admin-welcome-email">{adminEmail || ""}</small></div><div className="admin-welcome-actions"><button className="admin-icon-logout" onClick={onSignOut} aria-label="Logout" title="Logout"><LogOut size={17}/></button><ShieldCheck size={42}/></div></div>
          <div className="admin-stats">{stats.map(([label,value,StatIcon])=><div className="admin-stat" key={label}><span><StatIcon size={18}/></span><b>{value}</b><small>{label}</small></div>)}</div>
          <section className="admin-panel"><h3>Management Menu</h3><div className="admin-shortcuts">{MENU.slice(1).map(([name,MenuIcon])=><button key={name} onClick={()=>setActive(name)}><MenuIcon size={18}/><span>{name}</span><ChevronRight size={15}/></button>)}</div></section>
        </>}
        {active === "Customer Management" && <section className="admin-panel">
          <div className="admin-panel-heading"><div><h3>Registered Customers</h3><p>Live customer accounts from Supabase Auth</p></div><span className="admin-count">{customers.length} customers</span></div>
          <label className="admin-search-label">Search customers<input value={customerQuery} onChange={e=>setCustomerQuery(e.target.value)} placeholder="Search name, email or phone"/></label>
          <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Phone Verification</th><th>Registered</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>
            {customerLoading ? <tr><td colSpan="7" className="admin-empty">Loading customer accounts…</td></tr> : customers.filter(p => [p.full_name,p.email,p.phone].some(v => String(v||"").toLowerCase().includes(customerQuery.toLowerCase()))).map(p=><tr key={p.id}><td><b>{p.full_name || "—"}</b></td><td>{p.email || "—"}</td><td>{p.phone || "—"}</td><td><span className={"admin-phone-status "+(p.phone_verification_status||"pending")}>{({pending:"Pending",manual_verified:"Manually Verified",otp_verified:"OTP Verified",rejected:"Rejected"})[p.phone_verification_status||"pending"]}</span>{p.phone_verified_at&&<small className="admin-plan-description">{new Date(p.phone_verified_at).toLocaleString("en-IN")}</small>}</td><td>{p.created_at ? new Date(p.created_at).toLocaleDateString("en-IN") : "—"}</td><td>{p.last_sign_in_at ? new Date(p.last_sign_in_at).toLocaleString("en-IN") : "Never"}</td><td><div className="admin-row-actions"><button type="button" disabled={verificationBusy===p.id || !p.phone} onClick={()=>updatePhoneVerification(p,"manual_verified")} title="Mark manually verified">Verify</button><button type="button" disabled={verificationBusy===p.id} onClick={()=>updatePhoneVerification(p,"rejected")} title="Reject phone number">Reject</button><button type="button" disabled={verificationBusy===p.id || (p.phone_verification_status||"pending")==="pending"} onClick={()=>updatePhoneVerification(p,"pending")} title="Reset to pending">Reset</button></div></td></tr>)}
            {!customerLoading && customers.filter(p => [p.full_name,p.email,p.phone].some(v => String(v||"").toLowerCase().includes(customerQuery.toLowerCase()))).length===0 && <tr><td colSpan="5" className="admin-empty">No matching customer accounts.</td></tr>}
          </tbody></table></div>
          <p className="admin-footnote">Customer list is read directly from Supabase. Admin/authorized staff can manually verify or reject a phone number. Every change is recorded in the verification audit log. OTP verification remains a separate status.</p>
        </section>}
        {["Payments Management","Repayments Management"].includes(active) && <section className="admin-panel">
          <div className="admin-panel-heading"><div><h3>{active === "Payments Management" ? "Payment Records" : "Repayment Records"}</h3><p>Admin upload · Customer-linked payment entry</p></div><span className="admin-count">{records.length} records</span></div>
          <form className="admin-form" onSubmit={addRepayment}>
            <label>Customer Email / ID<input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer email or ID" required/></label>
            <label>Amount Sent (₹)<input type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Amount" required/></label>
            <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label>
            <label>Time<input type="time" value={time} onChange={e=>setTime(e.target.value)} required/></label>
            <label>Payment Method<select value={method} onChange={e=>setMethod(e.target.value)}><option>UPI</option><option>Bank Transfer</option></select></label>
            {method==="UPI"?<label>UPI ID<input value={upiId} onChange={e=>setUpiId(e.target.value)} placeholder="name@bank" required/></label>:<label>Bank Last 4 Digits<input inputMode="numeric" maxLength={4} value={bankLast4} onChange={e=>setBankLast4(e.target.value.replace(/\\D/g,"").slice(0,4))} placeholder="1234" required/></label>}
            <button className="admin-primary"><Upload size={16}/> Add Repayment Record</button>
          </form>
          <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Customer</th><th>Amount Sent</th><th>Date</th><th>Time</th><th>Payment Method</th><th>UPI ID / Bank Last 4</th></tr></thead><tbody>{records.length?records.map(r=><tr key={r.id}><td>{r.customer}</td><td>₹{Number(r.amount).toLocaleString("en-IN",{minimumFractionDigits:2})}</td><td>{r.date}</td><td>{r.time}</td><td>{r.method}</td><td>{r.method==="UPI"?r.upiId:"•••• "+r.bankLast4}</td></tr>):<tr><td colSpan="6" className="admin-empty">No repayment records uploaded yet.</td></tr>}</tbody></table></div>
          <p className="admin-footnote">UPI பதிவில் UPI ID மட்டும்; Bank Transfer-ல் கடைசி 4 இலக்கங்கள் மட்டும் சேமிக்கப்படும். பதிவுகள் Supabase-ல் சேமிக்கப்பட்டு சம்பந்தப்பட்ட customer account-க்கும் கிடைக்கும்.</p>
        </section>}
        {active === "Subscription Plan Management" && (
          <div className="admin-stack">
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>{editingPlanId === null ? "Add Subscription Plan" : "Edit Subscription Plan"}</h3>
                  <p>Admin controls plan pricing, validity and customer benefits</p>
                </div>
                {editingPlanId !== null && <button className="admin-cancel-edit" type="button" onClick={resetPlanForm}><X size={14}/> Cancel edit</button>}
              </div>
              <form className="admin-form admin-plan-form" onSubmit={savePlan}>
                <label>Plan Name<input value={planName} onChange={e=>setPlanName(e.target.value)} placeholder="e.g. 1252 Premium" required/></label>
                <label>Plan Price (₹)<input type="number" min="0" step="0.01" value={planPrice} onChange={e=>setPlanPrice(e.target.value)} placeholder="Price" required/></label>
                <label>Validity (Days)<input type="number" min="1" step="1" value={planDuration} onChange={e=>setPlanDuration(e.target.value)} placeholder="e.g. 30 / 90 / 365" required/></label>
                <label>Credit Limit<input value={planCreditLimit} onChange={e=>setPlanCreditLimit(e.target.value)} placeholder="e.g. ₹5,000"/></label>
                <label>Short Description<input value={planDescription} onChange={e=>setPlanDescription(e.target.value)} placeholder="What this plan is for"/></label>
                <div className="admin-benefits-field"><div className="admin-benefits-heading"><span>Plan Benefits</span><small>Add each benefit separately. You can add as many as needed.</small></div><div className="admin-benefit-inputs">{planBenefits.map((benefit,index)=><div className="admin-benefit-input-row" key={index}><label><span>Benefit {index+1}</span><input value={benefit} onChange={e=>updateBenefit(index,e.target.value)} placeholder={`Enter benefit ${index+1}`}/></label><button type="button" className="admin-benefit-remove" onClick={()=>removeBenefit(index)} disabled={planBenefits.length===1} aria-label={`Remove benefit ${index+1}`} title="Remove benefit"><Trash2 size={15}/></button></div>)}</div><button type="button" className="admin-add-benefit" onClick={addBenefit}><Plus size={15}/> Add Benefit</button></div>
                <div className="admin-plan-actions"><button className="admin-primary"><Plus size={16}/>{editingPlanId === null ? "Add Plan" : "Update Plan"}</button></div>
              </form>
              <div className="admin-table-scroll">
                <table className="admin-table admin-plan-table">
                  <thead><tr><th>Plan Details</th><th>Price</th><th>Validity</th><th>Credit Limit</th><th>Benefits</th><th>Actions</th></tr></thead>
                  <tbody>
                    {plans.length ? plans.map(p=><tr key={p.id}>
                      <td><b>{p.name}</b>{p.description && <small className="admin-plan-description">{p.description}</small>}</td>
                      <td>₹{Number(p.price).toLocaleString("en-IN")}</td>
                      <td>{p.duration} days</td>
                      <td>{p.creditLimit || p.credit_limit || "—"}</td>
                      <td><div className="admin-benefit-list">{(p.benefits || []).length ? p.benefits.map((b,i)=><span key={i}>• {b}</span>) : <span className="admin-no-benefits">Benefits not added</span>}</div></td>
                      <td><div className="admin-row-actions"><button type="button" onClick={()=>editPlan(p)} aria-label="Edit plan" title="Edit plan"><Pencil size={15}/></button><button type="button" onClick={()=>removePlan(p.id)} aria-label="Remove plan" title="Remove plan"><Trash2 size={15}/></button></div></td>
                    </tr>) : <tr><td colSpan="6" className="admin-empty">No subscription plans created yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="admin-panel">
              <h3>Activate Plan for Customer</h3>
              <form className="admin-form" onSubmit={activatePlan}>
                <label>Customer Email<input type="email" value={assignEmail} onChange={e=>setAssignEmail(e.target.value)} placeholder="customer@example.com" required/></label>
                <label>Select Subscription Plan<select value={selectedPlan} onChange={e=>setSelectedPlan(e.target.value)} required><option value="">Choose a plan</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · ₹{p.price} · {p.duration} days</option>)}</select></label>
                <button className="admin-primary" disabled={!plans.length}><Crown size={16}/> Assign / Activate Plan</button>
              </form>
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr><th>Customer Email</th><th>Plan</th><th>Status</th></tr></thead>
                  <tbody>{assignments.length ? assignments.map(a=><tr key={a.id}><td>{a.email}</td><td>{a.plan}</td><td><span className="admin-preview-status">{a.status}</span></td></tr>) : <tr><td colSpan="3" className="admin-empty">No customer plans assigned yet.</td></tr>}</tbody>
                </table>
              </div>
              <p className="admin-footnote">இது Preview assignment மட்டுமே. Customer account-ல் உண்மையாக activate செய்ய Auth-linked customer records, subscription database, expiry handling மற்றும் RLS இணைப்பு அடுத்த backend கட்டத்தில் செய்யப்படும்.</p>
            </section>
          </div>
        )}
        {!["Dashboard Overview","Customer Management","Payments Management","Repayments Management","Subscription Plan Management"].includes(active) && <section className="admin-panel"><h3>{active}</h3><p className="admin-muted">இந்த management section-ன் செயல்பாடுகள் அடுத்த கட்டத்தில் அமைக்கப்படும். தற்போதைக்கு dashboard navigation மற்றும் layout தயாராக உள்ளது.</p></section>}
      </div>
      <footer className="admin-footer">Sri Amirthaa Groups 1252 <span>Admin workspace · Preview</span></footer>
    </main>
  </div>;
}
