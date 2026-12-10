export function ModuleViewHeader({ eyebrow, title, text, action }) {
  return (
    <div className="module-view-header">
      <div>
        <span className="module-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}
