import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useStore } from './store';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import WelcomeScreen from './components/WelcomeScreen';

function App() {
  const nodes = useStore(s => s.nodes);
  const loadFromLocalStorage = useStore(s => s.loadFromLocalStorage);

  useEffect(() => {
    loadFromLocalStorage();
  }, [loadFromLocalStorage]);

  const hasNodes = Object.keys(nodes).length > 0;

  if (!hasNodes) {
    return <WelcomeScreen />;
  }

  return (
    <ReactFlowProvider>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: '#020617',
        color: '#e2e8f0',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}>
        <Toolbar />
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Canvas />
          </div>
          <Sidebar />
        </div>
      </div>
    </ReactFlowProvider>
  );
}

export default App;
