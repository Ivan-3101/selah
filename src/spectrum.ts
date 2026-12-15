export type Energy = { bass: number; mids: number; highs: number }

export function measure(bins: Uint8Array, rate: number, size: number): Energy {
  function rms(low: number, high: number) {
    const start = Math.ceil((low * size) / rate)
    const end = Math.min(bins.length, Math.ceil((high * size) / rate))
    let sum = 0
    for (let i = start; i < end; i++) sum += bins[i] ** 2
    return Math.sqrt(sum / Math.max(1, end - start)) / 255
  }
  return { bass: rms(25, 200), mids: rms(200, 2000), highs: rms(2000, 12000) }
}
