import { useEffect, useRef } from "react";
import L from "leaflet";
import { Compass, ZoomIn, ZoomOut } from "lucide-react";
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

export const SENSITIVE_COASTAL_ZONES = [
  {
    id: "ZONE-KUTCH",
    name: "Gulf of Kutch Marine National Park & Sanctuary",
    state: "Gujarat",
    category: "Coral Reefs",
    subCategory: "Coral Reefs & Mangroves",
    esi: 10,
    color: "#9333ea",
    center: [22.45, 69.6],
    polygon: [
      [22.35, 69.45],
      [22.58, 69.52],
      [22.68, 70.05],
      [22.42, 70.18],
      [22.35, 69.45],
    ],
    designation: "Marine National Park (1982), Schedule I WPA",
    shorelineType: "Fringing Coral Reefs & Sheltered Mangrove Inlets",
    keystoneSpecies: "Dugong (sea cow), 42 hard coral species, Whale Shark, Green sea turtles, Mangrove crab",
    persistenceAssessment: "Extreme (>10 years in muddy mangrove substrate). Very low hydrodynamic flushing in inner gulf.",
    boomingPriority: "Priority 1 (Immediate Deflection Booming across reef channel passes)",
    dispersantRule: "STRICTLY PROHIBITED within 5 nautical miles",
    cleanupMethod: "Manual recovery, low-pressure flushing, absorbent booms; no mechanical excavation on coral rim",
    nearestIncident: { id: "OSI-2418", distKm: 185, name: "Gulf of Khambhat Slick" },
  },
  {
    id: "ZONE-SUNDARBANS",
    name: "Sundarbans Biosphere Reserve Delta",
    state: "West Bengal",
    category: "Mangrove Habitats",
    subCategory: "Tidal Mangrove Delta (UNESCO Site)",
    esi: 10,
    color: "#9333ea",
    center: [21.8, 88.6],
    polygon: [
      [21.5, 88.2],
      [22.15, 88.35],
      [22.25, 89.1],
      [21.6, 89.15],
      [21.5, 88.2],
    ],
    designation: "UNESCO World Heritage Site, Ramsar Wetland (#2370)",
    shorelineType: "Dense Tidal Mangrove Forests & Mudflats",
    keystoneSpecies: "Royal Bengal Tiger (mangrove swimming), Irrawaddy dolphin, Saltwater crocodile, Hilsa shad",
    persistenceAssessment: "Extreme (Decades in tidal sediments). Dense pneumatophore root systems bind oil rapidly.",
    boomingPriority: "Priority 1 (Barrier Booming across Matla and Bidya river entrances)",
    dispersantRule: "STRICTLY PROHIBITED in waters shallower than 20m depth",
    cleanupMethod: "Offshore recovery before shoreline contact; no high-pressure flushing inside root zones",
    nearestIncident: { id: "OSI-2412", distKm: 16, name: "Sundarbans Outer Channel Sheen" },
  },
  {
    id: "ZONE-KHAMBHAT",
    name: "Gulf of Khambhat Mangrove & Mudflat Reserve",
    state: "Gujarat",
    category: "Estuaries & Lagoons",
    subCategory: "Estuarine Mudflats & Salt Marshes",
    esi: 9,
    color: "#c026d3",
    center: [21.5, 72.3],
    polygon: [
      [21.25, 72.2],
      [21.75, 72.25],
      [22.1, 72.75],
      [21.65, 72.85],
      [21.25, 72.2],
    ],
    designation: "MoEFCC Coastal Regulation Zone I (CRZ-I Protected)",
    shorelineType: "Broad Intertidal Mudflats & Tidal Creeks",
    keystoneSpecies: "Penaeid shrimp nurseries, migratory waders, mudskippers, Avicennia marina stands",
    persistenceAssessment: "High (2-5 years). Macro-tidal currents (up to 11m tide) strand slicks high up on mudflats.",
    boomingPriority: "Priority 2 (Deflection Booming towards hard sandy collection points)",
    dispersantRule: "Restricted; prohibited in estuarine river mouths",
    cleanupMethod: "Low-impact vacuum skimming; heavy vehicular equipment prohibited on soft mudflats",
    nearestIncident: { id: "OSI-2418", distKm: 18, name: "Gulf of Khambhat Slick (Active High Alert!)" },
  },
  {
    id: "ZONE-PULICAT",
    name: "Pulicat Lagoon Bird Sanctuary",
    state: "Tamil Nadu / Andhra Pradesh",
    category: "Estuaries & Lagoons",
    subCategory: "Brackish Water Wetland Lagoon",
    esi: 8,
    color: "#0284c7",
    center: [13.6, 80.2],
    polygon: [
      [13.4, 80.12],
      [13.72, 80.22],
      [13.75, 80.35],
      [13.45, 80.28],
      [13.4, 80.12],
    ],
    designation: "Wildlife Sanctuary (1980), Important Bird Area (IBA)",
    shorelineType: "Sheltered Brackish Water Lagoon & Sand Bars",
    keystoneSpecies: "Greater Flamingo (15,000+ wintering), Spot-billed Pelican, Grey Heron, tiger prawns",
    persistenceAssessment: "High (1-3 years in sheltered muds). Volatile hydrocarbons cause respiratory distress in birds.",
    boomingPriority: "Priority 1 (Double Barrier Booming across Pulicat sea mouth bar)",
    dispersantRule: "PROHIBITED within lagoon mouth and inner bar",
    cleanupMethod: "Rapid harbor booms and manual retrieval at barrier entrance before tidal inlet ingression",
    nearestIncident: { id: "OSI-2417", distKm: 34, name: "Chennai Port Approaches Spill" },
  },
  {
    id: "ZONE-GAHIRMATHA",
    name: "Gahirmatha Marine Wildlife Sanctuary",
    state: "Odisha",
    category: "Marine Sanctuaries",
    subCategory: "Olive Ridley Sea Turtle Rookery",
    esi: 9,
    color: "#c026d3",
    center: [20.7, 87.05],
    polygon: [
      [20.55, 86.85],
      [20.85, 86.95],
      [20.9, 87.2],
      [20.6, 87.15],
      [20.55, 86.85],
    ],
    designation: "Marine Wildlife Sanctuary (1997), Critical Marine Habitat",
    shorelineType: "Intertidal Sand Beaches & Shallow Offshore Waters",
    keystoneSpecies: "Olive Ridley sea turtles (world's largest arribada mass nesting site), Horseshoe crabs",
    persistenceAssessment: "Moderate to High. Oil residue coats nesting sand, suffocating eggs and hatchlings.",
    boomingPriority: "Priority 1 (Offshore Skimming 1 NM off Ekakula nesting spit)",
    dispersantRule: "PROHIBITED during active breeding season (November to May)",
    cleanupMethod: "Manual surface scraping with rakes and trowels; strictly no heavy tracked machinery on nesting dunes",
    nearestIncident: { id: "OSI-2412", distKm: 180, name: "Sundarbans Outer Channel Sheen" },
  },
  {
    id: "ZONE-MALVAN",
    name: "Malvan Marine Sanctuary",
    state: "Maharashtra",
    category: "Marine Sanctuaries",
    subCategory: "Submerged Coral Reef & Seagrass Meadow",
    esi: 9,
    color: "#c026d3",
    center: [16.05, 73.47],
    polygon: [
      [15.95, 73.4],
      [16.12, 73.42],
      [16.15, 73.55],
      [15.98, 73.52],
      [15.95, 73.4],
    ],
    designation: "Marine Wildlife Sanctuary (1987)",
    shorelineType: "Submerged Coral Rocks & Wave-Exposed Granite Platforms",
    keystoneSpecies: "Hard & soft corals, sea anemones, pearl oysters, seagrass beds, sea urchins",
    persistenceAssessment: "Moderate (Wave action accelerates physical breakdown, but sunken oil smothers coral polyp colonies).",
    boomingPriority: "Priority 2 (Exclusion Booming around Sindhudurg Fort reef rim)",
    dispersantRule: "PROHIBITED over shallow coral reefs (<10m depth)",
    cleanupMethod: "Offshore weir skimming; manual retrieval of beached tar patties",
    nearestIncident: { id: "OSI-2418", distKm: 590, name: "Gulf of Khambhat Slick" },
  },
];

