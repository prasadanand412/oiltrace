/**
 * Utilities for SAR oil-spill detection metrics and coverage calculations.
 *
 * In the OilTrace ML pipeline (Stage 1), Sentinel-1 tiles are standard 256x256 grayscale arrays (65,536 total pixels).
 * The inference backend produces:
 *   - oil_pixel_count: integer count of predicted oil pixels
 *   - oil_area_fraction: ratio of oil pixels to total valid pixels (float in [0.0, 1.0])
 */

export const DEFAULT_SAR_TILE_PIXELS = 256 * 256; // 65,536 pixels

/**
 * Computes or retrieves the oil coverage percentage from a Stage 1 result object.
 *
 * Returns a finite number representing the percentage (e.g., 48.0 for 48%),
 * or null if coverage genuinely cannot be determined.
 *
 * @param {Object} stage1Result
 * @param {number} [defaultTotalPixels=65536]
 * @returns {number|null}
 */
export function calculateSarCoverage(stage1Result, defaultTotalPixels = DEFAULT_SAR_TILE_PIXELS) {
  if (!stage1Result || typeof stage1Result !== "object") {
    return null;
  }

  // 1. Check if an authoritative ratio or percentage is provided directly
  const rawValue =
    stage1Result.oil_area_fraction !== undefined
      ? stage1Result.oil_area_fraction
      : stage1Result.oil_fraction !== undefined
        ? stage1Result.oil_fraction
        : stage1Result.coverage;

  if (typeof rawValue === "number" && Number.isFinite(rawValue) && rawValue >= 0) {
    if (rawValue <= 1.0) {
      // Documented ratio (e.g., 0.48 or 0.0) -> convert to percentage once
      return rawValue * 100;
    }
    if (rawValue <= 100.0) {
      // Already a percentage (e.g., 48.0) -> avoid multiplying by 100 again
      return rawValue;
    }
    // Greater than 100 is physically invalid for coverage
    return null;
  }

  // 2. Otherwise calculate using detected oil-pixel count divided by total valid pixels * 100
  const pixelCount = stage1Result.oil_pixel_count;
  const totalPixels =
    typeof stage1Result.total_pixels === "number" &&
    Number.isFinite(stage1Result.total_pixels) &&
    stage1Result.total_pixels > 0
      ? stage1Result.total_pixels
      : defaultTotalPixels;

  if (
    typeof pixelCount === "number" &&
    Number.isFinite(pixelCount) &&
    pixelCount >= 0 &&
    typeof totalPixels === "number" &&
    Number.isFinite(totalPixels) &&
    totalPixels > 0
  ) {
    const fraction = pixelCount / totalPixels;
    const percentage = fraction * 100;
    return Math.min(100, Math.max(0, percentage));
  }

  return null;
}

/**
 * Formats the coverage percentage for display, guaranteeing no NaN% or Infinity%.
 *
 * @param {number|null} coveragePct
 * @param {number} [decimals=1]
 * @returns {string} e.g. "48.0% coverage" or "Coverage unavailable"
 */
export function formatSarCoverageText(coveragePct, decimals = 1) {
  if (coveragePct === null || coveragePct === undefined || !Number.isFinite(coveragePct)) {
    return "Coverage unavailable";
  }
  return `${coveragePct.toFixed(decimals)}% coverage`;
}

/**
 * Formats the complete Stage 1 summary description for the workflow completion modal.
 *
 * @param {Object} stage1Result
 * @returns {string} e.g. "Slick detected (30395 pixels, 46.4% coverage)"
 */
export function formatSarSummary(stage1Result) {
  if (!stage1Result || typeof stage1Result !== "object") {
    return "No radar image evaluated.";
  }

  const rawPixels = stage1Result.oil_pixel_count;
  const hasValidPixels = typeof rawPixels === "number" && Number.isFinite(rawPixels) && rawPixels >= 0;
  const pixelsPart = hasValidPixels ? `${rawPixels} pixels` : "pixels unknown";

  const coveragePct = calculateSarCoverage(stage1Result);
  const coveragePart = formatSarCoverageText(coveragePct, 1);

  return `Slick detected (${pixelsPart}, ${coveragePart})`;
}
