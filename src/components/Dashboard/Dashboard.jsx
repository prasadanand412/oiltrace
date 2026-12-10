import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Leaf,
  Map,
  Menu,
  Radar,
  Route,
  ShieldCheck,
  ShipWheel,
  Wind,
  X,
} from "lucide-react";
import { ModuleViewHeader } from "../Common/ModuleViewHeader";
import { OilTraceMark } from "../Common/Logo";
import { ThemeToggle } from "../Common/ThemeToggle";
import { SidebarAccountMenu } from "./SidebarAccountMenu";
import { InvestigationStages } from "./pages/InvestigationStages";
import { useAuth } from "../../store/useAuth";
import { useInvestigation } from "../../store/InvestigationContext";
import { calculateSarCoverage } from "../../utils/sarMetrics";

const navigation = [
  [LayoutDashboard, "Dashboard", "/dashboard"],
  [Radar, "SAR Detection", "/dashboard/satellite-radar"],
  [Route, "Particle Backtracking", "/dashboard/particle-backtracking"],
  [ShipWheel, "Source Attribution", "/dashboard/source-attribution"],
  [Wind, "Spill Forecasting", "/dashboard/spill-forecasting"],
  [Map, "GIS Command Map", "/dashboard/gis-command-map"],
  [Leaf, "Sensitive Coastal Zones", "/dashboard/sensitive-zones"],
  [ShieldCheck, "User Management", "/dashboard/user-management"],
];

function InvestigationOverview() {
  const { activeStage, hasInvestigationData, stage1Result, workflowCompleted } =
    useInvestigation();
  const coverage = stage1Result ? calculateSarCoverage(stage1Result) : null;
  const investigationAction = workflowCompleted
    ? "Review investigation"
    : hasInvestigationData
      ? "Resume investigation"
      : "Start investigation";

  return (
    <>
      <ModuleViewHeader
        eyebrow="WORKSPACE"
        title="Oil spill investigation"
        text="Analyze satellite radar imagery, estimate the spill’s origin, and rank candidate vessels using AIS tracks."
        action={
          <div className="workspace-actions">
            <Link className="module-action" to="/dashboard/investigation">
              <Radar size={17} /> {investigationAction}
            </Link>
            <Link className="module-action-secondary" to="/dashboard/spill-forecasting">
              <Wind size={17} /> New spill forecast
            </Link>
          </div>
        }
      />
      <InvestigationStages
        active={hasInvestigationData ? activeStage : undefined}
        showStatus={hasInvestigationData}
      />
      {coverage !== null && (
        <section className="dashboard-card workspace-result">
          <div className="card-header">
            <div>
              <h2>Latest SAR result</h2>
              <p>
                {coverage.toFixed(1)}% of the analyzed image marked as possible oil.
              </p>
            </div>
            <Link className="card-link" to="/dashboard/satellite-radar">
              View result
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

export function Dashboard({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  function handleSignOut() {
    signOut();
    navigate("/");
  }

  return (
    <div className={`dashboard-page${sidebarOpen ? " sidebar-collapsed" : ""}`}>
      <aside className="dashboard-sidebar" id="workspace-sidebar">
        <div className="sidebar-header">
          <Link className="dashboard-brand" to="/">
            <span>
              <OilTraceMark />
            </span>
            <b>OilTrace</b>
            <small>SPILL INTELLIGENCE</small>
          </Link>
          <button
            type="button"
            className="sidebar-toggle sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
          <div className="sidebar-label">WORKSPACE</div>
        </div>
        <nav className="sidebar-nav" aria-label="Workspace">
          {navigation.map(([Icon, label, path]) => (
            <NavLink to={path} end key={path} onClick={() => setSidebarOpen(false)}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <SidebarAccountMenu user={user} onSignOut={handleSignOut} />
        </div>
      </aside>
      <main className="dashboard-content">
        <header className="dashboard-topbar">
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
            aria-expanded={sidebarOpen}
            aria-controls="workspace-sidebar"
          >
            <Menu size={19} />
          </button>
          <ThemeToggle />
        </header>
        <div className="dashboard-inner">
          {children ?? <InvestigationOverview />}
        </div>
      </main>
    </div>
  );
}
