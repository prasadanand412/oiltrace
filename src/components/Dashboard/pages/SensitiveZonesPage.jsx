import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Database,
  ExternalLink,
  Eye,
  Filter,
  Info,
  Layers,
  Leaf,
  MapPin,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Waves,
  X,
} from "lucide-react";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import {
  SensitiveZonesGisMap,
  SENSITIVE_COASTAL_ZONES,
} from "./SensitiveZonesGisMap";
import { formatCoordinateWithHemisphere } from "../../../utils/coordinates";

const HABITAT_TABS = [
  "All Habitats",
  "Mangrove Habitats",
  "Coral Reefs",
  "Marine Sanctuaries",
  "Estuaries & Lagoons",
];

export function SensitiveZonesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("All Habitats");
  const [selectedZone, setSelectedZone] = useState(SENSITIVE_COASTAL_ZONES[0]); // Default to Gulf of Kutch for immediate context

  function handleSelectZone(zone) {
    setSelectedZone(zone);
  }

  function handleSimulateTowardsZone(zone) {
    if (!zone) return;
    navigate("/dashboard/spill-forecasting");
  }

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="ECOLOGICAL ASSET MANAGEMENT"
        title="Sensitive Coastal Zones & Protected Habitats"
        text="Authentic coastal boundary polygons, NOAA/IMO Environmental Sensitivity Index (ESI) ratings, and incident protection countermeasures."
        action={
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              className="module-action"
              onClick={() => setSelectedZone(null)}
              style={{ background: "transparent", border: "1px solid #cbd5e1" }}
            >
              <RotateCcw size={16} /> Clear selection
            </button>
            <button
              className="module-action"
              onClick={() => navigate("/dashboard/gis-command-map")}
              style={{ background: "#0877be", color: "#ffffff", border: "none" }}
            >
              <Layers size={16} /> Open Command Map
            </button>
          </div>
        }
      />

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Habitat Category Tabs */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "10px 16px",
            borderRadius: "12px",
            background: "rgba(148, 163, 184, 0.08)",
            border: "1px solid rgba(148, 163, 184, 0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Filter size={14} /> HABITAT FILTER:
            </span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {HABITAT_TABS.map((tab) => {
                const isActive = activeTab === tab;
                let count = 0;
                if (tab === "All Habitats") count = SENSITIVE_COASTAL_ZONES.length;
                else {
                  count = SENSITIVE_COASTAL_ZONES.filter((z) => {
                    if (tab === "Mangrove Habitats") return z.category === "Mangrove Habitats" || z.subCategory.includes("Mangrove");
                    if (tab === "Coral Reefs") return z.category === "Coral Reefs" || z.subCategory.includes("Coral");
                    if (tab === "Marine Sanctuaries") return z.category === "Marine Sanctuaries" || z.designation.includes("Sanctuary");
                    if (tab === "Estuaries & Lagoons") return z.category === "Estuaries & Lagoons" || z.subCategory.includes("Lagoon") || z.subCategory.includes("Estuarine");
                    return true;
                  }).length;
                }

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: isActive ? "1px solid #9333ea" : "1px solid rgba(148, 163, 184, 0.3)",
                      background: isActive ? "#9333ea" : "transparent",
                      color: isActive ? "#ffffff" : "inherit",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {tab}
                    <span
                      style={{
                        fontSize: "10px",
                        padding: "1px 6px",
                        borderRadius: "10px",
                        background: isActive ? "rgba(255, 255, 255, 0.25)" : "rgba(148, 163, 184, 0.2)",
                        color: isActive ? "#ffffff" : "inherit",
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ fontSize: "11px", color: "#64748b" }}>
            Standards: <strong>NOAA Technical Memorandum NOS OR&R 26 / MoEFCC CRZ-I</strong>
          </div>
        </div>

        {/* Map & Vulnerability Profile Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: selectedZone ? "1fr 380px" : "1fr",
            gap: "18px",
            alignItems: "start",
          }}
        >
          {/* Leaflet Sensitivity Map */}
          <div style={{ minHeight: "580px", height: "640px" }}>
            <SensitiveZonesGisMap
              activeCategory={activeTab}
              selectedZoneId={selectedZone?.id}
              onSelectZone={handleSelectZone}
            />
          </div>

          {/* Environmental Vulnerability Dossier Panel */}
          {selectedZone && (
            <div
              style={{
                padding: "22px",
                borderRadius: "14px",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                background: "rgba(148, 163, 184, 0.05)",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                maxHeight: "640px",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: "10px",
                        background: selectedZone.esi === 10 ? "#f3e8ff" : "#fce7f3",
                        color: selectedZone.esi === 10 ? "#6b21a8" : "#9d174d",
                      }}
                    >
                      ESI {selectedZone.esi} / 10 · {selectedZone.esi === 10 ? "MOST VULNERABLE" : "HIGH VULNERABILITY"}
                    </span>
                    <small style={{ fontSize: "11px", color: "#64748b" }}>{selectedZone.state}</small>
                  </div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, lineHeight: 1.3 }}>
                    {selectedZone.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedZone(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: "4px" }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Nearest Active Spill Alert Banner */}
              {selectedZone.nearestIncident && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: selectedZone.nearestIncident.distKm < 50 ? "rgba(220, 38, 38, 0.1)" : "rgba(217, 119, 6, 0.08)",
                    border: `1px solid ${selectedZone.nearestIncident.distKm < 50 ? "rgba(220, 38, 38, 0.3)" : "rgba(217, 119, 6, 0.25)"}`,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    fontSize: "11px",
                  }}
                >
                  <AlertTriangle size={16} style={{ color: selectedZone.nearestIncident.distKm < 50 ? "#dc2626" : "#d97706", flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong>Proximity Alert: </strong>
                    Located <strong>{selectedZone.nearestIncident.distKm} km</strong> from incident{" "}
                    <strong>{selectedZone.nearestIncident.id}</strong> ({selectedZone.nearestIncident.name}).
                  </div>
                </div>
              )}

              {/* Detailed Breakdown */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                <div>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Legal Protected Designation
                  </span>
                  <div style={{ fontWeight: 600 }}>{selectedZone.designation}</div>
                </div>

                <div>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Shoreline & Habitat Classification
                  </span>
                  <div>{selectedZone.shorelineType}</div>
                </div>

                <div>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Keystone Exposed Species
                  </span>
                  <div style={{ color: "#0877be", fontWeight: 500 }}>{selectedZone.keystoneSpecies}</div>
                </div>

                <div>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    Oil Retention & Persistence Assessment
                  </span>
                  <div style={{ color: "#64748b", fontSize: "11px", lineHeight: 1.45 }}>
                    {selectedZone.persistenceAssessment}
                  </div>
                </div>

                <hr style={{ border: 0, borderTop: "1px solid #e2e8f0", margin: "2px 0" }} />

                {/* Countermeasures Protocol */}
                <div>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#9333ea", textTransform: "uppercase" }}>
                    Mandatory Response Countermeasures
                  </span>
                  <div style={{ marginTop: "6px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px" }}>
                    <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(147, 51, 234, 0.08)" }}>
                      <strong>Booming Strategy:</strong> {selectedZone.boomingPriority}
                    </div>
                    <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(220, 38, 38, 0.08)", color: "#b91c1c" }}>
                      <strong>Dispersant Rule:</strong> {selectedZone.dispersantRule}
                    </div>
                    <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(148, 163, 184, 0.1)" }}>
                      <strong>Cleanup Tactic:</strong> {selectedZone.cleanupMethod}
                    </div>
                  </div>
                </div>

                {/* Coordinate metadata */}
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                  <span>Centroid: </span>
                  <strong style={{ fontFamily: "monospace" }}>
                    {formatCoordinateWithHemisphere(selectedZone.center[0], "lat", 4)}, {formatCoordinateWithHemisphere(selectedZone.center[1], "lon", 4)}
                  </strong>
                </div>

                {/* Action button */}
                <button
                  type="button"
                  className="module-action"
                  onClick={() => handleSimulateTowardsZone(selectedZone)}
                  style={{
                    marginTop: "8px",
                    background: "#9333ea",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={14} /> Model Drift in Spill Forecasting <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Transparent Dataset Attribution Footer */}
        <div
          style={{
            padding: "12px 18px",
            borderRadius: "10px",
            background: "rgba(148, 163, 184, 0.06)",
            border: "1px solid rgba(148, 163, 184, 0.18)",
            fontSize: "11px",
            color: "#64748b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Database size={14} style={{ color: "#0877be" }} />
            <span>
              <strong>Scientific & Regulatory Attribution:</strong> Coastal boundary polygons derived from Ministry of Environment, Forest and Climate Change (MoEFCC) Marine Protected Areas Registry & Wildlife Institute of India (WII).
            </span>
          </div>
          <div>
            Sensitivity ranking follows <strong>NOAA Environmental Sensitivity Index (ESI) Guidelines</strong>.
          </div>
        </div>
      </div>
    </Dashboard>
  );
}
