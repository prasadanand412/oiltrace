import { useState, useEffect } from "react";
import {
  AlertCircle,
  CheckCircle,
  CloudSun,
  Compass,
  Info,
  Layers,
  MapPin,
  Play,
  RotateCcw,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Waves,
  Wind,
} from "lucide-react";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import { apiRequest } from "../../../services/api";
import { SimulationGisMap } from "./SimulationGisMap";
import { formatCoordinateWithHemisphere } from "../../../utils/coordinates";
import { ThemedSelect } from "../../Common/ThemedSelect";
import { useTheme } from "../../../store/ThemeContext";

const PRESET_LOCATIONS = [
  { name: "Gulf of Khambhat (OSI-2418)", lat: "21.2800000000", lon: "72.4500000000", coastDist: 12 },
  { name: "Mumbai High Offshore", lat: "19.4200000000", lon: "71.3300000000", coastDist: 95 },
  { name: "Gulf of Kutch Shipping Lane", lat: "22.4500000000", lon: "69.6000000000", coastDist: 8 },
  { name: "Chennai Port Approaches (OSI-2417)", lat: "13.1200000000", lon: "80.3500000000", coastDist: 6 },
  { name: "Sundarbans Outer Channel (OSI-2412)", lat: "21.7500000000", lon: "88.5000000000", coastDist: 14 },
];

const OIL_TYPES = [
  { name: "Light Crude (38° API)", api: 38, sg: 0.835, description: "Low viscosity, rapid spreading" },
  { name: "Medium Crude (31° API)", api: 31, sg: 0.871, description: "Moderate persistence" },
  { name: "Heavy Crude (22° API)", api: 22, sg: 0.922, description: "Persistent emulsification" },
  { name: "Bunker C Fuel (15° API)", api: 15, sg: 0.966, description: "Heavy tar-like residue" },
];

function degToCompass(deg) {
  const val = Math.floor((deg / 22.5) + 0.5);
  const arr = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return arr[val % 16];
}

