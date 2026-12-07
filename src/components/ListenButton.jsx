import React, { useState, useEffect } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ListenButton({ text, label, className = '' }) {
  const { lang, t, notify } = useApp();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      notify('Audio read-aloud is not supported in this browser.', 'error');
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`listen-btn ${speaking ? 'speaking' : ''} ${className}`}
      title="Read instructions aloud"
    >
      {speaking ? <Square size={14} /> : <Volume2 size={15} />}
      <span>{speaking ? t('stopBtn') : label || t('listenBtn')}</span>
    </button>
  );
}
