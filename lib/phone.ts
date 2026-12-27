/** Phone numbers are stored as E.164 ("+19565550123"), so the same number always looks the same. */

export type PhoneCountry = 'US' | 'MX'

/** "+1" countries outside the US and Canada. Several double as Mexican area codes (868 is Matamoros and Trinidad), so they need a typed "+1". */
const OTHER_PLUS_ONE = new Set(['242', '246', '264', '268', '284', '345', '441', '473', '649', '658', '664', '721', '758', '767', '784', '809', '829', '849', '868', '869', '876'])

/**
 * Turns what someone typed into E.164, or null when it can't be a full phone number.
 * Numbers without a country code are read as `country` (US by default); "+" or "011" in front overrides it.
 */
export function toE164(input: string, country: PhoneCountry = 'US'): string | null {
  const typed = input.trim()
  if (/[^\d\s().+\-‐-―\u00a0\u200e\u200f\u202a-\u202e]/.test(typed)) return null // letters, extensions
  let digits = typed.replace(/\D/g, '')
  const international = /^[^\d+]*\+/.test(typed) || digits.startsWith('011')
  if (digits.startsWith('011')) digits = digits.slice(3)

  if (!international) {
    if (country === 'MX') digits = digits.length === 10 ? `52${digits}` : digits
    else if (digits.length === 10) {
      if (OTHER_PLUS_ONE.has(digits.slice(0, 3))) return null
      digits = `1${digits}`
    }
    if (!digits.startsWith(country === 'MX' ? '52' : '1')) return null
  }

  if (digits.startsWith('1')) return /^1[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? `+${digits}` : null
  if (digits.startsWith('52')) {
    const national = digits.slice(2).replace(/^1(?=\d{10}$)/, '') // older "+52 1" cell phone style
    return /^[2-9]\d{9}$/.test(national) ? `+52${national}` : null
  }
  return /^[2-9]\d{7,14}$/.test(digits) ? `+${digits}` : null
}

/** "+19565550123" → "(956) 555-0123" · "+528681234567" → "+52 868 123 4567" */
export function formatPhone(e164: string) {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164)
  if (us) return `(${us[1]}) ${us[2]}-${us[3]}`
  const mx = /^\+52(\d{3})(\d{3})(\d{4})$/.exec(e164)
  return mx ? `+52 ${mx[1]} ${mx[2]} ${mx[3]}` : e164
}
