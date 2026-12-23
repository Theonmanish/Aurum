import { parentPort, workerData } from 'node:worker_threads'
import { existsSync } from 'node:fs'
import vosk, { Model, Recognizer } from 'vosk-koffi'
import type { RecognitionInput, RecognitionMessage } from './types'

const port = parentPort
const modelPath = (workerData as { modelPath: string }).modelPath
let model: Model | null = null
let recognizer: Recognizer<any> | null = null
let processing = Promise.resolve()
let active = true
let lastPartial = ''

function send(message: RecognitionMessage) { port?.postMessage(message) }
function release() {
  recognizer?.free()
  recognizer = null
  model?.free()
  model = null
}
function stop() {
  active = false
  void processing.then(() => {
    if (recognizer) {
      const finalText = recognizer.finalResult().alternatives[0]?.text?.trim()
      if (finalText) send({ type: 'result', text: finalText })
    }
    release()
    send({ type: 'stopped' })
    port?.close()
  }).catch(fail)
}
function fail(error: unknown) {
  active = false
  release()
  send({ type: 'error', message: error instanceof Error ? error.message : 'Offline recognition failed.' })
  port?.close()
}

try {
  if (!existsSync(modelPath)) throw new Error(`Vosk model folder was not found: ${modelPath}`)
  vosk.setLogLevel(-1)
  model = new Model(modelPath)
  if (!model.handle) throw new Error('Vosk could not load the selected model folder.')
  recognizer = new Recognizer({ model, sampleRate: 16000 })
  send({ type: 'ready' })
} catch (error) {
  fail(error)
}

port?.on('message', (message: RecognitionInput) => {
  if (message.type === 'stop') {
    stop()
    return
  }
  if (!active || !recognizer || message.samples.byteLength === 0) return
  const bytes = Buffer.from(message.samples.buffer, message.samples.byteOffset, message.samples.byteLength)
  processing = processing.then(async () => {
    if (!active || !recognizer) return
    if (await recognizer.acceptWaveformAsync(bytes)) {
      const text = recognizer.result().alternatives[0]?.text?.trim() ?? ''
      lastPartial = ''
      if (text) send({ type: 'result', text })
    } else {
      const partial = recognizer.partialResult().partial.trim()
      if (partial && partial !== lastPartial) {
        lastPartial = partial
        send({ type: 'partial', text: partial })
      }
    }
  }).catch(fail)
})
