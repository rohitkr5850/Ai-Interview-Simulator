import { useState, useEffect, useRef } from 'react';

export const useSpeechToText = () => {
  const isSupported = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechDurationSeconds, setSpeechDurationSeconds] = useState(0);
  const speechStartRef = useRef(null);
  const speechDurationMsRef = useRef(0);
  const [error, setError] = useState(isSupported ? null : 'Speech recognition is not supported in this browser');
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!isSupported) return undefined;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.onspeechstart = () => {
      if (speechStartRef.current === null) speechStartRef.current = performance.now();
    };
    recognitionRef.current.onspeechend = () => {
      if (speechStartRef.current !== null) {
        speechDurationMsRef.current += Math.max(0, performance.now() - speechStartRef.current);
        speechStartRef.current = null;
        setSpeechDurationSeconds(Math.round(speechDurationMsRef.current / 1000));
      }
    };
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US';

    recognitionRef.current.onresult = (event) => {
      let finalTranscript = '';
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalTranscript += `${event.results[i][0].transcript} `;
        else interim += event.results[i][0].transcript;
      }

      setTranscript((prev) => prev + finalTranscript);
      setInterimTranscript(interim);
    };

    recognitionRef.current.onerror = (event) => {
      setError(`Speech recognition error: ${event.error}`);
      setIsListening(false);
    };

    recognitionRef.current.onend = () => {
      if (speechStartRef.current !== null) {
        speechDurationMsRef.current += Math.max(0, performance.now() - speechStartRef.current);
        speechStartRef.current = null;
        setSpeechDurationSeconds(Math.round(speechDurationMsRef.current / 1000));
      }
      setIsListening(false);
      setInterimTranscript('');
    };

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isSupported]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript('');
      setInterimTranscript('');
      speechStartRef.current = null;
      speechDurationMsRef.current = 0;
      setSpeechDurationSeconds(0);
      setError(null);
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const resetTranscript = () => {
    setTranscript('');
    setInterimTranscript('');
    speechStartRef.current = null;
    speechDurationMsRef.current = 0;
    setSpeechDurationSeconds(0);
  };

  return {
    isListening,
    transcript,
    interimTranscript,
    speechDurationSeconds,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
};

