import { Check, FastForward, Radar, Route, ShipWheel } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useInvestigation } from "../../../store/InvestigationContext";

const stages = [
  ["sar", "1", "SAR Detection", "Satellite radar segmentation", Radar, "/dashboard/satellite-radar"],
  ["backtrack", "2", "Particle Backtracking", "Environmental hindcast", Route, "/dashboard/particle-backtracking"],
  ["attribution", "3", "Source Attribution", "AIS candidate ranking", ShipWheel, "/dashboard/source-attribution"],
];

const STATUS_LABELS = {
  completed: "Completed",
  skipped: "Skipped",
  in_progress: "In progress",
  not_started: "Not started",
};

export function InvestigationStages({ active }) {
  const navigate = useNavigate();
  const { getStageStatus } = useInvestigation();

  return (
    <section className="investigation-stages" aria-label="OilTrace investigation stages">
      <div>
        <small>OILTRACE INVESTIGATION</small>
        <b>Connected workflow</b>
      </div>
      <div className="investigation-stage-list">
        {stages.map(([key, number, label, description, Icon, path]) => {
          const status = getStageStatus(key);
          const isActive = active === key;
          const statusLabel = STATUS_LABELS[status] || "Not started";

          return (
            <button
              className={`investigation-stage-btn ${isActive ? "active" : ""} stage-${status}`}
              onClick={() => navigate(path)}
              key={key}
              type="button"
              title={`${label} · ${statusLabel}`}
            >
              <span className={`stage-badge-node node-${status}`}>
                {status === "completed" ? (
                  <Check size={13} strokeWidth={2.5} />
                ) : status === "skipped" ? (
                  <FastForward size={12} strokeWidth={2.5} />
                ) : (
                  number
                )}
              </span>
              <Icon size={16} className="stage-icon" />
              <strong>
                <span className="stage-label-text">{label}</span>
                <small className="stage-status-caption">
                  <span className={`status-pill-text status-${status}`}>{statusLabel}</span>
                  {" · "}
                  {description}
                </small>
              </strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}
