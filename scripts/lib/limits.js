// One rule for every length, word or character limit on our own text in this
// repo (rule no-petty-tests, 6 Dec 2026, which replaces the 2 Nov 2026 "fails
// only below 75%" ruling): "A count or size of our own text never fails a
// build; at most it warns with 10%+ cushion. Hard limits only where an outside
// system or she set the number." Generators trim to fit; a missing or empty
// value is the caller's hard check, never a length.
//
// These never throw. They print one `SOFT LIMIT` warning when a value is within
// 10% of its limit or past it, and return true when they warned.
const CUSHION = 0.1;

function warn(label, message) {
  console.warn(`SOFT LIMIT ${label}: ${message} (a warning, never a failure: no-petty-tests)`);
  return true;
}

/** Warn when `value` is within 10% of `max` or past it. */
function softMax(value, max, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return warn(label, `could not be measured (${String(value)})`);
  if (value > max) return warn(label, `${value} is past the soft limit of ${max}`);
  if (value >= max * (1 - CUSHION)) return warn(label, `${value} is within 10% of the soft limit of ${max}`);
  return false;
}

/** Warn when `value` is within 10% of `min` or below it. */
function softMin(value, min, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return warn(label, `could not be measured (${String(value)})`);
  if (value < min) return warn(label, `${value} is below the soft floor of ${min}`);
  if (value <= min * (1 + CUSHION)) return warn(label, `${value} is within 10% of the soft floor of ${min}`);
  return false;
}

module.exports = { CUSHION, softMax, softMin };
