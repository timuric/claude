import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import type { NodeKind } from '../types';

/**
 * AI Chat Panel - simulates AI integration for branching suggestions.
 * In production, this would connect to an LLM API.
 * For the MVP, it uses pattern matching to generate useful responses
 * and demonstrates the interaction model.
 */
export default function ChatPanel() {
  const messages = useStore(s => s.chatMessages);
  const addMessage = useStore(s => s.addChatMessage);
  const selectedNodeId = useStore(s => s.selectedNodeId);
  const nodes = useStore(s => s.nodes);
  const branches = useStore(s => s.branches);
  const addNode = useStore(s => s.addNode);
  const createBranch = useStore(s => s.createBranch);
  const addProbe = useStore(s => s.addProbe);

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : null;

  const processCommand = (text: string) => {
    const lower = text.toLowerCase().trim();

    // Generate branch suggestions
    if (lower.includes('suggest') && lower.includes('branch')) {
      if (!selectedNode) {
        return 'Select a node first, then I can suggest branches from it.';
      }
      const suggestions = generateBranchSuggestions(selectedNode.title, selectedNode.kind);
      return `Based on "${selectedNode.title}", here are branch alternatives:\n\n${suggestions.map((s, i) =>
        `${i + 1}. **${s.name}** - ${s.desc}`
      ).join('\n')}\n\nType "create branch N" to create one, or describe your own.`;
    }

    // Create branch from suggestion
    const branchMatch = lower.match(/create branch (\d+)/);
    if (branchMatch && selectedNode) {
      const suggestions = generateBranchSuggestions(selectedNode.title, selectedNode.kind);
      const idx = parseInt(branchMatch[1]) - 1;
      if (idx >= 0 && idx < suggestions.length) {
        createBranch(selectedNode.id, suggestions[idx].name, suggestions[idx].desc);
        return `Created branch "${suggestions[idx].name}" from "${selectedNode.title}".`;
      }
    }

    // Suggest probes
    if (lower.includes('suggest') && lower.includes('probe')) {
      if (!selectedNode) return 'Select a node to suggest probes for.';
      const probes = generateProbeSuggestions(selectedNode.title, selectedNode.kind);
      return `Suggested probes for "${selectedNode.title}":\n\n${probes.map((p, i) =>
        `${i + 1}. ${p}`
      ).join('\n')}\n\nType "add probe N" to add one.`;
    }

    // Add probe
    const probeMatch = lower.match(/add probe (\d+)/);
    if (probeMatch && selectedNode) {
      const probes = generateProbeSuggestions(selectedNode.title, selectedNode.kind);
      const idx = parseInt(probeMatch[1]) - 1;
      if (idx >= 0 && idx < probes.length) {
        addProbe(selectedNode.id, { description: probes[idx], status: 'pending' });
        return `Added probe: "${probes[idx]}"`;
      }
    }

    // Add node via chat
    if (lower.startsWith('add ') && selectedNode) {
      const kinds: Record<string, NodeKind> = {
        step: 'step', idea: 'idea', risk: 'risk',
        assumption: 'assumption', probe: 'probe', gate: 'decision_gate',
      };
      for (const [keyword, kind] of Object.entries(kinds)) {
        if (lower.includes(keyword)) {
          const title = text.replace(/^add\s+\w+\s*/i, '').trim() || `New ${kind}`;
          addNode(selectedNode.id, kind, title);
          return `Added ${kind} node: "${title}" under "${selectedNode.title}".`;
        }
      }
    }

    // Analyze branch
    if (lower.includes('analyze') || lower.includes('compare')) {
      const branchList = Object.values(branches);
      if (branchList.length < 2) return 'Need at least 2 branches to compare. Create more branches first.';
      const sorted = branchList.sort((a, b) => b.aggregateScore - a.aggregateScore);
      return `Branch analysis:\n\n${sorted.map((b, i) =>
        `${i + 1}. **${b.name}** (score: ${b.aggregateScore}) - ${b.description}`
      ).join('\n')}\n\nTop recommendation: **${sorted[0].name}** has the highest composite score.`;
    }

    // Suggest hybrid
    if (lower.includes('hybrid') || lower.includes('synthesize') || lower.includes('merge')) {
      const branchList = Object.values(branches);
      if (branchList.length < 2) return 'Need at least 2 branches to create a hybrid. Create branches first.';
      return `To create a hybrid:\n1. Switch to **Merge Mode** in the toolbar\n2. Click nodes from different branches to select them\n3. Enter a name and click "Execute Merge"\n\nThe hybrid will average scores from selected nodes and create a new branch.`;
    }

    // Help
    if (lower.includes('help')) {
      return `Available commands:\n
- **"suggest branches"** - Get AI-generated branch alternatives
- **"create branch N"** - Create the Nth suggested branch
- **"suggest probes"** - Get validation probes for selected node
- **"add probe N"** - Add the Nth suggested probe
- **"add step/idea/risk [title]"** - Add a node to selected
- **"analyze"** / **"compare"** - Compare all branches
- **"hybrid"** / **"merge"** - Get merge instructions
- Select a node first for context-aware suggestions`;
    }

    return `I can help with:\n- Suggesting branch alternatives\n- Proposing validation probes\n- Adding nodes via chat\n- Analyzing and comparing branches\n\nTry: "suggest branches" or "help" for all commands.`;
  };

  const handleSend = () => {
    if (!input.trim()) return;
    addMessage('user', input.trim(), selectedNodeId ? [selectedNodeId] : undefined);
    const response = processCommand(input);
    setTimeout(() => {
      addMessage('assistant', response, selectedNodeId ? [selectedNodeId] : undefined);
    }, 300);
    setInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 16 }}>
      <h3 style={sectionTitle}>AI Assistant</h3>
      {selectedNode && (
        <div style={{
          fontSize: 11, color: '#6366f1', marginBottom: 8,
          padding: '4px 8px', background: '#6366f115', borderRadius: 6,
        }}>
          Context: {selectedNode.title}
        </div>
      )}

      <div style={{
        flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column',
        gap: 8, marginBottom: 12,
      }}>
        {messages.length === 0 && (
          <div style={{ color: '#64748b', fontSize: 12, textAlign: 'center', padding: 20 }}>
            <p>Ask me to suggest branches, probes, or analyze your plan.</p>
            <p style={{ marginTop: 8, fontSize: 11 }}>Select a node first for context-aware help.</p>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} style={{
            padding: '8px 12px',
            borderRadius: 8,
            background: msg.role === 'user' ? '#1e293b' : '#0f172a',
            border: `1px solid ${msg.role === 'user' ? '#334155' : '#1e293b'}`,
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '90%',
          }}>
            <div style={{
              fontSize: 12, color: '#e2e8f0', whiteSpace: 'pre-wrap',
              lineHeight: 1.5,
            }}>
              {renderMarkdown(msg.content)}
            </div>
            <div style={{ fontSize: 9, color: '#475569', marginTop: 4 }}>
              {new Date(msg.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="Ask about branches, probes, analysis..."
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid #334155',
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: 12,
            outline: 'none',
          }}
        />
        <button
          onClick={handleSend}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: 'none',
            background: '#6366f1',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

function renderMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')  // Bold markers removed for plain text display
    .trim();
}

