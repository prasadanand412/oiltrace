import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  formatCoordinate,
  formatCoordinateWithHemisphere,
  toSignedCoordinate,
  validateCoordinateMagnitude,
} from "../src/utils/coordinates.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

test("1. Coordinate Validation - 4, 8, 10 decimal places and precision limits", () => {
  // 4 decimal places
  const v4 = validateCoordinateMagnitude("18.5204", 0, 90, "Latitude", 10);
  assert.equal(v4.isValid, true);
  assert.equal(v4.value, 18.5204);

  // 8 decimal places
  const v8 = validateCoordinateMagnitude("18.52041234", 0, 90, "Latitude", 10);
  assert.equal(v8.isValid, true);
  assert.equal(v8.value, 18.52041234);

  // 10 decimal places
  const v10 = validateCoordinateMagnitude("18.5204123456", 0, 90, "Latitude", 10);
  assert.equal(v10.isValid, true);
  assert.equal(v10.value, 18.5204123456);

  // 10 decimal places longitude
  const v10Lon = validateCoordinateMagnitude("73.8567123456", 0, 180, "Longitude", 10);
  assert.equal(v10Lon.isValid, true);
  assert.equal(v10Lon.value, 73.8567123456);

  // Trailing zeros in editable inputs - representation preserved, numeric value correct
  const vTrailing = validateCoordinateMagnitude("18.5200000000", 0, 90, "Latitude", 10);
  assert.equal(vTrailing.isValid, true);
  assert.equal(vTrailing.value, 18.52);

  // Reject more than 10 decimal places (11 decimal places)
  const vOverPrecision = validateCoordinateMagnitude("18.12345678901", 0, 90, "Latitude", 10);
  assert.equal(vOverPrecision.isValid, false);
  assert.match(vOverPrecision.error, /cannot exceed 10 decimal places/i);
});

test("2. Coordinate Validation - Boundary values and invalid inputs", () => {
  // Latitude boundaries (0 and 90)
  const latMin = validateCoordinateMagnitude("0", 0, 90, "Latitude", 10);
  assert.equal(latMin.isValid, true);
  assert.equal(latMin.value, 0);

  const latMax = validateCoordinateMagnitude("90.0000000000", 0, 90, "Latitude", 10);
  assert.equal(latMax.isValid, true);
  assert.equal(latMax.value, 90);

  // Longitude boundaries (0 and 180)
  const lonMin = validateCoordinateMagnitude("0.0000000000", 0, 180, "Longitude", 10);
  assert.equal(lonMin.isValid, true);
  assert.equal(lonMin.value, 0);

  const lonMax = validateCoordinateMagnitude("180", 0, 180, "Longitude", 10);
  assert.equal(lonMax.isValid, true);
  assert.equal(lonMax.value, 180);

  // Negative sign typed directly in magnitude field rejected
  const negLat = validateCoordinateMagnitude("-18.5204", 0, 90, "Latitude", 10);
  assert.equal(negLat.isValid, false);
  assert.match(negLat.error, /magnitude cannot be negative/i);

  // Latitude out of range (>90)
  const overLat = validateCoordinateMagnitude("90.0000000001", 0, 90, "Latitude", 10);
  assert.equal(overLat.isValid, false);
  assert.match(overLat.error, /must be between 0 and 90/i);

  // Longitude out of range (>180)
  const overLon = validateCoordinateMagnitude("180.0000000001", 0, 180, "Longitude", 10);
  assert.equal(overLon.isValid, false);
  assert.match(overLon.error, /must be between 0 and 180/i);

  // Non-numeric and malformed decimals
  const malformed = validateCoordinateMagnitude("18.52.04", 0, 90, "Latitude", 10);
  assert.equal(malformed.isValid, false);

  const nonNumeric = validateCoordinateMagnitude("xyz", 0, 90, "Latitude", 10);
  assert.equal(nonNumeric.isValid, false);

  const empty = validateCoordinateMagnitude("", 0, 90, "Latitude", 10);
  assert.equal(empty.isValid, false);
  assert.match(empty.error, /required/i);
});

test("3. Hemisphere Sign Conversion and no double-negation", () => {
  // N and E produce positive signed values
  assert.equal(toSignedCoordinate("18.5204123456", "N"), 18.5204123456);
  assert.equal(toSignedCoordinate("73.8567123456", "E"), 73.8567123456);

  // S and W produce negative signed values
  assert.equal(toSignedCoordinate("18.5204123456", "S"), -18.5204123456);
  assert.equal(toSignedCoordinate("73.8567123456", "W"), -73.8567123456);

  // Boundary conversions
  assert.equal(toSignedCoordinate("90", "N"), 90);
  assert.equal(toSignedCoordinate("90", "S"), -90);
  assert.equal(toSignedCoordinate("180", "E"), 180);
  assert.equal(toSignedCoordinate("180", "W"), -180);

  // No double-negation: passing negative magnitude does not flip sign when switching hemispheres
  assert.equal(toSignedCoordinate("-18.5204123456", "S"), -18.5204123456);
  assert.equal(toSignedCoordinate("-18.5204123456", "N"), 18.5204123456);
});

