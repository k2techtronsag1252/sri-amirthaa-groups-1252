import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  return (
    <main className="app-shell">
      <header className="site-header">
        <h1>Sri Amirthaa Groups 1252</h1>
      </header>
      <section className="welcome">
        <h2>Welcome</h2>
        <p>Website source project initialized with React 18.</p>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
