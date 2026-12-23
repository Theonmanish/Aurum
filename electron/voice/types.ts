export type BrowserCommand =
  | { type: 'navigate'; target: string }
  | { type: 'search'; query: string }
  | { type: 'back' }
  | { type: 'forward' }
  | { type: 'refresh' }
  | { type: 'new-tab' }
  | { type: 'close-tab' }
  | { type: 'next-tab' }
  | { type: 'previous-tab' }
  | { type: 'switch-tab'; index: number }
  | { type: 'scroll'; direction: 'up' | 'down' | 'top' | 'bottom' }
  | { type: 'stop-loading' }
  | { type: 'dictate'; text: string }
  | { type: 'voice-start' }
  | { type: 'voice-stop' }
  | { type: 'incomplete'; prompt: string }
  | { type: 'unknown'; transcript: string }

export type VoiceState = {
  listening: boolean
  speechDetected: boolean
  transcript: string | null
  notice: string | null
  error: string | null
}

export type RecognitionMessage =
  | { type: 'ready' }
  | { type: 'partial'; text: string }
  | { type: 'result'; text: string }
  | { type: 'error'; message: string }
  | { type: 'stopped' }

export type RecognitionInput =
  | { type: 'audio'; samples: Uint8Array }
  | { type: 'stop' }
