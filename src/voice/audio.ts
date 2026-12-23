export function resampleToPcm16(input: Float32Array, inputRate: number, outputRate = 16000): Int16Array {
  if (!Number.isFinite(inputRate) || inputRate <= 0 || !Number.isFinite(outputRate) || outputRate <= 0) return new Int16Array()
  const ratio = inputRate / outputRate
  const output = new Int16Array(Math.floor(input.length / ratio))
  for (let i = 0; i < output.length; i += 1) {
    const start = Math.floor(i * ratio)
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio))
    let total = 0
    for (let j = start; j < Math.min(end, input.length); j += 1) total += input[j]
    const sample = Math.max(-1, Math.min(1, total / Math.max(1, Math.min(end, input.length) - start)))
    output[i] = sample < 0 ? sample * 32768 : sample * 32767
  }
  return output
}
