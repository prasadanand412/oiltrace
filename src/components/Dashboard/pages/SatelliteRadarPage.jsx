import { useEffect, useRef, useState } from "react";
import { ArrowRight, FastForward, LoaderCircle, MapPin, Radar, Trash2, TriangleAlert, Upload, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dashboard } from "../Dashboard";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import { apiRequest } from "../../../services/api";
import { useInvestigation } from "../../../store/InvestigationContext";
import { InvestigationStages } from "./InvestigationStages";
import { BacktrackingGisMap } from "./BacktrackingGisMap";
import { calculateSarCoverage } from "../../../utils/sarMetrics";

const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/tiff"]);

function validateImage(file) {
  if (!file) return "Select a SAR image to analyze.";
  if (!ACCEPTED_TYPES.has(file.type)) return "Upload a PNG, JPEG, or TIFF SAR image.";
  if (file.size > MAX_SIZE) return "The image must be 10 MB or smaller.";
  return null;
}

export function SatelliteRadarPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const {
    sarFile,
    sarPreviewUrl,
    sarFileName,
    stage1Result,
    setStage1Result,
    stage1Status,
    setStage1Status,
    stage1Error,
    setStage1Error,
    detectionDetails,
    updateDetectionDetails,
    resetDetectionDetails,
    updateSarImage,
    replaceSarImage,
    clearInvestigation,
    hasInvestigationData,
    hasActiveDetection,
    setActiveStage,
    skipStage,
  } = useInvestigation();

  useEffect(() => {
    setActiveStage("sar");
  }, [setActiveStage]);

  function handleSkipStage() {
    skipStage("sar");
    navigate("/dashboard/particle-backtracking");
  }

  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [localError, setLocalError] = useState("");
  const [showObservationMap, setShowObservationMap] = useState(false);

  function handleDetailChange(event) {
    const { name, value } = event.target;
    updateDetectionDetails({ [name]: value });
  }

  function handleFileSelected(file) {
    const validationError = validateImage(file);
    if (validationError) {
      setLocalError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setLocalError("");

    if (file.type === "image/tiff") {
      processApprovedFile(file, "");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        if (image.width !== 256 || image.height !== 256) {
          setLocalError("Stage 1 requires a 256 × 256 Sentinel-1 SAR tile.");
          if (fileInputRef.current) fileInputRef.current.value = "";
          return;
        }
        processApprovedFile(file, URL.createObjectURL(file));
      };
      image.onerror = () => {
        setLocalError("The uploaded file is not a valid image.");
        if (fileInputRef.current) fileInputRef.current.value = "";
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function processApprovedFile(file, objectUrl) {
    if (hasActiveDetection) {
      setPendingFile({ file, objectUrl });
      setShowReplaceConfirm(true);
    } else {
      updateSarImage(file, objectUrl, file.name);
      setStage1Error("");
    }
  }

  function confirmReplace() {
    if (pendingFile) {
      replaceSarImage(pendingFile.file, pendingFile.objectUrl, pendingFile.file.name);
      setPendingFile(null);
    }
    setShowReplaceConfirm(false);
    setLocalError("");
  }

  function cancelReplace() {
    if (pendingFile?.objectUrl && pendingFile.objectUrl.startsWith("blob:")) {
      URL.revokeObjectURL(pendingFile.objectUrl);
    }
    setPendingFile(null);
    setShowReplaceConfirm(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function confirmClear() {
    clearInvestigation();
    setShowClearConfirm(false);
    setLocalError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function cancelClear() {
    setShowClearConfirm(false);
  }

  async function analyzeImage() {
    if (!sarFile) {
      setLocalError("Select a SAR image to analyze.");
      return;
    }
    setLocalError("");
    setStage1Error("");
    setStage1Status("processing");

    try {
      const formData = new FormData();
      formData.append("image", sarFile);
      const response = await apiRequest("/sar/analyze", { method: "POST", body: formData });
      setStage1Result(response.result);
      setStage1Status("complete");
    } catch (requestError) {
      setStage1Status("idle");
      setStage1Error(requestError.message || "The SAR model could not analyze this image.");
    }
  }

  const displayedError = localError || stage1Error;

  return (
    <Dashboard>
      <ModuleViewHeader
        eyebrow="STAGE 1 / SAR DETECTION"
        title="SAR Detection"
        text="Upload a validated Sentinel-1 Synthetic Aperture Radar tile to run the OilTrace slick segmentation model."
        action={
          hasInvestigationData ? (
            <div className="module-actions-wrap">
              <button
                className="module-action-danger"
                onClick={() => setShowClearConfirm(true)}
                type="button"
                aria-label="Clear current investigation"
              >
                <Trash2 size={16} /> Clear investigation
              </button>
            </div>
          ) : null
        }
      />

      <InvestigationStages active="sar" />

      <div className="sar-analysis-layout">
        <section className="sar-upload-panel">
          <input
            id="sar-image-input"
            ref={fileInputRef}
            className="sar-file-input"
            type="file"
            accept=".png,.jpg,.jpeg,.tif,.tiff,image/png,image/jpeg,image/tiff"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleFileSelected(file);
            }}
          />

          {sarPreviewUrl ? (
            <div className="sar-preview-wrap">
              <img src={sarPreviewUrl} alt="Selected SAR scene" />
              <div className="sar-button-group">
                <button
                  type="button"
                  className="sar-btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Change image
                </button>
                <button
                  type="button"
                  className="sar-btn-danger"
                  onClick={() => setShowClearConfirm(true)}
                >
                  <Trash2 size={13} /> Clear
                </button>
              </div>
            </div>
          ) : (
            <label className="sar-drop-zone" htmlFor="sar-image-input">
              <Upload size={26} />
              <b>Choose a SAR image</b>
              <span>PNG, JPEG, or TIFF · 256 × 256 · up to 10 MB</span>
            </label>
          )}

          {sarFileName && <p className="sar-file-name">{sarFileName}</p>}
          {displayedError && <p className="sar-error">{displayedError}</p>}

          <div className="sar-metadata-card">
            <small>STAGE 1 METADATA</small>
            <h3>Detection Coordinates & Time</h3>
            <label>
              Detection time (UTC)
              <input
                type="datetime-local"
                name="time"
                value={detectionDetails.time || ""}
                onChange={handleDetailChange}
              />
            </label>
            <div className="coordinate-grid">
              <label>
                Latitude
                <input
                  type="text"
                  inputMode="decimal"
                  name="latitude"
                  value={detectionDetails.latitude || ""}
                  onChange={handleDetailChange}
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <label>
                Hemisphere
                <select
                  name="latitude_direction"
                  value={detectionDetails.latitude_direction || "N"}
                  onChange={handleDetailChange}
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
                  value={detectionDetails.longitude || ""}
                  onChange={handleDetailChange}
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <label>
                Hemisphere
                <select
                  name="longitude_direction"
                  value={detectionDetails.longitude_direction || "E"}
                  onChange={handleDetailChange}
                >
                  <option value="E">E</option>
                  <option value="W">W</option>
                </select>
              </label>
            </div>
            <p className="investigation-note">
              Defaults use the Wakashio spill site off Mauritius and a satellite observation from 6 August 2020. Use your own scene’s location and UTC time for backtracking.
            </p>
            <button
              className="module-action-secondary sar-map-toggle"
              type="button"
              aria-expanded={showObservationMap}
              onClick={() => setShowObservationMap(!showObservationMap)}
            >
              <MapPin size={16} /> {showObservationMap ? "Hide location map" : "Choose location on map"}
            </button>
            {showObservationMap && (
              <BacktrackingGisMap
                coordinates={detectionDetails}
                onSelect={updateDetectionDetails}
                onReset={resetDetectionDetails}
              />
            )}
          </div>

          <div className="sar-panel-actions">
            <button
              className="module-action"
              onClick={analyzeImage}
              disabled={!sarFile || stage1Status === "processing"}
              type="button"
              title={!sarFile ? "Select a SAR image to analyze" : "Run SAR slick segmentation model"}
            >
              {stage1Status === "processing" ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Radar size={16} />
              )}
              {stage1Status === "processing" ? "Analyzing scene…" : "Analyze scene"}
            </button>
            <button
              className="module-action-secondary"
              onClick={handleSkipStage}
              type="button"
              aria-label="Skip SAR detection step"
              title="Skip SAR detection and proceed to Stage 2"
            >
              <FastForward size={16} /> Skip step
            </button>
            {!sarFile && (
              <p className="workflow-status-hint">
                Select or upload a Sentinel-1 SAR image above to run segmentation.
              </p>
            )}
          </div>
        </section>

        <aside className="sar-result-panel">
          <small>STAGE 1 / DETECTION RESULT</small>
          {stage1Status === "processing" ? (
            <div className="sar-empty-state">
              <LoaderCircle className="spin" size={23} />
              <span>Model is analyzing the SAR tile…</span>
            </div>
          ) : stage1Result ? (
            <>
              <img
                className="sar-mask"
                src={`data:image/png;base64,${stage1Result.mask_png_base64}`}
                alt="Predicted oil-spill mask"
              />
              <div className="sar-metric">
                <span>Tile flagged as oil</span>
                <b>
                  {calculateSarCoverage(stage1Result) !== null
                    ? `${calculateSarCoverage(stage1Result).toFixed(2)}%`
                    : "Coverage unavailable"}
                </b>
              </div>
              <div className="sar-metric">
                <span>Pixels flagged as oil</span>
                <b>
                  {typeof stage1Result.oil_pixel_count === "number" && Number.isFinite(stage1Result.oil_pixel_count)
                    ? stage1Result.oil_pixel_count.toLocaleString()
                    : "Unavailable"}
                </b>
              </div>
              <p className="sar-mask-key">
                <span><i /> White: possible oil</span>
                <span><i /> Black: not flagged</span>
              </p>
              <p className="investigation-note">
                Pixel coverage is the share of this tile classified as oil, not a confidence score or a confirmed spill area.
              </p>
              <button
                className="module-action sar-next-stage"
                onClick={() => navigate("/dashboard/particle-backtracking")}
              >
                Continue to particle backtracking <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <div className="sar-empty-state">
              <Radar size={24} />
              <span>Select a 256 × 256 tile, then start analysis to view the model output.</span>
            </div>
          )}
        </aside>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="profile-modal-backdrop" role="dialog" aria-modal="true">
          <div className="profile-modal" style={{ maxWidth: "480px" }}>
            <div className="profile-modal-heading">
              <div>
                <h2>Clear Investigation?</h2>
                <p>
                  This action will permanently delete the uploaded SAR image, detection coordinates,
                  segmentation mask, and all downstream backtracking and vessel attribution results.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={cancelClear}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="profile-modal-actions">
              <button type="button" className="modal-secondary" onClick={cancelClear}>
                Cancel
              </button>
              <button type="button" className="modal-danger" onClick={confirmClear}>
                <Trash2 size={16} /> Clear Investigation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Replace Confirmation Modal */}
      {showReplaceConfirm && (
        <div className="profile-modal-backdrop" role="dialog" aria-modal="true">
          <div className="profile-modal" style={{ maxWidth: "500px" }}>
            <div className="profile-modal-heading">
              <div>
                <h2>Replace Active Investigation?</h2>
                <p>
                  You already have an active detection result. Uploading a new image will clear current
                  segmentation outputs and downstream Stage 2 / Stage 3 analysis.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={cancelReplace}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="profile-modal-actions">
              <button type="button" className="modal-secondary" onClick={cancelReplace}>
                Keep Current
              </button>
              <button type="button" className="module-action" onClick={confirmReplace}>
                <TriangleAlert size={16} /> Replace & Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </Dashboard>
  );
}
