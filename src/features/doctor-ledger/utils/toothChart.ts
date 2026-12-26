/**
 * Quadrant chart helpers.
 *
 * Teeth are stored as two-digit numbers in both formats ("11,12,46"):
 * first digit = quadrant, second digit = tooth counted from the midline.
 *
 *        1 (upper right) | 2 (upper left)
 *        ----------------+---------------
 *        4 (lower right) | 3 (lower left)
 */

export type Quadrant = 1 | 2 | 3 | 4

/** Tooth digits (1-8) per quadrant, e.g. { 1: '21', 2: '', 3: '', 4: '6' } */
export type QuadrantTeeth = Record<Quadrant, string>

export const EMPTY_QUADRANTS: QuadrantTeeth = { 1: '', 2: '', 3: '', 4: '' }

/** Screen order of the boxes: row by row, patient's right side on the left */
export const QUADRANT_LAYOUT: Quadrant[] = [1, 2, 4, 3]

/**
 * Unique digits 1-8, ordered as written on a chart: counting outwards from
 * the midline, so the two left-hand quadrants read 8 -> 1.
 */
export function orderTeeth(quadrant: Quadrant, digits: string): string {
  const sorted = cleanTeethInput(digits).split('').sort()
  if (quadrant === 1 || quadrant === 4) sorted.reverse()
  return sorted.join('')
}

/** Keep only digits 1-8, without repeats */
export function cleanTeethInput(value: string): string {
  return Array.from(new Set(value.replace(/[^1-8]/g, ''))).join('')
}

/** "11,12,46" -> quadrants. Returns null if any part is not a valid tooth. */
export function parseTeeth(toothNo: string): QuadrantTeeth | null {
  const result: QuadrantTeeth = { ...EMPTY_QUADRANTS }
  for (const token of toothNo.split(/[.,]/).map((t) => t.trim()).filter(Boolean)) {
    if (!/^[1-4][1-8]$/.test(token)) return null
    result[Number(token[0]) as Quadrant] += token[1]
  }
  return result
}

/** Quadrants -> "11,12,46" */
export function serializeTeeth(teeth: QuadrantTeeth): string {
  return ([1, 2, 3, 4] as Quadrant[])
    .flatMap((q) => cleanTeethInput(teeth[q]).split('').sort().map((t) => `${q}${t}`))
    .join(',')
}
