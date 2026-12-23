import { EventEmitter } from 'node:events'
import path from 'node:path'
import { Worker } from 'node:worker_threads'
import type { RecognitionInput, RecognitionMessage } from './types'

export class SpeechRecognition extends EventEmitter {
  private worker: Worker | null = null
  private startTimer: NodeJS.Timeout | null = null

  start(modelPath: string): Promise<void> {
    if (this.worker) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const worker = new Worker(path.join(__dirname, 'recognitionWorker.js'), { workerData: { modelPath } })
      this.worker = worker
      let settled = false
      this.startTimer = setTimeout(() => {
        if (settled) return
        settled = true
        reject(new Error('Vosk took too long to load the local model.'))
        void worker.terminate()
      }, 60000)
      worker.on('message', (message: RecognitionMessage) => {
        if (message.type === 'ready') {
          if (settled) return
          settled = true
          if (this.startTimer) clearTimeout(this.startTimer)
          this.startTimer = null
          resolve()
        } else if (message.type === 'error') {
          if (!settled) {
            settled = true
            if (this.startTimer) clearTimeout(this.startTimer)
            this.startTimer = null
            reject(new Error(message.message))
          } else this.emit('error', new Error(message.message))
        } else if (message.type === 'partial') this.emit('partial', message.text)
        else if (message.type === 'result') this.emit('result', message.text)
        else if (message.type === 'stopped') this.emit('stopped')
      })
      worker.on('error', (error) => {
        if (!settled) {
          settled = true
          if (this.startTimer) clearTimeout(this.startTimer)
          this.startTimer = null
          reject(error)
        } else this.emit('error', error)
      })
      worker.on('exit', (code) => {
        if (this.worker === worker) this.worker = null
        if (!settled && code !== 0) {
          settled = true
          if (this.startTimer) clearTimeout(this.startTimer)
          this.startTimer = null
          reject(new Error(`Vosk worker exited with code ${code}.`))
        }
      })
    })
  }

  submit(samples: Int16Array): void {
    if (!this.worker || samples.length === 0) return
    const input: RecognitionInput = { type: 'audio', samples: new Uint8Array(samples.buffer.slice(samples.byteOffset, samples.byteOffset + samples.byteLength)) }
    this.worker.postMessage(input)
  }

  stop(): void {
    if (this.worker) {
      const input: RecognitionInput = { type: 'stop' }
      this.worker.postMessage(input)
    }
  }
}
