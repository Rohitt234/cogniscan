/**
 * PatientProfile — Patient card with session history and enrollment form
 */

import { useState, useEffect } from 'react';
import axios from 'axios';

const API = '/api';

function PatientCard({ patient, selected, onSelect }) {
  const initials = patient.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  return (
    <div
      className="card"
      onClick={() => onSelect(patient)}
      style={{
        cursor: 'pointer',
        padding: '1rem 1.25rem',
        border: selected
          ? '1px solid var(--accent-cyan)'
          : '1px solid var(--border)',
        boxShadow: selected ? 'var(--shadow-glow)' : undefined,
        marginBottom: '0.75rem',
      }}
    >
      <div className="flex items-center" style={{ gap: '1rem' }}>
        <div style={{
          width: 44, height: 44,
          borderRadius: '50%',
          background: 'var(--grad-violet)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: '1rem', color: '#fff', flexShrink: 0,
        }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {patient.name}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
            Age {patient.age} · {patient.caregiver_name ? `Caregiver: ${patient.caregiver_name}` : 'No caregiver'}
          </div>
        </div>
        {selected && <span className="badge badge-normal">Active</span>}
      </div>
      {patient.notes && (
        <div style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
          {patient.notes}
        </div>
      )}
    </div>
  );
}

export default function PatientProfile({ onPatientSelect }) {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', age: '', caregiver_name: '', caregiver_contact: '', notes: '' });

  const fetchPatients = async () => {
    try {
      const res = await axios.get(`${API}/patients/`);
      setPatients(res.data);
      if (!selected && res.data.length > 0) {
        setSelected(res.data[0]);
        onPatientSelect?.(res.data[0]);
      }
    } catch {
      // API unavailable — seed local demo data
      const demo = [
        { id: 'demo-1', name: 'Eleanor Vance', age: 72, caregiver_name: 'Mark Vance', caregiver_contact: '', notes: 'Mild forgetfulness reported.' },
        { id: 'demo-2', name: 'Robert Chen', age: 68, caregiver_name: 'Lily Chen', caregiver_contact: '', notes: 'Post-stroke monitoring.' },
        { id: 'demo-3', name: 'Dorothy Mills', age: 79, caregiver_name: 'Sarah Mills', caregiver_contact: '', notes: 'Early MCI diagnosis.' },
      ];
      setPatients(demo);
      if (!selected) { setSelected(demo[0]); onPatientSelect?.(demo[0]); }
    }
  };

  useEffect(() => { fetchPatients(); }, []);

  const handleSelect = (p) => {
    setSelected(p);
    onPatientSelect?.(p);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/patients/`, { ...form, age: parseInt(form.age, 10) });
      setPatients(prev => [...prev, res.data]);
      setShowForm(false);
      setForm({ name: '', age: '', caregiver_name: '', caregiver_contact: '', notes: '' });
    } catch {
      // Fallback local add
      const local = { id: `local-${Date.now()}`, ...form, age: parseInt(form.age, 10) };
      setPatients(prev => [...prev, local]);
      setShowForm(false);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div>
          <div className="page-title" style={{ fontSize: '1.4rem' }}>Patients</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{patients.length} enrolled</div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(f => !f)}>
          {showForm ? '✕ Cancel' : '+ Enroll'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '1rem', fontSize: '0.95rem' }}>New Patient</div>
          <form onSubmit={handleSubmit}>
            <div className="grid-2" style={{ gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input id="patient-name-input" className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Jane Doe" />
              </div>
              <div className="form-group">
                <label className="form-label">Age *</label>
                <input id="patient-age-input" className="form-input" type="number" required min="18" max="120" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} placeholder="72" />
              </div>
              <div className="form-group">
                <label className="form-label">Caregiver Name</label>
                <input className="form-input" value={form.caregiver_name} onChange={e => setForm(f => ({ ...f, caregiver_name: e.target.value }))} placeholder="e.g. John Doe" />
              </div>
              <div className="form-group">
                <label className="form-label">Caregiver Contact</label>
                <input className="form-input" value={form.caregiver_contact} onChange={e => setForm(f => ({ ...f, caregiver_contact: e.target.value }))} placeholder="email or phone" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Clinical Notes</label>
              <textarea className="form-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Brief clinical history…" rows={2} />
            </div>
            <button id="enroll-submit-btn" className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Enrolling…' : 'Enroll Patient'}
            </button>
          </form>
        </div>
      )}

      <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
        {patients.map(p => (
          <PatientCard key={p.id} patient={p} selected={selected?.id === p.id} onSelect={handleSelect} />
        ))}
      </div>
    </div>
  );
}
