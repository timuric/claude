import { useState } from 'react';
import { useStore } from '../store';
import type { AppMode } from '../types';

const MODE_CONFIG: Record<AppMode, { label: string; icon: string; color: string }> = {
  explore: { label: 'Explore', icon: '🔍', color: '#6366f1' },
  commit: { label: 'Commit', icon: '✅', color: '#10b981' },
  compare: { label: 'Compare', icon: '⚖️', color: '#3b82f6' },
  merge: { label: 'Merge', icon: '🔀', color: '#f59e0b' },
};

export default function Toolbar() {
  const mode = useStore(s => s.mode);
  const setMode = useStore(s => s.setMode);
  const selectedNodeId = useStore(s => s.selectedNodeId);
  const addNode = useStore(s => s.addNode);
  const createBranch = useStore(s => s.createBranch);
  const takeSnapshot = useStore(s => s.takeSnapshot);
  const branches = useStore(s => s.branches);

  const [showBranchDialog, setShowBranchDialog] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addTitle, setAddTitle] = useState('');
  const [addKind, setAddKind] = useState<string>('step');

  const handleAddNode = () => {
    if (!selectedNodeId || !addTitle.trim()) return;
    addNode(selectedNodeId, addKind as any, addTitle.trim());
    setAddTitle('');
    setShowAddDialog(false);
  };

  const handleCreateBranch = () => {
    if (!selectedNodeId || !branchName.trim()) return;
    createBranch(selectedNodeId, branchName.trim());
    setBranchName('');
    setShowBranchDialog(false);
  };

  const handleSnapshot = () => {
    const label = `Snapshot ${new Date().toLocaleTimeString()}`;
    takeSnapshot(label);
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '8px 16px',
      background: '#0f172a',
      borderBottom: '1px solid #1e293b',
      flexWrap: 'wrap',
    }}>
      {/* Mode switcher */}
      <div style={{ display: 'flex', gap: 4, background: '#1e293b', borderRadius: 8, padding: 3 }}>
        {(Object.entries(MODE_CONFIG) as [AppMode, typeof MODE_CONFIG[AppMode]][]).map(([m, cfg]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              border: 'none',
              background: mode === m ? cfg.color : 'transparent',
              color: mode === m ? '#fff' : '#94a3b8',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>{cfg.icon}</span>
            {cfg.label}
          </button>
        ))}
      </div>

      <div style={{ width: 1, height: 24, background: '#334155' }} />

      {/* Action buttons */}
      <button
        onClick={() => setShowAddDialog(true)}
        disabled={!selectedNodeId}
        style={{
          ...btnStyle,
          opacity: selectedNodeId ? 1 : 0.4,
        }}
      >
        + Add Node
      </button>

      <button
        onClick={() => setShowBranchDialog(true)}
        disabled={!selectedNodeId}
        style={{
          ...btnStyle,
          background: '#6366f130',
          color: '#818cf8',
          opacity: selectedNodeId ? 1 : 0.4,
        }}
      >
        ⑂ Branch
      </button>

      <button onClick={handleSnapshot} style={btnStyle}>
        📸 Snapshot
      </button>

      {/* Branch legend */}
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
        {Object.values(branches).map(b => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{
              width: 10, height: 10, borderRadius: '50%',
              background: b.color,
            }} />
            <span style={{ fontSize: 11, color: '#94a3b8' }}>{b.name}</span>
            <span style={{
              fontSize: 10, color: '#64748b',
              background: '#1e293b',
              padding: '1px 5px',
              borderRadius: 4,
            }}>
              {b.aggregateScore}
            </span>
          </div>
        ))}
      </div>

      {/* Add Node Dialog */}
      {showAddDialog && (
        <div style={overlayStyle} onClick={() => setShowAddDialog(false)}>
          <div style={dialogStyle} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 12px', color: '#e2e8f0', fontSize: 16 }}>Add Node</h3>
            <select
              value={addKind}
              onChange={e => setAddKind(e.target.value)}
              style={inputStyle}
            >
              <option value="step">Step</option>
              <option value="idea">Idea</option>
              <option value="assumption">Assumption</option>
              <option value="risk">Risk</option>
              <option value="probe">Probe</option>
              <option value="decision_gate">Decision Gate</option>
            </select>
            <input
              type="text"
              placeholder="Node title..."
              value={addTitle}
              onChange={e => setAddTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddNode()}
              style={inputStyle}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowAddDialog(false)} style={{ ...btnStyle, background: '#334155' }}>Cancel</button>
              <button onClick={handleAddNode} style={{ ...btnStyle, background: '#6366f1', color: '#fff' }}>Add</button>
            </div>
          </div>
        </div>
      )}

      {/* Branch Dialog */}
      {showBranchDialog && (
        <div style={overlayStyle} onClick={() => setShowBranchDialog(false)}>
          <div style={dialogStyle} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 12px', color: '#e2e8f0', fontSize: 16 }}>Create Branch</h3>
            <input
              type="text"
              placeholder="Branch name..."
              value={branchName}
              onChange={e => setBranchName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreateBranch()}
              style={inputStyle}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowBranchDialog(false)} style={{ ...btnStyle, background: '#334155' }}>Cancel</button>
              <button onClick={handleCreateBranch} style={{ ...btnStyle, background: '#6366f1', color: '#fff' }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 6,
  border: '1px solid #334155',
  background: '#1e293b',
  color: '#94a3b8',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
};

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const dialogStyle: React.CSSProperties = {
  background: '#1e293b',
  border: '1px solid #334155',
  borderRadius: 12,
  padding: 20,
  minWidth: 320,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 6,
  border: '1px solid #334155',
  background: '#0f172a',
  color: '#e2e8f0',
  fontSize: 13,
  outline: 'none',
};
