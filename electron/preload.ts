import { contextBridge, ipcRenderer } from 'electron'
import type { VoiceState } from './voice/types'

export type BrowserTab = {
  id: string
  title: string
  url: string
  favicon: string | null
  loading: boolean
  error: string | null
  homepage: boolean
  canGoBack: boolean
  canGoForward: boolean
}

const api = {
  getTabs: (): Promise<{ tabs: BrowserTab[]; activeId: string }> => ipcRenderer.invoke('tabs:list'),
  createTab: (url?: string): Promise<void> => ipcRenderer.invoke('tabs:create', url),
  closeTab: (id: string): Promise<void> => ipcRenderer.invoke('tabs:close', id),
  activateTab: (id: string): Promise<void> => ipcRenderer.invoke('tabs:activate', id),
  navigate: (id: string, input: string): Promise<void> => ipcRenderer.invoke('tabs:navigate', id, input),
  goBack: (id: string): Promise<void> => ipcRenderer.invoke('tabs:back', id),
  goForward: (id: string): Promise<void> => ipcRenderer.invoke('tabs:forward', id),
  reload: (id: string): Promise<void> => ipcRenderer.invoke('tabs:reload', id),
  setViewport: (bounds: { x: number; y: number; width: number; height: number }): Promise<void> => ipcRenderer.invoke('view:bounds', bounds),
  onTabsChanged: (callback: (state: { tabs: BrowserTab[]; activeId: string }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: { tabs: BrowserTab[]; activeId: string }) => callback(state)
    ipcRenderer.on('tabs:changed', listener)
    return () => ipcRenderer.removeListener('tabs:changed', listener)
  },
  onResize: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('shell:resize', listener)
    return () => ipcRenderer.removeListener('shell:resize', listener)
  },
  getVoiceState: (): Promise<VoiceState | null> => ipcRenderer.invoke('voice:state'),
  startVoice: (): Promise<boolean> => ipcRenderer.invoke('voice:start'),
  stopVoice: (): Promise<void> => ipcRenderer.invoke('voice:stop'),
  reportMicrophoneError: (reason: 'denied' | 'unavailable'): Promise<void> => ipcRenderer.invoke('voice:microphone-error', reason),
  sendVoiceAudio: (samples: Int16Array): void => ipcRenderer.send('voice:audio', samples),
  onVoiceState: (callback: (state: VoiceState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: VoiceState) => callback(state)
    ipcRenderer.on('voice:state-changed', listener)
    return () => ipcRenderer.removeListener('voice:state-changed', listener)
  },
}

contextBridge.exposeInMainWorld('browser', api)
