import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Compass, Maximize2, ZoomIn, ZoomOut, Eye, Layers } from "lucide-react";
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

// Major sensitive coastal zones for proximity checking
const SENSITIVE_ZONES_DATA = [
  {
    name: "Gulf of Kutch Marine National Park",
    type: "Coral Reef & Mangrove Biosphere",
    esi: 10,
    coords: [22.45, 69.60],
    polygon: [
      [22.35, 69.45],
      [22.58, 69.52],
      [22.65, 70.05],
      [22.42, 70.15],
      [22.35, 69.45],
    ],
  },
  {
    name: "Gulf of Khambhat Mangrove Reserve",
    type: "Estuarine Mudflats & Salt Marshes",
    esi: 9,
    coords: [21.50, 72.30],
    polygon: [
      [21.25, 72.20],
      [21.75, 72.25],
      [22.10, 72.75],
      [21.65, 72.85],
      [21.25, 72.20],
    ],
  },
  {
    name: "Sundarbans Biosphere Reserve",
    type: "Tidal Mangrove Forest (UNESCO)",
    esi: 10,
    coords: [21.80, 88.60],
    polygon: [
      [21.50, 88.20],
      [22.15, 88.35],
      [22.25, 89.10],
      [21.60, 89.15],
      [21.50, 88.20],
    ],
  },
  {
    name: "Pulicat Lagoon Bird Sanctuary",
    type: "Brackish Lagoon & Flamingo Nursery",
    esi: 8,
    coords: [13.60, 80.20],
    polygon: [
      [13.40, 80.12],
      [13.72, 80.22],
      [13.75, 80.35],
      [13.45, 80.28],
      [13.40, 80.12],
    ],
  },
  {
    name: "Gahirmatha Marine Wildlife Sanctuary",
    type: "Olive Ridley Sea Turtle Nesting Ground",
    esi: 9,
    coords: [20.70, 87.05],
    polygon: [
      [20.55, 86.85],
      [20.85, 86.95],
      [20.90, 87.20],
      [20.60, 87.15],
      [20.55, 86.85],
    ],
  },
];

