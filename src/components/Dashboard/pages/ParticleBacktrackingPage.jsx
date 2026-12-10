import { useCallback, useEffect, useRef, useState } from "react";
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
    updateDetectionDetails,
    resetDetectionDetails,
    clearDownstreamResults,
    setActiveStage,
    skipStage,
    skippedStages,
    stage1Result,
  } = useInvestigation();
  const values = detectionDetails;
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(null);

  useEffect(() => {
    setActiveStage("backtrack");
    return () => requestRef.current?.abort();
  }, [setActiveStage]);

  function handleSkipStage() {
    skipStage("backtrack");
    navigate("/dashboard/source-attribution");
  }

  const updateObservation = useCallback((changes) => {
    updateDetectionDetails(changes);
    setError("");
  }, [updateDetectionDetails]);

  function change(event) {
    const { name, value } = event.target;
    updateObservation({ [name]: value });
  }

  async function runBacktracking(event) {
    event.preventDefault();
    if (requestRef.current) return;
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
    const request = new AbortController();
    requestRef.current = request;
    try {
      const formattedTime = values.time.endsWith("Z")
        ? values.time
        : values.time.length === 16
          ? `${values.time}:00Z`
          : values.time;

      const result = await apiRequest("/backtrack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.signal,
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
      if (!request.signal.aborted) {
        clearDownstreamResults();
        setBacktrackResult(result);
      }
    } catch (requestError) {
      if (!request.signal.aborted) {
        setError(requestError.message || "Particle backtracking could not run.");
      }
    } finally {
      requestRef.current = null;
      if (!request.signal.aborted) setRunning(false);
    }
  }

  const source = backtrackResult?.estimated_source;

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="STAGE 2 / ENVIRONMENTAL HINDCAST"
        title="Particle backtracking"
        text="Estimate where a slick came from using wind and ocean currents around its observation time."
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

          <fieldset className="hindcast-inputs" disabled={running}>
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
          </fieldset>

          <p className="investigation-note">
            Defaults use the Wakashio spill site off Mauritius and a satellite observation from 6 August 2020. Use your scene’s location and UTC time for other investigations.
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
            <small>OBSERVATION MAP</small>
            <h2>{backtrackResult ? "Hindcast and estimated origin" : "Locate the observed slick"}</h2>
          </div>

          <BacktrackingGisMap
            coordinates={values}
            result={backtrackResult}
            disabled={running}
            onSelect={updateObservation}
            onReset={() => {
              resetDetectionDetails();
              setError("");
            }}
          />

          {running && <p className="investigation-note" role="status">Calculating source region…</p>}
          {backtrackResult && (
            <>
              <div className="source-summary">
                <span className="source-summary-label">Estimated source origin</span>
                <b className="source-summary-coords">
                  {formatCoordinateWithHemisphere(source.latitude, "lat", 10)},{" "}
                  {formatCoordinateWithHemisphere(source.longitude, "lon", 10)}
                </b>
                <small className="source-summary-meta">
                  {new Date(source.time).toUTCString()} · uncertainty radius ± {source.uncertainty_radius_km} km
                </small>
              </div>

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
