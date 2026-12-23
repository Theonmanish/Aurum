import type { BrowserCommand, VoiceState } from './types'
import { parseCommand } from './CommandParser'
import { SpeechRecognition } from './SpeechRecognition'

export type VoiceCommandExecutor = (command: Exclude<BrowserCommand, { type: 'incomplete' | 'unknown' | 'voice-start' | 'voice-stop' }>) => Promise<string>

export class VoiceController {
  private state: VoiceState = { listening: false, speechDetected: false, transcript: null, notice: null, error: null }
  private modelPath: string
  private recognition: SpeechRecognition
  private lastTranscript = ''
  private lastCommandAt = 0
  private clearNoticeTimer: NodeJS.Timeout | null = null
  private clearSpeechTimer: NodeJS.Timeout | null = null
  private starting: Promise<boolean> | null = null
  private startToken = 0

  constructor(modelPath: string, private readonly execute: VoiceCommandExecutor, private readonly onState: (state: VoiceState) => void) {
    this.modelPath = modelPath
    this.recognition = new SpeechRecognition()
    this.recognition.on('partial', () => this.markSpeechDetected())
    this.recognition.on('result', (transcript: string) => { void this.handleResult(transcript) })
    this.recognition.on('error', (error: Error) => this.handleRecognitionError(error))
  }

  get isListening() { return this.state.listening }
  get currentState() { return { ...this.state } }

  async start(): Promise<boolean> {
    if (this.state.listening) return true
    if (this.starting) return this.starting
    const token = ++this.startToken
    this.setState({ error: null, notice: 'Loading offline speech model…' })
    this.starting = this.recognition.start(this.modelPath).then(() => {
      if (token !== this.startToken) {
        this.recognition.stop()
        return false
      }
      this.setState({ listening: true, speechDetected: false, error: null, notice: 'Listening' })
      return true
    }).catch((error: unknown) => {
      if (token !== this.startToken) return false
      const message = error instanceof Error ? error.message : 'Offline speech recognition could not start.'
      this.setState({ listening: false, speechDetected: false, error: message, notice: 'Voice unavailable' })
      return false
    }).finally(() => { this.starting = null })
    return this.starting
  }

  stop(notice = 'Listening stopped'): void {
    if (!this.state.listening && !this.starting) return
    this.startToken += 1
    this.recognition.stop()
    this.setState({ listening: false, speechDetected: false, notice })
    this.clearSpeechTimerIfNeeded()
  }

  reportMicrophoneError(reason: 'denied' | 'unavailable'): void {
    const error = reason === 'denied' ? 'Microphone access was denied.' : 'No microphone is available.'
    this.setState({ listening: false, speechDetected: false, error, notice: 'Voice unavailable' })
    this.recognition.stop()
  }

  submitAudio(samples: Int16Array): void {
    if (this.state.listening) this.recognition.submit(samples)
  }

  dispose(): void {
    this.recognition.stop()
    if (this.clearNoticeTimer) clearTimeout(this.clearNoticeTimer)
    if (this.clearSpeechTimer) clearTimeout(this.clearSpeechTimer)
  }

  private async handleResult(transcript: string) {
    if (!this.state.listening) return
    const command = parseCommand(transcript)
    const key = transcript.trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ')
    const now = Date.now()
    this.setState({ transcript: transcript.trim(), speechDetected: false, error: null })
    if (!key) return
    if (key === this.lastTranscript && now - this.lastCommandAt < 1400) {
      this.showNotice('Duplicate command ignored')
      return
    }
    this.lastTranscript = key
    this.lastCommandAt = now

    if (command.type === 'voice-stop') {
      this.stop('Listening stopped')
      return
    }
    if (command.type === 'voice-start') {
      this.showNotice('Already listening')
      return
    }
    if (command.type === 'incomplete') {
      this.showNotice(command.prompt)
      return
    }
    if (command.type === 'unknown') {
      this.showNotice('Command not recognized')
      return
    }
    try {
      const notice = await this.execute(command)
      this.showNotice(notice || 'Command executed')
    } catch (error) {
      this.showNotice(error instanceof Error ? error.message : 'Command could not be completed')
    }
  }

  private handleRecognitionError(error: Error) {
    this.setState({ listening: false, speechDetected: false, error: error.message, notice: 'Recognition stopped' })
  }

  private markSpeechDetected() {
    if (!this.state.listening) return
    if (this.clearSpeechTimer) clearTimeout(this.clearSpeechTimer)
    this.setState({ speechDetected: true })
    this.clearSpeechTimer = setTimeout(() => {
      this.clearSpeechTimer = null
      this.setState({ speechDetected: false })
    }, 700)
  }

  private showNotice(notice: string) {
    this.setState({ notice })
    if (this.clearNoticeTimer) clearTimeout(this.clearNoticeTimer)
    this.clearNoticeTimer = setTimeout(() => {
      this.clearNoticeTimer = null
      this.setState({ notice: null, transcript: null })
    }, 2600)
  }

  private clearSpeechTimerIfNeeded() {
    if (this.clearSpeechTimer) clearTimeout(this.clearSpeechTimer)
    this.clearSpeechTimer = null
  }

  private setState(patch: Partial<VoiceState>) {
    this.state = { ...this.state, ...patch }
    this.onState(this.currentState)
  }
}
