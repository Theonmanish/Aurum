import type { BrowserCommand } from './types'

const numberWords: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
}

function cleanTranscript(input: string): string {
  return input.trim().replace(/\s+/g, ' ').replace(/[.!?]+$/g, '').trim()
}

export function parseCommand(input: string): BrowserCommand {
  const transcript = cleanTranscript(input)
  const text = transcript.toLocaleLowerCase('en-US')
  if (!text) return { type: 'unknown', transcript }

  // Dictation has priority so words like "refresh" remain literal after "type".
  const dictation = transcript.match(/^type(?:\s+(.+))?$/i)
  if (dictation) return dictation[1] ? { type: 'dictate', text: dictation[1] } : { type: 'incomplete', prompt: 'What should I type?' }

  if (/^(?:start|begin|enable)\s+(?:voice\s+)?listening$/.test(text)) return { type: 'voice-start' }
  if (/^(?:stop|end|pause|disable)\s+(?:voice\s+)?listening$/.test(text)) return { type: 'voice-stop' }

  if (/^(?:new\s+(?:a\s+)?tab|open\s+(?:(?:a\s+)?tab|new\s+tab))$/.test(text)) return { type: 'new-tab' }
  if (/^(?:close|remove)\s+(?:this\s+)?tab$/.test(text)) return { type: 'close-tab' }
  if (/^(?:next|switch\s+to\s+next)\s+tab$/.test(text)) return { type: 'next-tab' }
  if (/^(?:previous|prior|switch\s+to\s+previous)\s+tab$/.test(text)) return { type: 'previous-tab' }

  const search = transcript.match(/^search(?:\s+for)?(?:\s+(.+))?$/i)
  if (search) return search[1] ? { type: 'search', query: search[1] } : { type: 'incomplete', prompt: 'What should I search for?' }

  const destination = transcript.match(/^(?:open|go\s+to|navigate\s+to|visit|load)(?:\s+(.+))?$/i)
  if (destination) return destination[1] ? { type: 'navigate', target: destination[1] } : { type: 'incomplete', prompt: 'Which website should I open?' }

  if (/^(?:go\s+)?back(?:\s+(?:a\s+)?page)?$|^previous\s+page$/.test(text)) return { type: 'back' }
  if (/^(?:go\s+)?forward(?:\s+(?:a\s+)?page)?$|^next\s+page$/.test(text)) return { type: 'forward' }
  if (/^(?:refresh|reload)(?:\s+(?:the\s+)?page)?$/.test(text)) return { type: 'refresh' }

  const tabSwitch = text.match(/^(?:switch\s+to\s+)?tab(?:\s+(\d+|[a-z]+))?$/)
  if (tabSwitch) {
    const token = tabSwitch[1]
    if (!token) return { type: 'incomplete', prompt: 'Which tab number?' }
    const index = /^\d+$/.test(token) ? Number(token) : numberWords[token]
    return index && index >= 1 && index <= 20 ? { type: 'switch-tab', index } : { type: 'unknown', transcript }
  }
  const switchToTab = text.match(/^switch\s+to\s+tab(?:\s+(.+))?$/)
  if (switchToTab) return { type: 'incomplete', prompt: 'Which tab number?' }

  if (/^scroll\s+down$/.test(text)) return { type: 'scroll', direction: 'down' }
  if (/^scroll\s+up$/.test(text)) return { type: 'scroll', direction: 'up' }
  if (/^scroll\s+to\s+(?:the\s+)?top$/.test(text)) return { type: 'scroll', direction: 'top' }
  if (/^scroll\s+to\s+(?:the\s+)?bottom$/.test(text)) return { type: 'scroll', direction: 'bottom' }
  if (/^(?:stop|cancel)\s+(?:page\s+)?loading$/.test(text)) return { type: 'stop-loading' }

  return { type: 'unknown', transcript }
}
