/**
 * High-precision coordinate utilities for OilTrace GIS and particle tracking.
 * Supports up to 10 decimal places of numerical precision.
 */

/**
 * Format a coordinate magnitude up to maxDecimals without trailing zeros.
 *
 * @param {number|string} value
 * @param {number} [maxDecimals=10]
 * @returns {string}
 */
export function formatCoordinate(value, maxDecimals = 10) {
  if (value === null || value === undefined) return "--";
  const num = Number(value);
  if (!Number.isFinite(num)) return "--";

  const abs = Math.abs(num);
  // Round to maxDecimals avoiding floating precision noise
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(abs * factor) / factor;

  const str = rounded.toFixed(maxDecimals);
  // Strip trailing zeros after decimal point
  return str.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
}

/**
 * Format a coordinate with its directional hemisphere tag (N/S or E/W).
 *
 * @param {number|string} value - Signed or unsigned coordinate value
 * @param {"lat"|"lon"|"latitude"|"longitude"} latOrLon
 * @param {number} [maxDecimals=10]
 * @param {string} [explicitDirection] - Optional explicit hemisphere override ('N', 'S', 'E', 'W')
 * @returns {string} e.g. "18.5204123456° N"
 */
export function formatCoordinateWithHemisphere(
  value,
  latOrLon,
  maxDecimals = 10,
  explicitDirection = null,
) {
  if (value === null || value === undefined) return "--";
  const num = Number(value);
  if (!Number.isFinite(num)) return "--";

  let dir = explicitDirection;
  if (!dir) {
    const isLat = latOrLon === "lat" || latOrLon === "latitude";
    if (isLat) {
      dir = num >= 0 ? "N" : "S";
    } else {
      dir = num >= 0 ? "E" : "W";
    }
  }

  return `${formatCoordinate(num, maxDecimals)}° ${dir}`;
}

/**
 * Validates coordinate magnitude input.
 *
 * @param {string|number} rawValue
 * @param {number} min - e.g. 0
 * @param {number} max - e.g. 90 for lat, 180 for lon
 * @param {string} coordName - "Latitude" or "Longitude"
 * @param {number} [maxDecimals=10]
 * @returns {{ isValid: boolean, error: string | null, value: number | null }}
 */
export function validateCoordinateMagnitude(
  rawValue,
  min,
  max,
  coordName = "Coordinate",
  maxDecimals = 10,
) {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return { isValid: false, error: `${coordName} is required.`, value: null };
  }

  const cleanStr = String(rawValue).trim().replace(/^\+/, "");

  // Check if user entered negative sign directly into magnitude field
  if (cleanStr.startsWith("-")) {
    return {
      isValid: false,
      error: `${coordName} magnitude cannot be negative; select hemisphere to set direction.`,
      value: null,
    };
  }

  // Regex check for valid decimal format
  if (!/^\d+(\.\d+)?$/.test(cleanStr)) {
    return {
      isValid: false,
      error: `Enter a valid numeric ${coordName.toLowerCase()}.`,
      value: null,
    };
  }

  // Check decimal places limit
  if (cleanStr.includes(".")) {
    const decimalsPart = cleanStr.split(".")[1];
    if (decimalsPart.length > maxDecimals) {
      return {
        isValid: false,
        error: `${coordName} cannot exceed ${maxDecimals} decimal places (entered ${decimalsPart.length}).`,
        value: null,
      };
    }
  }

  const num = Number(cleanStr);
  if (!Number.isFinite(num)) {
    return {
      isValid: false,
      error: `Enter a valid finite number for ${coordName.toLowerCase()}.`,
      value: null,
    };
  }

  if (num < min || num > max) {
    return {
      isValid: false,
      error: `${coordName} magnitude must be between ${min} and ${max}° (entered ${num}).`,
      value: null,
    };
  }

  const factor = Math.pow(10, maxDecimals);
  const preciseNum = Math.round(num * factor) / factor;
  return { isValid: true, error: null, value: preciseNum };
}

/**
 * Convert magnitude and hemisphere direction into signed decimal degrees.
 * Applies sign exactly once without double negation.
 *
 * @param {number|string} magnitude
 * @param {"N"|"S"|"E"|"W"} direction
 * @param {number} [maxDecimals=10]
 * @returns {number}
 */
export function toSignedCoordinate(magnitude, direction, maxDecimals = 10) {
  const abs = Math.abs(Number(magnitude));
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(abs * factor) / factor;
  const dir = String(direction).toUpperCase();
  if (dir === "S" || dir === "W") {
    return -rounded;
  }
  return rounded;
}
