/**
 * useSpeechRecognition — wraps the browser Web Speech API
 * Returns: { transcript, isListening, start, stop, reset, supported }
 */

import { useState, useRef, useCallback, useEffect } from 'react';

export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const startTimeRef = useRef(null);
  const [duration, setDuration] = useState(0);

  const supported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const start = useCallback(() => {
    if (!supported) {
      setError('Web Speech API not supported in this browser.');
      return;
    }
    if (isListening) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      startTimeRef.current = Date.now();
    };

    recognition.onresult = (e) => {
      let full = '';
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
      if (startTimeRef.current) {
        setDuration((Date.now() - startTimeRef.current) / 1000);
      }
    };

    recognition.onerror = (e) => {
      setError(e.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [supported, isListening]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const reset = useCallback(() => {
    stop();
    setTranscript('');
    setDuration(0);
    setError(null);
  }, [stop]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return { transcript, isListening, start, stop, reset, supported, error, duration };
}
