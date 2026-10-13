import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Compass,
  Database,
  ExternalLink,
  Eye,
  Filter,
  Layers,
  Leaf,
  MapPin,
  RefreshCw,
  RotateCcw,
  Shield,
  Ship,
  X,
} from "lucide-react";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import {
  CommandGisMap,
  COMMAND_INCIDENTS,
  COMMAND_SENSITIVE_ZONES,
  COMMAND_ASSETS,
} from "./CommandGisMap";
import { formatCoordinateWithHemisphere } from "../../../utils/coordinates";

const LAYER_OPTIONS = ["All layers", "Incidents", "Sensitivity", "Assets"];

export function GISCommandMapPage() {
  const navigate = useNavigate();
  const [activeLayer, setActiveLayer] = useState("All layers");
  const [selectedEntity, setSelectedEntity] = useState(null);

  const incidentsCount = COMMAND_INCIDENTS.length;
  const sensitiveCount = COMMAND_SENSITIVE_ZONES.length;
  const assetsCount = COMMAND_ASSETS.length;

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="GEOSPATIAL OPERATIONS"
        title="Maritime GIS Command Map"
        text="Operational maritime surface combining active oil slick detections, high-value coastal ecosystems, and response assets."
        action={
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              className="module-action"
              onClick={() => setSelectedEntity(null)}
              title="Clear selection"
              style={{ background: "transparent", border: "1px solid #cbd5e1" }}
            >
              <RotateCcw size={16} /> Reset focus
            </button>
            <button
              className="module-action"
              onClick={() => navigate("/dashboard/satellite-radar")}
              style={{ background: "#0877be", color: "#ffffff", border: "none" }}
            >
              <Activity size={16} /> New SAR detection
            </button>
          </div>
        }
      />

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Layer Filter Toolbar */}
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
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Filter size={14} /> FILTER LAYERS:
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              {LAYER_OPTIONS.map((item) => {
                const isActive = activeLayer === item;
                let count = 0;
                if (item === "All layers") count = incidentsCount + sensitiveCount + assetsCount;
                if (item === "Incidents") count = incidentsCount;
                if (item === "Sensitivity") count = sensitiveCount;
                if (item === "Assets") count = assetsCount;

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setActiveLayer(item)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: isActive ? "1px solid #0877be" : "1px solid rgba(148, 163, 184, 0.3)",
                      background: isActive ? "#0877be" : "transparent",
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
                    {item}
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
            Showing <strong>{activeLayer === "All layers" ? "all maritime layers" : activeLayer}</strong> on Esri World Canvas
          </div>
        </div>

        {/* Map and Details Layout */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: selectedEntity ? "1fr 340px" : "1fr",
            gap: "18px",
            alignItems: "start",
          }}
        >
          {/* Main Leaflet Map Surface */}
          <div style={{ minHeight: "580px", height: "620px" }}>
            <CommandGisMap
              activeLayer={activeLayer}
              onSelectEntity={setSelectedEntity}
            />
          </div>

          {/* Interactive Selected Entity Side Panel */}
          {selectedEntity && (
            <div
              style={{
                padding: "20px",
                borderRadius: "14px",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                background: "rgba(148, 163, 184, 0.05)",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                animation: "fadeIn 0.2s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <small style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", color: "#0877be" }}>
                    {selectedEntity.kind.toUpperCase()} TELEMETRY
                  </small>
                  <h3 style={{ margin: "2px 0 0", fontSize: "16px", fontWeight: 700 }}>
                    {selectedEntity.data.name || selectedEntity.data.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEntity(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: "4px" }}
                >
                  <X size={18} />
                </button>
              </div>

              {selectedEntity.kind === "incident" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Incident ID:</span>
                    <b style={{ color: selectedEntity.data.color }}>{selectedEntity.data.id}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Severity Level:</span>
                    <b>{selectedEntity.data.severity}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Estimated Spill:</span>
                    <b>{selectedEntity.data.volume}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Detection:</span>
                    <span>{selectedEntity.data.detected}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Coordinates:</span>
                    <span style={{ fontFamily: "monospace" }}>
                      {formatCoordinateWithHemisphere(selectedEntity.data.lat, "lat", 4)}, {formatCoordinateWithHemisphere(selectedEntity.data.lon, "lon", 4)}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Drift Heading:</span>
                    <span>{selectedEntity.data.heading}</span>
                  </div>
                  <div style={{ marginTop: "4px", padding: "8px", borderRadius: "6px", background: "rgba(8, 119, 190, 0.08)", fontSize: "11px" }}>
                    <strong>Response Status:</strong> {selectedEntity.data.response}
                  </div>
                  <button
                    type="button"
                    className="module-action"
                    onClick={() => navigate("/dashboard/particle-backtracking")}
                    style={{
                      marginTop: "6px",
                      background: "#0877be",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    Run Particle Backtracking <ArrowRight size={14} />
                  </button>
                </div>
              )}

              {selectedEntity.kind === "sensitivity" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>NOAA ESI Ranking:</span>
                    <b style={{ color: selectedEntity.data.color }}>ESI {selectedEntity.data.esi} / 10</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Habitat Category:</span>
                    <b>{selectedEntity.data.type}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Approx. Center:</span>
                    <span style={{ fontFamily: "monospace" }}>
                      {formatCoordinateWithHemisphere(selectedEntity.data.lat, "lat", 4)}, {formatCoordinateWithHemisphere(selectedEntity.data.lon, "lon", 4)}
                    </span>
                  </div>
                  <div style={{ marginTop: "4px", padding: "8px", borderRadius: "6px", background: "rgba(147, 51, 234, 0.08)", fontSize: "11px" }}>
                    <strong>Ecological Profile:</strong> {selectedEntity.data.vulnerability}
                  </div>
                  <button
                    type="button"
                    className="module-action"
                    onClick={() => navigate("/dashboard/sensitive-zones")}
                    style={{
                      marginTop: "6px",
                      background: "#9333ea",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    View Sensitivity Details <ArrowRight size={14} />
                  </button>
                </div>
              )}

              {selectedEntity.kind === "asset" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Vessel Type:</span>
                    <b>{selectedEntity.data.type}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Status:</span>
                    <b style={{ color: "#0284c7" }}>{selectedEntity.data.status}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Current Speed:</span>
                    <span>{selectedEntity.data.speed}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Commanding Agency:</span>
                    <span>{selectedEntity.data.operator}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Position:</span>
                    <span style={{ fontFamily: "monospace" }}>
                      {formatCoordinateWithHemisphere(selectedEntity.data.lat, "lat", 4)}, {formatCoordinateWithHemisphere(selectedEntity.data.lon, "lon", 4)}
                    </span>
                  </div>
                  <div style={{ marginTop: "4px", padding: "8px", borderRadius: "6px", background: "rgba(2, 132, 199, 0.08)", fontSize: "11px" }}>
                    <strong>Capabilities:</strong> {selectedEntity.data.capabilities}
                  </div>
                  <button
                    type="button"
                    className="module-action"
                    onClick={() => navigate("/dashboard/incident-workflow")}
                    style={{
                      marginTop: "6px",
                      background: "#0284c7",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    Open Incident Workflow <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Dashboard>
  );
}
