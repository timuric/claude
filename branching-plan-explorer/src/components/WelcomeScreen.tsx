import { useState } from 'react';
import { useStore } from '../store';

export default function WelcomeScreen() {
  const initializePlan = useStore(s => s.initializePlan);
  const [title, setTitle] = useState('');

  const handleStart = () => {
    if (!title.trim()) return;
    initializePlan(title.trim());
  };

  const templates = [
    { title: 'System Architecture Design', desc: 'Design decisions for a new system' },
    { title: 'Product Launch Strategy', desc: 'Explore launch approaches' },
    { title: 'Migration Plan', desc: 'Plan a complex migration' },
    { title: 'Technical Debt Resolution', desc: 'Prioritize and resolve tech debt' },
  ];

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#020617',
      color: '#e2e8f0',
    }}>
      <div style={{
        maxWidth: 520,
        width: '100%',
        padding: 40,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h1 style={{
            fontSize: 32,
            fontWeight: 800,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #06b6d4)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 8px',
          }}>
            Branching Plan Explorer
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', margin: 0 }}>
            Create, explore, compare, and merge branching plans
          </p>
        </div>

        <div style={{ marginBottom: 24 }}>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleStart()}
            placeholder="What are you planning?"
            autoFocus
            style={{
              width: '100%',
              padding: '14px 18px',
              borderRadius: 10,
              border: '1px solid #334155',
              background: '#0f172a',
              color: '#e2e8f0',
              fontSize: 16,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <button
            onClick={handleStart}
            disabled={!title.trim()}
            style={{
              width: '100%',
              padding: '12px 20px',
              marginTop: 12,
              borderRadius: 10,
              border: 'none',
              background: title.trim() ? '#6366f1' : '#334155',
              color: title.trim() ? '#fff' : '#64748b',
              fontSize: 15,
              fontWeight: 700,
              cursor: title.trim() ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            Start Planning
          </button>
        </div>

        <div>
          <p style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
            Or start from a template
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {templates.map(t => (
              <button
                key={t.title}
                onClick={() => initializePlan(t.title)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: '1px solid #1e293b',
                  background: '#0f172a',
                  color: '#e2e8f0',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#6366f1')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#1e293b')}
              >
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t.title}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{t.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
