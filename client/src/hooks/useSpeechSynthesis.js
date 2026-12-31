import { useCallback, useEffect, useRef, useState } from 'react';

export const useSpeechSynthesis = () => {
  const isSupported = typeof window !== 'undefined'
    && 'speechSynthesis' in window
    && 'SpeechSynthesisUtterance' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState('');
  const utteranceRef = useRef(null);

  const stop = useCallback(() => {
    if (isSupported) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback((text, language = 'en-US') => {
    const content = String(text || '').trim();
    if (!isSupported || !content) return;

    window.speechSynthesis.cancel();
    setError('');
    const utterance = new window.SpeechSynthesisUtterance(content);
    utterance.lang = language;
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      utteranceRef.current = null;
      setIsSpeaking(false);
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        setError('Question audio is unavailable. You can continue in text mode.');
      }
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [isSupported]);

  useEffect(() => () => {
    if (isSupported) window.speechSynthesis.cancel();
  }, [isSupported]);

  return { isSupported, isSpeaking, error, speak, stop };
};