export function SimulationGisMap({
  releasePoint,
  simulationResult,
  predictionResult,
  showSensitiveZones = true,
  forecastHours = 48,
  currentScrubHour = 48,
}) {
  const { theme, isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const refTileLayerRef = useRef(null);
  const dataLayerRef = useRef(null);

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
    dataLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Default view centered on releasePoint
    const centerLat = releasePoint?.latitude ?? 21.28;
    const centerLon = releasePoint?.longitude ?? 72.45;
    map.setView([centerLat, centerLon], 8);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseTileLayerRef.current = null;
      refTileLayerRef.current = null;
      dataLayerRef.current = null;
    };
  }, []); // Run once on mount

  // Basemap tile update on theme change
  useEffect(() => {
    if (!baseTileLayerRef.current || !refTileLayerRef.current) return;
    const activeConfig = isDark ? TILE_CONFIG.dark : TILE_CONFIG.light;
    baseTileLayerRef.current.setUrl(activeConfig.baseUrl);
    refTileLayerRef.current.setUrl(activeConfig.refUrl);
  }, [isDark, theme]);

  // Render simulation elements on dataLayer
  useEffect(() => {
    const map = mapInstanceRef.current;
    const dataLayer = dataLayerRef.current;
    if (!map || !dataLayer) return;

    dataLayer.clearLayers();

    const bounds = [];
    const relLat = Number(releasePoint?.latitude) || 21.28;
    const relLon = Number(releasePoint?.longitude) || 72.45;

    // 1. Plot Release Point Marker
    bounds.push([relLat, relLon]);
    const releaseMarker = L.circleMarker([relLat, relLon], {
      radius: 9,
      color: "#dc2626",
      weight: 3,
      fillColor: "#ef4444",
      fillOpacity: 0.9,
    });

    releaseMarker.bindPopup(`
      <div style="font-family: inherit; font-size: 12px; line-height: 1.45; min-width: 180px;">
        <div style="font-weight: 700; color: #dc2626; margin-bottom: 4px; font-size: 13px;">
          ORIGIN RELEASE POINT
        </div>
        <div><strong>Coordinates:</strong> ${formatCoordinateWithHemisphere(relLat, "lat", 6)}, ${formatCoordinateWithHemisphere(relLon, "lon", 6)}</div>
        <div><strong>Forecast Horizon:</strong> ${forecastHours}h ensemble</div>
        <div style="color: #64748b; font-size: 11px; margin-top: 4px;">Initial spill source location</div>
      </div>
    `);
    dataLayer.addLayer(releaseMarker);

    // Add a pulsing halo ring around release point
    const releaseHalo = L.circleMarker([relLat, relLon], {
      radius: 18,
      color: "#ef4444",
      weight: 1.5,
      dashArray: "4, 4",
      fillOpacity: 0.08,
    });
    dataLayer.addLayer(releaseHalo);

    // 2. Sensitive Coastal Zones (if enabled)
    if (showSensitiveZones) {
      SENSITIVE_ZONES_DATA.forEach((zone) => {
        const poly = L.polygon(zone.polygon, {
          color: zone.esi === 10 ? "#9333ea" : "#16a34a",
          weight: 2,
          dashArray: "3, 5",
          fillColor: zone.esi === 10 ? "#a855f7" : "#22c55e",
          fillOpacity: 0.15,
        });

        poly.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.45;">
            <div style="font-weight: 700; color: ${zone.esi === 10 ? "#9333ea" : "#16a34a"}; font-size: 13px;">
              ${zone.name}
            </div>
            <div><strong>Classification:</strong> ${zone.type}</div>
            <div><strong>NOAA ESI Level:</strong> ESI ${zone.esi} / 10</div>
            <div style="color: #dc2626; font-size: 11px; margin-top: 4px; font-weight: 600;">
              Priority Protection Area · Dispersant Exclusion Zone
            </div>
          </div>
        `);
        dataLayer.addLayer(poly);
      });
    }

    // 3. Render Simulated Particles & Drift Trajectory
    if (simulationResult?.geojson?.features) {
      const features = simulationResult.geojson.features;
      const totalHours = Number(simulationResult.hours) || forecastHours || 48;
      const scrubFraction = Math.max(0, Math.min(1, currentScrubHour / totalHours));

      let sumLat = 0;
      let sumLon = 0;
      let validCount = 0;

      // Render each particle, interpolated according to currentScrubHour
      features.forEach((feat) => {
        const [finalLon, finalLat] = feat.geometry.coordinates;

        // Linear interpolation from release point (t=0) to final position (t=totalHours)
        const currentLat = relLat + (finalLat - relLat) * scrubFraction;
        const currentLon = relLon + (finalLon - relLon) * scrubFraction;

        sumLat += currentLat;
        sumLon += currentLon;
        validCount++;
        bounds.push([currentLat, currentLon]);

        const particleDot = L.circleMarker([currentLat, currentLon], {
          radius: 3,
          color: "#d97706",
          weight: 1,
          fillColor: "#f59e0b",
          fillOpacity: 0.65,
        });
        dataLayer.addLayer(particleDot);
      });

      // Trajectory centerline connecting release point to current mean position
      if (validCount > 0) {
        const meanLat = sumLat / validCount;
        const meanLon = sumLon / validCount;

        const trajectoryLine = L.polyline(
          [
            [relLat, relLon],
            [meanLat, meanLon],
          ],
          {
            color: "#0877be",
            weight: 3,
            dashArray: "6, 6",
            opacity: 0.85,
          }
        );
        dataLayer.addLayer(trajectoryLine);

        // Center-of-mass marker at current scrub hour
        const plumeCenterMarker = L.circleMarker([meanLat, meanLon], {
          radius: 7,
          color: "#0877be",
          weight: 2,
          fillColor: "#38bdf8",
          fillOpacity: 0.85,
        });
        plumeCenterMarker.bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.45;">
            <div style="font-weight: 700; color: #0877be; font-size: 13px;">
              PREDICTED ENSEMBLE CENTER (+${currentScrubHour}h)
            </div>
            <div><strong>Location:</strong> ${formatCoordinateWithHemisphere(meanLat, "lat", 4)}, ${formatCoordinateWithHemisphere(meanLon, "lon", 4)}</div>
            <div><strong>Active Particles:</strong> ${validCount}</div>
            <div style="color: #64748b; font-size: 11px; margin-top: 4px;">
              Mean trajectory displacement after ${currentScrubHour} hours
            </div>
          </div>
        `);
        dataLayer.addLayer(plumeCenterMarker);
      }
    }

    // 4. Render Risk Zone Polygon from prediction
    if (predictionResult?.geojson?.features) {
      predictionResult.geojson.features.forEach((feat) => {
        if (feat.geometry?.type === "Polygon") {
          const latLngs = feat.geometry.coordinates[0].map(([lon, lat]) => [lat, lon]);
          const riskPoly = L.polygon(latLngs, {
            color: "#dc2626",
            weight: 1.5,
            dashArray: "4, 6",
            fillColor: "#ef4444",
            fillOpacity: 0.1,
          });
          riskPoly.bindPopup(`
            <div style="font-family: inherit; font-size: 12px; line-height: 1.45;">
              <div style="font-weight: 700; color: #dc2626; font-size: 13px;">
                CALCULATED RISK BUFFER
              </div>
              <div><strong>Severity:</strong> ${predictionResult.severity}</div>
              <div><strong>Risk Score:</strong> ${predictionResult.risk_score}%</div>
              <div><strong>Radius:</strong> ~${feat.properties?.radius_km || 10} km</div>
            </div>
          `);
          dataLayer.addLayer(riskPoly);
        }
      });
    }

    // Auto fit bounds
    if (bounds.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(bounds), {
          padding: [45, 45],
          maxZoom: 11,
          animate: true,
        });
      } catch (err) {
        // Fallback view
        map.setView([relLat, relLon], 8);
      }
    }
  }, [
    releasePoint,
    simulationResult,
    predictionResult,
    showSensitiveZones,
    forecastHours,
    currentScrubHour,
  ]);

  function handleZoomIn() {
    mapInstanceRef.current?.zoomIn();
  }

  function handleZoomOut() {
    mapInstanceRef.current?.zoomOut();
  }

  function handleFitBounds() {
    const relLat = Number(releasePoint?.latitude) || 21.28;
    const relLon = Number(releasePoint?.longitude) || 72.45;
    mapInstanceRef.current?.setView([relLat, relLon], 8);
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "440px",
        borderRadius: "14px",
        overflow: "hidden",
        boxShadow: "inset 0 0 0 1px rgba(148, 163, 184, 0.2)",
      }}
    >
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "100%",
          minHeight: "440px",
          position: "relative",
          zIndex: 1,
        }}
      />

      {/* Map Control Buttons */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          right: "14px",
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
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)",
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
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)",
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
          title="Reset to release point"
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            border: "1px solid rgba(148, 163, 184, 0.3)",
            background: isDark ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)",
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

      {/* Map Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "14px",
          left: "14px",
          zIndex: 1000,
          padding: "8px 12px",
          borderRadius: "8px",
          background: isDark ? "rgba(15, 23, 42, 0.95)" : "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(4px)",
          border: isDark ? "1px solid #334155" : "1px solid rgba(148, 163, 184, 0.3)",
          color: isDark ? "#f8fafc" : "#0f172a",
          fontSize: "11px",
          fontWeight: 500,
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "center",
          maxWidth: "90%",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
          Release Point
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />
          Ensemble Particles ({simulationResult?.particles || 250})
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "16px", height: "3px", background: "#0877be", display: "inline-block" }} />
          Trajectory (+{currentScrubHour}h)
        </span>
        {showSensitiveZones && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "9px", height: "9px", borderRadius: "2px", background: "rgba(168, 85, 247, 0.4)", border: "1px solid #9333ea", display: "inline-block" }} />
            Protected Ecosystems (ESI 8-10)
          </span>
        )}
      </div>
    </div>
  );
}
