import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Archive,
  Bell,
  Boxes,
  CalendarDays,
  Clock3,
  Leaf,
  LayoutDashboard,
  Map,
  Menu,
  Navigation,
  Plus,
  Radar,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Waves,
  Workflow,
  ShipWheel,
} from "lucide-react";
import { UserAvatar } from "../Common/UserAvatar";
import { ThemeToggle } from "../Common/ThemeToggle";
import { SidebarAccountMenu } from "./SidebarAccountMenu";
import { useAuth } from "../../store/useAuth";
import { useInvestigation } from "../../store/InvestigationContext";
import { useTheme } from "../../store/ThemeContext";
import { calculateSarCoverage } from "../../utils/sarMetrics";
import { DashboardMaritimeMap } from "./DashboardMaritimeMap";

const navigation = [
  [LayoutDashboard, "Dashboard", "/dashboard"],
  [Boxes, "Core Features", "/dashboard/core-features"],
  [Sparkles, "Spill Forecasting", "/dashboard/spill-forecasting"],
  [Map, "GIS Command Map", "/dashboard/gis-command-map"],
  [Workflow, "Incident Workflow", "/dashboard/incident-workflow"],
  [Radar, "SAR Detection", "/dashboard/satellite-radar"],
  [Route, "Particle Backtracking", "/dashboard/particle-backtracking"],
  [ShipWheel, "Source Attribution", "/dashboard/source-attribution"],
  [Leaf, "Sensitive Coastal Zones", "/dashboard/sensitive-zones"],
  [Archive, "Historical Archives", "/dashboard/historical-archives"],
  [Activity, "Analytics & Reports", "/dashboard/analytics"],
  [Bell, "Alerts & Notifications", "/dashboard/alerts"],
  [ShieldCheck, "User Management", "/dashboard/user-management"],
];

const incidents = [
  {
    id: "OSI-2418",
    place: "Gulf of Khambhat",
    time: "2h 14m ago",
    severity: "High",
    color: "#dc2626",
    colorDark: "#f87171",
  },
  {
    id: "OSI-2417",
    place: "Chennai approaches",
    time: "5h 32m ago",
    severity: "Moderate",
    color: "#d97706",
    colorDark: "#fbbf24",
  },
  {
    id: "OSI-2412",
    place: "Sundarbans delta",
    time: "Yesterday",
    severity: "Contained",
    color: "#16a34a",
    colorDark: "#4ade80",
  },
];

const COVERAGE_METRICS = {
  "24h": {
    label: "24 hours",
    percentage: "88.2%",
    change: "+1.8%",
    footprint: "163,170 km² / 185,000 km²",
    passes: "6 passes",
    pathD: "M0 105 C60 92 120 78 180 84 S300 62 360 48 S480 38 560 22",
    areaD: "M0 105 C60 92 120 78 180 84 S300 62 360 48 S480 38 560 22 V120 H0Z",
  },
  "7d": {
    label: "7 days",
    percentage: "94.8%",
    change: "+4.2%",
    footprint: "175,380 km² / 185,000 km²",
    passes: "38 passes",
    pathD: "M0 93 C45 84 52 62 94 71 S145 82 180 54 S235 77 275 45 S330 54 362 26 S420 44 454 30 S510 42 560 10",
    areaD: "M0 93 C45 84 52 62 94 71 S145 82 180 54 S235 77 275 45 S330 54 362 26 S420 44 454 30 S510 42 560 10 V120 H0Z",
  },
  "30d": {
    label: "30 days",
    percentage: "97.1%",
    change: "+0.9%",
    footprint: "179,635 km² / 185,000 km²",
    passes: "154 passes",
    pathD: "M0 80 C70 70 140 58 210 50 S350 36 420 28 S490 20 560 12",
    areaD: "M0 80 C70 70 140 58 210 50 S350 36 420 28 S490 20 560 12 V120 H0Z",
  },
};

