import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
  Compass,
  Layers,
  Maximize2,
  Navigation,
  Shield,
  Ship,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useTheme } from "../../../store/ThemeContext";
import { formatCoordinateWithHemisphere } from "../../../utils/coordinates";

const TILE_CONFIG = {
  light: {
    baseUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    refUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> &mdash; Esri, DeLorme, NAVTEQ',
    maxZoom: 16,
  },
  dark: {
    baseUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    refUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> &mdash; Esri, DeLorme, NAVTEQ',
    maxZoom: 16,
  },
};

export const COMMAND_INCIDENTS = [
  {
    id: "OSI-2418",
    name: "Gulf of Khambhat Slick",
    lat: 21.28,
    lon: 72.45,
    severity: "High",
    color: "#dc2626",
    volume: "420 m³ Heavy Crude",
    detected: "2h 14m ago",
    sensor: "Sentinel-1 SAR C-Band",
    status: "Active Investigation",
    heading: "315° NW (Drifting towards Bhavnagar)",
    response: "ICGS Samudra Pavak deployed with 500m containment boom",
  },
  {
    id: "OSI-2417",
    name: "Chennai Approaches Spill",
    lat: 13.12,
    lon: 80.35,
    severity: "Moderate",
    color: "#d97706",
    volume: "85 m³ Bunker C Fuel",
    detected: "5h 32m ago",
    sensor: "Optical + SAR Cross-Analysis",
    status: "Partially Contained",
    heading: "240° WSW (Nearshore littoral drift)",
    response: "Port skimmer craft operating; ICGS Vajra en route",
  },
  {
    id: "OSI-2412",
    name: "Sundarbans Outer Channel Sheen",
    lat: 21.75,
    lon: 88.5,
    severity: "Contained",
    color: "#16a34a",
    volume: "12 m³ Light Distillate",
    detected: "Yesterday",
    sensor: "Sentinel-2 MSI",
    status: "Monitoring Natural Dissipation",
    heading: "Dispersing along outer sandbar",
    response: "Coast Guard air-wing surveillance pass completed",
  },
];

export const COMMAND_SENSITIVE_ZONES = [
  {
    id: "SZ-01",
    name: "Gulf of Kutch Marine National Park",
    type: "Coral Reef & Mangrove Biosphere",
    esi: 10,
    lat: 22.45,
    lon: 69.6,
    color: "#9333ea",
    polygon: [
      [22.35, 69.45],
      [22.58, 69.52],
      [22.68, 70.05],
      [22.42, 70.18],
      [22.35, 69.45],
    ],
    vulnerability: "Extremely High (ESI 10). Coral reefs, mangrove nursery, dugong habitat. Chemical dispersants strictly barred.",
  },
  {
    id: "SZ-02",
    name: "Gulf of Khambhat Estuarine Flats",
    type: "Intertidal Mudflats & Salt Marshes",
    esi: 9,
    lat: 21.5,
    lon: 72.3,
    color: "#c026d3",
    polygon: [
      [21.25, 72.2],
      [21.75, 72.25],
      [22.1, 72.75],
      [21.65, 72.85],
      [21.25, 72.2],
    ],
    vulnerability: "High (ESI 9). Estuarine fisheries breeding mudflats and Narmada mouth tidal channels.",
  },
  {
    id: "SZ-03",
    name: "Sundarbans Biosphere Reserve",
    type: "Tidal Mangrove Delta (UNESCO Site)",
    esi: 10,
    lat: 21.8,
    lon: 88.6,
    color: "#9333ea",
    polygon: [
      [21.5, 88.2],
      [22.15, 88.35],
      [22.25, 89.1],
      [21.6, 89.15],
      [21.5, 88.2],
    ],
    vulnerability: "Extremely High (ESI 10). Tidal mangrove forests, royal bengal tiger habitat, Irrawaddy dolphins.",
  },
  {
    id: "SZ-04",
    name: "Pulicat Lake Bird Sanctuary",
    type: "Brackish Water Wetland Lagoon",
    esi: 8,
    lat: 13.6,
    lon: 80.2,
    color: "#0284c7",
    polygon: [
      [13.4, 80.12],
      [13.72, 80.22],
      [13.75, 80.35],
      [13.45, 80.28],
      [13.4, 80.12],
    ],
    vulnerability: "High (ESI 8). Greater flamingo wintering grounds, shallow brackish fish nursery.",
  },
  {
    id: "SZ-05",
    name: "Gahirmatha Marine Sanctuary",
    type: "Olive Ridley Sea Turtle Nesting Ground",
    esi: 9,
    lat: 20.7,
    lon: 87.05,
    color: "#c026d3",
    polygon: [
      [20.55, 86.85],
      [20.85, 86.95],
      [20.9, 87.2],
      [20.6, 87.15],
      [20.55, 86.85],
    ],
    vulnerability: "High (ESI 9). Mass nesting rookery for vulnerable Olive Ridley sea turtles.",
  },
];

