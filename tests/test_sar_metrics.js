import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateSarCoverage,
  formatSarCoverageText,
  formatSarSummary,
  DEFAULT_SAR_TILE_PIXELS,
} from "../src/utils/sarMetrics.js";

test("SAR Metrics - Valid coverage near 48%", () => {
  // Test case 1a: Authoritative ratio 0.48 with 31,457 pixels
  const result48 = {
    oil_pixel_count: 31457,
    oil_area_fraction: 0.48,
  };
  const coverage48 = calculateSarCoverage(result48);
  assert.equal(coverage48, 48.0);
  assert.equal(formatSarCoverageText(coverage48), "48.0% coverage");
  assert.equal(
    formatSarSummary(result48),
    "Slick detected (31457 pixels, 48.0% coverage)"
  );

  // Test case 1b: Real inference output ~46.4% with 30,395 pixels
  const realInference = {
    oil_pixel_count: 30395,
    oil_area_fraction: 30395 / DEFAULT_SAR_TILE_PIXELS, // 0.46379089...
  };
  const realCoverage = calculateSarCoverage(realInference);
  assert(Number.isFinite(realCoverage));
  assert.equal(realCoverage.toFixed(1), "46.4");
  assert.equal(formatSarCoverageText(realCoverage), "46.4% coverage");
  assert.equal(
    formatSarSummary(realInference),
    "Slick detected (30395 pixels, 46.4% coverage)"
  );

  // Test case 1c: Unit consistency - pre-computed percentage input (must not multiply by 100 again)
  const preComputedPercent = {
    oil_pixel_count: 31457,
    oil_area_fraction: 48.0, // passed as 48.0 percentage instead of 0.48 ratio
  };
  assert.equal(calculateSarCoverage(preComputedPercent), 48.0);
  assert.equal(
    formatSarSummary(preComputedPercent),
    "Slick detected (31457 pixels, 48.0% coverage)"
  );
});

test("SAR Metrics - Zero detected pixels", () => {
  // Test case 2a: Explicit 0 pixels and 0.0 fraction
  const zeroResult = {
    oil_pixel_count: 0,
    oil_area_fraction: 0.0,
  };
  const zeroCoverage = calculateSarCoverage(zeroResult);
  assert.equal(zeroCoverage, 0.0);
  assert.equal(formatSarCoverageText(zeroCoverage), "0.0% coverage");
  assert.equal(
    formatSarSummary(zeroResult),
    "Slick detected (0 pixels, 0.0% coverage)"
  );

  // Test case 2b: 0 pixels with missing fraction property (calculated from pixels)
  const zeroPixelsOnly = {
    oil_pixel_count: 0,
  };
  assert.equal(calculateSarCoverage(zeroPixelsOnly), 0.0);
  assert.equal(
    formatSarSummary(zeroPixelsOnly),
    "Slick detected (0 pixels, 0.0% coverage)"
  );
});

test("SAR Metrics - Missing coverage property (fallback calculation)", () => {
  // Test case 3a: Missing fraction, valid pixel count ~48%
  const missingCoverageProp = {
    oil_pixel_count: 31457, // 31457 / 65536 ≈ 0.48000
  };
  const fallbackCoverage = calculateSarCoverage(missingCoverageProp);
  assert(Number.isFinite(fallbackCoverage));
  assert.equal(fallbackCoverage.toFixed(1), "48.0");
  assert.equal(
    formatSarSummary(missingCoverageProp),
    "Slick detected (31457 pixels, 48.0% coverage)"
  );

  // Test case 3b: Custom total pixels
  const customTotal = {
    oil_pixel_count: 240,
    total_pixels: 500,
  };
  assert.equal(calculateSarCoverage(customTotal), 48.0);
  assert.equal(
    formatSarSummary(customTotal),
    "Slick detected (240 pixels, 48.0% coverage)"
  );

  // Test case 3c: Missing both coverage and pixel counts
  const emptyResult = {};
  assert.equal(calculateSarCoverage(emptyResult), null);
  assert.equal(formatSarCoverageText(null), "Coverage unavailable");
  assert.equal(
    formatSarSummary(emptyResult),
    "Slick detected (pixels unknown, Coverage unavailable)"
  );

  // Test case 3d: null or undefined result
  assert.equal(calculateSarCoverage(null), null);
  assert.equal(formatSarSummary(null), "No radar image evaluated.");
  assert.equal(formatSarSummary(undefined), "No radar image evaluated.");
});

test("SAR Metrics - Invalid numeric values (NaN, Infinity, strings, negatives)", () => {
  // Test case 4a: NaN fraction and invalid pixel string
  const nanResult = {
    oil_pixel_count: "bad_pixel_count",
    oil_area_fraction: NaN,
  };
  assert.equal(calculateSarCoverage(nanResult), null);
  assert.equal(formatSarCoverageText(calculateSarCoverage(nanResult)), "Coverage unavailable");
  assert.equal(
    formatSarSummary(nanResult),
    "Slick detected (pixels unknown, Coverage unavailable)"
  );

  // Test case 4b: Infinity fraction and non-numeric pixels
  const infResult = {
    oil_pixel_count: null,
    oil_area_fraction: Infinity,
  };
  assert.equal(calculateSarCoverage(infResult), null);
  assert.equal(formatSarCoverageText(calculateSarCoverage(infResult)), "Coverage unavailable");
  assert.equal(
    formatSarSummary(infResult),
    "Slick detected (pixels unknown, Coverage unavailable)"
  );

  // Test case 4c: Negative fraction / negative pixel count
  const negativeResult = {
    oil_pixel_count: -100,
    oil_area_fraction: -0.25,
  };
  assert.equal(calculateSarCoverage(negativeResult), null);
  assert.equal(
    formatSarSummary(negativeResult),
    "Slick detected (pixels unknown, Coverage unavailable)"
  );

  // Test case 4d: Division by zero protection (total_pixels = 0)
  const divZeroResult = {
    oil_pixel_count: 500,
    total_pixels: 0,
  };
  assert.equal(calculateSarCoverage(divZeroResult, 0), null);
  assert.equal(
    formatSarSummary(divZeroResult),
    "Slick detected (500 pixels, 0.8% coverage)" // falls back to default 65536 pixels
  );

  // Test case 4e: Ensure NaN% and Infinity% are NEVER returned under any circumstances
  assert(!formatSarCoverageText(NaN).includes("NaN"));
  assert(!formatSarCoverageText(Infinity).includes("Infinity"));
  assert(!formatSarCoverageText(-Infinity).includes("Infinity"));
  assert.equal(formatSarCoverageText(NaN), "Coverage unavailable");
  assert.equal(formatSarCoverageText(Infinity), "Coverage unavailable");
});
