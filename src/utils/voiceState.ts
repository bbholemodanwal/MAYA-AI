import type { LanguageMode } from '../types/chat';

export type MicPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';

export type MicErrorCode =
  | 'permission-denied'
  | 'iframe-blocked'
  | 'not-found'
  | 'audio-capture'
  | 'network'
  | 'unsupported'
  | 'no-speech'
  | 'unknown';

export type VoiceSessionPhase =
  | 'idle'
  | 'requesting-permission'
  | 'listening'
  | 'processing'
  | 'thinking'
  | 'speaking'
  | 'paused'
  | 'error';

export type VoiceSessionEvent =
  | { type: 'OPEN_REQUEST_PERMISSION' }
  | { type: 'PERMISSION_GRANTED' }
  | { type: 'PERMISSION_DENIED' }
  | { type: 'UNSUPPORTED' }
  | { type: 'SPEECH_FINALIZED' }
  | { type: 'AI_THINKING' }
  | { type: 'AI_SPEAKING' }
  | { type: 'SPEECH_ENDED'; autoContinue: boolean }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'STOP' }
  | { type: 'ERROR' };

/**
 * Pure state transition function for Hands-Free Voice Conversation Mode.
 * Enforces explicit permission flow, pause/resume safety, and continuous turn-taking.
 */
export function transitionVoicePhase(
  current: VoiceSessionPhase,
  event: VoiceSessionEvent
): VoiceSessionPhase {
  switch (event.type) {
    case 'STOP':
      return 'idle';
    case 'PAUSE':
      if (current === 'idle' || current === 'error') return current;
      return 'paused';
    case 'RESUME':
      if (current === 'paused' || current === 'error') return 'listening';
      return current;
    case 'OPEN_REQUEST_PERMISSION':
      return 'requesting-permission';
    case 'PERMISSION_GRANTED':
      return 'listening';
    case 'PERMISSION_DENIED':
    case 'UNSUPPORTED':
    case 'ERROR':
      return 'error';
    case 'SPEECH_FINALIZED':
      if (current === 'listening') return 'processing';
      return current;
    case 'AI_THINKING':
      if (current === 'paused' || current === 'idle') return current;
      return 'thinking';
    case 'AI_SPEAKING':
      if (current === 'paused' || current === 'idle') return current;
      return 'speaking';
    case 'SPEECH_ENDED':
      if (current === 'paused' || current === 'idle') return current;
      return event.autoContinue ? 'listening' : 'paused';
    default:
      return current;
  }
}

/**
 * Maps MAYA AI's language mode to a BCP-47 speech recognition tag.
 */
export function getRecognitionLangTag(mode: LanguageMode): string {
  if (mode === 'hi') return 'hi-IN';
  if (mode === 'en') return 'en-US';
  if (mode === 'hinglish') return 'en-IN';
  return 'en-IN';
}

/**
 * Classifies browser/Android microphone & speech recognition errors into actionable codes.
 */
export function classifyMicError(
  errorNameOrCode: string,
  inCrossOriginFrame: boolean = false
): MicErrorCode {
  const key = (errorNameOrCode || '').toLowerCase();
  if (key === 'not-allowed' || key === 'notallowederror' || key === 'permissiondeniederror' || key === 'service-not-allowed') {
    return inCrossOriginFrame ? 'iframe-blocked' : 'permission-denied';
  }
  if (key === 'securityerror') {
    return 'iframe-blocked';
  }
  if (key === 'notfounderror' || key === 'devicesnotfounderror') {
    return 'not-found';
  }
  if (key === 'notreadableerror' || key === 'trackstarterror' || key === 'audio-capture') {
    return 'audio-capture';
  }
  if (key === 'network') {
    return 'network';
  }
  if (key === 'no-speech') {
    return 'no-speech';
  }
  if (key === 'unsupported') {
    return 'unsupported';
  }
  return 'unknown';
}

/**
 * Returns whether the microphone hardware should be actively capturing audio
 * for a given Hands-Free session phase.
 */
export function isMicActivePhase(phase: VoiceSessionPhase): boolean {
  return phase === 'listening';
}

/**
 * Normalizes and validates captured speech transcripts before sending to AI.
 */
export function normalizeVoiceTranscript(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/**
 * Determines whether the silence timer should commit a captured utterance.
 */
export function shouldCommitUtterance(
  transcript: string,
  elapsedSilenceMs: number,
  thresholdMs: number = 1400
): boolean {
  return normalizeVoiceTranscript(transcript).length > 0 && elapsedSilenceMs >= thresholdMs;
}
