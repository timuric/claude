import { useStore } from '../store';

export default function HistoryPanel() {
  const snapshots = useStore(s => s.snapshots);
  const restoreSnapshot = useStore(s => s.restoreSnapshot);
  const nodes = useStore(s => s.nodes);
  const branches = useStore(s => s.branches);

  const currentNodeCount = Object.keys(nodes).length;
  const currentBranchCount = Object.keys(branches).length;

  return (
    <div style={{ padding: 16, overflowY: 'auto', height: '100%' }}>
      <h3 style={sectionTitle}>Version History</h3>

      {/* Current state */}
      <div style={{
        padding: 10,
        background: '#6366f115',
        border: '1px solid #6366f140',
        borderRadius: 8,
        marginBottom: 12,
      }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#818cf8' }}>Current State</div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
          {currentNodeCount} nodes, {currentBranchCount} branches
        </div>
      </div>

      {/* Snapshots */}
      {snapshots.length === 0 ? (
        <div style={{ color: '#64748b', fontSize: 12, textAlign: 'center', padding: 20 }}>
          <p>No snapshots yet.</p>
          <p style={{ marginTop: 4, fontSize: 11 }}>Click "Snapshot" in the toolbar to save the current state.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[...snapshots].reverse().map((snap, i) => {
            const snapNodeCount = Object.keys(snap.nodes).length;
            const snapBranchCount = Object.keys(snap.branches).length;
            const diff = snapNodeCount - (i < snapshots.length - 1
              ? Object.keys(snapshots[snapshots.length - 2 - i]?.nodes || {}).length
              : 0);

            return (
              <div key={snap.id} style={{
                padding: 10,
                background: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: '#6366f1', flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 500 }}>
                    {snap.label}
                  </div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                    {new Date(snap.timestamp).toLocaleString()} - {snapNodeCount} nodes, {snapBranchCount} branches
                    {diff > 0 && <span style={{ color: '#10b981' }}> (+{diff})</span>}
                  </div>
                </div>
                <button
                  onClick={() => restoreSnapshot(snap.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 4,
                    border: '1px solid #334155',
                    background: '#1e293b',
                    color: '#94a3b8',
                    fontSize: 10,
                    cursor: 'pointer',
                  }}
                >
                  Restore
                </button>
              </div>
            );
          })}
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
