import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Database,
  ExternalLink,
  Info,
  Layers,
  Leaf,
  Map,
  Radio,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Waves,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";

const fade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35 },
};

const CAPABILITY_CATALOG = [
  {
    id: "operational-intelligence",
    title: "Operational Intelligence Pipeline",
    shortTitle: "Operational intelligence",
    category: "FLAGSHIP PIPELINE",
    icon: Activity,
    status: "Operational",
    statusVariant: "success",
    summary:
      "End-to-end incident investigation connecting SAR anomaly detection, met-ocean particle backtracking, and AIS vessel attribution into one auditable workflow.",
    inputs: [
      "Sentinel-1 GRD Synthetic Aperture Radar imagery (VV / VH polarization bands)",
      "Open-Meteo real-time surface wind and ocean current vectors",
      "AIS vessel position history (MMSI, IMO, speed over ground, heading)",
    ],
    outputs: [
      "Segmented oil slick polygon mask and coverage metrics",
      "Probabilistic origin area with 10-decimal precision coordinates",
      "Ranked suspect vessel dossier with distance and trajectory confidence scores",
    ],
    dependencies: [
      "FastAPI inference backend (/detect, /backtrack, /attribution)",
      "Open-Meteo Marine REST API",
      "Leaflet GIS geospatial engine with Esri maritime tiles",
    ],
    route: "/dashboard/satellite-radar",
    actionLabel: "Launch 3-Stage Investigation",
    ready: true,
  },
  {
    id: "spill-forecasting",
    title: "Lagrangian Spill Forecasting",
    shortTitle: "Spill forecasting",
    category: "DISPERSION & TRANSPORT",
    icon: Sparkles,
    status: "Operational Baseline",
    statusVariant: "primary",
    summary:
      "Forward ensemble forecasting modeling 48-hour oil slick transport driven by wind leeway and ocean current vectors.",
    inputs: [
      "Spill release coordinates [Latitude, Longitude] with 10-decimal precision",
      "Release volume (tons) and crude oil API gravity",
      "Surface wind speed (km/h) and direction, surface current velocity and heading",
      "Forecast horizon (default 48 hours, range 1-72h)",
    ],
    outputs: [
      "250-particle GeoJSON plume representing dispersion cloud",
      "48-hour forward drift trajectory centerline",
      "Heuristic risk score (0-100%) and severity rating (LOW/MEDIUM/HIGH/CRITICAL)",
    ],
    dependencies: [
      "Backend simulation service (/simulate)",
      "Risk prediction service (/predict)",
      "Open-Meteo Marine & Weather API for live met-ocean fetching",
    ],
    route: "/dashboard/spill-forecasting",
    actionLabel: "Open Spill Forecasting",
    ready: true,
  },
  {
    id: "gis-command",
    title: "Composable Maritime GIS Layers",
    shortTitle: "Composable map layers",
    category: "SPATIAL OPERATIONS",
    icon: Map,
    status: "Operational",
    statusVariant: "success",
    summary:
      "Interactive maritime GIS canvas rendering real incident coordinates, coastal sensitivity zones, and deployed response assets with live layer toggles.",
    inputs: [
      "Active incident coordinates (OSI-2418, OSI-2417, OSI-2412)",
      "Coastal sensitivity zones with NOAA ESI classifications (ESI 8-10)",
      "Response fleet telemetry (ICGS Samudra Pavak, GEOSENCE GF-02 ASV, ICGS Vajra)",
    ],
    outputs: [
      "Real geographic Leaflet basemap with Esri Canvas light & dark tiles",
      "Layer toggles (All layers, Incidents, Sensitivity, Assets)",
      "Interactive feature popups with operational status and telemetry",
    ],
    dependencies: [
      "Leaflet 1.9+ WebGIS library",
      "Esri World Canvas tile service (ArcGIS Online)",
    ],
    route: "/dashboard/gis-command-map",
    actionLabel: "Open GIS Command Map",
    ready: true,
  },
  {
    id: "met-ocean",
    title: "Met-Ocean Real-Time Ingestion",
    shortTitle: "Met-ocean ingestion",
    category: "ENVIRONMENTAL DATA",
    icon: Waves,
    status: "Live External Feed",
    statusVariant: "info",
    summary:
      "Automated retrieval of surface weather and oceanographic current fields from global forecast models for physics-based transport modeling.",
    inputs: [
      "Target coordinate pair [Latitude, Longitude]",
      "Observation timestamp (UTC ISO format)",
    ],
    outputs: [
      "10m wind speed (km/h) and direction (°)",
      "Ocean surface current velocity (km/h) and direction (°)",
      "Sea surface temperature (°C) and 2m ambient air temperature",
    ],
    dependencies: [
      "Open-Meteo Forecast API (api.open-meteo.com)",
      "Open-Meteo Marine API (marine-api.open-meteo.com)",
      "Backend environment caching service (/environment)",
    ],
    route: "/dashboard/particle-backtracking",
    actionLabel: "Inspect Ingestion in Stage 2",
    ready: true,
  },
  {
    id: "sensitive-zones",
    title: "Coastal Sensitivity Assessment",
    shortTitle: "Sensitive coastal zones",
    category: "ECOLOGICAL PROTECTION",
    icon: Leaf,
    status: "Operational",
    statusVariant: "success",
    summary:
      "Authentic coastal environmental sensitivity map featuring real polygon boundaries for marine protected areas and NOAA/IMO ESI classifications.",
    inputs: [
      "Protected marine polygon coordinates (Gulf of Kutch, Sundarbans, Khambhat, Pulicat, Gahirmatha)",
      "Habitat classifications (Mangrove delta, Coral reef, Mudflat, Lagoon)",
      "NOAA Environmental Sensitivity Index (ESI 1-10)",
    ],
    outputs: [
      "Boundary polygons with ESI color hierarchy",
      "Ecological vulnerability dossiers and keystone species warnings",
      "Dispersant exclusion protocols and priority containment guidelines",
    ],
    dependencies: [
      "MoEFCC & Wildlife Institute of India protected area inventories",
      "NOAA Office of Response and Restoration ESI guidelines",
    ],
    route: "/dashboard/sensitive-zones",
    actionLabel: "Open Sensitive Zones Map",
    ready: true,
  },
  {
    id: "reporting",
    title: "Agency-Ready Dossier & Reports",
    shortTitle: "Agency-ready reporting",
    category: "COMPLIANCE & AUDIT",
    icon: Database,
    status: "Operational",
    statusVariant: "success",
    summary:
      "Automated generation of audit-ready incident reports and command briefings for maritime coast guard and regulatory agencies.",
    inputs: [
      "Active investigation state (SAR detection area, slick coordinates)",
      "Stage 2 hindcast origin polygon and met-ocean forcing conditions",
      "Stage 3 ranked vessel attribution list and confidence scores",
    ],
    outputs: [
      "Standardized incident dossier with tamper-evident audit trail",
      "Printable executive command briefing with embedded GIS charts",
      "Data export in structured JSON / GeoJSON formats",
    ],
    dependencies: [
      "InvestigationContext shared application state",
      "Browser Print & PDF generator",
    ],
    route: "/dashboard/analytics",
    actionLabel: "Open Analytics & Reports",
    ready: true,
  },
  {
    id: "opendrift-cmems",
    title: "Copernicus 3D OceanDrift Model",
    shortTitle: "3D Hydrodynamic Drift",
    category: "ADVANCED SIMULATION",
    icon: Radio,
    status: "Experimental / Planned",
    statusVariant: "warning",
    summary:
      "Full hydrodynamic 3D particle transport simulation integrated with Copernicus Marine Service (CMEMS) netCDF currents and oil weathering kinetics.",
    inputs: [
      "Copernicus CMEMS 3D ocean velocity netCDF fields",
      "ECMWF atmospheric boundary layer wind vectors",
      "Oil weathering properties (evaporative loss, emulsification, vertical dispersion)",
    ],
    outputs: [
      "Sub-surface droplet distribution depth profiles",
      "Chemical weathering decay curves",
      "Coastline stranding mass balance",
    ],
    dependencies: [
      "CMEMS API authentication and high-bandwidth netCDF download cache",
      "Python OpenDrift library and NetCDF4 C runtime",
    ],
    route: null,
    actionLabel: "Requires CMEMS Data Pack",
    ready: false,
    disabledExplanation:
      "The full 3D OpenDrift physics pipeline code exists in the repository (ml/drift_trace/model.py), but requires external Copernicus Marine Service (CMEMS) netCDF downloads and C runtime libraries not loaded in this lightweight web deployment. The operational web engine currently runs the validated 2D Lagrangian baseline model.",
  },
];