export function SensitiveZonesGisMap({
  activeCategory = "All Habitats",
  selectedZoneId = null,
  onSelectZone,
}) {
  const { theme, isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const refTileLayerRef = useRef(null);
  const polygonGroupRef = useRef(null);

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
    polygonGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Center on Indian sub-continent coastal waters
    map.setView([19.5, 78.5], 5);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseTileLayerRef.current = null;
      refTileLayerRef.current = null;
      polygonGroupRef.current = null;
    };
  }, []);

  // Theme change tile update
  useEffect(() => {
    if (!baseTileLayerRef.current || !refTileLayerRef.current) return;
    const activeConfig = isDark ? TILE_CONFIG.dark : TILE_CONFIG.light;
    baseTileLayerRef.current.setUrl(activeConfig.baseUrl);
    refTileLayerRef.current.setUrl(activeConfig.refUrl);
  }, [isDark, theme]);

  // Render polygons filtered by activeCategory
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = polygonGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const filtered = SENSITIVE_COASTAL_ZONES.filter((z) => {
      if (activeCategory === "All Habitats") return true;
      if (activeCategory === "Mangrove Habitats") return z.category === "Mangrove Habitats" || z.subCategory.includes("Mangrove");
      if (activeCategory === "Coral Reefs") return z.category === "Coral Reefs" || z.subCategory.includes("Coral");
      if (activeCategory === "Marine Sanctuaries") return z.category === "Marine Sanctuaries" || z.designation.includes("Sanctuary");
      if (activeCategory === "Estuaries & Lagoons") return z.category === "Estuaries & Lagoons" || z.subCategory.includes("Lagoon") || z.subCategory.includes("Estuarine");
      return true;
    });

    filtered.forEach((zone) => {
      const isSelected = zone.id === selectedZoneId;

      const poly = L.polygon(zone.polygon, {
        color: isSelected ? "#f59e0b" : zone.color,
        weight: isSelected ? 3.5 : 2,
        dashArray: isSelected ? null : "4, 4",
        fillColor: zone.color,
        fillOpacity: isSelected ? 0.35 : 0.18,
      });

      poly.bindPopup(`
        <div style="font-family: inherit; font-size: 12px; line-height: 1.45; min-width: 220px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <b style="color: ${zone.color}; font-size: 13px;">${zone.name}</b>
            <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 8px; background: ${zone.color}22; color: ${zone.color};">
              ESI ${zone.esi} / 10
            </span>
          </div>
          <div><strong>State / Territory:</strong> ${zone.state}</div>
          <div><strong>Designation:</strong> ${zone.designation}</div>
          <div><strong>Shoreline:</strong> ${zone.shorelineType}</div>
          <div style="margin-top: 6px; padding-top: 4px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #dc2626; font-weight: 600;">
            ${zone.dispersantRule}
          </div>
          <div style="margin-top: 4px; font-size: 11px; color: #475569;">
            <strong>Booming:</strong> ${zone.boomingPriority}
          </div>
        </div>
      `);

      poly.on("click", () => {
        if (onSelectZone) onSelectZone(zone);
      });

      group.addLayer(poly);

      // Add center marker with icon pin
      const marker = L.circleMarker(zone.center, {
        radius: isSelected ? 8 : 6,
        color: isSelected ? "#f59e0b" : zone.color,
        weight: 2,
        fillColor: zone.color,
        fillOpacity: 0.9,
      });
      marker.on("click", () => {
        if (onSelectZone) onSelectZone(zone);
      });
      group.addLayer(marker);
    });
  }, [activeCategory, selectedZoneId, onSelectZone]);

  function handleZoomIn() {
    mapInstanceRef.current?.zoomIn();
  }

  function handleZoomOut() {
    mapInstanceRef.current?.zoomOut();
  }

  function handleFitAll() {
    mapInstanceRef.current?.setView([19.5, 78.5], 5);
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
          onClick={handleFitAll}
          title="Reset to nationwide coastal view"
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

      {/* NOAA ESI Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "16px",
          left: "16px",
          zIndex: 1000,
          padding: "10px 14px",
          borderRadius: "8px",
          background: isDark ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(4px)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          fontSize: "11px",
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          alignItems: "center",
        }}
      >
        <b style={{ color: "#0877be", letterSpacing: "0.06em" }}>NOAA / IMO ESI INDEX:</b>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#9333ea", display: "inline-block" }} />
          ESI 10 (Mangroves & Coral Reefs · Most Vulnerable)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#c026d3", display: "inline-block" }} />
          ESI 9 (Vegetated Mudflats & Turtle Rookeries)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#0284c7", display: "inline-block" }} />
          ESI 8 (Sheltered Lagoons & Brackish Flats)
        </span>
      </div>
    </div>
  );
}
