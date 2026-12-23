import { useCallback, useEffect, useRef, useState } from 'react';
import {
  classifyMicError,
  getRecognitionLangTag,
  normalizeVoiceTranscript,
  transitionVoicePhase,
  type MicErrorCode,
  type MicPermissionState,
  type VoiceSessionPhase,
} from '../utils/voiceState';
import {
  getSpeechRecognitionCtor,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionInstance,
  type SpeakOptions,
} from './useSpeech';
import type { LanguageMode } from '../types/chat';

const END_OF_SPEECH_DELAY_MS = 1400;
const ECHO_COOLDOWN_MS = 380;

function isInCrossOriginFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

interface UseHandsFreeVoiceOptions {
  language: LanguageMode;
  continuousVoice: boolean;
  permissionState: MicPermissionState;
  requestMicPermission: () => Promise<{
    state: MicPermissionState;
    errorCode: MicErrorCode | null;
  }>;
  speakText: (
    messageId: string,
    rawText: string,
    preferredLanguage: LanguageMode,
    options?: SpeakOptions
  ) => void;
  stopSpeaking: () => void;
  onSendTranscript: (text: string) => void;
  onCancelStreaming: () => void;
  permissionDeniedMessage: string;
  unsupportedMessage: string;
  noSpeechMessage: string;
  backgroundPausedMessage: string;
}

