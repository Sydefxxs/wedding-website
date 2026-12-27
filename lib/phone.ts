export type PhoneCountry = 'US' | 'MX'

/**
 * "(956) 555-0123" → "+19565550123"; with 'MX', "868 812 3456" → "+528688123456". Null when it can't be sure.
 * 868 without a country is refused: across the river it's Matamoros, but as a +1 number it's Trinidad.
 */
export function toE164(input: string, country: PhoneCountry = 'US'): string | null {
  const s = input.trim()
  if (!s || /[^\d\s().+-]/.test(s) || s.lastIndexOf('+') > 0) return null
  let digits = s.replace(/\D/g, '')
  const typedCode = s.startsWith('+')
  if (typedCode && !/^(1|52)/.test(digits)) return /^[2-9]\d{7,14}$/.test(digits) ? `+${digits}` : null

  const mexico = typedCode ? digits.startsWith('52') : country === 'MX'
  if (mexico) {
    if (digits.length > 10 && digits.startsWith('52')) digits = digits.slice(2)
    if (digits.length === 11 && digits[0] === '1') digits = digits.slice(1) // old "+52 1" mobile prefix
    return /^[2-9]\d{9}$/.test(digits) ? `+52${digits}` : null
  }
  if (digits.length === 11 && digits[0] === '1') digits = digits.slice(1)
  // US area codes and exchanges never start with 0 or 1
  return /^(?!868)[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? `+1${digits}` : null
}

/** "+19565550123" → "(956) 555-0123" · "+528688123456" → "+52 868 812 3456" */
export function formatPhone(e164: string) {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164)
  if (us) return `(${us[1]}) ${us[2]}-${us[3]}`
  const mx = /^\+52(\d{3})(\d{3})(\d{4})$/.exec(e164)
  return mx ? `+52 ${mx[1]} ${mx[2]} ${mx[3]}` : e164
}
