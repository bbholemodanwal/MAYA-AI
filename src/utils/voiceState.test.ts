import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMicError,
  getRecognitionLangTag,
  isMicActivePhase,
  normalizeVoiceTranscript,
  shouldCommitUtterance,
  transitionVoicePhase,
} from './voiceState';

test('transitionVoicePhase handles full continuous hands-free turn lifecycle', () => {
  let phase = transitionVoicePhase('idle', { type: 'OPEN_REQUEST_PERMISSION' });
  assert.equal(phase, 'requesting-permission');

  phase = transitionVoicePhase(phase, { type: 'PERMISSION_GRANTED' });
  assert.equal(phase, 'listening');
  assert.equal(isMicActivePhase(phase), true);

  phase = transitionVoicePhase(phase, { type: 'SPEECH_FINALIZED' });
  assert.equal(phase, 'processing');
  assert.equal(isMicActivePhase(phase), false);

  phase = transitionVoicePhase(phase, { type: 'AI_THINKING' });
  assert.equal(phase, 'thinking');

  phase = transitionVoicePhase(phase, { type: 'AI_SPEAKING' });
  assert.equal(phase, 'speaking');
  assert.equal(isMicActivePhase(phase), false);

  phase = transitionVoicePhase(phase, { type: 'SPEECH_ENDED', autoContinue: true });
  assert.equal(phase, 'listening');
  assert.equal(isMicActivePhase(phase), true);
});

test('pause and resume safely halt and restart listening without background capture', () => {
  let phase = transitionVoicePhase('listening', { type: 'PAUSE' });
  assert.equal(phase, 'paused');
  assert.equal(isMicActivePhase(phase), false);

  assert.equal(transitionVoicePhase(phase, { type: 'SPEECH_ENDED', autoContinue: true }), 'paused');
  assert.equal(transitionVoicePhase(phase, { type: 'AI_SPEAKING' }), 'paused');

  phase = transitionVoicePhase(phase, { type: 'RESUME' });
  assert.equal(phase, 'listening');
  assert.equal(isMicActivePhase(phase), true);

  phase = transitionVoicePhase(phase, { type: 'STOP' });
  assert.equal(phase, 'idle');
  assert.equal(isMicActivePhase(phase), false);
});

test('classifyMicError distinguishes permission denied, iframe block, busy mic, and unsupported', () => {
  assert.equal(classifyMicError('NotAllowedError', false), 'permission-denied');
  assert.equal(classifyMicError('not-allowed', true), 'iframe-blocked');
  assert.equal(classifyMicError('SecurityError', false), 'iframe-blocked');
  assert.equal(classifyMicError('NotReadableError', false), 'audio-capture');
  assert.equal(classifyMicError('audio-capture', false), 'audio-capture');
  assert.equal(classifyMicError('NotFoundError', false), 'not-found');
  assert.equal(classifyMicError('network', false), 'network');
  assert.equal(classifyMicError('no-speech', false), 'no-speech');
});

test('getRecognitionLangTag maps Hindi, English, Hinglish, and Auto accurately', () => {
  assert.equal(getRecognitionLangTag('hi'), 'hi-IN');
  assert.equal(getRecognitionLangTag('en'), 'en-US');
  assert.equal(getRecognitionLangTag('hinglish'), 'en-IN');
  assert.equal(getRecognitionLangTag('auto'), 'en-IN');
});

test('normalizeVoiceTranscript and shouldCommitUtterance gate silence commits safely', () => {
  assert.equal(normalizeVoiceTranscript('  नमस्ते   माया  '), 'नमस्ते माया');
  assert.equal(shouldCommitUtterance('   ', 2000, 1400), false);
  assert.equal(shouldCommitUtterance('hello maya', 900, 1400), false);
  assert.equal(shouldCommitUtterance('hello maya', 1400, 1400), true);
});