export const COMMAND_ASSETS = [
  {
    id: "ASSET-01",
    name: "ICGS SAMUDRA PAVAK",
    type: "Pollution Control Vessel (PCV)",
    lat: 21.4,
    lon: 72.3,
    status: "On Station · Deploying Boom",
    speed: "8.4 kts",
    heading: "140° SE",
    capabilities: "500m ocean boom, 2x weir skimmers, 500 m³ holding tanks",
    operator: "Indian Coast Guard (West Command)",
  },
  {
    id: "ASSET-02",
    name: "GEOSENCE GF-02",
    type: "Autonomous Surface Vehicle (ASV)",
    lat: 21.15,
    lon: 72.6,
    status: "Active Optical / Fluorometer Calibration",
    speed: "4.2 kts",
    heading: "320° NW",
    capabilities: "Laser fluorosensor, oil film thickness sensor, sat-uplink",
    operator: "OilTrace Automated Survey Fleet",
  },
  {
    id: "ASSET-03",
    name: "ICGS VAJRA",
    type: "Offshore Patrol Vessel (OPV)",
    lat: 13.18,
    lon: 80.4,
    status: "En Route to OSI-2417 (ETA 35m)",
    speed: "18.5 kts",
    heading: "210° SSW",
    capabilities: "Dispersant spray booms, water cannons, fast rescue craft",
    operator: "Indian Coast Guard (East Command)",
  },
  {
    id: "ASSET-04",
    name: "TUG OCEAN DEFENDER",
    type: "Emergency Response & Towing Tug",
    lat: 9.96,
    lon: 76.22,
    status: "Standby at Cochin Anchorage",
    speed: "0.0 kts (Anchored)",
    heading: "N/A",
    capabilities: "Heavy towing, harbor booming, firefighting FiFi-1",
    operator: "Cochin Port Trust Response Unit",
  },
];

