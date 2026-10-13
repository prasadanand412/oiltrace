import { useEffect, useState } from "react";
import { ArrowRight, FastForward, Info, LoaderCircle, Route } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import { apiRequest } from "../../../services/api";
import { useInvestigation } from "../../../store/InvestigationContext";
import { InvestigationStages } from "./InvestigationStages";
import { BacktrackingGisMap } from "./BacktrackingGisMap";
import {
  formatCoordinateWithHemisphere,
  validateCoordinateMagnitude,
} from "../../../utils/coordinates";

export function ParticleBacktrackingPage() {
  const navigate = useNavigate();
  const {
    backtrackResult,
    setBacktrackResult,
    detectionDetails,
    setDetectionDetails,
    setActiveStage,
    skipStage,
    skippedStages,
    stage1Result,
  } = useInvestigation();
  const values = detectionDetails;
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setActiveStage("backtrack");
  }, [setActiveStage]);

  function handleSkipStage() {
    skipStage("backtrack");
    navigate("/dashboard/source-attribution");
  }

  function change(event) {
    const { name, value } = event.target;
    setDetectionDetails((current) => ({ ...current, [name]: value }));
    if (error) setError("");
  }

  async function runBacktracking(event) {
    event.preventDefault();
    const latValidation = validateCoordinateMagnitude(values.latitude, 0, 90, "Latitude", 10);
    if (!latValidation.isValid) {
      setError(latValidation.error);
      return;
    }
    const lonValidation = validateCoordinateMagnitude(values.longitude, 0, 180, "Longitude", 10);
    if (!lonValidation.isValid) {
      setError(lonValidation.error);
      return;
    }

    setError("");
    setRunning(true);
    try {
      const formattedTime = values.time.endsWith("Z")
        ? values.time
        : values.time.length === 16
          ? `${values.time}:00Z`
          : values.time;

      const result = await apiRequest("/backtrack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          time: formattedTime,
          latitude: latValidation.value,
          latitude_direction: values.latitude_direction || "N",
          longitude: lonValidation.value,
          longitude_direction: values.longitude_direction || "E",
          duration_hours: 24,
          steps: 24,
        }),
      });
      setBacktrackResult(result);
    } catch (requestError) {
      setError(requestError.message || "Particle backtracking could not run.");
    } finally {
      setRunning(false);
    }
  }

  const source = backtrackResult?.estimated_source;

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="STAGE 2 / ENVIRONMENTAL HINDCAST"
        title="Particle backtracking"
        text="Trace the detected slick backward through current wind and ocean-current conditions. Time is interpreted as UTC."
        action={
          <div className="module-actions-wrap">
            <button
              type="button"
              className="module-action-secondary"
              onClick={handleSkipStage}
              title="Skip particle backtracking and proceed to Stage 3 Source Attribution"
            >
              <FastForward size={16} /> Skip step
            </button>
          </div>
        }
      />
      <InvestigationStages active="backtrack" />

      {skippedStages.sar && !stage1Result && (
        <div className="stage-skip-notice" role="status">
          <Info size={18} className="notice-icon" />
          <div>
            <strong>Stage 1 SAR Detection was skipped</strong>
            <p>
              Automated SAR imagery segmentation was bypassed. You can enter observed coordinates manually below, or{" "}
              <button
                type="button"
                className="link-btn-inline"
                onClick={() => navigate("/dashboard/satellite-radar")}
              >
                return to Stage 1 SAR Detection
              </button>{" "}
              to analyze a Sentinel-1 radar tile.
            </p>
          </div>
        </div>
      )}

      <div className="investigation-layout">
        <form className="investigation-panel" onSubmit={runBacktracking}>
          <div className="panel-header-block">
            <small>OBSERVED SLICK</small>
            <h2>Set detection coordinates</h2>
          </div>

          <label>
            Detection time (UTC)
            <input
              type="datetime-local"
              name="time"
              value={values.time}
              onChange={change}
              required
            />
          </label>

          <div className="coordinate-grid">
            <label>
              Latitude
              <input
                type="text"
                inputMode="decimal"
                name="latitude"
                value={values.latitude}
                onChange={change}
                placeholder="18.5204"
                autoComplete="off"
                spellCheck={false}
                required
              />
            </label>
            <label>
              Hemisphere
              <select
                name="latitude_direction"
                value={values.latitude_direction}
                onChange={change}
              >
                <option value="N">N</option>
                <option value="S">S</option>
              </select>
            </label>
            <label>
              Longitude
              <input
                type="text"
                inputMode="decimal"
                name="longitude"
                value={values.longitude}
                onChange={change}
                placeholder="73.8567"
                autoComplete="off"
                spellCheck={false}
                required
              />
            </label>
            <label>
              Hemisphere
              <select
                name="longitude_direction"
                value={values.longitude_direction}
                onChange={change}
              >
                <option value="E">E</option>
                <option value="W">W</option>
              </select>
            </label>
          </div>

          <p className="investigation-note">
            N/S and E/W determine the sign; do not enter a negative decimal value. Supports up to 10 decimal places.
          </p>

          {error && <p className="sar-error" role="alert">{error}</p>}

          <div className="investigation-actions">
            <button
              type="submit"
              className="module-action"
              disabled={running}
            >
              {running ? <LoaderCircle className="spin" size={16} /> : <Route size={16} />}
              {running ? "Fetching environmental data…" : "Run particle backtracking"}
            </button>

            <button
              type="button"
              className={`module-action ${backtrackResult ? "module-action-ready" : "module-action-secondary"}`}
              disabled={!backtrackResult || running}
              onClick={() => navigate("/dashboard/source-attribution")}
              title={
                !backtrackResult
                  ? "Run particle backtracking to generate origin coordinates before proceeding to source attribution"
                  : "Proceed to Stage 3 Source Attribution"
              }
            >
              Continue to source attribution <ArrowRight size={16} />
            </button>

            {!backtrackResult && (
              <p className="workflow-status-hint">
                Run backtracking to calculate the estimated source origin before continuing to Stage 3.
              </p>
            )}
          </div>
        </form>

        <section className="investigation-result" aria-label="Particle backtracking results">
          <div className="panel-header-block">
            <small>BACKTRACKING RESULT</small>
            <h2>{backtrackResult ? "Estimated origin & GIS hindcast" : "Interactive Maritime GIS Hindcast"}</h2>
          </div>

          {running ? (
            <div className="sar-empty-state">
              <LoaderCircle className="spin" size={23} />
              <span>Calculating source region…</span>
            </div>
          ) : !backtrackResult ? (
            <div className="sar-empty-state">
              <Route size={24} />
              <span>Enter the UTC observation and coordinates on the left to run environmental hindcast and estimate the probable source area.</span>
            </div>
          ) : (
            <>
              <div className="source-summary">
                <span className="source-summary-label">Estimated source origin</span>
                <b className="source-summary-coords">
                  {formatCoordinateWithHemisphere(source.latitude, "lat", 10)},{" "}
                  {formatCoordinateWithHemisphere(source.longitude, "lon", 10)}
                </b>
                <small className="source-summary-meta">
                  {new Date(source.time).toLocaleString()} UTC · uncertainty radius ± {source.uncertainty_radius_km} km
                </small>
              </div>

              <BacktrackingGisMap
                trajectory={backtrackResult.trajectory}
                estimatedSource={source}
                environmentUsed={backtrackResult.environment_used}
                durationHours={backtrackResult.duration_hours}
              />

              <div className="result-details">
                <span>{backtrackResult.duration_hours} h hindcast · {backtrackResult.steps} steps</span>
                <span>
                  Wind {backtrackResult.environment_used.wind_speed_10m_kmh} km/h · Current {backtrackResult.environment_used.ocean_current_velocity_kmh} km/h
                </span>
              </div>
              <p className="investigation-note">
                {backtrackResult.method}. {backtrackResult.limitations}
              </p>
            </>
          )}
        </section>
      </div>
    </Dashboard>
  );
}
