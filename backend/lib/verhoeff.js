/**
 * Verhoeff Algorithm for Aadhaar 12-digit structural checksum validation.
 *
 * NOTE: The Verhoeff checksum validates that the 12-digit number has the correct
 * mathematical parity used by UIDAI format to prevent transcription errors.
 * It DOES NOT prove identity or verify citizenship without an official UIDAI biometric/OTP gateway.
 */

// The multiplication table d
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
]

// The permutation table p
const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
]

// Validates that an Aadhaar number satisfies the Verhoeff checksum
function validateVerhoeff(str) {
  if (typeof str !== 'string') str = String(str)
  const clean = str.replace(/\D/g, '')

  // Must be exactly 12 digits
  if (clean.length !== 12) {
    return { valid: false, reason: 'Aadhaar must be exactly 12 numeric digits.' }
  }

  // Reject obvious invalid repeated digits (e.g. 000000000000, 111111111111)
  if (/^(\d)\1{11}$/.test(clean)) {
    return { valid: false, reason: 'Repetitive sequences like ' + clean + ' are mathematically invalid.' }
  }

  let c = 0
  const invertedArray = clean.split('').map(Number).reverse()

  for (let i = 0; i < invertedArray.length; i++) {
    c = d[c][p[i % 8][invertedArray[i]]]
  }

  const isValid = c === 0
  return {
    valid: isValid,
    reason: isValid
      ? 'Aadhaar number satisfies 12-digit Verhoeff checksum format.'
      : 'Aadhaar number failed Verhoeff checksum validation. Please verify the digits.'
  }
}

// Mask Aadhaar to hide sensitive digits: XXXX-XXXX-1234
function maskAadhaar(str) {
  if (!str) return null
  const clean = String(str).replace(/\D/g, '')
  if (clean.length !== 12) return str
  return 'XXXX-XXXX-' + clean.slice(-4)
}

module.exports = { validateVerhoeff, maskAadhaar }
