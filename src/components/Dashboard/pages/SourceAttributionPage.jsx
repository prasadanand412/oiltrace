import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  FastForward,
  Info,
  LoaderCircle,
  RotateCcw,
  SearchCheck,
  ShipWheel,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import { apiRequest } from "../../../services/api";
import { useInvestigation } from "../../../store/InvestigationContext";
import { InvestigationStages } from "./InvestigationStages";
import { formatSarSummary } from "../../../utils/sarMetrics";
import {
  formatCoordinateWithHemisphere,
  toSignedCoordinate,
  validateCoordinateMagnitude,
} from "../../../utils/coordinates";

export function SourceAttributionPage() {
  const navigate = useNavigate();
  const {
    backtrackResult,
    attributionResult,
    setAttributionResult,
    setActiveStage,
    skipStage,
    skippedStages,
    stage1Result,
    clearInvestigation,
    getStageStatus,
  } = useInvestigation();

  const result = attributionResult;
  const setResult = setAttributionResult;
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const requestRef = useRef(null);

  // Manual source coordinates if Stage 2 Backtracking was skipped
  const [manualSource, setManualSource] = useState({
    latitude: "18.5204",
    latitude_direction: "N",
    longitude: "73.8567",
    longitude_direction: "E",
    time: new Date().toISOString().slice(0, 16),
    uncertainty_radius_km: "4.5",
  });

  useEffect(() => {
    setActiveStage("attribution");
    return () => requestRef.current?.abort();
  }, [setActiveStage]);

  const source = backtrackResult?.estimated_source;

  function handleSkipStage() {
    skipStage("attribution");
    setShowSummary(true);
  }

  function handleManualChange(event) {
    const { name, value } = event.target;
    setManualSource((prev) => ({ ...prev, [name]: value }));
  }

  async function analyzeWithCoordinates(lat, lon, timeStr, areaGeojson, obsTime) {
    if (requestRef.current) return;
    const request = new AbortController();
    requestRef.current = request;
    setRunning(true);
    setError("");
    try {
      const response = await apiRequest("/attribution", {
        method: "POST",
        signal: request.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_latitude: lat,
          source_longitude: lon,
          source_time: timeStr,
          source_area: areaGeojson || null,
          observation_time: obsTime || timeStr,
        }),
      });
      if (!request.signal.aborted) setResult(response);
    } catch (requestError) {
      if (!request.signal.aborted) {
        setError(requestError.message || "Source attribution could not run.");
      }
    } finally {
      requestRef.current = null;
      if (!request.signal.aborted) setRunning(false);
    }
  }

  async function analyzeAutomated() {
    if (!source) return;
    await analyzeWithCoordinates(
      source.latitude,
      source.longitude,
      source.time,
      backtrackResult.geojson,
      backtrackResult.observation_time,
    );
  }

  async function analyzeManual(event) {
    event.preventDefault();
    const latValidation = validateCoordinateMagnitude(manualSource.latitude, 0, 90, "Latitude", 10);
    if (!latValidation.isValid) {
      setError(latValidation.error);
      return;
    }
    const lonValidation = validateCoordinateMagnitude(manualSource.longitude, 0, 180, "Longitude", 10);
    if (!lonValidation.isValid) {
      setError(lonValidation.error);
      return;
    }
    const signedLat = toSignedCoordinate(latValidation.value, manualSource.latitude_direction || "N");
    const signedLon = toSignedCoordinate(lonValidation.value, manualSource.longitude_direction || "E");
    const timeIso = manualSource.time.endsWith("Z") ? manualSource.time : `${manualSource.time}:00Z`;

    await analyzeWithCoordinates(signedLat, signedLon, timeIso, null, timeIso);
  }

  function handleStartNewInvestigation() {
    clearInvestigation();
    navigate("/dashboard/satellite-radar");
  }

  const sarStatus = getStageStatus("sar");
  const backtrackStatus = getStageStatus("backtrack");
  const attributionStatus = getStageStatus("attribution");

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="STAGE 3 / CANDIDATE ANALYSIS"
        title="Source attribution"
        text="Correlate the Stage 2 source estimate with available source records. Rankings are leads for investigation, never proof."
        action={
          <div className="module-actions-wrap">
            <button
              type="button"
              className="module-action-secondary"
              onClick={handleSkipStage}
              title="Skip source attribution and complete investigation workflow"
            >
              <FastForward size={16} /> Skip step
            </button>
            {(result || skippedStages.attribution) && (
              <button
                type="button"
                className="module-action"
                onClick={() => setShowSummary(true)}
              >
                <CheckCircle2 size={16} /> View workflow summary
              </button>
            )}
          </div>
        }
      />

      <InvestigationStages active="attribution" />

      {/* Notice if Stage 2 was skipped */}
      {(!source || skippedStages.backtrack) && !warningDismissed && (
        <div className="stage-skip-notice" role="status">
          <Info size={18} className="notice-icon" />
          <div className="stage-skip-notice-content">
            <strong>Stage 2 Particle Backtracking was skipped or not completed</strong>
            <p>
              Automated drift hindcast was bypassed. You can manually enter the estimated release coordinates below to correlate suspect vessels, or{" "}
              <button
                type="button"
                className="link-btn-inline"
                onClick={() => navigate("/dashboard/particle-backtracking")}
              >
                return to Stage 2 Backtracking
              </button>{" "}
              to run physical drift simulation.
            </p>
          </div>
          <button
            type="button"
            className="stage-skip-notice-dismiss"
            onClick={() => setWarningDismissed(true)}
            aria-label="Dismiss warning"
            title="Dismiss warning"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Main investigation layout: Either automated source or manual source entry */}
      <div className="attribution-layout">
        {source ? (
          <section className="investigation-panel attribution-source-panel">
            <small>ESTIMATED SOURCE (STAGE 2)</small>
            <h2>
              {formatCoordinateWithHemisphere(source.latitude, "lat", 10)},{" "}
              {formatCoordinateWithHemisphere(source.longitude, "lon", 10)}
            </h2>
            <p>
              {new Date(source.time).toLocaleString()} UTC · uncertainty radius{" "}
              {source.uncertainty_radius_km} km
            </p>
            <p className="investigation-note">
              The search uses the complete Stage 2 source geometry and time. No coordinates need to be copied.
            </p>
            <button className="module-action" onClick={analyzeAutomated} disabled={running}>
              {running ? <LoaderCircle className="spin" size={16} /> : <SearchCheck size={16} />}
              {running ? "Searching source records…" : "Run source attribution"}
            </button>
            {error && <p className="sar-error">{error}</p>}
          </section>
        ) : (
          <form className="investigation-panel attribution-source-panel" onSubmit={analyzeManual}>
            <small>MANUAL SOURCE COORDINATES</small>
            <h2>Enter estimated source</h2>
            <label>
              Estimated release time (UTC)
              <input
                type="datetime-local"
                name="time"
                value={manualSource.time}
                onChange={handleManualChange}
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
                  value={manualSource.latitude}
                  onChange={handleManualChange}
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
                  value={manualSource.latitude_direction}
                  onChange={handleManualChange}
                >
                  <option>N</option>
                  <option>S</option>
                </select>
              </label>
              <label>
                Longitude
                <input
                  type="text"
                  inputMode="decimal"
                  name="longitude"
                  value={manualSource.longitude}
                  onChange={handleManualChange}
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
                  value={manualSource.longitude_direction}
                  onChange={handleManualChange}
                >
                  <option>E</option>
                  <option>W</option>
                </select>
              </label>
            </div>
            <label>
              Search radius (km)
              <input
                type="number"
                name="uncertainty_radius_km"
                min="0.5"
                max="50"
                step="0.1"
                value={manualSource.uncertainty_radius_km}
                onChange={handleManualChange}
              />
            </label>
            <p className="investigation-note">
              Using manual coordinates because Stage 2 Backtracking was skipped.
            </p>
            {error && <p className="sar-error">{error}</p>}
            <button className="module-action" type="submit" disabled={running}>
              {running ? <LoaderCircle className="spin" size={16} /> : <SearchCheck size={16} />}
              {running ? "Searching source records…" : "Run source attribution"}
            </button>
          </form>
        )}

        <section className="investigation-result attribution-results">
          <small>CANDIDATE RANKING</small>
          {running ? (
            <div className="sar-empty-state">
              <LoaderCircle className="spin" size={23} />
              <span>Ranking possible sources…</span>
            </div>
          ) : !result ? (
            <div className="sar-empty-state">
              <ShipWheel size={24} />
              <span>
                {source
                  ? "Run the analysis to query configured source records."
                  : "Enter source coordinates and run analysis, or skip step to conclude."}
              </span>
            </div>
          ) : (
            <>
              <p className="investigation-note">{result.message}</p>
              <div className="data-status">
                Vessels: {result.source_catalog_status.vessels} · Platforms:{" "}
                {result.source_catalog_status.platforms} · Natural seeps:{" "}
                {result.source_catalog_status.natural_seeps}
              </div>
              {result.candidates.map((candidate) => (
                <article className="candidate-card" key={candidate.mmsi}>
                  <div>
                    <span>
                      #{candidate.rank} · {candidate.type}
                    </span>
                    <h3>{candidate.name}</h3>
                    <small>
                      {candidate.vessel_type} · MMSI {candidate.mmsi}
                    </small>
                  </div>
                  <strong>
                    {candidate.likelihood_score}%
                    <small>likelihood score</small>
                  </strong>
                  <p>
                    {candidate.distance_km} km · trajectory match:{" "}
                    {candidate.trajectory_match}
                  </p>
                  <ul>
                    {candidate.evidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
              {result.candidates.length === 0 && (
                <p className="investigation-note">{result.limitations}</p>
              )}
            </>
          )}
        </section>
      </div>

      {/* Investigation Workflow Completion Modal */}
      {showSummary && (
        <div className="profile-modal-backdrop" role="dialog" aria-modal="true">
          <div className="profile-modal workflow-summary-modal" style={{ maxWidth: "620px" }}>
            <div className="profile-modal-heading">
              <div>
                <h2>Investigation Workflow Complete</h2>
                <p>Status breakdown for all three sequential pipeline stages.</p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowSummary(false)}
                aria-label="Close summary"
              >
                <X size={18} />
              </button>
            </div>

            <div className="summary-stage-grid">
              <div className={`summary-stage-card stage-${sarStatus}`}>
                <div className="summary-stage-header">
                  <strong>Stage 1 · SAR Detection</strong>
                  <span className={`status-pill-text status-${sarStatus}`}>
                    {sarStatus === "completed"
                      ? "Completed"
                      : sarStatus === "skipped"
                        ? "Skipped"
                        : "Not started"}
                  </span>
                </div>
                <p>
                  {stage1Result
                    ? formatSarSummary(stage1Result)
                    : sarStatus === "skipped"
                      ? "Satellite radar imagery segmentation was skipped."
                      : "No radar image evaluated."}
                </p>
                <button
                  type="button"
                  className="link-btn-inline"
                  onClick={() => {
                    setShowSummary(false);
                    navigate("/dashboard/satellite-radar");
                  }}
                >
                  Revisit Stage 1
                </button>
              </div>

              <div className={`summary-stage-card stage-${backtrackStatus}`}>
                <div className="summary-stage-header">
                  <strong>Stage 2 · Particle Backtracking</strong>
                  <span className={`status-pill-text status-${backtrackStatus}`}>
                    {backtrackStatus === "completed"
                      ? "Completed"
                      : backtrackStatus === "skipped"
                        ? "Skipped"
                        : "Not started"}
                  </span>
                </div>
                <p>
                  {backtrackResult
                    ? `${backtrackResult.duration_hours}h hindcast · origin estimated at ${formatCoordinateWithHemisphere(source?.latitude, "lat", 10)}, ${formatCoordinateWithHemisphere(source?.longitude, "lon", 10)}`
                    : backtrackStatus === "skipped"
                      ? "Drift hindcast simulation was skipped."
                      : "No hindcast performed."}
                </p>
                <button
                  type="button"
                  className="link-btn-inline"
                  onClick={() => {
                    setShowSummary(false);
                    navigate("/dashboard/particle-backtracking");
                  }}
                >
                  Revisit Stage 2
                </button>
              </div>

              <div className={`summary-stage-card stage-${attributionStatus}`}>
                <div className="summary-stage-header">
                  <strong>Stage 3 · Source Attribution</strong>
                  <span className={`status-pill-text status-${attributionStatus}`}>
                    {attributionStatus === "completed"
                      ? "Completed"
                      : attributionStatus === "skipped"
                        ? "Skipped"
                        : "Not started"}
                  </span>
                </div>
                <p>
                  {result?.candidates?.length
                    ? `${result.candidates.length} suspect vessel(s) correlated. Top candidate: ${result.candidates[0].name} (${result.candidates[0].likelihood_score}% score).`
                    : attributionStatus === "skipped"
                      ? "Vessel correlation step was skipped."
                      : "No candidates correlated."}
                </p>
                <button
                  type="button"
                  className="link-btn-inline"
                  onClick={() => setShowSummary(false)}
                >
                  Revisit Stage 3
                </button>
              </div>
            </div>

            <div className="profile-modal-actions">
              <button
                type="button"
                className="modal-secondary"
                onClick={() => navigate("/dashboard")}
              >
                Return to Dashboard
              </button>
              <button
                type="button"
                className="module-action"
                onClick={handleStartNewInvestigation}
              >
                <RotateCcw size={16} /> Start Fresh Investigation
              </button>
            </div>
          </div>
        </div>
      )}
    </Dashboard>
  );
}
