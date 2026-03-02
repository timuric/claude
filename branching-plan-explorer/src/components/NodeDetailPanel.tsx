import { useState } from 'react';
import { useStore } from '../store';
import { NODE_KIND_ICONS } from '../utils/colors';
import { computeNodeScore } from '../utils/scoring';
import type { NodeKind, ProbeStatus } from '../types';

export default function NodeDetailPanel() {
  const selectedNodeId = useStore(s => s.selectedNodeId);
  const nodes = useStore(s => s.nodes);
  const branches = useStore(s => s.branches);
  const updateNode = useStore(s => s.updateNode);
  const deleteNode = useStore(s => s.deleteNode);
  const addProbe = useStore(s => s.addProbe);
  const updateProbe = useStore(s => s.updateProbe);
  const weights = useStore(s => s.priorityWeights);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editKind, setEditKind] = useState<NodeKind>('step');
  const [editCondition, setEditCondition] = useState('');

  const [probeDesc, setProbeDesc] = useState('');

  const node = selectedNodeId ? nodes[selectedNodeId] : null;

  if (!node) {
    return (
      <div style={panelStyle}>
        <div style={{ color: '#64748b', textAlign: 'center', padding: 40 }}>
          <p style={{ fontSize: 14 }}>Select a node to view details</p>
          <p style={{ fontSize: 12, marginTop: 8 }}>Click a node on the canvas, or double-click to collapse/expand</p>
        </div>
      </div>
    );
  }

  const branch = branches[node.branchId];
  const score = computeNodeScore(node.scores, weights);

  const startEdit = () => {
    setEditTitle(node.title);
    setEditDesc(node.description);
    setEditKind(node.kind);
    setEditCondition(node.decisionCondition || '');
    setEditing(true);
  };

  const saveEdit = () => {
    updateNode(node.id, {
      title: editTitle,
      description: editDesc,
      kind: editKind,
      decisionCondition: editKind === 'decision_gate' ? editCondition : undefined,
    });
    setEditing(false);
  };

  const handleAddProbe = () => {
    if (!probeDesc.trim()) return;
    addProbe(node.id, {
      description: probeDesc.trim(),
      status: 'pending',
    });
    setProbeDesc('');
  };

  const handleProbeStatus = (probeId: string, status: ProbeStatus) => {
    const impact = status === 'passed'
      ? { risk: -10, maintainability: 5 }
      : status === 'failed'
        ? { risk: 15, time: 10 }
        : {};
    updateProbe(node.id, probeId, { status, scoreImpact: impact });
  };

  const scoreColor = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ fontSize: 20 }}>{NODE_KIND_ICONS[node.kind]}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{node.title}</div>
          <div style={{ fontSize: 11, color: branch?.color || '#64748b' }}>{branch?.name || 'Unknown'}</div>
        </div>
        <div style={{
          fontSize: 18, fontWeight: 800, color: scoreColor,
          background: `${scoreColor}15`, padding: '4px 10px', borderRadius: 8,
        }}>
          {score}
        </div>
      </div>

      {/* Edit / View */}
      {editing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          <select value={editKind} onChange={e => setEditKind(e.target.value as NodeKind)} style={inputStyle}>
            <option value="step">Step</option>
            <option value="idea">Idea</option>
            <option value="assumption">Assumption</option>
            <option value="risk">Risk</option>
            <option value="probe">Probe</option>
            <option value="decision_gate">Decision Gate</option>
          </select>
          <input value={editTitle} onChange={e => setEditTitle(e.target.value)} style={inputStyle} placeholder="Title" />
          <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }} placeholder="Description" />
          {editKind === 'decision_gate' && (
            <input value={editCondition} onChange={e => setEditCondition(e.target.value)} style={inputStyle} placeholder="Condition: If X then..." />
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={saveEdit} style={{ ...smallBtn, background: '#6366f1', color: '#fff' }}>Save</button>
            <button onClick={() => setEditing(false)} style={smallBtn}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>{node.description || 'No description'}</p>
          {node.kind === 'decision_gate' && node.decisionCondition && (
            <div style={{ fontSize: 11, color: '#06b6d4', fontStyle: 'italic', marginBottom: 8 }}>
              Condition: {node.decisionCondition}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={startEdit} style={smallBtn}>Edit</button>
            {node.parentId && (
              <button onClick={() => deleteNode(node.id)} style={{ ...smallBtn, color: '#ef4444', borderColor: '#ef444440' }}>
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* Scores */}
      <div style={{ marginBottom: 16 }}>
        <h4 style={sectionTitle}>Scores</h4>
        {(['time', 'risk', 'reversibility', 'maintainability', 'performance'] as const).map(key => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: '#94a3b8', width: 100, textTransform: 'capitalize' }}>{key}</span>
            <div style={{ flex: 1, height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{
                width: `${node.scores[key]}%`,
                height: '100%',
                background: key === 'time' || key === 'risk'
                  ? (node.scores[key] <= 30 ? '#10b981' : node.scores[key] <= 60 ? '#f59e0b' : '#ef4444')
                  : (node.scores[key] >= 70 ? '#10b981' : node.scores[key] >= 40 ? '#f59e0b' : '#ef4444'),
                borderRadius: 3,
                transition: 'width 0.3s',
              }} />
            </div>
            <input
              type="number"
              min={0}
              max={100}
              value={node.scores[key]}
              onChange={e => updateNode(node.id, {
                scores: { ...node.scores, [key]: Number(e.target.value) }
              })}
              style={{
                width: 42,
                padding: '2px 4px',
                fontSize: 11,
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: 4,
                color: '#e2e8f0',
                textAlign: 'center',
              }}
            />
          </div>
        ))}
      </div>

      {/* Probes */}
      <div>
        <h4 style={sectionTitle}>Probes</h4>
        {node.probes.map(probe => (
          <div key={probe.id} style={{
            padding: 8,
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 6,
            marginBottom: 6,
          }}>
            <div style={{ fontSize: 12, color: '#e2e8f0', marginBottom: 4 }}>{probe.description}</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(['pending', 'running', 'passed', 'failed', 'inconclusive'] as ProbeStatus[]).map(status => (
                <button
                  key={status}
                  onClick={() => handleProbeStatus(probe.id, status)}
                  style={{
                    ...tinyBtn,
                    background: probe.status === status ? statusColor(status) : '#1e293b',
                    color: probe.status === status ? '#fff' : '#64748b',
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <input
            value={probeDesc}
            onChange={e => setProbeDesc(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddProbe()}
            placeholder="New probe..."
            style={{ ...inputStyle, flex: 1, fontSize: 11, padding: '4px 8px' }}
          />
          <button onClick={handleAddProbe} style={{ ...smallBtn, fontSize: 11, padding: '4px 8px' }}>+</button>
        </div>
      </div>
    </div>
  );
}

function statusColor(status: string): string {
  switch (status) {
    case 'passed': return '#10b981';
    case 'failed': return '#ef4444';
    case 'running': return '#3b82f6';
    case 'inconclusive': return '#f59e0b';
    default: return '#64748b';
  }
}

const panelStyle: React.CSSProperties = {
  padding: 16,
  overflowY: 'auto',
  height: '100%',
};

const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  color: '#64748b',
  letterSpacing: '0.1em',
  fontWeight: 700,
  margin: '0 0 8px',
};

const inputStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 6,
  border: '1px solid #334155',
  background: '#0f172a',
  color: '#e2e8f0',
  fontSize: 12,
  outline: 'none',
};

const smallBtn: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: 4,
  border: '1px solid #334155',
  background: '#1e293b',
  color: '#94a3b8',
  fontSize: 11,
  cursor: 'pointer',
};

const tinyBtn: React.CSSProperties = {
  padding: '2px 6px',
  borderRadius: 4,
  border: 'none',
  fontSize: 10,
  cursor: 'pointer',
  fontWeight: 500,
};