const searchResults = [
  ["Dashboard", "Workspace overview", "/dashboard"],
  ["Core Features", "Platform modules", "/dashboard/core-features"],
  ["Spill Forecasting", "Forecast modeling", "/dashboard/spill-forecasting"],
  ["GIS Command Map", "Live map layers", "/dashboard/gis-command-map"],
  ["Incident Workflow", "Response coordination", "/dashboard/incident-workflow"],
  ["OilTrace Investigation", "Stage 1 SAR detection pipeline", "/dashboard/investigation"],
  ["SAR Detection", "Remote sensing passes", "/dashboard/satellite-radar"],
  ["Particle Backtracking", "Probable source hindcast", "/dashboard/particle-backtracking"],
  ["Source Attribution", "AIS candidate ranking", "/dashboard/source-attribution"],
  ["Sensitive Coastal Zones", "Environmental exposure", "/dashboard/sensitive-zones"],
  ["Historical Archives", "Incident records", "/dashboard/historical-archives"],
  ["Analytics & Reports", "Coverage and trends", "/dashboard/analytics"],
  ["Alerts & Notifications", "Operational alerts", "/dashboard/alerts"],
  ["User Management", "Manage registered members", "/dashboard/user-management"],
  ["OSI-2418", "Gulf of Khambhat · High", "/dashboard/gis-command-map"],
  ["OSI-2417", "Chennai approaches · Moderate", "/dashboard/gis-command-map"],
  ["Weekly operational brief", "Recent report", "/dashboard/analytics"],
];

function KpiCard({ item, index }) {
  const [label, value, change, tone, unit] = item;
  return (
    <motion.article
      className="dash-kpi"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4 }}
    >
      <small>{label}</small>
      <strong>
        {value}
        <em>{unit}</em>
      </strong>
      <span className={`kpi-change ${tone}`}>{change}</span>
    </motion.article>
  );
}

function RiskBar({ label, place, value, valueLabel, color }) {
  return (
    <div className="risk-row">
      <div>
        <b>{label}</b>
        <strong>{valueLabel ?? `${value}%`}</strong>
      </div>
      <div className={`risk-track ${color}`}>
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <small>{place}</small>
    </div>
  );
}

