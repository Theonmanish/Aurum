const test = require('node:test')
const assert = require('node:assert/strict')
const { parseCommand } = require('../dist-electron/voice/CommandParser.js')
const { SpeechRecognition } = require('../dist-electron/voice/SpeechRecognition.js')

test('parses website and search navigation while preserving the supplied text', () => {
  assert.deepEqual(parseCommand('Open YouTube'), { type: 'navigate', target: 'YouTube' })
  assert.deepEqual(parseCommand('go to https://example.com'), { type: 'navigate', target: 'https://example.com' })
  assert.deepEqual(parseCommand('Search for quiet mechanical keyboards'), { type: 'search', query: 'quiet mechanical keyboards' })
})

test('parses browser and tab controls', () => {
  for (const [input, expected] of [
    ['go back', 'back'], ['previous page', 'back'], ['go forward', 'forward'], ['refresh', 'refresh'],
    ['new tab', 'new-tab'], ['open tab', 'new-tab'], ['open a tab', 'new-tab'], ['open new tab', 'new-tab'],
    ['close this tab', 'close-tab'], ['next tab', 'next-tab'], ['previous tab', 'previous-tab'],
    ['stop loading', 'stop-loading'],
  ]) assert.equal(parseCommand(input).type, expected, input)
  assert.deepEqual(parseCommand('switch to tab three'), { type: 'switch-tab', index: 3 })
  assert.deepEqual(parseCommand('tab 2'), { type: 'switch-tab', index: 2 })
})

test('parses scrolling and keeps dictation literal', () => {
  assert.deepEqual(parseCommand('scroll down'), { type: 'scroll', direction: 'down' })
  assert.deepEqual(parseCommand('scroll to the top'), { type: 'scroll', direction: 'top' })
  assert.deepEqual(parseCommand('type refresh'), { type: 'dictate', text: 'refresh' })
  assert.deepEqual(parseCommand('Type hello, world'), { type: 'dictate', text: 'hello, world' })
})

test('does not execute incomplete or unknown commands', () => {
  assert.equal(parseCommand('open').type, 'incomplete')
  assert.equal(parseCommand('search for').type, 'incomplete')
  assert.equal(parseCommand('type').type, 'incomplete')
  assert.equal(parseCommand('do something unusual').type, 'unknown')
})

test('reports a missing local model without crashing the app process', async () => {
  const recognition = new SpeechRecognition()
  await assert.rejects(recognition.start('C:/path/that/does/not/exist'), /Vosk model folder was not found/)
})
