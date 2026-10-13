import { useState, useRef, useEffect, useId } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useTheme } from "../../store/ThemeContext";

/**
 * Accessible, theme-aware custom dropdown select component.
 * Solves OS/browser native <select> dark-mode rendering bugs where options
 * appear with white backgrounds and pale text on Windows/Chromium.
 *
 * Implements WAI-ARIA Combobox / Listbox pattern with complete keyboard navigation:
 * - ArrowDown / ArrowUp to navigate options
 * - Enter / Space to open and select
 * - Escape to dismiss
 * - Tab to blur and dismiss
 */
export function ThemedSelect({
  id: explicitId,
  label,
  value,
  onChange,
  options = [], // [{ value: any, label: string, sublabel?: string }]
  disabled = false,
  ariaLabel,
  className = "",
  style = {},
}) {
  const generatedId = useId();
  const id = explicitId || generatedId;
  const listboxId = `${id}-listbox`;

  const { isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxRef = useRef(null);

  // Normalize options to { value, label, sublabel }
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === "object" && opt !== null) {
      return {
        value: opt.value,
        label: opt.label ?? String(opt.value),
        sublabel: opt.sublabel ?? "",
      };
    }
    return { value: opt, label: String(opt), sublabel: "" };
  });

  const selectedIndex = normalizedOptions.findIndex((opt) => opt.value === value);
  const selectedOption = normalizedOptions[selectedIndex] || normalizedOptions[0];

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listboxRef.current) {
      const items = listboxRef.current.querySelectorAll('[role="option"]');
      if (items[highlightedIndex]) {
        items[highlightedIndex].scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex, isOpen]);

  function handleTriggerClick() {
    if (disabled) return;
    if (!isOpen) {
      setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }

  function handleSelectOption(optValue) {
    onChange(optValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < normalizedOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : normalizedOptions.length - 1
        );
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < normalizedOptions.length) {
          handleSelectOption(normalizedOptions[highlightedIndex].value);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        break;
      case "Tab":
        setIsOpen(false);
        break;
      case "Home":
        e.preventDefault();
        setHighlightedIndex(0);
        break;
      case "End":
        e.preventDefault();
        setHighlightedIndex(normalizedOptions.length - 1);
        break;
      default:
        break;
    }
  }

  // Theme-aware color variables with guaranteed WCAG contrast
  const colors = {
    triggerBg: isDark ? "#131f30" : "#ffffff",
    triggerBorder: isDark ? "#2a3f5a" : "#cbd5e1",
    triggerText: isDark ? "#f8fafc" : "#0f172a",
    menuBg: isDark ? "#0f1926" : "#ffffff",
    menuBorder: isDark ? "#2a3f5a" : "#cbd5e1",
    optionText: isDark ? "#e2e8f0" : "#1e293b",
    optionHoverBg: isDark ? "#1a2d45" : "#f1f5f9",
    optionHoverText: isDark ? "#ffffff" : "#0f172a",
    optionSelectedBg: isDark ? "rgba(56, 189, 248, 0.12)" : "rgba(8, 119, 190, 0.08)",
    optionSelectedText: isDark ? "#38bdf8" : "#0877be",
    sublabel: isDark ? "#94a3b8" : "#64748b",
  };

  return (
    <div
      ref={containerRef}
      className={`themed-select-container ${className}`}
      style={{
        position: "relative",
        width: "100%",
        ...style,
      }}
    >
      {/* Combobox Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel || label || "Select option"}
        disabled={disabled}
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "7px 10px",
          borderRadius: "7px",
          border: `1px solid ${isOpen ? (isDark ? "#38bdf8" : "#0877be") : colors.triggerBorder}`,
          background: colors.triggerBg,
          color: colors.triggerText,
          fontSize: "12px",
          fontWeight: 500,
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          outline: "none",
          boxShadow: isOpen
            ? `0 0 0 2px ${isDark ? "rgba(56, 189, 248, 0.25)" : "rgba(8, 119, 190, 0.2)"}`
            : "none",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        }}
      >
        <span style={{ display: "flex", alignItems: "baseline", gap: "6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <span>{selectedOption ? selectedOption.label : "Select..."}</span>
          {selectedOption?.sublabel && (
            <span style={{ fontSize: "11px", color: colors.sublabel }}>
              {selectedOption.sublabel}
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          style={{
            flexShrink: 0,
            color: isDark ? "#94a3b8" : "#64748b",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
          }}
        />
      </button>

      {/* Pop-up Options Listbox */}
      {isOpen && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={id}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 9999,
            maxHeight: "240px",
            overflowY: "auto",
            margin: 0,
            padding: "4px",
            listStyle: "none",
            borderRadius: "8px",
            border: `1px solid ${colors.menuBorder}`,
            background: colors.menuBg,
            boxShadow: isDark
              ? "0 10px 25px -5px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)"
              : "0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.05)",
          }}
        >
          {normalizedOptions.map((opt, index) => {
            const isSelected = opt.value === value;
            const isHighlighted = index === highlightedIndex;

            return (
              <li
                key={String(opt.value)}
                id={`${id}-opt-${index}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelectOption(opt.value)}
                onMouseEnter={() => setHighlightedIndex(index)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  padding: "7px 10px",
                  borderRadius: "5px",
                  fontSize: "12px",
                  cursor: "pointer",
                  background: isSelected
                    ? colors.optionSelectedBg
                    : isHighlighted
                    ? colors.optionHoverBg
                    : "transparent",
                  color: isSelected
                    ? colors.optionSelectedText
                    : isHighlighted
                    ? colors.optionHoverText
                    : colors.optionText,
                  fontWeight: isSelected ? 600 : 400,
                  transition: "background 0.1s ease, color 0.1s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                  <span>{opt.label}</span>
                  {opt.sublabel && (
                    <span style={{ fontSize: "11px", color: isSelected ? colors.optionSelectedText : colors.sublabel }}>
                      {opt.sublabel}
                    </span>
                  )}
                </div>
                {isSelected && (
                  <Check
                    size={14}
                    style={{ flexShrink: 0, color: colors.optionSelectedText }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
