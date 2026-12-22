// Маска телефона +7 (700) 000-00-00.
const prefix = "+7 ("

// С чего начинаются казахстанские номера: 70x, 71x, 72x, 747, 76x, 771, 775-778.
const kazakhCode = /^7(?:[0126]\d|47|7[15-8])/

// При вставке в поле, где уже стоит "+7 (", берём вставленный номер целиком.
const lastNumber = (value: string) => value.slice(Math.max(value.lastIndexOf("+"), 0))

// Номер другой страны (+996...) или только начатый ввод с плюса.
const isForeign = (value: string) => /^\+\s*(?:[0-689]|$)/.test(lastNumber(value))

// Цифры номера без кода страны. Понимает вставку вида +77001234567, 87001234567, 8 (700) 123-45-67.
export const nationalDigits = (value: string, previous = "") => {
  const raw = lastNumber(value)
  const hasCode = raw.startsWith("+7")
  const digits = (hasCode ? raw.slice(2) : raw).replace(/\D/g, "")

  if (digits.length > 10) {
    // Одиннадцатая цифра, набранная вручную: либо номер начали с 7 (7 701...), либо цифра в конце лишняя.
    // Семёрка впереди - код страны, если без неё получается казахстанский номер. Восьмёрка - всегда код.
    const typedExtra = hasCode && previous.length === 10 && !kazakhCode.test(digits.slice(1))
    if (digits[0] === "8" || (digits[0] === "7" && !typedExtra)) return digits.slice(1, 11)
  }
  return digits.slice(0, 10)
}

export const formatPhone = (digits: string) => {
  let result = prefix + digits.slice(0, 3)
  if (digits.length > 3) result += `) ${digits.slice(3, 6)}`
  if (digits.length > 6) result += `-${digits.slice(6, 8)}`
  if (digits.length > 8) result += `-${digits.slice(8, 10)}`
  return result
}

// Значение поля и место курсора после правки пользователя.
export const maskPhone = (value: string, caret: number, previousValue: string) => {
  // Чужой номер не переделываем в +7: пусть посетитель увидит ошибку, а не чужие цифры.
  if (isForeign(value)) {
    const raw = lastNumber(value).slice(0, 30)
    return { value: raw, caret: Math.min(Math.max(caret - (value.length - lastNumber(value).length), 0), raw.length) }
  }

  const previous = nationalDigits(previousValue)
  let digits = nationalDigits(value, previous)

  // Курсор ставим после той же цифры, что и до форматирования.
  const digitsAfterCaret = value.slice(caret).replace(/\D/g, "").length
  let index = Math.max(digits.length - digitsAfterCaret, 0)

  // Backspace стёр скобку или дефис: стираем цифру перед ними, иначе маска вернёт символ и поле "застрянет".
  if (digits === previous && value.length === previousValue.length - 1 && index > 0) {
    digits = digits.slice(0, index - 1) + digits.slice(index)
    index -= 1
  }

  const formatted = formatPhone(digits)
  if (index === digits.length) return { value: formatted, caret: formatted.length }
  return { value: formatted, caret: index === 0 ? prefix.length : formatPhone(digits.slice(0, index)).length }
}

// Номер другой страны возвращаем как есть: проверку в validation.ts он не пройдёт.
export const toE164 = (value: string) => (isForeign(value) ? lastNumber(value) : `+7${nationalDigits(value)}`)
