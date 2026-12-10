import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import { LocateFixed, MapPin, Minus, Plus, RotateCcw } from "lucide-react";
import { EXAMPLE_SPILL_OBSERVATION } from "../../../data/exampleSpill";
import { useTheme } from "../../../store/ThemeContext";
import {
  formatCoordinate,
  formatCoordinateWithHemisphere,
  toSignedCoordinate,
  validateCoordinateMagnitude,
} from "../../../utils/coordinates";

const TILE_ROOT = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
const ATTRIBUTION = 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> &mdash; Esri, DeLorme, NAVTEQ';
const OBSERVATION_ZOOM = 12;

function tileUrl(isDark, layer) {
  const shade = isDark ? "Dark" : "Light";
  return `${TILE_ROOT}/World_${shade}_Gray_${layer}/MapServer/tile/{z}/{y}/{x}`;
}

function readObservation(coordinates) {
  const latitude = validateCoordinateMagnitude(coordinates.latitude, 0, 90);
  const longitude = validateCoordinateMagnitude(coordinates.longitude, 0, 180);
  if (!latitude.isValid || !longitude.isValid) return null;
  return [
    toSignedCoordinate(latitude.value, coordinates.latitude_direction),
    toSignedCoordinate(longitude.value, coordinates.longitude_direction),
  ];
}

function formatCoord(deg, latOrLon) {
  return formatCoordinateWithHemisphere(deg, latOrLon, 10);
}

function fitResult(map, result) {
  if (!result?.trajectory?.length) return false;
  const bounds = L.latLngBounds(result.trajectory.map((point) => [point.latitude, point.longitude]));
  const source = result.estimated_source;
  if (source?.uncertainty_radius_km) {
    const uncertainty = L.circle([source.latitude, source.longitude], {
      radius: source.uncertainty_radius_km * 1000,
    }).addTo(map);
    bounds.extend(uncertainty.getBounds());
    uncertainty.remove();
  }
  map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
  return true;
}

