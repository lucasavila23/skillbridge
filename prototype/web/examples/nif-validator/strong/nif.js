// Validates Spanish DNI and NIE numbers.
const LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";
const NIE_PREFIX = { X: "0", Y: "1", Z: "2" };

/**
 * @param {string} raw what the customer typed
 * @returns {{ valid: boolean, type: "DNI" | "NIE" | null, normalized: string, reason?: string }}
 */
export function validateId(raw) {
  const normalized = String(raw ?? "").toUpperCase().replace(/[\s.\-]/g, "");
  const fail = (reason, type = null) => ({ valid: false, type, normalized, reason });

  if (normalized.length !== 9) return fail("wrong-length");

  let type, digits;
  if (/^\d{8}[A-Z]$/.test(normalized)) {
    type = "DNI";
    digits = normalized.slice(0, 8);
  } else if (/^[XYZ]\d{7}[A-Z]$/.test(normalized)) {
    type = "NIE";
    digits = NIE_PREFIX[normalized[0]] + normalized.slice(1, 8);
  } else {
    return fail("bad-format");
  }

  const expected = LETTERS[Number(digits) % 23];
  if (normalized[8] !== expected) return fail("wrong-letter", type);
  return { valid: true, type, normalized };
}