export function CoreFeaturesPage() {
  const navigate = useNavigate();
  const [selectedCapability, setSelectedCapability] = useState(null);

  const featuredCapability = CAPABILITY_CATALOG[0]; // Operational Intelligence Pipeline

  function handleOpenCapability(cap) {
    setSelectedCapability(cap);
  }

  function handleNavigate(route) {
    if (route) {
      navigate(route);
    }
  }

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="PLATFORM / CORE FEATURES"
        title="Tools built for decisive response"
        text="Audited platform capabilities, transparent data contracts, and direct workflow access."
        action={
          <button
            className="module-action"
            onClick={() => navigate("/dashboard/settings")}
            title="Configure platform settings and API endpoints"
          >
            <SlidersHorizontal size={16} /> Configure
          </button>
        }
      />

      {/* Featured Showcase */}
      <div className="feature-showcase">
        <div className="feature-focus">
          <span className="module-icon">
            <Activity size={24} />
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "8px 0" }}>
            <small style={{ fontWeight: 700, letterSpacing: "0.08em", color: "#0877be" }}>
              RECOMMENDED WORKFLOW
            </small>
            <span
              style={{
                fontSize: "10px",
                fontWeight: 600,
                padding: "2px 8px",
                borderRadius: "12px",
                background: "#dcfce7",
                color: "#166534",
              }}
            >
              Operational
            </span>
          </div>
          <h2>{featuredCapability.shortTitle}</h2>
          <p>{featuredCapability.summary}</p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "16px" }}>
            <button
              className="module-action"
              onClick={() => handleOpenCapability(featuredCapability)}
              style={{ background: "#0877be", color: "#ffffff", border: "none" }}
            >
              Explore capability <ChevronRight size={16} />
            </button>
            <button
              className="module-action"
              onClick={() => handleNavigate(featuredCapability.route)}
              style={{ background: "transparent", border: "1px solid #cbd5e1" }}
            >
              Launch Stage 1 <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Capability Catalog Grid */}
        <div className="feature-list-grid" style={{ gridTemplateColumns: "1fr" }}>
          {CAPABILITY_CATALOG.slice(1).map((item, index) => {
            const Icon = item.icon;
            const isReady = item.ready;
            const badgeBg =
              item.statusVariant === "success"
                ? "#dcfce7"
                : item.statusVariant === "info"
                ? "#e0f2fe"
                : item.statusVariant === "warning"
                ? "#fef3c7"
                : "#dbeafe";
            const badgeColor =
              item.statusVariant === "success"
                ? "#166534"
                : item.statusVariant === "info"
                ? "#0369a1"
                : item.statusVariant === "warning"
                ? "#92400e"
                : "#1d4ed8";

            return (
              <motion.div
                className="feature-list-item"
                {...fade}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                key={item.id}
                onClick={() => handleOpenCapability(item)}
                style={{
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "14px",
                  padding: "16px 18px",
                  borderRadius: "12px",
                  transition: "all 0.2s ease",
                }}
              >
                <div
                  style={{
                    padding: "8px",
                    borderRadius: "8px",
                    background: isReady ? "rgba(8, 119, 190, 0.1)" : "rgba(148, 163, 184, 0.15)",
                    color: isReady ? "#0877be" : "#64748b",
                    flexShrink: 0,
                    marginTop: "2px",
                  }}
                >
                  <Icon size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                    <b style={{ fontSize: "14px", color: "inherit" }}>{item.shortTitle}</b>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 600,
                        padding: "2px 7px",
                        borderRadius: "10px",
                        background: badgeBg,
                        color: badgeColor,
                      }}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p style={{ margin: "2px 0 8px", fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>
                    {item.summary}
                  </p>
                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#0877be",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      Inspect specification <ChevronRight size={13} />
                    </span>
                    {isReady && item.route && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigate(item.route);
                        }}
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#16a34a",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          cursor: "pointer",
                        }}
                      >
                        Open tool <ExternalLink size={12} />
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Capability Specification Modal / Dialog */}
      <AnimatePresence>
        {selectedCapability && (
          <div
            className="profile-modal-backdrop"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.65)",
              backdropFilter: "blur(4px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
            onClick={() => setSelectedCapability(null)}
          >
            <motion.div
              className="profile-modal"
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: "680px",
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                borderRadius: "16px",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
              }}
            >
              <div className="profile-modal-heading" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: "14px", borderBottom: "1px solid #e2e8f0" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <small style={{ fontWeight: 700, letterSpacing: "0.06em", color: "#0877be" }}>
                      {selectedCapability.category}
                    </small>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "12px",
                        background:
                          selectedCapability.statusVariant === "success"
                            ? "#dcfce7"
                            : selectedCapability.statusVariant === "info"
                            ? "#e0f2fe"
                            : selectedCapability.statusVariant === "warning"
                            ? "#fef3c7"
                            : "#dbeafe",
                        color:
                          selectedCapability.statusVariant === "success"
                            ? "#166534"
                            : selectedCapability.statusVariant === "info"
                            ? "#0369a1"
                            : selectedCapability.statusVariant === "warning"
                            ? "#92400e"
                            : "#1d4ed8",
                      }}
                    >
                      {selectedCapability.status}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>{selectedCapability.title}</h2>
                </div>
                <button
                  className="modal-close"
                  onClick={() => setSelectedCapability(null)}
                  aria-label="Close details"
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: "6px" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: "20px 0", display: "flex", flexDirection: "column", gap: "18px" }}>
                <div>
                  <h4 style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b", margin: "0 0 6px" }}>
                    Capability Overview
                  </h4>
                  <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.5, color: "inherit" }}>
                    {selectedCapability.summary}
                  </p>
                </div>

                {selectedCapability.statusNote && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: "10px",
                      background: selectedCapability.ready ? "rgba(8, 119, 190, 0.08)" : "rgba(245, 158, 11, 0.12)",
                      border: `1px solid ${selectedCapability.ready ? "rgba(8, 119, 190, 0.2)" : "rgba(245, 158, 11, 0.3)"}`,
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "10px",
                    }}
                  >
                    <Info size={18} style={{ color: selectedCapability.ready ? "#0877be" : "#d97706", flexShrink: 0, marginTop: "2px" }} />
                    <div style={{ fontSize: "12px", lineHeight: 1.45 }}>
                      <strong>Audit Status: </strong>
                      {selectedCapability.statusNote}
                    </div>
                  </div>
                )}

                <div>
                  <h4 style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b", margin: "0 0 8px" }}>
                    Technical Inputs
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "inherit", lineHeight: 1.6 }}>
                    {selectedCapability.inputs.map((inp, idx) => (
                      <li key={idx}>{inp}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b", margin: "0 0 8px" }}>
                    Operational Outputs
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "inherit", lineHeight: 1.6 }}>
                    {selectedCapability.outputs.map((out, idx) => (
                      <li key={idx}>{out}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b", margin: "0 0 8px" }}>
                    System Dependencies
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "inherit", lineHeight: 1.6 }}>
                    {selectedCapability.dependencies.map((dep, idx) => (
                      <li key={idx} style={{ fontFamily: "monospace", fontSize: "12px" }}>{dep}</li>
                    ))}
                  </ul>
                </div>

                {!selectedCapability.ready && selectedCapability.disabledExplanation && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: "10px",
                      background: "rgba(239, 68, 68, 0.08)",
                      border: "1px solid rgba(239, 68, 68, 0.25)",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "10px",
                    }}
                  >
                    <AlertCircle size={18} style={{ color: "#dc2626", flexShrink: 0, marginTop: "2px" }} />
                    <div style={{ fontSize: "12px", lineHeight: 1.45, color: "#b91c1c" }}>
                      <strong>Deployment Notice: </strong>
                      {selectedCapability.disabledExplanation}
                    </div>
                  </div>
                )}
              </div>

              <div className="profile-modal-actions" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", paddingTop: "14px", borderTop: "1px solid #e2e8f0" }}>
                <button
                  type="button"
                  className="modal-secondary"
                  onClick={() => setSelectedCapability(null)}
                  style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "transparent", cursor: "pointer" }}
                >
                  Close
                </button>
                {selectedCapability.ready && selectedCapability.route ? (
                  <button
                    type="button"
                    className="module-action"
                    onClick={() => {
                      const target = selectedCapability.route;
                      setSelectedCapability(null);
                      handleNavigate(target);
                    }}
                    style={{ background: "#0877be", color: "#ffffff", border: "none", padding: "8px 18px", borderRadius: "8px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    {selectedCapability.actionLabel} <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    style={{
                      padding: "8px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#f1f5f9",
                      color: "#94a3b8",
                      cursor: "not-allowed",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    Capability Inactive in Prototype
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Dashboard>
  );
}