export function AISimulationPage() {
  const { isDark } = useTheme();

  const [running, setRunning] = useState(false);
  const [loadingEnv, setLoadingEnv] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [envStatus, setEnvStatus] = useState("Manual / Documented Scenario");
  const [sensitiveZones, setSensitiveZones] = useState(true);

  // Geographic coordinates
  const [latitude, setLatitude] = useState("21.2800000000");
  const [longitude, setLongitude] = useState("72.4500000000");
  const [coordError, setCoordError] = useState("");
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);

  // Physical & Environmental parameters
  const [volume, setVolume] = useState(420); // tons
  const [oilTypeIdx, setOilTypeIdx] = useState(1); // Medium Crude (31 API)
  const [windSpeed, setWindSpeed] = useState(18); // km/h
  const [windDirection, setWindDirection] = useState(240); // deg (WSW)
  const [currentSpeed, setCurrentSpeed] = useState(1.2); // km/h
  const [currentDirection, setCurrentDirection] = useState(180); // deg (S)
  const [forecastHorizon, setForecastHorizon] = useState(48); // default 48h
  const [particles, setParticles] = useState(250);
  const [spreadKm, setSpreadKm] = useState(1.5);
  const [distanceToCoast, setDistanceToCoast] = useState(12); // km

  // Interactive timeline scrubber
  const [scrubHour, setScrubHour] = useState(48);

  // Sync scrub hour with forecast horizon
  useEffect(() => {
    setScrubHour(forecastHorizon);
  }, [forecastHorizon]);

  function handlePresetChange(idx) {
    setSelectedPresetIdx(idx);
    const preset = PRESET_LOCATIONS[idx];
    if (preset) {
      setLatitude(preset.lat);
      setLongitude(preset.lon);
      setDistanceToCoast(preset.coastDist);
      setCoordError("");
      setResult(null);
      setEnvStatus("Preset selected: " + preset.name);
    }
  }

  async function fetchLiveEnvironment() {
    const latNum = parseFloat(latitude);
    const lonNum = parseFloat(longitude);
    if (isNaN(latNum) || isNaN(lonNum) || latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
      setCoordError("Enter valid coordinates (-90 to 90 lat, -180 to 180 lon) before fetching live conditions.");
      return;
    }
    setLoadingEnv(true);
    setCoordError("");
    try {
      const data = await apiRequest(`/environment?latitude=${latNum}&longitude=${lonNum}`);
      if (data?.weather && data?.marine) {
        const fetchedWindSpeed = Number(data.weather.wind_speed_10m_kmh) || 15;
        const fetchedWindDir = Number(data.weather.wind_direction_10m_deg) || 90;
        const fetchedCurrentSpeed = Number(data.marine.ocean_current_velocity_kmh) || 1.0;
        const fetchedCurrentDir = Number(data.marine.ocean_current_direction_deg) || 90;

        setWindSpeed(Math.round(fetchedWindSpeed));
        setWindDirection(Math.round(fetchedWindDir));
        setCurrentSpeed(Number(fetchedCurrentSpeed.toFixed(1)));
        setCurrentDirection(Math.round(fetchedCurrentDir));

        setEnvStatus(`Live Open-Meteo feed (${data.weather.time || "Recent"})`);
      }
    } catch (err) {
      setEnvStatus("Live feed unavailable; using active scenario inputs.");
    } finally {
      setLoadingEnv(false);
    }
  }

  async function runSimulation() {
    const latNum = parseFloat(latitude);
    const lonNum = parseFloat(longitude);
    if (isNaN(latNum) || isNaN(lonNum) || latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
      setCoordError("Please enter valid geographic coordinates before running the forecast.");
      return;
    }

    setCoordError("");
    setError("");
    setRunning(true);

    try {
      const [simulation, prediction] = await Promise.all([
        apiRequest("/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latitude: latNum,
            longitude: lonNum,
            hours: forecastHorizon,
            particles: particles,
            wind_speed_kmh: windSpeed,
            wind_direction_deg: windDirection,
            current_speed_kmh: currentSpeed,
            current_direction_deg: currentDirection,
            spread_km: spreadKm,
          }),
        }),
        apiRequest("/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latitude: latNum,
            longitude: lonNum,
            spill_volume_tons: volume,
            wind_speed_kmh: windSpeed,
            current_speed_kmh: currentSpeed,
            distance_to_coast_km: distanceToCoast,
          }),
        }),
      ]);

      setResult({ simulation, prediction });
      setScrubHour(forecastHorizon);
    } catch (requestError) {
      setError(requestError.message || "The forecasting service could not complete this calculation.");
    } finally {
      setRunning(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError("");
    setScrubHour(forecastHorizon);
  }

  // Physics calculation preview
  const netTransportSpeedKmh = Number((windSpeed * 0.03 + currentSpeed).toFixed(2));
  const estimatedDisplacementKm = Number((netTransportSpeedKmh * forecastHorizon).toFixed(1));

  // Semantic theme-aware colors
  const textMuted = isDark ? "#cbd5e1" : "#475569";
  const textSubtle = isDark ? "#94a3b8" : "#64748b";
  const textPrimary = isDark ? "#f8fafc" : "#0f172a";
  const inputBg = isDark ? "#131f30" : "#ffffff";
  const inputBorder = isDark ? "#2a3f5a" : "#cbd5e1";
  const dividerColor = isDark ? "#1e293b" : "#e2e8f0";
  const accentColor = isDark ? "#38bdf8" : "#0877be";

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="OPERATIONAL INTELLIGENCE / SPILL FORECASTING"
        title="Spill Forecasting"
        text="Model potential spill movement using environmental conditions and release properties."
        action={
          <div style={{ display: "flex", gap: "8px" }}>
            {result && (
              <button
                className="module-action"
                onClick={handleReset}
                style={{
                  background: isDark ? "rgba(255, 255, 255, 0.05)" : "transparent",
                  border: `1px solid ${inputBorder}`,
                  color: textPrimary,
                }}
              >
                <RotateCcw size={16} /> Reset forecast
              </button>
            )}
            <button
              className="module-action"
              onClick={runSimulation}
              disabled={running}
              style={{ background: "#0877be", color: "#ffffff", border: "none" }}
            >
              <Play size={16} /> {running ? "Generating forecast..." : "Generate forecast"}
            </button>
          </div>
        }
      />

      <div className="simulation-layout" style={{ gridTemplateColumns: "310px 1fr 280px", gap: "18px" }}>
        {/* Left: Input Controls Panel */}
        <div className="control-panel" style={{ overflowY: "auto", maxHeight: "840px" }}>
          <h2 style={{ fontSize: "16px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: textPrimary }}>
            <Sliders size={18} style={{ color: accentColor }} /> Forecasting Parameters
          </h2>

          {/* Quick Presets Dropdown */}
          <div style={{ marginBottom: "16px" }}>
            <label
              htmlFor="preset-select"
              style={{ fontSize: "11px", fontWeight: 700, color: textMuted, display: "block", marginBottom: "6px", letterSpacing: "0.04em" }}
            >
              MARITIME LOCATION PRESETS
            </label>
            <ThemedSelect
              id="preset-select"
              ariaLabel="Maritime location presets"
              value={selectedPresetIdx}
              onChange={handlePresetChange}
              options={PRESET_LOCATIONS.map((loc, idx) => ({
                value: idx,
                label: loc.name,
              }))}
            />
          </div>

          {/* Coordinates Entry */}
          <div style={{ marginBottom: "16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: textMuted, display: "block", marginBottom: "6px", letterSpacing: "0.04em" }}>
              RELEASE COORDINATES (DECIMAL DEGREES)
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle, display: "block", marginBottom: "3px" }}>
                  Latitude (-90 to 90)
                </small>
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => {
                    setLatitude(e.target.value);
                    setCoordError("");
                  }}
                  style={{
                    width: "100%",
                    padding: "7px 9px",
                    borderRadius: "6px",
                    border: `1px solid ${inputBorder}`,
                    fontFamily: "monospace",
                    fontSize: "12px",
                    background: inputBg,
                    color: textPrimary,
                    outline: "none",
                  }}
                  placeholder="21.2800000000"
                />
              </div>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle, display: "block", marginBottom: "3px" }}>
                  Longitude (-180 to 180)
                </small>
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => {
                    setLongitude(e.target.value);
                    setCoordError("");
                  }}
                  style={{
                    width: "100%",
                    padding: "7px 9px",
                    borderRadius: "6px",
                    border: `1px solid ${inputBorder}`,
                    fontFamily: "monospace",
                    fontSize: "12px",
                    background: inputBg,
                    color: textPrimary,
                    outline: "none",
                  }}
                  placeholder="72.4500000000"
                />
              </div>
            </div>
            {coordError && (
              <p style={{ margin: "5px 0 0", color: "#ef4444", fontSize: "11px", fontWeight: 600 }}>{coordError}</p>
            )}

            <button
              type="button"
              onClick={fetchLiveEnvironment}
              disabled={loadingEnv}
              style={{
                width: "100%",
                marginTop: "10px",
                padding: "7px 10px",
                borderRadius: "6px",
                border: isDark ? "1px solid #0284c7" : "1px solid #0877be",
                background: isDark ? "rgba(56, 189, 248, 0.12)" : "rgba(8, 119, 190, 0.08)",
                color: accentColor,
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                transition: "all 0.15s ease",
              }}
            >
              <CloudSun size={14} />
              {loadingEnv ? "Fetching Open-Meteo..." : "Fetch Live Met-Ocean Conditions"}
            </button>
            <div style={{ fontSize: "11px", color: textSubtle, marginTop: "5px" }}>
              Data source: <strong style={{ color: textMuted }}>{envStatus}</strong>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: `1px solid ${dividerColor}`, margin: "14px 0" }} />

          {/* Release Volume Slider */}
          <label style={{ display: "block", marginBottom: "14px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: textMuted, fontWeight: 600 }}>
              <span>Release Volume (Tons)</span>
              <b style={{ fontFamily: "monospace", color: accentColor }}>
                {volume} tons (~{Math.round(volume * 1.18)} m³)
              </b>
            </span>
            <input
              type="range"
              min="10"
              max="2500"
              step="10"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#0877be", marginTop: "4px" }}
            />
          </label>

          {/* Oil Type Dropdown - Themed and accessible */}
          <div style={{ marginBottom: "14px" }}>
            <label
              htmlFor="oil-type-select"
              style={{ fontSize: "11px", fontWeight: 700, color: textMuted, display: "block", marginBottom: "6px", letterSpacing: "0.04em" }}
            >
              OIL SPECIFICATION & DENSITY
            </label>
            <ThemedSelect
              id="oil-type-select"
              ariaLabel="Oil specification and density"
              value={oilTypeIdx}
              onChange={setOilTypeIdx}
              options={OIL_TYPES.map((oil, idx) => ({
                value: idx,
                label: oil.name,
                sublabel: `(SG: ${oil.sg})`,
              }))}
            />
          </div>

          {/* Forecast Horizon - DEFAULT 48 HOURS */}
          <label style={{ display: "block", marginBottom: "14px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: textMuted, fontWeight: 600 }}>
              <span>Forecast Horizon (Default: 48h)</span>
              <b style={{ fontFamily: "monospace", color: accentColor }}>{forecastHorizon} hours</b>
            </span>
            <input
              type="range"
              min="6"
              max="72"
              step="6"
              value={forecastHorizon}
              onChange={(e) => setForecastHorizon(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#0877be", marginTop: "4px" }}
            />
          </label>

          {/* Wind Speed & Direction */}
          <label style={{ display: "block", marginBottom: "14px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: textMuted, fontWeight: 600 }}>
              <span>Surface Wind (10m)</span>
              <b style={{ fontFamily: "monospace", color: accentColor }}>
                {windSpeed} km/h ({(windSpeed * 0.54).toFixed(1)} kts) · {windDirection}° ({degToCompass(windDirection)})
              </b>
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "4px" }}>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle }}>Speed: {windSpeed} km/h</small>
                <input
                  type="range"
                  min="0"
                  max="70"
                  value={windSpeed}
                  onChange={(e) => setWindSpeed(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0877be" }}
                />
              </div>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle }}>Heading: {windDirection}°</small>
                <input
                  type="range"
                  min="0"
                  max="355"
                  step="5"
                  value={windDirection}
                  onChange={(e) => setWindDirection(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0877be" }}
                />
              </div>
            </div>
          </label>

          {/* Ocean Currents */}
          <label style={{ display: "block", marginBottom: "14px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: textMuted, fontWeight: 600 }}>
              <span>Ocean Surface Currents</span>
              <b style={{ fontFamily: "monospace", color: accentColor }}>
                {currentSpeed} km/h · {currentDirection}° ({degToCompass(currentDirection)})
              </b>
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "4px" }}>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle }}>Speed: {currentSpeed} km/h</small>
                <input
                  type="range"
                  min="0"
                  max="6"
                  step="0.1"
                  value={currentSpeed}
                  onChange={(e) => setCurrentSpeed(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0877be" }}
                />
              </div>
              <div>
                <small style={{ fontSize: "10px", color: textSubtle }}>Heading: {currentDirection}°</small>
                <input
                  type="range"
                  min="0"
                  max="355"
                  step="5"
                  value={currentDirection}
                  onChange={(e) => setCurrentDirection(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0877be" }}
                />
              </div>
            </div>
          </label>

          {/* Particles & Dispersion */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "14px" }}>
            <label>
              <span style={{ fontSize: "10px", color: textMuted, fontWeight: 600 }}>Particles: {particles}</span>
              <input
                type="range"
                min="50"
                max="500"
                step="50"
                value={particles}
                onChange={(e) => setParticles(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#0877be" }}
              />
            </label>
            <label>
              <span style={{ fontSize: "10px", color: textMuted, fontWeight: 600 }}>Eddy Spread: {spreadKm} km</span>
              <input
                type="range"
                min="0.5"
                max="8"
                step="0.5"
                value={spreadKm}
                onChange={(e) => setSpreadKm(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#0877be" }}
              />
            </label>
          </div>

          {/* Sensitive Zones Toggle */}
          <button
            type="button"
            className="simulation-toggle"
            onClick={() => setSensitiveZones(!sensitiveZones)}
            style={{
              width: "100%",
              border: "none",
              borderTop: `1px solid ${dividerColor}`,
              background: "transparent",
              cursor: "pointer",
              padding: "10px 0 0",
              color: textMuted,
            }}
          >
            <span>Overlay coastal sensitivity zones</span>
            {sensitiveZones ? <ToggleRight size={24} style={{ color: "#16a34a" }} /> : <ToggleLeft size={24} />}
          </button>
        </div>

        {/* Center: Geographic Map & Timeline Scrubber */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", height: "100%" }}>
          <div style={{ flex: 1, minHeight: "460px" }}>
            <SimulationGisMap
              releasePoint={{ latitude, longitude }}
              simulationResult={result?.simulation}
              predictionResult={result?.prediction}
              showSensitiveZones={sensitiveZones}
              forecastHours={forecastHorizon}
              currentScrubHour={scrubHour}
            />
          </div>

          {/* Interactive 48-Hour Timeline Scrubber */}
          <div
            style={{
              padding: "12px 18px",
              borderRadius: "10px",
              background: isDark ? "rgba(15, 25, 38, 0.8)" : "rgba(148, 163, 184, 0.08)",
              border: `1px solid ${inputBorder}`,
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div style={{ minWidth: "95px" }}>
              <small style={{ fontSize: "10px", fontWeight: 700, color: textSubtle, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Forecast Time
              </small>
              <div style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "14px", color: accentColor }}>
                +{scrubHour}h / {forecastHorizon}h
              </div>
            </div>

            <input
              type="range"
              min="0"
              max={forecastHorizon}
              step="1"
              value={scrubHour}
              onChange={(e) => setScrubHour(Number(e.target.value))}
              style={{ flex: 1, accentColor: "#0877be" }}
            />

            <div style={{ display: "flex", gap: "6px" }}>
              {[0, Math.round(forecastHorizon / 2), forecastHorizon].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setScrubHour(h)}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "5px",
                    border: `1px solid ${inputBorder}`,
                    background: scrubHour === h ? "#0877be" : (isDark ? "rgba(255, 255, 255, 0.05)" : "transparent"),
                    color: scrubHour === h ? "#ffffff" : textPrimary,
                    fontSize: "11px",
                    fontFamily: "monospace",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  +{h}h
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Heuristic Risk Breakdown & Model Verification */}
        <div className="result-panel" style={{ display: "flex", flexDirection: "column", gap: "14px", color: textPrimary }}>
          <div>
            <small style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", color: textSubtle }}>
              ENSEMBLE RISK EVALUATION
            </small>
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginTop: "4px" }}>
              <strong style={{ fontSize: "34px", fontWeight: 700, color: textPrimary }}>
                {result ? result.prediction.risk_score.toFixed(1) : "--"}
              </strong>
              <em style={{ fontStyle: "normal", fontSize: "16px", color: textSubtle }}>%</em>
            </div>
            <span
              style={{
                display: "inline-block",
                marginTop: "4px",
                fontSize: "11px",
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: "10px",
                background: result
                  ? result.prediction.severity === "CRITICAL"
                    ? (isDark ? "#7f1d1d" : "#fee2e2")
                    : result.prediction.severity === "HIGH"
                    ? (isDark ? "#7c2d12" : "#ffedd5")
                    : (isDark ? "#14532d" : "#dcfce7")
                  : (isDark ? "#1e293b" : "#f1f5f9"),
                color: result
                  ? result.prediction.severity === "CRITICAL"
                    ? (isDark ? "#fecaca" : "#b91c1c")
                    : result.prediction.severity === "HIGH"
                    ? (isDark ? "#fed7aa" : "#c2410c")
                    : (isDark ? "#bbf7d0" : "#15803d")
                  : textSubtle,
                border: result
                  ? `1px solid ${
                      result.prediction.severity === "CRITICAL"
                        ? (isDark ? "#991b1b" : "#fca5a5")
                        : result.prediction.severity === "HIGH"
                        ? (isDark ? "#9a3412" : "#fdba74")
                        : (isDark ? "#166534" : "#86efac")
                    }`
                  : `1px solid ${dividerColor}`,
              }}
            >
              {result ? `${result.prediction.severity} SEVERITY` : "Ready to calculate"}
            </span>
          </div>

          <hr style={{ border: 0, borderTop: `1px solid ${dividerColor}`, margin: "4px 0" }} />

          {/* Factor Breakdown */}
          {result?.prediction?.factors ? (
            <div>
              <small style={{ fontSize: "10px", fontWeight: 700, color: textSubtle, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Risk Factors Breakdown
              </small>
              <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: textMuted }}>Volume factor:</span>
                  <b style={{ color: textPrimary }}>{result.prediction.factors.spill_volume_factor} / 35</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: textMuted }}>Wind factor:</span>
                  <b style={{ color: textPrimary }}>{result.prediction.factors.wind_factor} / 20</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: textMuted }}>Ocean current factor:</span>
                  <b style={{ color: textPrimary }}>{result.prediction.factors.current_factor} / 15</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: textMuted }}>Coastal proximity factor:</span>
                  <b style={{ color: textPrimary }}>{result.prediction.factors.coast_proximity_factor} / 30</b>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: "11px", color: textSubtle, lineHeight: 1.4 }}>
              Execute forecast to compute multi-factor heuristic risk score driven by volume, wind, current, and coastal distance.
            </div>
          )}

          <hr style={{ border: 0, borderTop: `1px solid ${dividerColor}`, margin: "4px 0" }} />

          {/* Transport Vector Summary */}
          <div>
            <small style={{ fontSize: "10px", fontWeight: 700, color: textSubtle, textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Predicted Net Transport
            </small>
            <div style={{ marginTop: "6px", fontSize: "11px", display: "flex", flexDirection: "column", gap: "5px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: textMuted }}>Net drift speed:</span>
                <b style={{ color: accentColor }}>{netTransportSpeedKmh} km/h</b>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: textMuted }}>48h displacement:</span>
                <b style={{ color: accentColor }}>~{estimatedDisplacementKm} km</b>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: textMuted }}>Active particles:</span>
                <b style={{ color: textPrimary }}>{result ? result.simulation.particles : particles}</b>
              </div>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: `1px solid ${dividerColor}`, margin: "4px 0" }} />

          {/* Model Transparency Note */}
          <div
            style={{
              padding: "11px",
              borderRadius: "8px",
              background: isDark ? "rgba(8, 119, 190, 0.12)" : "rgba(8, 119, 190, 0.06)",
              border: `1px solid ${isDark ? "#0284c7" : "rgba(8, 119, 190, 0.2)"}`,
              fontSize: "11px",
              lineHeight: 1.45,
            }}
          >
            <div style={{ fontWeight: 700, color: accentColor, marginBottom: "4px", display: "flex", alignItems: "center", gap: "5px" }}>
              <Info size={13} /> Model Specifications
            </div>
            <div style={{ color: textPrimary }}>
              <strong>Algorithm:</strong> 2D Lagrangian surface drift baseline (v1).
            </div>
            <div style={{ color: textMuted, marginTop: "2px" }}>
              <strong>Dynamics:</strong> 3% wind leeway rule + vector addition with ocean currents + Gaussian eddy diffusion.
            </div>
            <div style={{ marginTop: "5px", color: textSubtle, fontSize: "10px" }}>
              <em>Note: Prototype surface model; does not compute chemical weathering (evaporation/emulsification).</em>
            </div>
          </div>

          {error && (
            <div
              style={{
                padding: "9px",
                borderRadius: "6px",
                background: isDark ? "#7f1d1d" : "#fee2e2",
                color: isDark ? "#fecaca" : "#b91c1c",
                fontSize: "11px",
                border: `1px solid ${isDark ? "#991b1b" : "#fca5a5"}`,
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}
        </div>
      </div>
    </Dashboard>
  );
}

// Named alias export for backward compatibility
export const SpillForecastingPage = AISimulationPage;
