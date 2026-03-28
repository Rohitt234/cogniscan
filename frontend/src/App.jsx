/**
 * App.jsx — Main app shell with sidebar navigation and page routing
 */

import { useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import TrailMakingTest from './components/TrailMakingTest.jsx';
import SpeechCapture from './components/SpeechCapture.jsx';
import FaceAnalysis from './components/FaceAnalysis.jsx';
import PatientProfile from './components/PatientProfile.jsx';
import CognitiveScore from './components/CognitiveScore.jsx';
import AlertPanel from './components/AlertPanel.jsx';
import { useCognitiveScore } from './hooks/useCognitiveScore.js';

const NAV = [
  { id: 'dashboard',  icon: '📊', label: 'Dashboard' },
  { id: 'assessment', icon: '🧪', label: 'Assessment' },
  { id: 'patients',   icon: '🏥', label: 'Patients' },
  { id: 'alerts',     icon: '🔔', label: 'Alerts' },
];

const ASSESSMENT_TABS = [
  { id: 'tmt',    label: '🔗 Trail Making' },
  { id: 'speech', label: '🎙 Speech' },
  { id: 'face',   label: '👁 Face' },
  { id: 'score',  label: '🧠 Score' },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [assessTab, setAssessTab] = useState('tmt');
  const [activePatient, setActivePatient] = useState(null);

  const {
    result, alerts,
    updateSpeechBiomarkers, updateFaceBiomarkers, updateTmtBiomarkers,
    compute, reset, acknowledgeAlert,
  } = useCognitiveScore();

  const urgentCount = alerts.filter(a => !a.acknowledged && ['critical', 'warning'].includes(a.level)).length;

  const handleTmtComplete = (data) => {
    updateTmtBiomarkers(data);
    setAssessTab('speech');
  };

  const handleSpeechComplete = (data) => {
    updateSpeechBiomarkers(data);
    setAssessTab('face');
  };

  const handleFaceComplete = (data) => {
    updateFaceBiomarkers(data);
    setAssessTab('score');
    // Auto-compute score
    const id = activePatient?.id ?? 'demo';
    const name = activePatient?.name ?? 'Demo Patient';
    compute(id, name);
  };

  const handleComputeManual = () => {
    const id = activePatient?.id ?? 'demo';
    const name = activePatient?.name ?? 'Demo Patient';
    compute(id, name);
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">🧠</div>
          <div>
            <h1>Cogniscan</h1>
            <span>Cognitive Health Monitor</span>
          </div>
        </div>

        <div className="nav-section-label">Navigation</div>
        {NAV.map(item => (
          <button
            key={item.id}
            id={`nav-${item.id}`}
            className={`nav-item ${page === item.id ? 'active' : ''}`}
            onClick={() => setPage(item.id)}
            style={{ width: '100%', textAlign: 'left', background: 'none', border: page === item.id ? '1px solid var(--border-accent)' : '1px solid transparent' }}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.id === 'alerts' && urgentCount > 0 && (
              <span style={{
                marginLeft: 'auto', background: 'var(--alert-critical)',
                color: '#fff', borderRadius: '999px', fontSize: '0.65rem',
                padding: '0.05rem 0.45rem', fontWeight: 700,
              }}>
                {urgentCount}
              </span>
            )}
          </button>
        ))}

        {/* Active patient pill */}
        {activePatient && (
          <>
            <div className="nav-section-label" style={{ marginTop: 'auto' }}>Active Patient</div>
            <div style={{
              background: 'rgba(0,229,255,0.06)', border: '1px solid var(--border-accent)',
              borderRadius: 'var(--radius-sm)', padding: '0.65rem 0.75rem',
            }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{activePatient.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>Age {activePatient.age}</div>
            </div>
          </>
        )}

        <div style={{ marginTop: activePatient ? '0.75rem' : 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
          {result && (
            <button className="btn btn-secondary w-full btn-sm" onClick={reset} style={{ marginBottom: '0.5rem' }}>
              ↺ Reset Session
            </button>
          )}
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.5rem' }}>
            Cogniscan v1.0 · Hackathon Build
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* === Dashboard === */}
        {page === 'dashboard' && (
          <Dashboard
            currentResult={result}
            alerts={alerts}
            onAcknowledge={acknowledgeAlert}
            activePatient={activePatient}
          />
        )}

        {/* === Assessment === */}
        {page === 'assessment' && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <div>
                <h1 className="page-title">Assessment</h1>
                <p className="page-subtitle">
                  {activePatient ? `Running for: ${activePatient.name}` : 'Select a patient to begin'}
                </p>
              </div>
              {result && (
                <button
                  className="btn btn-primary"
                  onClick={() => setPage('dashboard')}
                >
                  View Dashboard →
                </button>
              )}
            </div>

            {/* Assessment tabs */}
            <div className="flex" style={{ gap: '0.4rem', marginBottom: '1.5rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: '0.35rem', width: 'fit-content' }}>
              {ASSESSMENT_TABS.map(t => (
                <button
                  key={t.id}
                  className={`btn btn-sm ${assessTab === t.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setAssessTab(t.id)}
                  style={{ fontSize: '0.82rem', border: 'none' }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {assessTab === 'tmt' && (
              <TrailMakingTest
                onComplete={handleTmtComplete}
                onBiomarkersUpdate={updateTmtBiomarkers}
              />
            )}

            {assessTab === 'speech' && (
              <SpeechCapture
                onComplete={handleSpeechComplete}
                onBiomarkersUpdate={updateSpeechBiomarkers}
              />
            )}

            {assessTab === 'face' && (
              <FaceAnalysis
                onComplete={handleFaceComplete}
                onBiomarkersUpdate={updateFaceBiomarkers}
              />
            )}

            {assessTab === 'score' && (
              <div>
                <CognitiveScore result={result} />
                {!result && (
                  <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                    <button className="btn btn-primary btn-lg" onClick={handleComputeManual}>
                      🧠 Compute L_cog Score
                    </button>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                      Uses all available biomarkers from this session
                    </div>
                  </div>
                )}
                {result && (
                  <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={() => { setPage('dashboard'); }}
                    >
                      View Full Dashboard →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* === Patients === */}
        {page === 'patients' && (
          <div>
            <PatientProfile onPatientSelect={setActivePatient} />
          </div>
        )}

        {/* === Alerts === */}
        {page === 'alerts' && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <div>
                <h1 className="page-title">Alert Center</h1>
                <p className="page-subtitle">All caregiver notifications and escalations</p>
              </div>
            </div>
            <AlertPanel
              alerts={alerts}
              onAcknowledge={acknowledgeAlert}
            />
          </div>
        )}
      </main>
    </div>
  );
}