test("4. Display Formatting - formatCoordinate and formatCoordinateWithHemisphere up to 10 decimals", () => {
  // 10 decimal places preserved without unnecessary trailing zeros in read-only display
  assert.equal(formatCoordinate("18.5204123456", 10), "18.5204123456");
  assert.equal(formatCoordinate("18.5200000000", 10), "18.52");
  assert.equal(formatCoordinate(0, 10), "0");

  // With hemisphere labels
  assert.equal(formatCoordinateWithHemisphere(18.5204123456, "lat", 10), "18.5204123456° N");
  assert.equal(formatCoordinateWithHemisphere(-18.5204123456, "lat", 10), "18.5204123456° S");
  assert.equal(formatCoordinateWithHemisphere(73.8567123456, "lon", 10), "73.8567123456° E");
  assert.equal(formatCoordinateWithHemisphere(-73.8567123456, "lon", 10), "73.8567123456° W");

  // Missing or non-numeric values
  assert.equal(formatCoordinate(null), "--");
  assert.equal(formatCoordinateWithHemisphere(undefined, "lat"), "--");
  assert.equal(formatCoordinateWithHemisphere(NaN, "lat"), "--");

  // Formatting does not mutate the underlying number used for calculations
  const original = 18.5204123456;
  const formatted = formatCoordinateWithHemisphere(original, "lat", 10);
  assert.equal(original, 18.5204123456);
  assert.equal(formatted, "18.5204123456° N");
});

test("5. Stage 2 Layout & Workflow Component Integrity", () => {
  const pagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "ParticleBacktrackingPage.jsx",
  );
  const code = fs.readFileSync(pagePath, "utf-8");

  // 1. Action area exists in the left form panel
  assert.ok(code.includes('className="investigation-actions"'));

  // 2. Run particle backtracking button is inside the left panel
  assert.ok(code.includes("Run particle backtracking"));

  // 3. Continue to source attribution button is in the left panel
  assert.ok(code.includes("Continue to source attribution"));

  // 4. Continue button has disabled attribute tied to !backtrackResult
  assert.ok(code.includes("disabled={!backtrackResult || running}"));

  // 5. Left panel has clear workflow hint explaining disabled state
  assert.ok(code.includes("workflow-status-hint"));

  // 6. Right panel does NOT contain duplicate Continue button
  const rightPanelMatch = code.match(/<section className="investigation-result"[\s\S]*?<\/section>/);
  assert.ok(rightPanelMatch, "investigation-result section found");
  const rightPanelCode = rightPanelMatch[0];
  assert.ok(
    !rightPanelCode.includes("Continue to source attribution"),
    "Right panel must NOT contain duplicate Continue to source attribution button",
  );

  // 7. Inputs use text/decimal inputMode for trailing-zero retention
  assert.ok(code.includes('inputMode="decimal"'));

  // 8. Uses formatCoordinateWithHemisphere with 10 decimal precision
  assert.ok(code.includes('formatCoordinateWithHemisphere(source.latitude, "lat", 10)'));
  assert.ok(code.includes('formatCoordinateWithHemisphere(source.longitude, "lon", 10)'));

  // 9. BacktrackingGisMap uses formatCoordinateWithHemisphere
  const mapPath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "BacktrackingGisMap.jsx",
  );
  const mapCode = fs.readFileSync(mapPath, "utf-8");
  assert.ok(mapCode.includes("formatCoordinateWithHemisphere(deg, latOrLon, 10)"));
  assert.ok(!mapCode.includes("toFixed(4)"));
});

test("6. CSS Layout Alignment and Spacing Rules", () => {
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  // Top edge alignment: align-items: start on investigation-layout
  assert.ok(css.includes(".investigation-layout, .attribution-layout"));
  assert.ok(css.includes("align-items:start"));

  // Consistent padding: 18px 20px
  assert.ok(css.includes(".investigation-panel, .investigation-result"));
  assert.ok(css.includes("padding:18px 20px"));

  // Action area styling
  assert.ok(css.includes(".investigation-actions"));

  // Monospace coords styling for precision alignment
  assert.ok(css.includes(".source-summary-coords"));

  // Dark theme styling for new elements
  assert.ok(css.includes("html.dark .panel-header-block h2"));
  assert.ok(css.includes("html.dark .investigation-actions"));
  assert.ok(css.includes("html.dark .source-summary-coords"));
});
