/** The average of the last `n` times with the best and worst left out, or null if there aren't enough. */
export function averageOf(times: number[], n: number): number | null {
  if (times.length < n) return null
  const middle = times.slice(-n).sort((a, b) => a - b).slice(1, -1)
  return middle.reduce((a, b) => a + b, 0) / middle.length
}

/** The average of `n` as it stood after each time. */
export const rollingAverage = (times: number[], n: number) => times.map((_, i) => averageOf(times.slice(0, i + 1), n))

export const STAGES = ['Cross', 'F2L', 'OLL', 'PLL']

/** Mean time per stage over the latest solves that recorded splits. */
export function stageMeans(solves: { splits?: number[] }[], latest = 12): { means: number[]; count: number } | null {
  const recent = solves.flatMap((s) => (s.splits ? [s.splits] : [])).slice(-latest)
  if (recent.length === 0) return null
  return { count: recent.length, means: STAGES.map((_, i) => recent.reduce((sum, s) => sum + s[i], 0) / recent.length) }
}

/** Round gridline values covering 0 to `max`. */
export function ticks(max: number): number[] {
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800].find((s) => max / s <= 6) ?? 3600
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}
