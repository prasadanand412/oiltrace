import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../store/ThemeContext";

export function ThemeToggle({ className = "" }) {
  const { theme, isDark, toggleTheme } = useTheme();

  const label = isDark ? "Switch to light theme" : "Switch to dark theme";
  const tooltip = isDark
    ? "Dark theme active · Click to switch to Light theme"
    : "Light theme active · Click to switch to Dark theme";

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${className}`}
      onClick={toggleTheme}
      aria-label={label}
      title={tooltip}
      data-testid="theme-toggle"
    >
      {isDark ? (
        <Moon size={18} className="theme-icon moon-icon" aria-hidden="true" />
      ) : (
        <Sun size={18} className="theme-icon sun-icon" aria-hidden="true" />
      )}
      <span className="sr-only">{label}</span>
    </button>
  );
}
