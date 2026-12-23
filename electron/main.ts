import { app, BrowserWindow, ipcMain, session, WebContentsView } from 'electron'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { VoiceController } from './voice/VoiceController'
import type { BrowserCommand } from './voice/types'

type Tab = {
  id: string
  view: WebContentsView
  title: string
  url: string
  favicon: string | null
  loading: boolean
  error: string | null
  homepage: boolean
}

let window: BrowserWindow | null = null
const tabs = new Map<string, Tab>()
let activeId = ''
let viewport = { x: 0, y: 88, width: 1000, height: 600 }
let voiceController: VoiceController | null = null

const isPlainObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object'
function validId(value: unknown): value is string { return typeof value === 'string' && tabs.has(value) }
function resolveInput(input: string): string {
  const value = input.trim()
  if (!value) throw new Error('Enter a website or search term.')
  if (/^(https?:\/\/)/i.test(value)) {
    const parsed = new URL(value)
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only web addresses are supported.')
    return parsed.href
  }
  if (/^(localhost|[\w-]+\.[a-z]{2,})(:\d+)?([/?#].*)?$/i.test(value) && !/\s/.test(value)) return `https://${value}`
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`
}

function state() {
  return {
    activeId,
    tabs: [...tabs.values()].map(({ id, view, title, url, favicon, loading, error, homepage }) => ({
      id, title, url, favicon, loading, error,
      homepage,
      canGoBack: view.webContents.canGoBack(), canGoForward: view.webContents.canGoForward(),
    })),
  }
}
function publish() { if (window && !window.isDestroyed()) window.webContents.send('tabs:changed', state()) }
function setActive(id: string) {
  const tab = tabs.get(id)
  if (!tab || !window) return
  activeId = id
  tab.view.setBounds(viewport)
  tab.view.setVisible(!tab.homepage)
  for (const other of tabs.values()) if (other.id !== id) other.view.setVisible(false)
  publish()
}
function createTab(input?: string) {
  if (!window) return
  const id = randomUUID()
  const view = new WebContentsView({
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, javascript: true },
  })
  const tab: Tab = { id, view, title: 'New tab', url: '', favicon: null, loading: false, error: null, homepage: true }
  tabs.set(id, tab)
  window.contentView.addChildView(view)
  view.setBounds(viewport)
  view.setVisible(false)
  const contents = view.webContents
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('page-title-updated', (_event, title) => { tab.title = title || 'Untitled'; publish() })
  contents.on('page-favicon-updated', (_event, favicons) => { tab.favicon = favicons[0] ?? null; publish() })
  contents.on('did-start-loading', () => { tab.loading = true; tab.error = null; publish() })
  contents.on('did-stop-loading', () => { tab.loading = false; publish() })
  contents.on('did-navigate', (_event, url) => { tab.homepage = false; tab.url = url; tab.error = null; publish() })
  contents.on('did-navigate-in-page', (_event, url) => { tab.url = url; publish() })
  contents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) {
      tab.loading = false
      tab.error = description
      if (!tab.url) {
        tab.homepage = true
        tab.view.setVisible(false)
      }
      publish()
    }
  })
  setActive(id)
  if (input !== undefined) navigateTab(tab, input)
}
function navigateTab(tab: Tab, input: string) {
  tab.homepage = false
  tab.error = null
  if (tab.id === activeId) tab.view.setVisible(true)
  try {
    void tab.view.webContents.loadURL(resolveInput(input)).catch((error: unknown) => {
      if (!tabs.has(tab.id)) return
      tab.loading = false
      tab.error = error instanceof Error ? error.message : 'Unable to load page'
      if (!tab.url) {
        tab.homepage = true
        tab.view.setVisible(false)
      }
      publish()
    })
  } catch (error) {
    tab.loading = false
    tab.error = error instanceof Error ? error.message : 'Enter a valid website address or search term.'
    if (!tab.url) {
      tab.homepage = true
      tab.view.setVisible(false)
    }
    publish()
  }
  publish()
}
function closeTab(id: string) {
  const tab = tabs.get(id)
  if (!tab || !window) return
  window.contentView.removeChildView(tab.view)
  tab.view.webContents.close()
  tabs.delete(id)
  if (activeId === id) {
    const next = [...tabs.keys()][Math.max(0, tabs.size - 1)]
    if (next) setActive(next)
    else createTab()
  } else publish()
}

function voiceWebsiteTarget(target: string): string {
  const value = target.trim()
  if (/^[a-z0-9-]+$/i.test(value)) return `https://www.${value.toLowerCase()}.com`
  return value
}

async function executeVoiceCommand(command: Exclude<BrowserCommand, { type: 'incomplete' | 'unknown' | 'voice-start' | 'voice-stop' }>): Promise<string> {
  const tab = tabs.get(activeId)
  if (!tab) return 'No active tab'
  const contents = tab.view.webContents
  switch (command.type) {
    case 'navigate':
      navigateTab(tab, voiceWebsiteTarget(command.target))
      return `Opening ${command.target}`
    case 'search':
      navigateTab(tab, command.query)
      return `Searching for ${command.query}`
    case 'back':
      if (!contents.canGoBack()) return 'There is no previous page'
      contents.goBack()
      return 'Going back'
    case 'forward':
      if (!contents.canGoForward()) return 'There is no next page'
      contents.goForward()
      return 'Going forward'
    case 'refresh':
      if (tab.homepage) return 'There is no page to refresh'
      contents.reload()
      return 'Refreshing page'
    case 'new-tab':
      createTab()
      return 'New tab opened'
    case 'close-tab':
      closeTab(tab.id)
      return 'Tab closed'
    case 'next-tab':
    case 'previous-tab': {
      const ids = [...tabs.keys()]
      if (ids.length < 2) return 'There is only one tab'
      const offset = command.type === 'next-tab' ? 1 : -1
      const index = (ids.indexOf(activeId) + offset + ids.length) % ids.length
      setActive(ids[index])
      return `Switched to tab ${index + 1}`
    }
    case 'switch-tab': {
      const id = [...tabs.keys()][command.index - 1]
      if (!id) return `Tab ${command.index} does not exist`
      setActive(id)
      return `Switched to tab ${command.index}`
    }
    case 'scroll': {
      if (tab.homepage) return 'There is no page to scroll'
      const deltaY = command.direction === 'up' ? -520 : command.direction === 'down' ? 520 : command.direction === 'top' ? -24000 : 24000
      contents.sendInputEvent({ type: 'mouseWheel', x: Math.floor(viewport.width / 2), y: Math.floor(viewport.height / 2), deltaX: 0, deltaY, canScroll: true })
      return command.direction === 'top' ? 'Scrolled to top' : command.direction === 'bottom' ? 'Scrolled to bottom' : `Scrolled ${command.direction}`
    }
    case 'stop-loading':
      if (!tab.loading) return 'The page is not loading'
      contents.stop()
      return 'Page loading stopped'
    case 'dictate': {
      if (tab.homepage || !command.text.trim()) return 'No webpage text field is focused'
      const hasEditableFocus = await contents.executeJavaScript(`(() => {
        const element = document.activeElement;
        if (element instanceof HTMLInputElement) return !element.disabled && !element.readOnly && !['password', 'file', 'hidden', 'button', 'submit', 'checkbox', 'radio'].includes(element.type);
        if (element instanceof HTMLTextAreaElement) return !element.disabled && !element.readOnly;
        return element instanceof HTMLElement && element.isContentEditable;
      })()`, true).catch(() => false)
      if (!hasEditableFocus) return 'No webpage text field is focused'
      await contents.insertText(command.text.slice(0, 4000))
      return 'Text entered'
    }
  }
}

function configureMicrophonePermissions() {
  const isVoiceShell = (requestingContents: Electron.WebContents | null, permission: string, mediaTypes?: string[]) =>
    requestingContents === window?.webContents && permission === 'media' && mediaTypes?.includes('audio') === true && mediaTypes.includes('video') === false
  session.defaultSession.setPermissionCheckHandler((requestingContents, permission, _origin, details) =>
    isVoiceShell(requestingContents, permission, details.mediaType === 'audio' ? ['audio'] : []))
  session.defaultSession.setPermissionRequestHandler((requestingContents, permission, callback, details) =>
    callback(isVoiceShell(requestingContents, permission, 'mediaTypes' in details ? details.mediaTypes : [])))
}

function registerIpc() {
  ipcMain.handle('tabs:list', () => state())
  ipcMain.handle('tabs:create', (_event, input?: unknown) => {
    if (input !== undefined && (typeof input !== 'string' || input.length > 4096)) throw new Error('Invalid address.')
    createTab(typeof input === 'string' ? input : undefined)
  })
  ipcMain.handle('tabs:close', (_event, id: unknown) => { if (validId(id)) closeTab(id) })
  ipcMain.handle('tabs:activate', (_event, id: unknown) => { if (validId(id)) setActive(id) })
  ipcMain.handle('tabs:navigate', (_event, id: unknown, input: unknown) => {
    if (validId(id) && typeof input === 'string' && input.length <= 4096) {
      navigateTab(tabs.get(id)!, input)
    }
  })
  for (const [channel, action] of [['tabs:back', 'back'], ['tabs:forward', 'forward'], ['tabs:reload', 'reload']] as const) {
    ipcMain.handle(channel, (_event, id: unknown) => {
      if (!validId(id)) return
      const contents = tabs.get(id)!.view.webContents
      if (action === 'back' && contents.canGoBack()) contents.goBack()
      if (action === 'forward' && contents.canGoForward()) contents.goForward()
      if (action === 'reload') contents.reload()
    })
  }
  ipcMain.handle('view:bounds', (_event, value: unknown) => {
    if (!isPlainObject(value)) return
    const { x, y, width, height } = value
    if (![x, y, width, height].every((n) => typeof n === 'number' && Number.isFinite(n))) return
    viewport = { x: Math.max(0, x as number), y: Math.max(0, y as number), width: Math.max(0, width as number), height: Math.max(0, height as number) }
    tabs.get(activeId)?.view.setBounds(viewport)
  })
  ipcMain.handle('voice:state', (event) => event.sender === window?.webContents ? voiceController?.currentState : null)
  ipcMain.handle('voice:start', (event) => event.sender === window?.webContents ? voiceController?.start() ?? false : false)
  ipcMain.handle('voice:stop', (event) => {
    if (event.sender === window?.webContents) voiceController?.stop()
  })
  ipcMain.handle('voice:microphone-error', (event, reason: unknown) => {
    if (event.sender === window?.webContents && (reason === 'denied' || reason === 'unavailable')) voiceController?.reportMicrophoneError(reason)
  })
  ipcMain.on('voice:audio', (event, samples: unknown) => {
    if (event.sender !== window?.webContents || !voiceController?.isListening || !(samples instanceof Int16Array) || samples.length > 8192) return
    voiceController.submitAudio(samples)
  })
}

function createWindow() {
  window = new BrowserWindow({
    title: 'Aurum', width: 1280, height: 800, minWidth: 520, minHeight: 420, backgroundColor: '#090a0c', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), nodeIntegration: false, contextIsolation: true, sandbox: true,
    },
  })
  window.on('resize', () => window?.webContents.send('shell:resize'))
  window.on('closed', () => { window = null })
  if (process.env.VITE_DEV_SERVER_URL) void window.loadURL(process.env.VITE_DEV_SERVER_URL)
  else void window.loadFile(path.join(__dirname, '../dist/index.html'))
  createTab()
}

app.setName('Aurum')
app.whenReady().then(() => {
  configureMicrophonePermissions()
  const modelPath = process.env.AURUM_VOSK_MODEL_PATH?.trim() || path.join(app.getPath('userData'), 'models', 'vosk-model-small-en-us-0.15')
  voiceController = new VoiceController(modelPath, executeVoiceCommand, (voiceState) => {
    if (window && !window.isDestroyed()) window.webContents.send('voice:state-changed', voiceState)
  })
  registerIpc()
  createWindow()
})
app.on('window-all-closed', () => { voiceController?.dispose(); voiceController = null; for (const tab of tabs.values()) tab.view.webContents.close(); tabs.clear(); if (process.platform !== 'darwin') app.quit() })
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
