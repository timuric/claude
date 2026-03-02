import { useState } from 'react';
import { useStore } from '../store';

export default function MergePanel() {
  const mergeState = useStore(s => s.mergeState);
  const setMerge = useStore(s => s.setMerge);
  const executeMerge = useStore(s => s.executeMerge);
  const nodes = useStore(s => s.nodes);
  const branches = useStore(s => s.branches);
  const toggleMergeNode = useStore(s => s.toggleMergeNode);

  const [hybridName, setHybridName] = useState(mergeState.hybridName);

  const selectedNodes = mergeState.selectedNodeIds
    .map(id => nodes[id])
    .filter(Boolean);

  const sourceBranches = [...new Set(selectedNodes.map(n => n.branchId))]
    .map(bid => branches[bid])
    .filter(Boolean);

  const handleMerge = () => {
    if (!hybridName.trim() || selectedNodes.length === 0) return;
    setMerge({ hybridName: hybridName.trim() });
    // Need to wait for state update
    setTimeout(() => {
      useStore.getState().setMerge({ hybridName: hybridName.trim() });
      useStore.getState().executeMerge();
    }, 50);
  };

  return (
    <div style={{ padding: 16, overflowY: 'auto', height: '100%' }}>
      <h3 style={sectionTitle}>Merge Flow</h3>
      <p style={{ fontSize: 11, color: '#64748b', marginBottom: 16 }}>
        Click nodes on the canvas to select them for merging.
        Selected nodes will be combined into a new hybrid branch.
      </p>

      {/* Selected nodes */}
      <h4 style={{ ...sectionTitle, marginTop: 12 }}>
        Selected Nodes ({selectedNodes.length})
      </h4>
      {selectedNodes.length === 0 ? (
        <div style={{
          padding: 12, background: '#0f172a', border: '1px dashed #334155',
          borderRadius: 8, textAlign: 'center', color: '#64748b', fontSize: 11,
        }}>
          Click nodes on the canvas to select
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
          {selectedNodes.map(n => {
            const branch = branches[n.branchId];
            return (
              <div key={n.id} style={{
                padding: '6px 10px',
                background: '#0f172a',
                border: '1px solid #f59e0b40',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: branch?.color || '#64748b',
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#e2e8f0' }}>{n.title}</div>
                  <div style={{ fontSize: 9, color: '#64748b' }}>{n.kind} - {branch?.name}</div>
                </div>
                <button
                  onClick={() => toggleMergeNode(n.id)}
                  style={{
                    padding: '2px 6px', borderRadius: 4,
                    border: 'none', background: '#ef444430',
                    color: '#ef4444', fontSize: 10, cursor: 'pointer',
                  }}
                >
                  x
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Source branches */}
      {sourceBranches.length > 0 && (
        <>
          <h4 style={{ ...sectionTitle, marginTop: 12 }}>Source Branches</h4>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
            {sourceBranches.map(b => (
              <span key={b.id} style={{
                padding: '2px 8px',
                background: `${b.color}20`,
                border: `1px solid ${b.color}40`,
                borderRadius: 12,
                fontSize: 10,
                color: b.color,
                fontWeight: 600,
              }}>
                {b.name}
              </span>
            ))}
          </div>
        </>
      )}

      {/* Hybrid name & execute */}
      <div style={{ marginTop: 16 }}>
        <label style={{ fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
          Hybrid Branch Name
        </label>
        <input
          value={hybridName}
          onChange={e => setHybridName(e.target.value)}
          placeholder="e.g., Best of Both..."
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #334155',
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: 12,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <button
        onClick={handleMerge}
        disabled={selectedNodes.length === 0 || !hybridName.trim()}
        style={{
          width: '100%',
          padding: '10px 16px',
          marginTop: 12,
          borderRadius: 8,
          border: 'none',
          background: selectedNodes.length > 0 && hybridName.trim() ? '#f59e0b' : '#334155',
          color: selectedNodes.length > 0 && hybridName.trim() ? '#000' : '#64748b',
          fontSize: 13,
          fontWeight: 700,
          cursor: selectedNodes.length > 0 && hybridName.trim() ? 'pointer' : 'not-allowed',
          transition: 'all 0.15s',
        }}
      >
        Execute Merge ({selectedNodes.length} nodes)
      </button>

      {/* Instructions */}
      <div style={{
        marginTop: 16, padding: 12,
        background: '#0f172a', border: '1px solid #1e293b',
        borderRadius: 8,
      }}>
        <h4 style={{ ...sectionTitle, margin: '0 0 6px' }}>How Merge Works</h4>
        <ol style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: '#94a3b8', lineHeight: 1.6 }}>
          <li>Click nodes from different branches</li>
          <li>Scores are averaged across selected nodes</li>
          <li>A new hybrid branch is created</li>
          <li>Selected nodes become children of the hybrid root</li>
        </ol>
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
