import { useNavigate } from "react-router-dom";
import { useInvestigation } from "../../../store/InvestigationContext";

const stages = [
  ["sar", "01", "SAR Detection", "Find possible slicks in radar imagery", "/dashboard/satellite-radar"],
  ["backtrack", "02", "Particle Backtracking", "Estimate the spill origin", "/dashboard/particle-backtracking"],
  ["attribution", "03", "Source Attribution", "Rank candidate vessels", "/dashboard/source-attribution"],
];

const STATUS_LABELS = {
  completed: "Completed",
  skipped: "Skipped",
  in_progress: "In progress",
  not_started: "Not started",
};

export function InvestigationStages({ active, showStatus = true }) {
  const navigate = useNavigate();
  const { getStageStatus } = useInvestigation();

  return (
    <section className="investigation-stages" aria-label="OilTrace investigation stages">
      <div className="investigation-stage-list">
        {stages.map(([key, number, label, description, path]) => {
          const status = showStatus ? getStageStatus(key) : "not_started";
          const isActive = active === key;
          const statusLabel = STATUS_LABELS[status] || "Not started";

          return (
            <button
              className={`investigation-stage-btn ${isActive ? "active" : ""} stage-${status}`}
              onClick={() => navigate(path)}
              key={key}
              type="button"
              aria-current={isActive ? "step" : undefined}
            >
              <span className="stage-number" aria-hidden="true">{number}</span>
              <strong>
                <span className="stage-label-text">{label}</span>
                <small className="stage-status-caption">
                  {showStatus && (
                    <>
                      <span className="status-pill-text">{statusLabel}</span>
                      {" · "}
                    </>
                  )}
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
