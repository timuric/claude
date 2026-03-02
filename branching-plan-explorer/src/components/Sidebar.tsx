import { useStore } from '../store';
import NodeDetailPanel from './NodeDetailPanel';
import ScoringPanel from './ScoringPanel';
import ChatPanel from './ChatPanel';
import HistoryPanel from './HistoryPanel';
import ComparePanel from './ComparePanel';
import MergePanel from './MergePanel';

const TABS = [
  { id: 'detail' as const, label: 'Detail', icon: '📋' },
  { id: 'scoring' as const, label: 'Scores', icon: '📊' },
  { id: 'chat' as const, label: 'AI Chat', icon: '🤖' },
  { id: 'history' as const, label: 'History', icon: '🕐' },
];

export default function Sidebar() {
  const sidebarTab = useStore(s => s.sidebarTab);
  const setSidebarTab = useStore(s => s.setSidebarTab);
  const mode = useStore(s => s.mode);

  // In compare/merge mode, override sidebar content
  const showCompare = mode === 'compare';
  const showMerge = mode === 'merge';

  return (
    <div style={{
      width: 360,
      background: '#0f172a',
      borderLeft: '1px solid #1e293b',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
    }}>
      {/* Tab bar */}
      {!showCompare && !showMerge && (
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #1e293b',
        }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setSidebarTab(tab.id)}
              style={{
                flex: 1,
                padding: '10px 8px',
                border: 'none',
                background: sidebarTab === tab.id ? '#1e293b' : 'transparent',
                color: sidebarTab === tab.id ? '#e2e8f0' : '#64748b',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                borderBottom: sidebarTab === tab.id ? '2px solid #6366f1' : '2px solid transparent',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {showCompare ? (
          <ComparePanel />
        ) : showMerge ? (
          <MergePanel />
        ) : sidebarTab === 'detail' ? (
          <NodeDetailPanel />
        ) : sidebarTab === 'scoring' ? (
          <ScoringPanel />
        ) : sidebarTab === 'chat' ? (
          <ChatPanel />
        ) : (
          <HistoryPanel />
        )}
      </div>
    </div>
  );
}