function generateBranchSuggestions(title: string, kind: string): { name: string; desc: string }[] {
  const base = title.toLowerCase();
  const suggestions = [
    { name: `${title} - Conservative`, desc: 'Lower risk, proven approaches, longer timeline' },
    { name: `${title} - Aggressive`, desc: 'Higher risk, cutting-edge, faster delivery' },
    { name: `${title} - Incremental`, desc: 'Phased rollout, reversible steps, moderate pace' },
  ];

  if (kind === 'risk') {
    suggestions.push({ name: `Mitigate: ${title}`, desc: 'Focus on reducing this risk with targeted actions' });
  }
  if (kind === 'assumption') {
    suggestions.push({ name: `Validate: ${title}`, desc: 'Branch to test this assumption before proceeding' });
  }
  if (base.includes('api') || base.includes('service')) {
    suggestions.push({ name: `${title} - Microservice`, desc: 'Decompose into independent services' });
  }
  if (base.includes('database') || base.includes('data')) {
    suggestions.push({ name: `${title} - Event Sourced`, desc: 'Use event sourcing for data changes' });
  }

  return suggestions.slice(0, 4);
}

function generateProbeSuggestions(title: string, kind: string): string[] {
  const probes = [
    `Spike: Build minimal prototype for "${title}" (2-4 hours)`,
    `Research: Find 3 comparable implementations of "${title}"`,
    `Interview: Ask 2 stakeholders about requirements for "${title}"`,
  ];

  if (kind === 'assumption') {
    probes.push(`Test assumption: Design experiment to validate "${title}"`);
  }
  if (kind === 'risk') {
    probes.push(`Risk assessment: Quantify probability and impact of "${title}"`);
  }
  if (kind === 'step') {
    probes.push(`Estimate: Break "${title}" into sub-tasks with time estimates`);
  }

  return probes.slice(0, 4);
}

const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  color: '#64748b',
  letterSpacing: '0.1em',
  fontWeight: 700,
  margin: '0 0 8px',
};
