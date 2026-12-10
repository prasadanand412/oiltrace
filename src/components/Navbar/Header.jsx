import { Link } from "react-router-dom";
import { Logo } from "../Common/Logo";
import { ThemeToggle } from "../Common/ThemeToggle";

export function Header() {
  return (
    <header className="field-header field-width">
      <Logo />
      <nav className="field-nav" aria-label="Main">
        <a href="#capabilities">Tools</a>
        <Link to="/signin">Workspace</Link>
      </nav>
      <ThemeToggle />
    </header>
  );
}
