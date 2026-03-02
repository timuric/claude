import { useStore } from '../store';

const DIMENSION_LABELS: Record<string, { label: string; desc: string; invert: boolean }> = {
  time: { label: 'Time', desc: 'Lower = faster delivery', invert: true },
  risk: { label: 'Risk', desc: 'Lower = less risky', invert: true },
  reversibility: { label: 'Reversibility', desc: 'Higher = easier to undo', invert: false },
  maintainability: { label: 'Maintainability', desc: 'Higher = easier to maintain', invert: false },
  performance: { label: 'Performance', desc: 'Higher = better performance', invert: false },
};

export default function ScoringPanel() {
  const sliders = useStore(s => s.prioritySliders);
  const weights = useStore(s => s.priorityWeights);
  const updateSliders = useStore(s => s.updateSliders);
  const branches = useStore(s => s.branches);

  const sortedBranches = Object.values(branches).sort((a, b) => b.aggregateScore - a.aggregateScore);

  return (
    <div style={{ padding: 16, overflowY: 'auto', height: '100%' }}>
      <h3 style={sectionTitle}>Priority Weights</h3>
      <p style={{ fontSize: 11, color: '#64748b', marginBottom: 12 }}>
        Adjust sliders to re-rank branches based on your priorities
      </p>

      {(Object.entries(DIMENSION_LABELS) as [string, typeof DIMENSION_LABELS[string]][]).map(([key, meta]) => (
        <div key={key} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
            <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>{meta.label}</span>
            <span style={{ fontSize: 10, color: '#64748b' }}>
              {Math.round(weights[key as keyof typeof weights] * 100)}%
            </span>
          </div>
          <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>{meta.desc}</div>
          <input
            type="range"
            min={0}
            max={100}
            value={sliders[key as keyof typeof sliders]}
            onChange={e => updateSliders({ [key]: Number(e.target.value) })}
            style={{
              width: '100%',
              accentColor: '#6366f1',
              cursor: 'pointer',
            }}
          />
        </div>
      ))}

      <div style={{ margin: '20px 0', height: 1, background: '#1e293b' }} />

      <h3 style={sectionTitle}>Branch Rankings</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {sortedBranches.map((branch, i) => {
          const scoreColor = branch.aggregateScore >= 70 ? '#10b981'
            : branch.aggregateScore >= 40 ? '#f59e0b' : '#ef4444';
          return (
            <div key={branch.id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 8,
            }}>
              <span style={{
                fontSize: 14,
                fontWeight: 800,
                color: i === 0 ? '#f59e0b' : '#64748b',
                width: 20,
              }}>
                #{i + 1}
              </span>
              <div style={{
                width: 10, height: 10, borderRadius: '50%',
                background: branch.color, flexShrink: 0,
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>{branch.name}</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>{branch.description}</div>
              </div>
              <div style={{
                fontSize: 16, fontWeight: 800, color: scoreColor,
                background: `${scoreColor}15`,
                padding: '2px 8px', borderRadius: 6,
              }}>
                {branch.aggregateScore}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ margin: '20px 0', height: 1, background: '#1e293b' }} />

      <h3 style={sectionTitle}>Scoring Formula</h3>
      <div style={{
        padding: 10,
        background: '#0f172a',
        border: '1px solid #1e293b',
        borderRadius: 8,
        fontSize: 11,
        fontFamily: 'monospace',
        color: '#94a3b8',
        lineHeight: 1.6,
      }}>
        <div>score = (</div>
        <div>&nbsp;&nbsp;w_time * (100 - time) +</div>
        <div>&nbsp;&nbsp;w_risk * (100 - risk) +</div>
        <div>&nbsp;&nbsp;w_rev * reversibility +</div>
        <div>&nbsp;&nbsp;w_maint * maintainability +</div>
        <div>&nbsp;&nbsp;w_perf * performance</div>
        <div>) / sum(weights)</div>
        <div style={{ marginTop: 8, color: '#64748b' }}>
          Branch score = avg(node scores)
        </div>
      </div>
    </div>
  );
}

const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  color: '#64748b',
  letterSpacing: '0.1em',
  fontWeight: 700,
  margin: '0 0 8px',
};