export function Dashboard({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [coverageRange, setCoverageRange] = useState("7d");
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { theme } = useTheme();
  const { hasActiveDetection, activeStage, detectionDetails, stage1Result } = useInvestigation();

  const suggestions = query.trim()
    ? searchResults
        .filter(([title, detail]) =>
          `${title} ${detail}`.toLowerCase().includes(query.toLowerCase()),
        )
        .slice(0, 6)
    : [];

  function openSearchResult(path) {
    setQuery("");
    navigate(path);
  }

  function handleSignOut() {
    signOut();
    navigate("/");
  }

  const now = new Date();
  const dateString = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const timeString = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

  const activeSarCoverage = stage1Result ? calculateSarCoverage(stage1Result) : null;

  const kpis = useMemo(() => [
    ["ACTIVE INCIDENTS", "3", "1 High · 1 Mod · 1 Cont", "blue"],
    [
      "AREA UNDER SLICK",
      activeSarCoverage !== null
        ? `${activeSarCoverage.toFixed(1)}%`
        : "4.1",
      activeSarCoverage !== null
        ? `${stage1Result.oil_pixel_count.toLocaleString()} px (Active SAR)`
        : "Seeded scenario (4.1 km²)",
      "blue",
      activeSarCoverage !== null ? "" : "km²",
    ],
    ["RECOVERED VOLUME", "420", "Estimated spill volume", "blue", "m³"],
    ["ASSETS ON STATION", "2", "1 on site · 1 en route", "neutral"],
    ["BASELINE RISK INDEX", "74", "High impact heuristic", "blue", "/100"],
    ["SHORELINE EXPOSURE", "ESI 9", "Khambhat mudflats", "green"],
  ], [activeSarCoverage, stage1Result]);

  const activeCoverage = COVERAGE_METRICS[coverageRange];

  return (
    <div className={`dashboard-page${collapsed ? " sidebar-collapsed" : ""}`}>
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <Link className="dashboard-brand" to="/">
            <span>
              <Waves size={25} />
            </span>
            <b>OilTrace</b>
            <small>SPILL INTELLIGENCE</small>
          </Link>
          <div className="sidebar-label">OPERATIONS</div>
        </div>
        <nav className="sidebar-nav">
          {navigation.map(([Icon, label, path]) => (
            <Link
              className={location.pathname === path ? "active" : ""}
              to={path}
              key={label}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="watch-status">
            <small>WATCH STATUS</small>
            <b>
              <i /> All feeds nominal
            </b>
            <span>Scheduled Sentinel-1 pass reference: 12-day orbital cycle (Demonstration timing)</span>
          </div>
          <SidebarAccountMenu user={user} onSignOut={handleSignOut} />
        </div>
      </aside>
      <main className="dashboard-content">
        <header className="dashboard-topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <Menu size={19} />
          </button>
          <div className="dashboard-search-wrap">
            <div className="dashboard-search">
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search incidents, vessels, zones, coordinates..."
              />
            </div>
            {suggestions.length > 0 && (
              <div className="search-suggestions">
                {suggestions.map(([title, detail, path]) => (
                  <button
                    onClick={() => openSearchResult(path)}
                    key={`${title}-${path}`}
                  >
                    <Search size={14} />
                    <span>
                      <b>{title}</b>
                      <small>{detail}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="dashboard-date">
            <CalendarDays size={16} /> {dateString} · {timeString} UTC
          </div>
          <span className="alert-badge">
            <i /> Tier 3 active
          </span>
          <ThemeToggle />
          <button
            className="notification-button"
            onClick={() => navigate("/dashboard/alerts")}
            aria-label="Notifications"
          >
            <Bell size={19} />
            <i />
          </button>
          <button
            className="profile"
            onClick={() => navigate("/dashboard/profile")}
            aria-label="Open profile"
          >
            <UserAvatar user={user} size="small" />
            <div>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
          </button>
        </header>
        <div className="dashboard-inner">
          {children ?? (
            <>
              <motion.div
                className="dashboard-heading"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div>
                  <small>OPERATIONAL WATCH · WEST &amp; EAST COAST</small>
                  <h1>Incident overview</h1>
                  <p>
                    {hasActiveDetection
                      ? `Active investigation: Stage ${activeStage?.toUpperCase() ?? "1"} · Detection point: ${detectionDetails.latitude || "21.28"}° N, ${detectionDetails.longitude || "72.45"}° E.`
                      : "Three demonstration scenarios under operational watch. Lead scenario: OSI-2418 (Gulf of Khambhat)."}
                  </p>
                </div>
                <div className="heading-actions">
                  <button onClick={() => navigate("/dashboard/gis-command-map")}>
                    <Navigation size={17} /> Command map
                  </button>
                  <button onClick={() => navigate("/dashboard/satellite-radar")}>
                    <Radar size={17} /> New investigation
                  </button>
                  <button
                    className="primary-action"
                    onClick={() => navigate("/dashboard/spill-forecasting")}
                  >
                    <Plus size={18} /> New spill forecast
                  </button>
                </div>
              </motion.div>
              <div className="dash-kpi-grid">
                {kpis.map((item, index) => (
                  <KpiCard item={item} index={index} key={item[0]} />
                ))}
              </div>
              <div className="dashboard-grid">
                <section className="dashboard-card map-card">
                  <div className="card-header">
                    <div>
                      <h2>Maritime monitoring — Gulf of Khambhat</h2>
                      <p>
                        Sentinel-1 C-Band baseline scenario · Estuarine mudflats &amp; coastal patrol zone
                      </p>
                    </div>
                    {hasActiveDetection ? (
                      <span className="investigation-pill">Active Investigation</span>
                    ) : (
                      <span className="scenario-pill">Sample Scenario · OSI-2418</span>
                    )}
                  </div>
                  <DashboardMaritimeMap />
                  <div className="map-footer">
                    <span>
                      <i className="legend-slick" /> Slick extent (~4.1 km²)
                    </span>
                    <span>
                      <i className="legend-reserve" /> ESI 9 Mangrove Reserve
                    </span>
                    <span>
                      <i className="legend-assets" /> Response asset (ICGS Samudra Pavak)
                    </span>
                    <b>
                      <Clock3 size={14} /> Data: Esri Canvas &amp; Indian Coastal Watch · Seeded Scenario
                    </b>
                  </div>
                </section>
                <section className="dashboard-card risk-card">
                  <div className="card-header">
                    <div>
                      <h2>Coastal risk &amp; exposure assessment</h2>
                      <p>OilTrace Baseline Risk Model · NOAA ESI index &amp; Metocean factors</p>
                    </div>
                    <ShieldCheck className="risk-icon" size={22} />
                  </div>
                  <div className="risk-list">
                    <RiskBar
                      label="Shoreline proximity impact"
                      place="Hazira / Suvali coastline (~12 km down-drift)"
                      value={78}
                      valueLabel="High (~12 km)"
                      color="red"
                    />
                    <RiskBar
                      label="Ecological Sensitivity Index"
                      place="Gulf of Khambhat Mangrove Reserve (Estuarine mudflats)"
                      value={90}
                      valueLabel="ESI 9 / 10"
                      color="amber"
                    />
                    <RiskBar
                      label="Estimated containment window"
                      place="Calculated from ~1.2–1.5 km/h surface drift over 12 km gap"
                      value={45}
                      valueLabel="~8 – 10 hrs"
                      color="blue"
                    />
                  </div>
                  <div className="risk-footer">
                    <span>Overall baseline risk index</span>
                    <strong>
                      HIGH <small>74/100 · Documented heuristic</small>
                    </strong>
                  </div>
                  <p className="risk-methodology-note">
                    Deterministic baseline score based on 12 km coastal distance, 420 m³ volume, and seasonal onshore current. Not an uncalibrated probability distribution.
                  </p>
                </section>
              </div>
              <div className="dashboard-grid lower-grid">
                <section className="dashboard-card incidents-card">
                  <div className="card-header">
                    <div>
                      <h2>Recent incidents</h2>
                      <p>Demonstration watch · 3 active coastal scenarios</p>
                    </div>
                    <button
                      className="card-link"
                      onClick={() => navigate("/dashboard/gis-command-map")}
                      title="View all incidents on GIS Command Map"
                    >
                      View all
                    </button>
                  </div>
                  {incidents.map(({ id, place, time, severity, color, colorDark }) => (
                    <button
                      className="incident-row"
                      onClick={() => navigate("/dashboard/gis-command-map")}
                      key={id}
                      title={`Inspect ${id} (${place}) on GIS Command Map`}
                    >
                      <span className="incident-dot" style={{ background: color }} />
                      <div>
                        <b>
                          {id} · {place}
                        </b>
                        <small>{time}</small>
                      </div>
                      <em style={{ color: theme === "dark" ? colorDark : color }}>{severity}</em>
                    </button>
                  ))}
                </section>
                <section className="dashboard-card analytics-card">
                  <div className="card-header">
                    <div>
                      <h2>Coverage analytics</h2>
                      <p>Sentinel-1 SAR sensor revisit coverage · {activeCoverage.label}</p>
                    </div>
                    <div className="coverage-time-selector" role="group" aria-label="Coverage time window">
                      {["24h", "7d", "30d"].map((rangeKey) => (
                        <button
                          key={rangeKey}
                          type="button"
                          className={`coverage-time-btn ${coverageRange === rangeKey ? "active" : ""}`}
                          onClick={() => setCoverageRange(rangeKey)}
                        >
                          {rangeKey}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="chart-value">
                    <strong>{activeCoverage.percentage}</strong>
                    <span>
                      <Activity size={13} /> {activeCoverage.change} ({activeCoverage.passes})
                    </span>
                  </div>
                  <svg
                    className="analytics-chart"
                    viewBox="0 0 560 120"
                    preserveAspectRatio="none"
                  >
                    <path d={activeCoverage.pathD} />
                    <path
                      className="chart-area"
                      d={activeCoverage.areaD}
                    />
                  </svg>
                  <p className="coverage-footnote">
                    Denominator: 185,000 km² priority Indian coastal surveillance corridor. Numerator: Area imaged by Sentinel-1 SAR passes ({activeCoverage.footprint}).
                  </p>
                </section>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
