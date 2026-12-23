import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReplayTurns,
  buildSystemInstruction,
  deduplicateSources,
  deriveConversationTitle,
  detectHinglish,
  detectMemorySuggestions,
  detectScriptLanguage,
  filterConversations,
  groupConversationsByRecency,
  mapReasoningToThinkingLevel,
  resolveActiveLanguage,
  sanitizeMessageText,
  stripMarkdownForSpeech,
} from './chatLogic';
import type { Conversation } from '../types/chat';

test('detectScriptLanguage detects Hindi Devanagari vs English Latin', () => {
  assert.equal(detectScriptLanguage('नमस्ते माया, आज मौसम कैसा है?'), 'hi');
  assert.equal(detectScriptLanguage('Hello Maya, plan my morning'), 'en');
  assert.equal(detectScriptLanguage('Maya मुझे Python सिखाओ'), 'hi');
  assert.equal(detectScriptLanguage('Kya haal hai dost'), 'en');
});

test('detectHinglish recognizes Romanized Hindi phrases', () => {
  assert.equal(detectHinglish('Kya haal hai bhai, aaj mera plan banao'), true);
  assert.equal(detectHinglish('Mujhe Python samjhao'), true);
  assert.equal(detectHinglish('Please summarize this quarterly financial report'), false);
});

test('resolveActiveLanguage honors explicit mode including Hinglish', () => {
  assert.equal(resolveActiveLanguage('hi', 'Hello'), 'hi');
  assert.equal(resolveActiveLanguage('en', 'नमस्ते'), 'en');
  assert.equal(resolveActiveLanguage('hinglish', 'नमस्ते'), 'en');
  assert.equal(resolveActiveLanguage('auto', 'नमस्ते'), 'hi');
  assert.equal(resolveActiveLanguage('auto', 'Good evening'), 'en');
  assert.equal(resolveActiveLanguage('auto'), 'en');
});

test('mapReasoningToThinkingLevel maps depths accurately', () => {
  assert.equal(mapReasoningToThinkingLevel('fast'), 'minimal');
  assert.equal(mapReasoningToThinkingLevel('balanced'), 'medium');
  assert.equal(mapReasoningToThinkingLevel('deep'), 'high');
});

test('deriveConversationTitle truncates cleanly on word boundary and handles empty state', () => {
  assert.equal(deriveConversationTitle([], 'en'), 'New chat');
  assert.equal(deriveConversationTitle([], 'hi'), 'नई बातचीत');
  assert.equal(
    deriveConversationTitle([{ role: 'user', content: 'Explain black holes simply' }]),
    'Explain black holes simply'
  );
  const longTitle = deriveConversationTitle([
    {
      role: 'user',
      content: 'Write a very thoughtful step-by-step morning routine for staying energized all day',
    },
  ]);
  assert.ok(longTitle.endsWith('…'));
  assert.ok(longTitle.length <= 45);
});

test('groupConversationsByRecency separates today, yesterday, and earlier', () => {
  const now = new Date('2026-12-23T15:00:00Z').getTime();
  const conversations: Conversation[] = [
    { id: '1', title: 'Old', createdAt: now, updatedAt: now - 5 * 24 * 60 * 60 * 1000, messages: [] },
    { id: '2', title: 'Today A', createdAt: now, updatedAt: now - 60_000, messages: [] },
    { id: '3', title: 'Yesterday', createdAt: now, updatedAt: now - 24 * 60 * 60 * 1000, messages: [] },
    { id: '4', title: 'Today B', createdAt: now, updatedAt: now - 5_000, messages: [] },
  ];

  const grouped = groupConversationsByRecency(conversations, now);
  assert.deepEqual(grouped.today.map((c) => c.id), ['4', '2']);
  assert.deepEqual(grouped.yesterday.map((c) => c.id), ['3']);
  assert.deepEqual(grouped.earlier.map((c) => c.id), ['1']);
});