export function useHandsFreeVoice({
  language,
  continuousVoice,
  permissionState,
  requestMicPermission,
  speakText,
  stopSpeaking,
  onSendTranscript,
  onCancelStreaming,
  permissionDeniedMessage,
  unsupportedMessage,
  noSpeechMessage,
  backgroundPausedMessage,
}: UseHandsFreeVoiceOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<VoiceSessionPhase>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastUserTranscript, setLastUserTranscript] = useState('');
  const [lastAssistantReply, setLastAssistantReply] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<MicErrorCode | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const phaseRef = useRef<VoiceSessionPhase>('idle');
  const isOpenRef = useRef(false);
  const languageRef = useRef(language);
  const continuousRef = useRef(continuousVoice);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transcriptRef = useRef('');
  const committedRef = useRef(false);

  languageRef.current = language;
  continuousRef.current = continuousVoice;
  isOpenRef.current = isOpen;

  const setPhaseSafe = useCallback((next: VoiceSessionPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const teardownRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort ? rec.abort() : rec.stop();
      } catch {
        // ignore if already stopped
      }
    }
  }, []);

  const commitUtterance = useCallback(
    (rawText: string) => {
      if (committedRef.current) return;
      const cleaned = normalizeVoiceTranscript(rawText);
      if (!cleaned) return;
      committedRef.current = true;
      clearTimers();
      teardownRecognition();
      transcriptRef.current = '';
      setLiveTranscript('');
      setLastUserTranscript(cleaned);
      setStatusNote(null);
      setPhaseSafe(transitionVoicePhase(phaseRef.current, { type: 'AI_THINKING' }));
      onSendTranscript(cleaned);
    },
    [clearTimers, onSendTranscript, setPhaseSafe, teardownRecognition]
  );

  const beginListening = useCallback(() => {
    if (!isOpenRef.current) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorCode('unsupported');
      setErrorMessage(unsupportedMessage);
      setPhaseSafe('error');
      return;
    }

    clearTimers();
    teardownRecognition();
    stopSpeaking();

    committedRef.current = false;
    transcriptRef.current = '';
    setLiveTranscript('');
    setErrorMessage(null);
    setErrorCode(null);
    setPhaseSafe('listening');

    try {
      const recognition = new Ctor();
      recognition.lang = getRecognitionLangTag(languageRef.current);
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        if (!isOpenRef.current || phaseRef.current !== 'listening') return;
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += `${event.results[i][0]?.transcript ?? ''} `;
        }
        const normalized = normalizeVoiceTranscript(combined);
        transcriptRef.current = normalized;
        setLiveTranscript(normalized);
        setStatusNote(null);

        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (normalized.length > 0) {
          silenceTimerRef.current = setTimeout(() => {
            if (isOpenRef.current && phaseRef.current === 'listening') {
              commitUtterance(transcriptRef.current);
            }
          }, END_OF_SPEECH_DELAY_MS);
        }
      };

      recognition.onerror = (event: { error?: string }) => {
        if (committedRef.current) return;
        clearTimers();
        teardownRecognition();

        if (event.error === 'aborted') {
          return;
        }
        if (event.error === 'no-speech') {
          setStatusNote(noSpeechMessage);
          setPhaseSafe('paused');
          return;
        }
        const code = classifyMicError(event.error || 'unknown', isInCrossOriginFrame());
        setErrorCode(code);
        setErrorMessage(
          code === 'permission-denied' || code === 'iframe-blocked'
            ? permissionDeniedMessage
            : unsupportedMessage
        );
        setPhaseSafe('error');
      };

      recognition.onend = () => {
        if (committedRef.current || !isOpenRef.current) return;
        if (phaseRef.current !== 'listening') return;
        const pending = normalizeVoiceTranscript(transcriptRef.current);
        if (pending.length > 0) {
          commitUtterance(pending);
        } else {
          setStatusNote(noSpeechMessage);
          setPhaseSafe('paused');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      const name = err instanceof DOMException ? err.name : 'unknown';
      const code = classifyMicError(name, isInCrossOriginFrame());
      setErrorCode(code);
      setErrorMessage(unsupportedMessage);
      setPhaseSafe('error');
    }
  }, [
    clearTimers,
    commitUtterance,
    noSpeechMessage,
    permissionDeniedMessage,
    setPhaseSafe,
    stopSpeaking,
    teardownRecognition,
    unsupportedMessage,
  ]);

  const startSession = useCallback(async () => {
    setIsOpen(true);
    isOpenRef.current = true;
    setErrorMessage(null);
    setErrorCode(null);
    setStatusNote(null);
    setLastUserTranscript('');
    setLastAssistantReply('');
    setLiveTranscript('');

    if (!getSpeechRecognitionCtor()) {
      setErrorCode('unsupported');
      setErrorMessage(unsupportedMessage);
      setPhaseSafe('error');
      return;
    }

    setPhaseSafe(transitionVoicePhase('idle', { type: 'OPEN_REQUEST_PERMISSION' }));

    const result =
      permissionState === 'granted'
        ? { state: 'granted' as const, errorCode: null }
        : await requestMicPermission();

    if (!isOpenRef.current) return;

    if (result.state === 'denied') {
      setErrorCode(result.errorCode ?? 'permission-denied');
      setErrorMessage(permissionDeniedMessage);
      setPhaseSafe('error');
      return;
    }
    if (result.state === 'unsupported') {
      setErrorCode(result.errorCode ?? 'unsupported');
      setErrorMessage(unsupportedMessage);
      setPhaseSafe('error');
      return;
    }

    beginListening();
  }, [
    beginListening,
    permissionDeniedMessage,
    permissionState,
    requestMicPermission,
    setPhaseSafe,
    unsupportedMessage,
  ]);

  const retryWithPermission = useCallback(async () => {
    setErrorMessage(null);
    setErrorCode(null);
    setStatusNote(null);
    setPhaseSafe(transitionVoicePhase('error', { type: 'OPEN_REQUEST_PERMISSION' }));
    const result = await requestMicPermission();
    if (!isOpenRef.current) return;
    if (result.state === 'granted') {
      beginListening();
    } else if (result.state === 'unsupported') {
      setErrorCode(result.errorCode ?? 'unsupported');
      setErrorMessage(unsupportedMessage);
      setPhaseSafe('error');
    } else {
      setErrorCode(result.errorCode ?? 'permission-denied');
      setErrorMessage(permissionDeniedMessage);
      setPhaseSafe('error');
    }
  }, [beginListening, permissionDeniedMessage, requestMicPermission, setPhaseSafe, unsupportedMessage]);

  const pauseSession = useCallback(() => {
    clearTimers();
    teardownRecognition();
    stopSpeaking();
    onCancelStreaming();
    committedRef.current = true;
    transcriptRef.current = '';
    setLiveTranscript('');
    setPhaseSafe(transitionVoicePhase(phaseRef.current, { type: 'PAUSE' }));
  }, [clearTimers, onCancelStreaming, setPhaseSafe, stopSpeaking, teardownRecognition]);

  const resumeSession = useCallback(() => {
    setErrorMessage(null);
    setErrorCode(null);
    setStatusNote(null);
    if (permissionState === 'denied' || phaseRef.current === 'error') {
      void retryWithPermission();
      return;
    }
    beginListening();
  }, [beginListening, permissionState, retryWithPermission]);

  const endSession = useCallback(() => {
    clearTimers();
    teardownRecognition();
    stopSpeaking();
    onCancelStreaming();
    committedRef.current = true;
    transcriptRef.current = '';
    setLiveTranscript('');
    setErrorMessage(null);
    setErrorCode(null);
    setStatusNote(null);
    setIsOpen(false);
    isOpenRef.current = false;
    setPhaseSafe('idle');
  }, [clearTimers, onCancelStreaming, setPhaseSafe, stopSpeaking, teardownRecognition]);

  const sendNow = useCallback(() => {
    if (phaseRef.current === 'listening' && normalizeVoiceTranscript(transcriptRef.current)) {
      commitUtterance(transcriptRef.current);
    }
  }, [commitUtterance]);

  const interruptAndListen = useCallback(() => {
    stopSpeaking();
    onCancelStreaming();
    beginListening();
  }, [beginListening, onCancelStreaming, stopSpeaking]);

  const onAssistantReplyComplete = useCallback(
    (messageId: string, replyText: string, error?: string) => {
      if (!isOpenRef.current) return;
      if (phaseRef.current === 'paused' || phaseRef.current === 'idle') return;

      if (error || !replyText.trim()) {
        setErrorCode('unknown');
        setErrorMessage(error || 'No reply was generated.');
        setPhaseSafe('error');
        return;
      }

      setLastAssistantReply(replyText);
      setPhaseSafe(transitionVoicePhase(phaseRef.current, { type: 'AI_SPEAKING' }));

      speakText(messageId, replyText, languageRef.current, {
        force: true,
        onEnd: () => {
          if (!isOpenRef.current) return;
          if (phaseRef.current !== 'speaking') return;
          const next = transitionVoicePhase(phaseRef.current, {
            type: 'SPEECH_ENDED',
            autoContinue: continuousRef.current,
          });
          if (next === 'listening') {
            restartTimerRef.current = setTimeout(() => {
              if (isOpenRef.current && phaseRef.current === 'speaking') {
                beginListening();
              }
            }, ECHO_COOLDOWN_MS);
          } else {
            setPhaseSafe('paused');
          }
        },
      });
    },
    [beginListening, setPhaseSafe, speakText]
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.hidden &&
        isOpenRef.current &&
        phaseRef.current !== 'paused' &&
        phaseRef.current !== 'idle'
      ) {
        clearTimers();
        teardownRecognition();
        stopSpeaking();
        setStatusNote(backgroundPausedMessage);
        setPhaseSafe('paused');
      }
    };

    const handlePageHide = () => {
      if (isOpenRef.current) {
        clearTimers();
        teardownRecognition();
        stopSpeaking();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [backgroundPausedMessage, clearTimers, setPhaseSafe, stopSpeaking, teardownRecognition]);

  useEffect(() => {
    return () => {
      clearTimers();
      teardownRecognition();
    };
  }, [clearTimers, teardownRecognition]);

  const prevLangRef = useRef(language);
  useEffect(() => {
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      if (isOpenRef.current && phaseRef.current === 'listening') {
        beginListening();
      }
    }
  }, [beginListening, language]);

  return {
    isOpen,
    phase,
    liveTranscript,
    lastUserTranscript,
    lastAssistantReply,
    errorMessage,
    errorCode,
    statusNote,
    startSession,
    pauseSession,
    resumeSession,
    retryWithPermission,
    endSession,
    sendNow,
    interruptAndListen,
    onAssistantReplyComplete,
  };
}
