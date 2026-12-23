import { useCallback, useEffect, useRef, useState } from 'react';
import { detectScriptLanguage, stripMarkdownForSpeech } from '../utils/chatLogic';
import {
  classifyMicError,
  getRecognitionLangTag,
  type MicErrorCode,
  type MicPermissionState,
} from '../utils/voiceState';
import type { LanguageMode } from '../types/chat';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResult;
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function isInCrossOriginFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  force?: boolean;
}

export function useSpeech() {
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('unknown');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micErrorCode, setMicErrorCode] = useState<MicErrorCode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const activeUtteranceIdRef = useRef<string | null>(null);

  useEffect(() => {
    const hasRecognition = Boolean(getSpeechRecognitionCtor());
    setSpeechSupported(hasRecognition);

    const hasTts = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setTtsSupported(hasTts);

    if (hasTts) {
      const loadVoices = () => {
        voicesRef.current = window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
        recognitionRef.current?.stop();
        window.speechSynthesis.cancel();
      };
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  // Query microphone permission status without prompting
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    if (!getSpeechRecognitionCtor() && !navigator.mediaDevices?.getUserMedia) {
      setPermissionState('unsupported');
      return;
    }
    const permissionsApi = navigator.permissions;
    if (!permissionsApi?.query) {
      setPermissionState('prompt');
      return;
    }
    let mounted = true;
    let statusRef: PermissionStatus | null = null;
    permissionsApi
      .query({ name: 'microphone' as PermissionName })
      .then((status) => {
        if (!mounted) return;
        statusRef = status;
        setPermissionState(status.state as MicPermissionState);
        if (status.state === 'granted') {
          setMicErrorCode(null);
          setVoiceError(null);
        }
        status.onchange = () => {
          if (!mounted) return;
          setPermissionState(status.state as MicPermissionState);
          if (status.state === 'granted') {
            setMicErrorCode(null);
            setVoiceError(null);
          }
        };
      })
      .catch(() => {
        if (mounted) setPermissionState('prompt');
      });

    return () => {
      mounted = false;
      if (statusRef) statusRef.onchange = null;
    };
  }, []);

  /**
   * Explicitly probes microphone permission on direct user click.
   * Immediately releases probe tracks and waits briefly so Android hardware
   * cleanly hands audio back to SpeechRecognition without NotReadableError.
   */
  const requestMicPermission = useCallback(async (): Promise<{
    state: MicPermissionState;
    errorCode: MicErrorCode | null;
  }> => {
    if (!getSpeechRecognitionCtor() && !navigator.mediaDevices?.getUserMedia) {
      setPermissionState('unsupported');
      setMicErrorCode('unsupported');
      return { state: 'unsupported', errorCode: 'unsupported' };
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      if (getSpeechRecognitionCtor()) {
        setPermissionState('granted');
        setMicErrorCode(null);
        return { state: 'granted', errorCode: null };
      }
      setPermissionState('unsupported');
      setMicErrorCode('unsupported');
      return { state: 'unsupported', errorCode: 'unsupported' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      // Give Android audio HAL a brief moment to release hardware before SpeechRecognition starts
      await new Promise((resolve) => setTimeout(resolve, 180));
      setPermissionState('granted');
      setMicErrorCode(null);
      setVoiceError(null);
      return { state: 'granted', errorCode: null };
    } catch (err) {
      const name = err instanceof DOMException ? err.name : String(err);
      const code = classifyMicError(name, isInCrossOriginFrame());
      if (code === 'not-found') {
        setPermissionState('unsupported');
        setMicErrorCode(code);
        return { state: 'unsupported', errorCode: code };
      }
      setPermissionState('denied');
      setMicErrorCode(code);
      return { state: 'denied', errorCode: code };
    }
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    setIsListening(false);
  }, []);

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
    setMicErrorCode(null);
  }, []);

  const startListening = useCallback(
    async (
      language: LanguageMode,
      onTranscript: (text: string) => void,
      unsupportedMsg: string,
      deniedMsg?: string
    ) => {
      setVoiceError(null);
      setMicErrorCode(null);
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setMicErrorCode('unsupported');
        setVoiceError(unsupportedMsg);
        return;
      }

      if (isListening) {
        stopListening();
        return;
      }

      // Always re-check if not currently granted so Retry genuinely re-requests after Android Settings change
      if (permissionState !== 'granted') {
        const result = await requestMicPermission();
        if (result.state === 'denied') {
          setMicErrorCode(result.errorCode ?? 'permission-denied');
          setVoiceError(deniedMsg || unsupportedMsg);
          return;
        }
        if (result.state === 'unsupported') {
          setMicErrorCode(result.errorCode ?? 'unsupported');
          setVoiceError(unsupportedMsg);
          return;
        }
      }

      try {
        const recognition = new Ctor();
        recognition.lang = getRecognitionLangTag(language);
        recognition.interimResults = true;
        recognition.continuous = false;

        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          let finalText = '';
          let interimText = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            const chunk = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalText += chunk;
            } else {
              interimText += chunk;
            }
          }
          onTranscript((finalText || interimText).trim());
        };

        recognition.onerror = (event: { error?: string }) => {
          setIsListening(false);
          const code = classifyMicError(event.error || 'unknown', isInCrossOriginFrame());
          if (code === 'permission-denied' || code === 'iframe-blocked') {
            setPermissionState('denied');
            setMicErrorCode(code);
            setVoiceError(deniedMsg || unsupportedMsg);
          } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
            setMicErrorCode(code);
            setVoiceError(unsupportedMsg);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch (err) {
        setIsListening(false);
        const name = err instanceof DOMException ? err.name : 'unknown';
        const code = classifyMicError(name, isInCrossOriginFrame());
        setMicErrorCode(code);
        setVoiceError(unsupportedMsg);
      }
    },
    [isListening, permissionState, requestMicPermission, stopListening]
  );

  const stopSpeaking = useCallback(() => {
    activeUtteranceIdRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  const speakText = useCallback(
    (
      messageId: string,
      rawText: string,
      preferredLanguage: LanguageMode,
      options?: SpeakOptions
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        options?.onEnd?.();
        return;
      }

      if (!options?.force && speakingMessageId === messageId) {
        stopSpeaking();
        options?.onEnd?.();
        return;
      }

      window.speechSynthesis.cancel();
      const plain = stripMarkdownForSpeech(rawText);
      if (!plain) {
        setSpeakingMessageId(null);
        options?.onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(plain);
      const detected =
        preferredLanguage === 'hi'
          ? 'hi'
          : preferredLanguage === 'en'
            ? 'en'
            : detectScriptLanguage(plain);

      utterance.lang =
        preferredLanguage === 'hinglish'
          ? 'en-IN'
          : detected === 'hi'
            ? 'hi-IN'
            : 'en-US';
      utterance.rate = detected === 'hi' ? 0.96 : 1.0;

      const availableVoices =
        voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices();
      const exactVoice =
        availableVoices.find((v) =>
          detected === 'hi'
            ? v.lang.toLowerCase().startsWith('hi')
            : preferredLanguage === 'hinglish'
              ? v.lang.toLowerCase().startsWith('en-in')
              : v.lang.toLowerCase().startsWith('en-in') || v.lang.toLowerCase().startsWith('en-us')
        ) ||
        availableVoices.find((v) =>
          detected === 'hi'
            ? v.lang.toLowerCase().startsWith('hi')
            : v.lang.toLowerCase().startsWith('en')
        );
      if (exactVoice) {
        utterance.voice = exactVoice;
      }

      activeUtteranceIdRef.current = messageId;

      utterance.onstart = () => {
        if (activeUtteranceIdRef.current === messageId) {
          setSpeakingMessageId(messageId);
          options?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (activeUtteranceIdRef.current === messageId) {
          activeUtteranceIdRef.current = null;
          setSpeakingMessageId(null);
          options?.onEnd?.();
        }
      };

      utterance.onerror = () => {
        if (activeUtteranceIdRef.current === messageId) {
          activeUtteranceIdRef.current = null;
          setSpeakingMessageId(null);
          options?.onEnd?.();
        }
      };

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    },
    [speakingMessageId, stopSpeaking]
  );

  return {
    isListening,
    speechSupported,
    ttsSupported,
    permissionState,
    voiceError,
    micErrorCode,
    clearVoiceError,
    speakingMessageId,
    requestMicPermission,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