export function BacktrackingGisMap({ coordinates, result, disabled = false, onSelect, onReset }) {
  const { isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const basemapRef = useRef(null);
  const referenceRef = useRef(null);
  const initialTheme = useRef(isDark);
  const [initialPoint] = useState(() =>
    readObservation(coordinates) ?? readObservation(EXAMPLE_SPILL_OBSERVATION),
  );
  const [isPicking, setIsPicking] = useState(false);
  const picking = isPicking && !disabled;
  const [latitude, longitude] = readObservation(coordinates) ?? [];
  const source = result?.estimated_source;

  useEffect(() => {
    const container = mapContainerRef.current;
    const map = L.map(container, {
      zoomControl: false,
      scrollWheelZoom: false,
      minZoom: 3,
      maxZoom: 16,
    }).setView(initialPoint, OBSERVATION_ZOOM);
    map.attributionControl.setPrefix(false);
    basemapRef.current = L.tileLayer(tileUrl(initialTheme.current, "Base"), {
      attribution: ATTRIBUTION,
      maxZoom: 16,
    }).addTo(map);
    referenceRef.current = L.tileLayer(tileUrl(initialTheme.current, "Reference"), {
      maxZoom: 16,
      pane: "overlayPane",
    }).addTo(map);
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [initialPoint]);

  useEffect(() => {
    basemapRef.current?.setUrl(tileUrl(isDark, "Base"));
    referenceRef.current?.setUrl(tileUrl(isDark, "Reference"));
  }, [isDark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || latitude === undefined || longitude === undefined) return;

    const anchor = [latitude, longitude];
    const pin = L.marker(anchor, {
      icon: L.divIcon({
        className: "hindcast-map-pin",
        iconSize: [20, 24],
        iconAnchor: [10, 24],
      }),
      interactive: false,
      keyboard: false,
    }).addTo(map);
    if (!result) map.panInside(anchor, { padding: [28, 28] });
    return () => pin.remove();
  }, [latitude, longitude, result]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !result?.trajectory?.length) return;

    const layers = L.layerGroup().addTo(map);
    const points = result.trajectory.map((point) => [point.latitude, point.longitude]);
    L.polyline(points, { color: "var(--hindcast-track)", weight: 3 })
      .bindTooltip(`${result.duration_hours} h hindcast`)
      .addTo(layers);

    if (source) {
      const origin = [source.latitude, source.longitude];
      if (source.uncertainty_radius_km) {
        L.circle(origin, {
          radius: source.uncertainty_radius_km * 1000,
          color: "var(--hindcast-track)",
          weight: 1.5,
          dashArray: "5 5",
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(layers);
      }
      L.circleMarker(origin, {
        radius: 6,
        color: "var(--hindcast-track)",
        weight: 2,
        fillColor: "var(--field-surface)",
        fillOpacity: 1,
      })
        .bindTooltip(`Estimated origin: ${formatCoord(source.latitude, "lat")}, ${formatCoord(source.longitude, "lon")}`)
        .addTo(layers);
    }
    fitResult(map, result);
    return () => layers.remove();
  }, [result, source]);

  const placePin = useCallback((location) => {
    const { lat, lng } = location.wrap();
    onSelect({
      latitude: formatCoordinate(lat, 6),
      latitude_direction: lat < 0 ? "S" : "N",
      longitude: formatCoordinate(lng, 6),
      longitude_direction: lng < 0 ? "W" : "E",
    });
    setIsPicking(false);
  }, [onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !picking) return;

    function handleMapClick(event) {
      placePin(event.latlng);
    }
    map.on("click", handleMapClick);
    return () => map.off("click", handleMapClick);
  }, [picking, placePin]);

  function resetView() {
    const map = mapRef.current;
    if (!map || fitResult(map, result)) return;
    map.setView(latitude === undefined ? initialPoint : [latitude, longitude], OBSERVATION_ZOOM);
  }

  function resetDefaults() {
    onReset();
    setIsPicking(false);
    mapRef.current?.setView(readObservation(EXAMPLE_SPILL_OBSERVATION), OBSERVATION_ZOOM);
  }

  const coordinateLabel = latitude === undefined
    ? "No observation pin"
    : `${formatCoord(latitude, "lat")}, ${formatCoord(longitude, "lon")}`;

  return (
    <div className="backtracking-gis-wrapper" data-testid="backtracking-gis-map">
      <div className="hindcast-map-toolbar">
        <button
          type="button"
          className="module-action-secondary"
          aria-pressed={picking}
          disabled={disabled}
          onClick={() => setIsPicking(!isPicking)}
        >
          <MapPin size={16} /> Drop pin
        </button>
        <button
          type="button"
          className="module-action-secondary"
          disabled={disabled}
          onClick={resetDefaults}
        >
          <RotateCcw size={16} /> Reset to defaults
        </button>
        {picking && (
          <button
            type="button"
            className="module-action-secondary"
            onClick={() => placePin(mapRef.current.getCenter())}
          >
            Use map center
          </button>
        )}
        <div className="hindcast-zoom-controls" aria-label="Map controls" role="group">
          <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="Zoom map in">
            <Plus size={16} />
          </button>
          <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="Zoom map out">
            <Minus size={16} />
          </button>
          <button type="button" onClick={resetView} aria-label="Reset map view">
            <LocateFixed size={16} />
          </button>
        </div>
      </div>

      <div className="hindcast-map-viewport">
        <div
          ref={mapContainerRef}
          className="hindcast-map-canvas"
          data-picking={picking}
          role="region"
          aria-label="Spill observation map"
        />
        {picking && <Plus className="hindcast-map-center" size={22} aria-hidden="true" />}
      </div>

      <div className="hindcast-map-caption">
        <p aria-live="polite">
          {picking ? "Click the map, or pan and choose Use map center." : coordinateLabel}
        </p>
        <ul className="hindcast-map-key" aria-label="Map legend">
          <li><i className="hindcast-key-pin" /> Observation pin</li>
          {result && <li><i className="hindcast-key-track" /> Hindcast path</li>}
          {source && <li><i className="hindcast-key-origin" /> Estimated origin</li>}
          {!!source?.uncertainty_radius_km && (
            <li><i className="hindcast-key-uncertainty" /> Uncertainty: ±{source.uncertainty_radius_km} km</li>
          )}
        </ul>
      </div>
    </div>
  );
}
