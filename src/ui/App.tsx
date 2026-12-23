import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import type { BrowserTab } from '../../electron/preload'
import type { VoiceState } from '../../electron/voice/types'
import { resampleToPcm16 } from '../voice/audio'

function Icon({ name }: { name: 'back' | 'forward' | 'refresh' | 'plus' | 'close' | 'globe' | 'mic' }) {
  const paths = {
    back: <><path d="m15 18-6-6 6-6"/><path d="M20 12H9"/></>,
    forward: <><path d="m9 18 6-6-6-6"/><path d="M4 12h11"/></>,
    refresh: <><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5A7 7 0 0 0 18.4 15"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
    mic: <><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3M9 21.5h6"/></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export function App() {
  const [tabs, setTabs] = useState<BrowserTab[]>([])
  const [activeId, setActiveId] = useState('')
  const [address, setAddress] = useState('')
  const [editing, setEditing] = useState(false)
  const [showError, setShowError] = useState(false)
  const [voice, setVoice] = useState<VoiceState>({ listening: false, speechDetected: false, transcript: null, notice: null, error: null })
  const [voiceStarting, setVoiceStarting] = useState(false)
  const voiceRequestRef = useRef(0)
  const viewportRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const captureRef = useRef<{ stream: MediaStream; context: AudioContext; source: MediaStreamAudioSourceNode; processor: ScriptProcessorNode } | null>(null)
  const active = tabs.find((tab) => tab.id === activeId)
  const imageUrl = `${import.meta.env.BASE_URL}bg.png`

  const updateViewport = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect()
    if (rect) void window.browser.setViewport({ x: Math.round(rect.left), y: Math.round(rect.top), width: Math.round(rect.width), height: Math.round(rect.height) })
  }, [])

  useEffect(() => {
    void window.browser.getTabs().then((state) => { setTabs(state.tabs); setActiveId(state.activeId) })
    const unsubscribe = window.browser.onTabsChanged((state) => { setTabs(state.tabs); setActiveId(state.activeId) })
    const unresize = window.browser.onResize(updateViewport)
    const observer = new ResizeObserver(updateViewport)
    if (viewportRef.current) observer.observe(viewportRef.current)
    updateViewport()
    return () => { unsubscribe(); unresize(); observer.disconnect() }
  }, [updateViewport])

  const stopCapture = useCallback(() => {
    const capture = captureRef.current
    if (!capture) return
    captureRef.current = null
    capture.processor.onaudioprocess = null
    capture.processor.disconnect()
    capture.source.disconnect()
    for (const track of capture.stream.getTracks()) track.stop()
    void capture.context.close()
  }, [])

  useEffect(() => {
    void window.browser.getVoiceState().then((state) => { if (state) setVoice(state) })
    const unsubscribe = window.browser.onVoiceState((state) => {
      setVoice(state)
      if (!state.listening) stopCapture()
    })
    return () => { unsubscribe(); stopCapture() }
  }, [stopCapture])

  useEffect(() => { if (active && !editing) setAddress(active.homepage ? '' : active.url); setShowError(false) }, [active?.id, active?.url, active?.homepage, editing])
  useEffect(() => { if (active?.error) setShowError(true) }, [active?.error])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (active) void window.browser.navigate(active.id, address)
    setEditing(false)
    inputRef.current?.blur()
  }
  const startEdit = () => { setAddress(active?.url ?? ''); setEditing(true); requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select() }) }
  const keyAddress = (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Escape') { setEditing(false); setAddress(active?.url ?? '') } }
  const toggleVoice = async () => {
    if (voice.listening || voiceStarting) {
      voiceRequestRef.current += 1
      stopCapture()
      await window.browser.stopVoice()
      setVoiceStarting(false)
      return
    }
    const request = ++voiceRequestRef.current
    setVoiceStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      if (request !== voiceRequestRef.current) {
        for (const track of stream.getTracks()) track.stop()
        return
      }
      const context = new AudioContext({ sampleRate: 16000 })
      await context.resume()
      const source = context.createMediaStreamSource(stream)
      const processor = context.createScriptProcessor(4096, 1, 1)
      captureRef.current = { stream, context, source, processor }
      processor.onaudioprocess = (event) => {
        event.outputBuffer.getChannelData(0).fill(0)
        if (captureRef.current?.processor !== processor) return
        const pcm = resampleToPcm16(event.inputBuffer.getChannelData(0), event.inputBuffer.sampleRate)
        if (pcm.length) window.browser.sendVoiceAudio(pcm)
      }
      source.connect(processor)
      processor.connect(context.destination)
      const ready = await window.browser.startVoice()
      if (!ready || request !== voiceRequestRef.current) stopCapture()
    } catch (error) {
      if (request !== voiceRequestRef.current) return
      stopCapture()
      const name = error instanceof DOMException ? error.name : ''
      const reason = ['NotAllowedError', 'SecurityError', 'PermissionDeniedError'].includes(name) ? 'denied' : 'unavailable'
      await window.browser.reportMicrophoneError(reason)
    } finally {
      if (request === voiceRequestRef.current) setVoiceStarting(false)
    }
  }
  const addressBar = (centered = false) => <form className={`address-wrap ${editing ? 'editing' : ''} ${centered ? 'homepage-address' : ''}`} onSubmit={submit}>
    <span className="secure-mark"><Icon name="globe" /></span>
    <input ref={inputRef} aria-label="Address or search" value={address} onFocus={startEdit} onChange={(event) => setAddress(event.target.value)} onKeyDown={keyAddress} spellCheck={false} placeholder="Search or enter address" />
    {active?.loading && <span className="progress" />}
  </form>

  return <main className="app-shell">
    <header className="chrome">
      <div className="tab-row">
        <div className="brand"><span className="brand-mark">A</span><span>Vauro</span></div>
        <div className="tabs" role="tablist" aria-label="Open tabs">
          {tabs.map((tab) => <div className={`tab ${tab.id === activeId ? 'active' : ''}`} key={tab.id} role="tab" aria-selected={tab.id === activeId} onClick={() => void window.browser.activateTab(tab.id)}>
            {tab.favicon ? <img className="favicon" src={tab.favicon} /> : <span className="tab-globe"><Icon name="globe" /></span>}
            <span className="tab-title">{tab.loading && <span className="loading-dot" />}{tab.title}</span>
            <button className="tab-close icon-button" aria-label={`Close ${tab.title}`} onClick={(event) => { event.stopPropagation(); void window.browser.closeTab(tab.id) }}><Icon name="close" /></button>
          </div>)}
        </div>
        <button className="new-tab icon-button" aria-label="New tab" title="New tab" onClick={() => void window.browser.createTab()}><Icon name="plus" /></button>
      </div>
      <div className="toolbar">
        <div className="nav-controls">
          <button className="icon-button" aria-label="Back" disabled={!active?.canGoBack} onClick={() => active && void window.browser.goBack(active.id)}><Icon name="back" /></button>
          <button className="icon-button" aria-label="Forward" disabled={!active?.canGoForward} onClick={() => active && void window.browser.goForward(active.id)}><Icon name="forward" /></button>
          <button className="icon-button" aria-label="Refresh" onClick={() => active && void window.browser.reload(active.id)}><Icon name="refresh" /></button>
        </div>
        {!active?.homepage && addressBar()}
        <button className={`icon-button microphone-button ${voice.listening ? 'listening' : ''} ${voice.speechDetected ? 'speech-detected' : ''}`} aria-label={voice.listening ? 'Stop listening' : 'Start listening'} title={voice.error || (voice.listening ? 'Stop voice listening' : 'Start offline voice listening')} onClick={() => void toggleVoice()}>
          <Icon name="mic" />
          <span className="voice-led" />
        </button>
        <div className="toolbar-spacer" />
      </div>
    </header>
    <section className="web-viewport" ref={viewportRef} aria-label="Website content">
      {active?.homepage && <div className="homepage" style={{ backgroundImage: `linear-gradient(180deg, rgba(5, 6, 8, .16), rgba(5, 6, 8, .34)), url("${imageUrl}")` }}>
        {addressBar(true)}
      </div>}
    </section>
    {(voice.error || (voice.notice && voice.notice !== 'Listening') || voice.transcript) && <div className={`voice-toast ${voice.error ? 'voice-error' : ''}`} role="status" aria-live="polite">
      <span className={`voice-toast-led ${voice.speechDetected ? 'speech-detected' : ''}`} />
      <span>{voice.error || voice.notice || voice.transcript}</span>
      {voice.transcript && voice.notice && <span className="voice-transcript">{voice.transcript}</span>}
    </div>}
    {showError && active?.error && <div className="error-card" role="alert"><div className="error-icon">!</div><div><strong>This page couldn’t be loaded</strong><p>{active.error}</p></div><button className="icon-button" aria-label="Dismiss error" onClick={() => setShowError(false)}><Icon name="close" /></button></div>}
  </main>
}