test('buildReplayTurns removes errored turns and attaches multimodal image to final user turn', () => {
  const turns = buildReplayTurns(
    [
      { role: 'assistant', content: 'stale orphan' },
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: '', error: 'Network failed' },
      { role: 'assistant', content: 'Hi there!' },
      { role: 'user', content: 'What is in this photo?' },
    ],
    24,
    { mime_type: 'image/jpeg', data: 'abc123' }
  );

  assert.equal(turns.length, 3);
  assert.equal(turns[0].type, 'user_input');
  assert.equal(turns[1].type, 'model_output');
  assert.equal(turns[2].type, 'user_input');
  assert.equal(turns[2].content[0].type, 'image');
  assert.equal(turns[2].content[1].type, 'text');
});

test('buildSystemInstruction includes Hindi/Hinglish, specialized agent, and approved memories', () => {
  const hiConcise = buildSystemInstruction('hi', 'concise', 'study');
  assert.ok(hiConcise.includes('Devanagari'));
  assert.ok(hiConcise.includes('short'));
  assert.ok(hiConcise.includes('Study Coach'));

  const hinglishCoding = buildSystemInstruction(
    'hinglish',
    'balanced',
    'coding',
    [{ text: 'Prefers TypeScript examples', category: 'preference' }],
    'Rohan'
  );
  assert.ok(hinglishCoding.includes('Hinglish'));
  assert.ok(hinglishCoding.includes('Coding Agent'));
  assert.ok(hinglishCoding.includes('Prefers TypeScript examples'));
  assert.ok(hinglishCoding.includes('Rohan'));
});

test('detectMemorySuggestions extracts user-approved facts in English and Hinglish', () => {
  const s1 = detectMemorySuggestions('Remember that I am preparing for UPSC exams.');
  assert.ok(s1.length >= 1);
  assert.ok(s1[0].toLowerCase().includes('upsc'));

  const s2 = detectMemorySuggestions('Mera naam Aman hai');
  assert.ok(s2.some((x) => x.includes('Aman')));

  assert.equal(detectMemorySuggestions('What time is it?').length, 0);
});

test('deduplicateSources filters invalid URLs and removes duplicates', () => {
  const list = deduplicateSources([
    { url: 'https://example.com/a', title: 'Example A' },
    { url: 'https://example.com/a', title: 'Duplicate' },
    { url: 'javascript:alert(1)', title: 'Bad' },
    { url: 'https://news.ycombinator.com/', title: 'HN' },
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].title, 'Example A');
  assert.equal(list[1].url, 'https://news.ycombinator.com/');
});

test('sanitizeMessageText trims and caps length', () => {
  assert.equal(sanitizeMessageText('   hello   '), 'hello');
  assert.equal(sanitizeMessageText('a'.repeat(5000)).length, 4000);
});

test('stripMarkdownForSpeech removes code fences and formatting symbols', () => {
  const cleaned = stripMarkdownForSpeech('**Hello** `world`!\n```js\nconsole.log(1)\n```\n- item');
  assert.ok(!cleaned.includes('**'));
  assert.ok(!cleaned.includes('```'));
  assert.ok(cleaned.includes('Hello world!'));
  assert.ok(cleaned.includes('item'));
});

test('filterConversations matches titles and message contents case-insensitively', () => {
  const list: Conversation[] = [
    {
      id: '1',
      title: 'Trip to Jaipur',
      createdAt: 1,
      updatedAt: 1,
      messages: [{ id: 'm1', role: 'user', content: 'Best cafes in pink city', createdAt: 1 }],
    },
    {
      id: '2',
      title: 'हिन्दी कविता',
      createdAt: 2,
      updatedAt: 2,
      messages: [{ id: 'm2', role: 'user', content: 'आसमान पर कविता', createdAt: 2 }],
    },
  ];
  assert.equal(filterConversations(list, 'jaipur').length, 1);
  assert.equal(filterConversations(list, 'pink city').length, 1);
  assert.equal(filterConversations(list, 'कविता').length, 1);
  assert.equal(filterConversations(list, '   ').length, 2);
});
