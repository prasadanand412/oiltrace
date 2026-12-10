import { ArrowUpRight, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";

export function Overview({ motionPaused, onToggleMotion }) {
  return (
    <section className="field-overview field-width" id="overview" aria-labelledby="overview-title">
      <div className="field-intro">
        <p className="field-label">MARINE OIL SPILL INVESTIGATION</p>
        <h1 id="overview-title">
          Follow <em>the slick.</em>
        </h1>
        <p className="field-summary">
          Detect oil spills in satellite radar imagery, trace them back through
          wind and currents, and find vessels that may have been nearby.
        </p>
        <Link to="/signin" className="field-button">
          Open workspace <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <button className="field-motion-control" type="button" onClick={onToggleMotion}>
        {motionPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        {motionPaused ? "Play background" : "Pause background"}
      </button>
    </section>
  );
}
