/**
 * Speech-to-text / text-to-speech helpers for chat.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { toast } from 'react-toastify';
import { useI18n } from '../i18n/I18nContext';

export function useSpeech(
  setInputMessage: Dispatch<SetStateAction<string>>
) {
  const { locale, t } = useI18n();
  const speechLang = locale === 'en' ? 'en-US' : 'uk-UA';
  const [isListening, setIsListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return undefined;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = speechLang;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsListening(false);
      toast.info(t('pages.speech.recognized', { transcript }));
    };
    recognition.onerror = (event?: { error?: string }) => {
      setIsListening(false);
      if (event?.error === 'aborted') return;
      console.warn('Speech recognition error:', event?.error);
      toast.error(
        event?.error === 'not-allowed' || event?.error === 'service-not-allowed'
          ? t('pages.speech.micDenied')
          : t('pages.speech.recognitionError')
      );
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    return () => {
      recognition.abort?.();
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };
  }, [setInputMessage, speechLang, t]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      toast.warn(t('pages.speech.notSupported'));
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        toast.info(t('pages.speech.speakNow'));
      } catch (err) {
        // Browser throws if start() called while already active.
        console.warn('Speech recognition start failed:', err);
        setIsListening(false);
      }
    }
  }, [isListening, t]);

  const speakText = useCallback(
    (text: string, idx: number) => {
      if (!('speechSynthesis' in window)) {
        toast.warn(t('pages.speech.ttsNotSupported'));
        return;
      }
      if (speakingIdx === idx) {
        window.speechSynthesis.cancel();
        setSpeakingIdx(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        text.replace(/[#*`_~]/g, '')
      );
      utterance.lang = speechLang;
      utterance.onend = () => setSpeakingIdx(null);
      utterance.onerror = (event: { error?: string }) => {
        setSpeakingIdx(null);
        if (event?.error === 'canceled' || event?.error === 'interrupted') return;
        console.warn('Speech synthesis error:', event?.error);
        toast.error(t('pages.speech.ttsFailed'));
      };
      try {
        setSpeakingIdx(idx);
        window.speechSynthesis.speak(utterance);
      } catch (err: unknown) {
        setSpeakingIdx(null);
        console.warn('Speech synthesis start failed:', err);
        toast.error(t('pages.speech.ttsFailed'));
      }
    },
    [speakingIdx, speechLang, t]
  );

  return { isListening, speakingIdx, toggleListening, speakText };
}