export function CommandGisMap({
  activeLayer = "All layers",
  onSelectEntity,
}) {
  const { theme, isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const refTileLayerRef = useRef(null);
  const layersGroupRef = useRef(null);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialConfig = isDark ? TILE_CONFIG.dark : TILE_CONFIG.light;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      minZoom: 3,
      maxZoom: 16,
    });

    const baseTileLayer = L.tileLayer(initialConfig.baseUrl, {
      attribution: initialConfig.attribution,
      maxZoom: initialConfig.maxZoom,
    }).addTo(map);

    const refTileLayer = L.tileLayer(initialConfig.refUrl, {
      maxZoom: initialConfig.maxZoom,
      pane: "overlayPane",
    }).addTo(map);

    L.control
      .attribution({
        position: "bottomright",
        prefix: false,
      })
      .addTo(map);

    baseTileLayerRef.current = baseTileLayer;
    refTileLayerRef.current = refTileLayer;
    layersGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Center on Indian Maritime Waters (North Arabian Sea & Bay of Bengal)
    map.setView([19.5, 77.0], 5);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseTileLayerRef.current = null;
      refTileLayerRef.current = null;
      layersGroupRef.current = null;
    };
  }, []);

  // Update tiles on theme change
  useEffect(() => {
    if (!baseTileLayerRef.current || !refTileLayerRef.current) return;
    const activeConfig = isDark ? TILE_CONFIG.dark : TILE_CONFIG.light;
    baseTileLayerRef.current.setUrl(activeConfig.baseUrl);
    refTileLayerRef.current.setUrl(activeConfig.refUrl);
  }, [isDark, theme]);

  // Render Features according to activeLayer filter
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const showIncidents = activeLayer === "All layers" || activeLayer === "Incidents";
    const showSensitivity = activeLayer === "All layers" || activeLayer === "Sensitivity";
    const showAssets = activeLayer === "All layers" || activeLayer === "Assets";

    const allBounds = [];

    // 1. Plot Incidents
    if (showIncidents) {
      COMMAND_INCIDENTS.forEach((inc) => {
        allBounds.push([inc.lat, inc.lon]);

        const marker = L.circleMarker([inc.lat, inc.lon], {
          radius: 9,
          color: inc.color,
          weight: 2.5,
          fillColor: inc.color,
          fillOpacity: 0.85,
        });

        // Pulsing alert ring for high incidents
        if (inc.severity === "High") {
          const ring = L.circleMarker([inc.lat, inc.lon], {
            radius: 18,
            color: inc.color,
            weight: 1.5,
            dashArray: "3, 3",
            fillOpacity: 0.1,
          });
          group.addLayer(ring);
        }

        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.45; min-width: 210px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <b style="color: ${inc.color}; font-size: 13px;">${inc.id}</b>
              <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 8px; background: ${inc.color}22; color: ${inc.color};">
                ${inc.severity.toUpperCase()}
              </span>
            </div>
            <div style="font-weight: 600; margin-bottom: 4px;">${inc.name}</div>
            <div><strong>Location:</strong> ${formatCoordinateWithHemisphere(inc.lat, "lat", 4)}, ${formatCoordinateWithHemisphere(inc.lon, "lon", 4)}</div>
            <div><strong>Volume:</strong> ${inc.volume}</div>
            <div><strong>Sensor:</strong> ${inc.sensor} (${inc.detected})</div>
            <div><strong>Heading:</strong> ${inc.heading}</div>
            <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #475569;">
              ${inc.response}
            </div>
          </div>
        `);

        marker.on("click", () => {
          if (onSelectEntity) onSelectEntity({ kind: "incident", data: inc });
        });

        group.addLayer(marker);
      });
    }

    // 2. Plot Sensitive Zones
    if (showSensitivity) {
      COMMAND_SENSITIVE_ZONES.forEach((zone) => {
        zone.polygon.forEach((pt) => allBounds.push(pt));

        const poly = L.polygon(zone.polygon, {
          color: zone.color,
          weight: 2,
          dashArray: "4, 4",
          fillColor: zone.color,
          fillOpacity: 0.15,
        });

        poly.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.45; min-width: 200px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <b style="color: ${zone.color}; font-size: 13px;">${zone.name}</b>
              <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 8px; background: ${zone.color}22; color: ${zone.color};">
                ESI ${zone.esi}
              </span>
            </div>
            <div><strong>Classification:</strong> ${zone.type}</div>
            <div style="margin-top: 4px; font-size: 11px; color: #475569;">
              ${zone.vulnerability}
            </div>
          </div>
        `);

        poly.on("click", () => {
          if (onSelectEntity) onSelectEntity({ kind: "sensitivity", data: zone });
        });

        group.addLayer(poly);
      });
    }

    // 3. Plot Response Assets
    if (showAssets) {
      COMMAND_ASSETS.forEach((asset) => {
        allBounds.push([asset.lat, asset.lon]);

        const marker = L.circleMarker([asset.lat, asset.lon], {
          radius: 8,
          color: "#0284c7",
          weight: 2.5,
          fillColor: "#38bdf8",
          fillOpacity: 0.9,
        });

        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.45; min-width: 210px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <b style="color: #0284c7; font-size: 13px;">${asset.name}</b>
              <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 8px; background: #e0f2fe; color: #0284c7;">
                ASSET
              </span>
            </div>
            <div><strong>Type:</strong> ${asset.type}</div>
            <div><strong>Status:</strong> ${asset.status}</div>
            <div><strong>Speed:</strong> ${asset.speed} (${asset.heading})</div>
            <div><strong>Operator:</strong> ${asset.operator}</div>
            <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #475569;">
              <strong>Equipped:</strong> ${asset.capabilities}
            </div>
          </div>
        `);

        marker.on("click", () => {
          if (onSelectEntity) onSelectEntity({ kind: "asset", data: asset });
        });

        group.addLayer(marker);
      });
    }
  }, [activeLayer, onSelectEntity]);

  function handleZoomIn() {
    mapInstanceRef.current?.zoomIn();
  }

  function handleZoomOut() {
    mapInstanceRef.current?.zoomOut();
  }

  function handleFitBounds() {
    // Reset to Indian Maritime region
    mapInstanceRef.current?.setView([19.5, 77.0], 5);
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "560px",
        overflow: "hidden",
        borderRadius: "14px",
      }}
    >
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "100%",
          minHeight: "560px",
          position: "relative",
          zIndex: 1,
        }}
      />

      {/* Map Control Buttons */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          zIndex: 1000,
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom in"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.92)",
            color: isDark ? "#f1f5f9" : "#1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
          }}
        >
          <ZoomIn size={16} />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom out"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.92)",
            color: isDark ? "#f1f5f9" : "#1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
          }}
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          onClick={handleFitBounds}
          title="Reset to maritime operational view"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.92)",
            color: isDark ? "#f1f5f9" : "#1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
          }}
        >
          <Compass size={16} />
        </button>
      </div>

      {/* Active Layer Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "16px",
          left: "16px",
          zIndex: 1000,
          padding: "10px 14px",
          borderRadius: "8px",
          background: isDark ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(4px)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          fontSize: "11px",
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          alignItems: "center",
        }}
      >
        <b style={{ textTransform: "uppercase", letterSpacing: "0.06em", color: "#0877be" }}>
          LAYER: {activeLayer}
        </b>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#dc2626", display: "inline-block" }} />
          High Alert Spill
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#d97706", display: "inline-block" }} />
          Moderate Spill
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: "rgba(147, 51, 234, 0.3)", border: "1px solid #9333ea", display: "inline-block" }} />
          Sensitive Marine Zone
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#0284c7", display: "inline-block" }} />
          Response Asset
        </span>
      </div>
    </div>
  );
}
