import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../store/ThemeContext";
import { useInvestigation } from "../../store/InvestigationContext";

const KHAMBHAT_CENTER = [21.28, 72.45];
const KHAMBHAT_ZOOM = 9;

// Gulf of Khambhat Mangrove Reserve (ESI 9 estuarine mudflat boundary)
const KHAMBHAT_MANGROVE_POLYGON = [
  [21.25, 72.20],
  [21.75, 72.25],
  [22.10, 72.75],
  [21.65, 72.85],
  [21.25, 72.20],
];

const TILE_URLS = {
  light: {
    base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    ref: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
  },
  dark: {
    base: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    ref: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
  },
};

export function DashboardMaritimeMap() {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerGroupRef = useRef(null);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { hasActiveDetection, detectionDetails, stage1Result, backtrackResult } = useInvestigation();

  const [layersActive, setLayersActive] = useState({
    slick: true,
    reserve: true,
    assets: true,
  });

  const layersGroupRef = useRef({
    slick: null,
    reserve: null,
    assets: null,
  });

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: KHAMBHAT_CENTER,
        zoom: KHAMBHAT_ZOOM,
        zoomControl: false,
        attributionControl: false,
      });

      mapInstanceRef.current = map;

      // Add custom attribution
      L.control
        .attribution({ position: "bottomright", prefix: false })
        .addAttribution('Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a>')
        .addTo(map);

      // Force layout invalidation after DOM paint
      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Base Tiles on Theme Change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerGroupRef.current) {
      map.removeLayer(tileLayerGroupRef.current);
    }

    const currentTiles = theme === "dark" ? TILE_URLS.dark : TILE_URLS.light;
    const baseLayer = L.tileLayer(currentTiles.base, { maxZoom: 16 });
    const refLayer = L.tileLayer(currentTiles.ref, { maxZoom: 16 });
    const group = L.layerGroup([baseLayer, refLayer]);

    group.addTo(map);
    tileLayerGroupRef.current = group;
  }, [theme]);

  // Update Geographic Layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clean up existing layers
    Object.values(layersGroupRef.current).forEach((layer) => {
      if (layer && map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });

    // 1. Sensitive Reserve Polygon
    const reserveLayer = L.polygon(KHAMBHAT_MANGROVE_POLYGON, {
      color: "#059669",
      weight: 2,
      dashArray: "4, 4",
      fillColor: "#10b981",
      fillOpacity: 0.18,
    }).bindPopup(
      `<div class="gis-popup-content">
        <h4>Gulf of Khambhat Mangrove Reserve</h4>
        <p>Type: Estuarine Mudflats &amp; Salt Marshes</p>
        <div class="popup-subtext">Environmental Sensitivity Index: <strong>ESI 9 / 10</strong></div>
      </div>`
    );

    // 2. Slick Extent
    const slickLayers = [];
    const isDark = theme === "dark";

    // Primary demonstration slick: OSI-2418
    const osi2418Slick = L.circle(KHAMBHAT_CENTER, {
      radius: 4100,
      color: isDark ? "#f87171" : "#dc2626",
      weight: 2,
      fillColor: isDark ? "#ef4444" : "#dc2626",
      fillOpacity: 0.35,
    }).bindPopup(
      `<div class="gis-popup-content">
        <h4>OSI-2418 Slick Extent</h4>
        <p>Seeded Scenario: 420 m³ Heavy Crude</p>
        <div class="popup-subtext">Sensor: Sentinel-1 SAR C-Band · Area: ~4.1 km²</div>
      </div>`
    );
    slickLayers.push(osi2418Slick);

    // If user has an active detection, plot the active investigation marker
    if (hasActiveDetection && detectionDetails.latitude && detectionDetails.longitude) {
      const activeLat = parseFloat(detectionDetails.latitude);
      const activeLon = parseFloat(detectionDetails.longitude);
      if (!Number.isNaN(activeLat) && !Number.isNaN(activeLon)) {
        const activeMarker = L.circleMarker([activeLat, activeLon], {
          radius: 9,
          color: "#38bdf8",
          weight: 3,
          fillColor: "#0284c7",
          fillOpacity: 0.9,
        }).bindPopup(
          `<div class="gis-popup-content">
            <h4>Active Investigation Coordinate</h4>
            <p>Uploaded SAR Detection Point</p>
            <div class="popup-subtext">${activeLat.toFixed(4)}° N, ${activeLon.toFixed(4)}° E</div>
          </div>`
        );
        slickLayers.push(activeMarker);
      }
    }

    // 3. Response Asset Marker
    const vesselIcon = L.divIcon({
      className: "vessel-marker-icon",
      html: `<div style="
        width: 14px;
        height: 14px;
        background: #10b981;
        border: 2px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 0 8px rgba(16, 185, 129, 0.7);
      "></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

    const assetMarker = L.marker([21.35, 72.38], { icon: vesselIcon }).bindPopup(
      `<div class="gis-popup-content">
        <h4>ICGS Samudra Pavak (GF-02)</h4>
        <p>Pollution Response Vessel on Station</p>
        <div class="popup-subtext">500m Containment Boom Deployed · Hazira Approaches</div>
      </div>`
    );

    layersGroupRef.current = {
      slick: L.layerGroup(slickLayers),
      reserve: reserveLayer,
      assets: assetMarker,
    };

    // Add enabled layers to map
    if (layersActive.slick) layersGroupRef.current.slick.addTo(map);
    if (layersActive.reserve) layersGroupRef.current.reserve.addTo(map);
    if (layersActive.assets) layersGroupRef.current.assets.addTo(map);
  }, [theme, layersActive, hasActiveDetection, detectionDetails]);

  function handleResetView() {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(KHAMBHAT_CENTER, KHAMBHAT_ZOOM);
    }
  }

  function handleZoomIn() {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  }

  function handleZoomOut() {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  }

  function toggleLayer(name) {
    setLayersActive((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      const map = mapInstanceRef.current;
      const targetLayer = layersGroupRef.current[name];
      if (map && targetLayer) {
        if (next[name]) {
          targetLayer.addTo(map);
        } else {
          map.removeLayer(targetLayer);
        }
      }
      return next;
    });
  }

  return (
    <div className="dash-maritime-map-wrapper">
      <div className="dash-map-container" ref={mapContainerRef} />

      {/* Interactive Map Controls */}
      <div className="dash-map-controls">
        <button
          type="button"
          className="dash-map-btn"
          onClick={handleZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          className="dash-map-btn"
          onClick={handleZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          className="dash-map-btn"
          onClick={handleResetView}
          title="Reset to Gulf of Khambhat"
          aria-label="Reset view"
        >
          <RotateCcw size={15} />
        </button>
        <button
          type="button"
          className="dash-map-btn"
          onClick={() => navigate("/dashboard/gis-command-map")}
          title="Open GIS Command Map"
          aria-label="Open full GIS Command Map"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      {/* Layer Visibility Toggles */}
      <div className="dash-layer-toggles">
        <button
          type="button"
          className={`dash-layer-pill ${layersActive.slick ? "active" : ""}`}
          onClick={() => toggleLayer("slick")}
        >
          <i className="legend-slick" /> Slick {layersActive.slick ? "On" : "Off"}
        </button>
        <button
          type="button"
          className={`dash-layer-pill ${layersActive.reserve ? "active" : ""}`}
          onClick={() => toggleLayer("reserve")}
        >
          <i className="legend-reserve" /> ESI 9 Zone {layersActive.reserve ? "On" : "Off"}
        </button>
        <button
          type="button"
          className={`dash-layer-pill ${layersActive.assets ? "active" : ""}`}
          onClick={() => toggleLayer("assets")}
        >
          <i className="legend-assets" /> Assets {layersActive.assets ? "On" : "Off"}
        </button>
      </div>
    </div>
  );
}
