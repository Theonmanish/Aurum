import type { BrowserTab } from '../electron/preload'
import type { VoiceState } from '../electron/voice/types'

declare global {
  interface Window {
    browser: {
      getTabs(): Promise<{ tabs: BrowserTab[]; activeId: string }>
      createTab(url?: string): Promise<void>
      closeTab(id: string): Promise<void>
      activateTab(id: string): Promise<void>
      navigate(id: string, input: string): Promise<void>
      goBack(id: string): Promise<void>
      goForward(id: string): Promise<void>
      reload(id: string): Promise<void>
      setViewport(bounds: { x: number; y: number; width: number; height: number }): Promise<void>
      onTabsChanged(callback: (state: { tabs: BrowserTab[]; activeId: string }) => void): () => void
      onResize(callback: () => void): () => void
      getVoiceState(): Promise<VoiceState | null>
      startVoice(): Promise<boolean>
      stopVoice(): Promise<void>
      reportMicrophoneError(reason: 'denied' | 'unavailable'): Promise<void>
      sendVoiceAudio(samples: Int16Array): void
      onVoiceState(callback: (state: VoiceState) => void): () => void
    }
  }
}

export {}
