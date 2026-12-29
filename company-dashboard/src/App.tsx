import { useState } from "react";

import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Overview from "./pages/Overview";
import PlaceholderPage from "./pages/PlaceholderPage";
import RiskHeatmap from "./pages/RiskHeatmap";

import "./App.css";

const pageDetails: Record<string, { title: string; description: string }> = {
  incidents: {
    title: "Incident Reports",
    description: "Review, validate and manage tourist incident reports.",
  },
  threats: {
    title: "Threat Intelligence",
    description: "Analyse the seven physical safety threat categories.",
  },
  zones: {
    title: "Zones & Police",
    description: "Explore safety zones and nearby police stations.",
  },
  notifications: {
    title: "Notifications",
    description: "Manage alerts sent to tourists near verified incidents.",
  },
  users: {
    title: "Users & Members",
    description: "Manage company dashboard members and user accounts.",
  },
  model: {
    title: "Model Evaluation",
    description:
      "Review the performance of the tourist safety prediction model.",
  },
  settings: {
    title: "Settings",
    description: "Manage company dashboard settings.",
  },
};

function App() {
  const [activePage, setActivePage] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateTo = (page: string) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const renderPage = () => {
    if (activePage === "overview") {
      return <Overview />;
    }

    if (activePage === "risk-heatmap") {
      return <RiskHeatmap />;
    }

    const details = pageDetails[activePage];

    if (details) {
      return (
        <PlaceholderPage
          title={details.title}
          description={details.description}
        />
      );
    }

    return <Overview />;
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-container ${mobileMenuOpen ? "mobile-open" : ""}`}
      >
        <Sidebar activePage={activePage} onNavigate={navigateTo} />
      </div>

      {mobileMenuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <div className="main-area">
        <Header onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)} />

        <main className="main-content">{renderPage()}</main>

        <footer className="app-footer">
          <span>Tourist Safety Management System</span>
          <span>Company Portal</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
