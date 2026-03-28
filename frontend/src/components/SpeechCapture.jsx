/**
 * SpeechCapture — real-time speech recording + biomarker extraction
 */

import { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { extractSpeechBiomarkers } from '../utils/biomarkers.js';

const PROMPT_QUESTIONS = [
  "Please describe what you did this morning in as much detail as you can.",
  "Tell me about a memorable trip or vacation you took.",
  "Describe the neighborhood or area where you grew up.",
  "What are some of your favorite hobbies or activities?",
  "Please read this passage aloud: 'The birds sang early in the morning and the dew settled gently on the garden flowers.'",
];

export default function SpeechCapture({ onBiomarkersUpdate, onComplete }) {
  const { transcript, isListening, start, stop, reset, supported, error, duration } = useSpeechRecognition();
  const [questionIdx, setQuestionIdx] = useState(0);
  const [biomarkers, setBiomarkers] = useState(null);
  const [analysisStatus, setAnalysisStatus] = useState('idle'); // idle | recording | analyzing | done

  const question = PROMPT_QUESTIONS[questionIdx];

  useEffect(() => {
    if (transcript && duration > 0) {
      const bm = extractSpeechBiomarkers(transcript, duration);
      setBiomarkers(bm);
      onBiomarkersUpdate?.({
        transcript,
        speechRate: bm.speechRate,
        hesitationCount: bm.hesitationCount,
        ideaDensity: bm.ideaDensity,
        pronounRatio: bm.pronounRatio,
      });
    }
  }, [transcript, duration]);

  const handleStart = () => {
    reset();
    setAnalysisStatus('recording');
    start();
  };

  const handleStop = () => {
    stop();
    setAnalysisStatus('analyzing');
    setTimeout(() => setAnalysisStatus('done'), 1000);
  };

  const handleComplete = () => {
    onComplete?.({ transcript, biomarkers });
  };

  const nextQuestion = () => {
    reset();
    setBiomarkers(null);
    setAnalysisStatus('idle');
    setQuestionIdx(i => (i + 1) % PROMPT_QUESTIONS.length);
  };

  return (
    <div className="card" style={{ padding: '1.75rem' }}>
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
            🎙 Speech Analysis
          </h3>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Linguistic biomarker extraction via Web Speech API
          </div>
        </div>
        {isListening && (
          <div className="flex items-center gap-1">
            <div className="pulse-dot active" />
            <span style={{ fontSize: '0.8rem', color: 'var(--alert-normal)' }}>Recording</span>
          </div>
        )}
      </div>

      {/* Question prompt */}
      <div style={{
        background: 'rgba(79, 142, 247, 0.08)',
        border: '1px solid rgba(79, 142, 247, 0.25)',
        borderRadius: 'var(--radius-sm)',
        padding: '1rem 1.25rem',
        fontSize: '0.92rem',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        lineHeight: 1.7,
      }}>
        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--accent-blue)', fontWeight: 600, marginBottom: '0.4rem' }}>
          Prompt {questionIdx + 1} / {PROMPT_QUESTIONS.length}
        </div>
        {question}
      </div>

      {!supported && (
        <div style={{ padding: '0.75rem', background: 'rgba(255,23,68,0.1)', borderRadius: 'var(--radius-sm)', color: 'var(--alert-critical)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          ⚠ Web Speech API not supported in this browser. Use Chrome or Edge for best results.
        </div>
      )}

      {error && (
        <div style={{ padding: '0.75rem', background: 'rgba(255,23,68,0.1)', borderRadius: 'var(--radius-sm)', color: 'var(--alert-critical)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          Error: {error}
        </div>
      )}

      {/* Transcript */}
      <div className={`transcript-box ${isListening ? 'active' : ''}`} style={{ marginBottom: '1rem', minHeight: '100px' }}>
        {transcript || (
          <span style={{ color: 'var(--text-muted)' }}>
            {isListening ? 'Listening… speak clearly into your microphone.' : 'Press "Start Recording" to begin.'}
          </span>
        )}
      </div>

      {/* Duration */}
      {duration > 0 && (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
          Duration: {duration.toFixed(1)}s
        </div>
      )}

      {/* Biomarkers */}
      {biomarkers && (
        <div style={{ marginBottom: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-sm)', padding: '0.75rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 600 }}>
            Live Biomarkers
          </div>
          {[
            ['Speech Rate', `${biomarkers.speechRate} wpm`, biomarkers.speechRate < 80 ? 'var(--alert-warning)' : 'var(--accent-cyan)'],
            ['Word Count', biomarkers.wordCount, 'var(--accent-cyan)'],
            ['Hesitations', biomarkers.hesitationCount, biomarkers.hesitationCount > 5 ? 'var(--alert-warning)' : 'var(--accent-teal)'],
            ['Idea Density', biomarkers.ideaDensity, biomarkers.ideaDensity < 0.3 ? 'var(--alert-warning)' : 'var(--accent-teal)'],
            ['Vocab Richness', biomarkers.vocabularyRichness, 'var(--accent-violet)'],
            ['Pronoun Ratio', biomarkers.pronounRatio, 'var(--accent-violet)'],
          ].map(([name, val, color]) => (
            <div key={name} className="biomarker-row">
              <span className="biomarker-name">{name}</span>
              <span className="biomarker-value" style={{ color }}>{val}</span>
            </div>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="flex" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
        {!isListening ? (
          <button
            id="speech-start-btn"
            className="btn btn-primary"
            onClick={handleStart}
            disabled={!supported}
          >
            ▶ Start Recording
          </button>
        ) : (
          <button className="btn btn-danger" onClick={handleStop}>
            ⏹ Stop
          </button>
        )}
        <button className="btn btn-secondary" onClick={nextQuestion}>
          Next Prompt →
        </button>
        {analysisStatus === 'done' && biomarkers && (
          <button className="btn btn-secondary" onClick={handleComplete} style={{ borderColor: 'var(--border-accent)', color: 'var(--accent-cyan)' }}>
            ✓ Use Results
          </button>
        )}
      </div>
    </div>
  );
}
