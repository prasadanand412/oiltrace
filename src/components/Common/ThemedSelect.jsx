import { useState, useRef, useEffect, useId } from "react";
import { ChevronDown, Check } from "lucide-react";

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

  return (
    <div
      ref={containerRef}
      className={`themed-select-container ${className}`}
      style={style}
    >
      {/* Combobox Trigger Button */}
      <button
        ref={triggerRef}
        className="themed-select-trigger"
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
      >
        <span style={{ display: "flex", alignItems: "baseline", gap: "6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <span>{selectedOption ? selectedOption.label : "Select..."}</span>
          {selectedOption?.sublabel && (
            <small>
              {selectedOption.sublabel}
            </small>
          )}
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>

      {/* Pop-up Options Listbox */}
      {isOpen && (
        <ul
          ref={listboxRef}
          className="themed-select-popup"
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={id}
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
                data-highlighted={isHighlighted}
                onClick={() => handleSelectOption(opt.value)}
                onMouseEnter={() => setHighlightedIndex(index)}
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                  <span>{opt.label}</span>
                  {opt.sublabel && (
                    <small>{opt.sublabel}</small>
                  )}
                </div>
                {isSelected && <Check size={14} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
