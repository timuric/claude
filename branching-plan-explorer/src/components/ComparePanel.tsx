import { useStore } from '../store';

export default function ComparePanel() {
  const branches = useStore(s => s.branches);
  const nodes = useStore(s => s.nodes);
  const compareState = useStore(s => s.compareState);
  const setCompare = useStore(s => s.setCompare);

  const branchList = Object.values(branches);
  const branchA = compareState.branchA ? branches[compareState.branchA] : null;
  const branchB = compareState.branchB ? branches[compareState.branchB] : null;

  const getNodesForBranch = (branchId: string) =>
    Object.values(nodes).filter(n => n.branchId === branchId);

  const avgScore = (branchId: string, key: keyof typeof nodes[string]['scores']) => {
    const bnodes = getNodesForBranch(branchId);
    if (bnodes.length === 0) return 0;
    return Math.round(bnodes.reduce((s, n) => s + n.scores[key], 0) / bnodes.length);
  };

  return (
    <div style={{ padding: 16, overflowY: 'auto', height: '100%' }}>
      <h3 style={sectionTitle}>Compare Branches</h3>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Branch A</label>
          <select
            value={compareState.branchA || ''}
            onChange={e => setCompare({ branchA: e.target.value || null })}
            style={selectStyle}
          >
            <option value="">Select...</option>
            {branchList.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Branch B</label>
          <select
            value={compareState.branchB || ''}
            onChange={e => setCompare({ branchB: e.target.value || null })}
            style={selectStyle}
          >
            <option value="">Select...</option>
            {branchList.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {branchA && branchB && (
        <>
          {/* Score comparison */}
          <h4 style={{ ...sectionTitle, marginTop: 16 }}>Score Comparison</h4>
          {(['time', 'risk', 'reversibility', 'maintainability', 'performance'] as const).map(key => {
            const aVal = avgScore(branchA.id, key);
            const bVal = avgScore(branchB.id, key);
            const invert = key === 'time' || key === 'risk';
            const aWins = invert ? aVal < bVal : aVal > bVal;
            const bWins = invert ? bVal < aVal : bVal > aVal;

            return (
              <div key={key} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: '#94a3b8', textTransform: 'capitalize' }}>{key}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      fontSize: 10, marginBottom: 2,
                    }}>
                      <span style={{ color: branchA.color }}>{branchA.name}</span>
                      <span style={{
                        color: aWins ? '#10b981' : bWins ? '#ef4444' : '#94a3b8',
                        fontWeight: aWins ? 700 : 400,
                      }}>{aVal}</span>
                    </div>
                    <div style={{ height: 4, background: '#1e293b', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{
                        width: `${aVal}%`, height: '100%',
                        background: branchA.color, borderRadius: 2,
                      }} />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      fontSize: 10, marginBottom: 2,
                    }}>
                      <span style={{ color: branchB.color }}>{branchB.name}</span>
                      <span style={{
                        color: bWins ? '#10b981' : aWins ? '#ef4444' : '#94a3b8',
                        fontWeight: bWins ? 700 : 400,
                      }}>{bVal}</span>
                    </div>
                    <div style={{ height: 4, background: '#1e293b', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{
                        width: `${bVal}%`, height: '100%',
                        background: branchB.color, borderRadius: 2,
                      }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Node comparison */}
          <h4 style={{ ...sectionTitle, marginTop: 20 }}>Node Breakdown</h4>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: 10, color: branchA.color, fontWeight: 600,
                marginBottom: 6, textAlign: 'center',
              }}>
                {branchA.name} ({getNodesForBranch(branchA.id).length} nodes)
              </div>
              {getNodesForBranch(branchA.id).map(n => (
                <div key={n.id} style={nodeChipStyle}>
                  <span style={{ fontSize: 10 }}>{n.title}</span>
                  <span style={{ fontSize: 9, color: '#64748b' }}>{n.kind}</span>
                </div>
              ))}
            </div>
            <div style={{ width: 1, background: '#1e293b' }} />
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: 10, color: branchB.color, fontWeight: 600,
                marginBottom: 6, textAlign: 'center',
              }}>
                {branchB.name} ({getNodesForBranch(branchB.id).length} nodes)
              </div>
              {getNodesForBranch(branchB.id).map(n => (
                <div key={n.id} style={nodeChipStyle}>
                  <span style={{ fontSize: 10 }}>{n.title}</span>
                  <span style={{ fontSize: 9, color: '#64748b' }}>{n.kind}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Overall verdict */}
          <div style={{
            marginTop: 16, padding: 12,
            background: '#0f172a', border: '1px solid #1e293b',
            borderRadius: 8, textAlign: 'center',
          }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Overall Score</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 20 }}>
              <div>
                <span style={{ fontSize: 20, fontWeight: 800, color: branchA.color }}>
                  {branchA.aggregateScore}
                </span>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>{branchA.name}</div>
              </div>
              <span style={{ fontSize: 20, color: '#334155', lineHeight: '1.5' }}>vs</span>
              <div>
                <span style={{ fontSize: 20, fontWeight: 800, color: branchB.color }}>
                  {branchB.aggregateScore}
                </span>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>{branchB.name}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {(!branchA || !branchB) && (
        <div style={{ color: '#64748b', fontSize: 12, textAlign: 'center', padding: 20 }}>
          Select two branches above to compare them side by side.
        </div>
      )}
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

const labelStyle: React.CSSProperties = {
  fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 4,
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid #334155',
  background: '#0f172a',
  color: '#e2e8f0',
  fontSize: 12,
  outline: 'none',
};

const nodeChipStyle: React.CSSProperties = {
  padding: '4px 8px',
  background: '#1e293b',
  borderRadius: 4,
  marginBottom: 3,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};
