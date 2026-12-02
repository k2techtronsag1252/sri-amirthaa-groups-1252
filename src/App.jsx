import React from "react";
import Dashboard from "./Dashboard.jsx";
import HomePage from "./HomePage.jsx";
import "./home.css";
export default function App(){
  const [path,setPath]=React.useState(window.location.pathname);
  React.useEffect(()=>{const onPop=()=>setPath(window.location.pathname);window.addEventListener("popstate",onPop);return()=>window.removeEventListener("popstate",onPop)},[]);
  const go=(next)=>{window.history.pushState({}, "", next);setPath(next);window.scrollTo(0,0)};
  return path==="/dashboard"||path.startsWith("/dashboard/")?<Dashboard/>:<HomePage onDashboard={()=>go("/dashboard")}/>;
}