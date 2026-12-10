import { capabilities } from "../../data/content";

export function Capabilities() {
  return (
    <section className="field-details" id="capabilities" aria-labelledby="tools-title">
      <div className="field-tools field-width">
        <h2 id="tools-title">Tools for the investigation</h2>
        <ol className="field-tool-list">
          {capabilities.map(([title, text], index) => (
            <li key={title}>
              <span className="field-label" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
