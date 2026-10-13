import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Compass, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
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

function formatCoord(deg, latOrLon) {
  return formatCoordinateWithHemisphere(deg, latOrLon, 10);
}

export function BacktrackingGisMap({
  trajectory = [],
  estimatedSource = null,
  environmentUsed = null,
  durationHours = 12,
}) {
  const { theme, isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const refTileLayerRef = useRef(null);
  const trajectoryLayerRef = useRef(null);

  // Initialize Leaflet map instance once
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
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseTileLayerRef.current = null;
      refTileLayerRef.current = null;
      trajectoryLayerRef.current = null;
    };
  }, []); // Run once on mount

  // Adaptive basemap tile update when global theme changes
  // Uses setUrl to switch tiles seamlessly without recreating the map, resetting center/zoom, or losing state
  useEffect(() => {
    if (!baseTileLayerRef.current || !refTileLayerRef.current) return;
    const activeConfig = isDark ? TILE_CONFIG.dark : TILE_CONFIG.light;
    baseTileLayerRef.current.setUrl(activeConfig.baseUrl);
    refTileLayerRef.current.setUrl(activeConfig.refUrl);
  }, [isDark, theme]);

  // Render or update trajectory, markers, and uncertainty circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !trajectory || trajectory.length === 0) return;

    // Clean up previous overlay layer group
    if (trajectoryLayerRef.current) {
      map.removeLayer(trajectoryLayerRef.current);
    }

    const layerGroup = L.layerGroup();
    const latLngs = trajectory.map((pt) => [pt.latitude, pt.longitude]);
    const observedPoint = trajectory[0];
    const sourcePoint = estimatedSource || trajectory[trajectory.length - 1];

    // 1. Hindcast trajectory polyline
    const polyline = L.polyline(latLngs, {
      color: isDark ? "#38bdf8" : "#0284c7",
      weight: 4,
      opacity: 0.92,
      lineCap: "round",
      lineJoin: "round",
      dashArray: null,
    });
    polyline.bindTooltip(
      `Hindcast Drift Path: ${durationHours}h backward (${trajectory.length} steps)`,
      { sticky: true, className: "gis-tooltip" },
    );
    layerGroup.addLayer(polyline);

    // 2. Intermediate drift step dots
    trajectory.forEach((pt, idx) => {
      if (idx === 0 || idx === trajectory.length - 1) return;
      const stepMarker = L.circleMarker([pt.latitude, pt.longitude], {
        radius: 3.5,
        color: isDark ? "#38bdf8" : "#0284c7",
        weight: 1.5,
        fillColor: isDark ? "#0f172a" : "#ffffff",
        fillOpacity: 0.9,
      });
      stepMarker.bindTooltip(
        `Step ${pt.step} · ${new Date(pt.time).toLocaleTimeString()} UTC`,
        { className: "gis-tooltip" },
      );
      layerGroup.addLayer(stepMarker);
    });

    // 3. Uncertainty Region Buffer (around estimated source)
    if (sourcePoint?.uncertainty_radius_km) {
      const radiusMeters = sourcePoint.uncertainty_radius_km * 1000;
      const uncertaintyCircle = L.circle([sourcePoint.latitude, sourcePoint.longitude], {
        radius: radiusMeters,
        color: isDark ? "#38bdf8" : "#0284c7",
        weight: 2,
        dashArray: "6, 6",
        fillColor: isDark ? "#0284c7" : "#38bdf8",
        fillOpacity: isDark ? 0.22 : 0.16,
      });
      uncertaintyCircle.bindPopup(
        `<div class="gis-popup-content">
          <div class="popup-tag popup-tag-source">SOURCE UNCERTAINTY ZONE</div>
          <h4>Radius: ±${sourcePoint.uncertainty_radius_km} km</h4>
          <p>Confidence boundary reflecting wind leeway divergence and current uncertainty over ${durationHours} hours hindcast.</p>
        </div>`,
        { className: "gis-custom-popup" },
      );
      layerGroup.addLayer(uncertaintyCircle);
    }

    // 4. Observed Slick Marker (Amber with crisp outline)
    const observedIcon = L.divIcon({
      className: "gis-marker-container",
      html: `
        <div class="gis-marker observed-amber-marker" title="Observed Slick (Detection Anchor)">
          <span class="marker-pulse"></span>
          <span class="marker-dot"></span>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });

    const observedMarker = L.marker([observedPoint.latitude, observedPoint.longitude], {
      icon: observedIcon,
      zIndexOffset: 1000,
    });
    observedMarker.bindPopup(
      `<div class="gis-popup-content">
        <div class="popup-tag popup-tag-observed">OBSERVED SLICK</div>
        <h4>${formatCoord(observedPoint.latitude, "lat")}, ${formatCoord(observedPoint.longitude, "lon")}</h4>
        <p><strong>Observed Time:</strong> ${new Date(observedPoint.time).toUTCString()}</p>
        <p class="popup-subtext">SAR Sentinel-1 anchor coordinates where spill slick was confirmed.</p>
      </div>`,
      { className: "gis-custom-popup" },
    );
    layerGroup.addLayer(observedMarker);

    // 5. Estimated Source Marker (OilTrace Blue with crisp outline)
    const sourceIcon = L.divIcon({
      className: "gis-marker-container",
      html: `
        <div class="gis-marker source-blue-marker" title="Estimated Spill Source Origin">
          <span class="marker-pulse"></span>
          <span class="marker-dot"></span>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });

    const sourceMarker = L.marker([sourcePoint.latitude, sourcePoint.longitude], {
      icon: sourceIcon,
      zIndexOffset: 1100,
    });
    sourceMarker.bindPopup(
      `<div class="gis-popup-content">
        <div class="popup-tag popup-tag-source">ESTIMATED ORIGIN</div>
        <h4>${formatCoord(sourcePoint.latitude, "lat")}, ${formatCoord(sourcePoint.longitude, "lon")}</h4>
        <p><strong>Release Window:</strong> ${new Date(sourcePoint.time).toUTCString()}</p>
        <p><strong>Uncertainty Radius:</strong> ±${sourcePoint.uncertainty_radius_km || 4.2} km</p>
        <p class="popup-subtext">Lagrangian backward trajectory endpoint based on wind leeway and marine current vector.</p>
      </div>`,
      { className: "gis-custom-popup" },
    );
    layerGroup.addLayer(sourceMarker);

    layerGroup.addTo(map);
    trajectoryLayerRef.current = layerGroup;

    // Fit bounds to trajectory & uncertainty area with padding
    const bounds = L.latLngBounds(latLngs);
    if (sourcePoint?.uncertainty_radius_km) {
      // expand bounds slightly for uncertainty circle
      const deltaDeg = (sourcePoint.uncertainty_radius_km * 1.2) / 111.32;
      bounds.extend([sourcePoint.latitude + deltaDeg, sourcePoint.longitude + deltaDeg]);
      bounds.extend([sourcePoint.latitude - deltaDeg, sourcePoint.longitude - deltaDeg]);
    }
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  }, [trajectory, estimatedSource, durationHours, isDark]);

  function handleZoomIn() {
    mapInstanceRef.current?.zoomIn();
  }

  function handleZoomOut() {
    mapInstanceRef.current?.zoomOut();
  }

  function handleResetView() {
    if (!mapInstanceRef.current || !trajectory || trajectory.length === 0) return;
    const latLngs = trajectory.map((pt) => [pt.latitude, pt.longitude]);
    const bounds = L.latLngBounds(latLngs);
    mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  }

  const observed = trajectory[0];
  const source = estimatedSource || trajectory[trajectory.length - 1];

  return (
    <div className="backtracking-gis-wrapper" data-testid="backtracking-gis-map">
      <div className="gis-map-header">
        <div className="gis-title-group">
          <Compass className="gis-header-icon" size={17} />
          <strong>Interactive Maritime GIS Hindcast</strong>
          <span className="gis-theme-badge">
            {isDark ? "Maritime Dark Basemap (Esri Canvas)" : "Monochrome Light Basemap (Esri Canvas)"}
          </span>
        </div>
        <div className="gis-map-controls">
          <button
            type="button"
            className="gis-btn"
            onClick={handleZoomIn}
            aria-label="Zoom map in"
            title="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            className="gis-btn"
            onClick={handleZoomOut}
            aria-label="Zoom map out"
            title="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            className="gis-btn"
            onClick={handleResetView}
            aria-label="Fit bounds to trajectory"
            title="Reset trajectory view"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      <div className="gis-canvas-container" style={{ position: "relative", minHeight: "380px" }}>
        <div
          ref={mapContainerRef}
          className="gis-leaflet-container"
          style={{ width: "100%", height: "380px", borderRadius: "12px" }}
          role="region"
          aria-label="Interactive particle backtracking GIS map"
        />

        {/* Theme-aware Legend Overlay */}
        <div className="gis-legend-overlay">
          <div className="legend-title">LAYER SYMBOLOGY</div>
          <div className="legend-item">
            <span className="legend-indicator amber-indicator" />
            <span>Observed Slick (Anchor)</span>
          </div>
          <div className="legend-item">
            <span className="legend-indicator blue-indicator" />
            <span>Estimated Source Origin</span>
          </div>
          <div className="legend-item">
            <span className="legend-indicator circle-indicator" />
            <span>Uncertainty Buffer (±{source?.uncertainty_radius_km || 4.2} km)</span>
          </div>
          <div className="legend-item">
            <span className="legend-indicator line-indicator" />
            <span>Drift Trajectory ({durationHours}h)</span>
          </div>
        </div>
      </div>

      {/* Nearby Geography & Spatial Readout Panel */}
      <div className="gis-spatial-bar">
        <div className="spatial-col">
          <small>OBSERVED POSITION</small>
          <b>
            {observed ? `${formatCoord(observed.latitude, "lat")}, ${formatCoord(observed.longitude, "lon")}` : "—"}
          </b>
          <span>{observed ? new Date(observed.time).toLocaleTimeString() + " UTC" : ""}</span>
        </div>
        <div className="spatial-arrow">←</div>
        <div className="spatial-col">
          <small>ESTIMATED ORIGIN</small>
          <b>
            {source ? `${formatCoord(source.latitude, "lat")}, ${formatCoord(source.longitude, "lon")}` : "—"}
          </b>
          <span>{source ? new Date(source.time).toLocaleTimeString() + " UTC" : ""}</span>
        </div>
        <div className="spatial-col spatial-env">
          <small>ENVIRONMENT FORCING</small>
          <b>
            Wind {environmentUsed?.wind_speed_10m_kmh ?? 18} km/h · Current{" "}
            {environmentUsed?.ocean_current_velocity_kmh ?? 1.4} km/h
          </b>
          <span>Open-Meteo marine hindcast field</span>
        </div>
      </div>
    </div>
  );
}
