import React, { useState, useEffect, useRef } from 'react';
import { Activity, Play, Download, Search, Server, Cpu, Clock, Wifi } from 'lucide-react';
import NetworkGraph from './components/NetworkGraph';
import { startScan, getScanStatus, getTopology } from './api';
import './index.css';

function App() {
  const [subnet, setSubnet] = useState('192.168.1.0/24');
  const [status, setStatus] = useState({ is_scanning: false, last_scan_time: null, device_count: 0 });
  const [topology, setTopology] = useState({ nodes: [], edges: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [error, setError] = useState(null);
  
  const pollingInterval = useRef(null);

  const fetchStatus = async () => {
    try {
      const currentStatus = await getScanStatus();
      setStatus(currentStatus);
      if (currentStatus.error) setError(currentStatus.error);
      
      // If scan just finished, fetch topology
      if (!currentStatus.is_scanning && currentStatus.device_count > 0 && topology.nodes.length === 0) {
        fetchTopology();
      }
    } catch (err) {
      console.error("Failed to fetch status", err);
    }
  };

  const fetchTopology = async () => {
    try {
      const topo = await getTopology();
      setTopology(topo);
    } catch (err) {
      console.error("Failed to fetch topology", err);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchStatus();
    fetchTopology();

    pollingInterval.current = setInterval(() => {
      fetchStatus();
    }, 2000);

    return () => clearInterval(pollingInterval.current);
  }, []);

  // Check if we need to refetch topology after a scan finishes
  useEffect(() => {
    if (!status.is_scanning && status.device_count > 0 && topology.nodes.length !== status.device_count) {
       fetchTopology();
    }
  }, [status.is_scanning]);

  const handleScan = async () => {
    if (!subnet) return;
    setError(null);
    setSelectedNode(null);
    try {
      await startScan(subnet);
      fetchStatus();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to start scan");
    }
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(topology, null, 2));
    const df = document.createElement('a');
    df.setAttribute("href",     dataStr);
    df.setAttribute("download", "netatlas-topology.json");
    df.click();
  };

  return (
    <div className="app-container">
      {/* Sidebar Control Panel */}
      <aside className="sidebar">
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-color)' }}>
            <Activity /> NetAtlas
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
            Advanced Network Discovery & Visualization
          </p>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500 }}>
              Target Subnet
            </label>
            <input 
              type="text" 
              className="input-field" 
              value={subnet} 
              onChange={(e) => setSubnet(e.target.value)}
              placeholder="e.g. 192.168.1.0/24"
              disabled={status.is_scanning}
            />
            
            <button 
              className="btn" 
              style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
              onClick={handleScan}
              disabled={status.is_scanning || !subnet}
            >
              {status.is_scanning ? (
                <>
                  <div className="status-indicator status-scanning pulse-animation" />
                  Scanning...
                </>
              ) : (
                <>
                  <Play size={18} /> Start Scan
                </>
              )}
            </button>
          </div>

          {error && (
            <div style={{ padding: '12px', background: 'rgba(248, 81, 73, 0.1)', border: '1px solid var(--danger-color)', borderRadius: '8px', color: 'var(--danger-color)', fontSize: '14px', marginBottom: '20px' }}>
              {error}
            </div>
          )}

          <div className="property-list" style={{ marginTop: '24px' }}>
            <h3 style={{ fontSize: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Scan Status</h3>
            <div className="property-item">
              <span className="property-label">State</span>
              <span className="property-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div className={`status-indicator ${status.is_scanning ? 'status-scanning' : 'status-idle'}`} />
                {status.is_scanning ? 'In Progress' : 'Idle'}
              </span>
            </div>
            <div className="property-item">
              <span className="property-label">Devices Found</span>
              <span className="property-value">{status.device_count || 0}</span>
            </div>
            {status.last_scan_time && (
              <div className="property-item">
                 <span className="property-label">Last Ran</span>
                 <span className="property-value">{new Date(status.last_scan_time).toLocaleTimeString()}</span>
              </div>
            )}
          </div>
        </div>

        {selectedNode && selectedNode.id && (
          <div className="glass-panel" style={{ padding: '24px', animation: 'fadeIn 0.3s ease' }}>
            <h2 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={18} color="var(--accent-color)" /> Node Details
            </h2>
            <div className="property-list" style={{ marginTop: '16px' }}>
              <div className="property-item">
                <span className="property-label">IP Address</span>
                <span className="property-value" style={{ fontFamily: 'monospace' }}>{selectedNode.ip || 'Unknown'}</span>
              </div>
              <div className="property-item">
                <span className="property-label">MAC Address</span>
                <span className="property-value" style={{ fontFamily: 'monospace' }}>{selectedNode.mac || 'Unknown'}</span>
              </div>
              <div className="property-item">
                <span className="property-label">Vendor</span>
                <span className="property-value">{selectedNode.vendor || 'Unknown'}</span>
              </div>
              {selectedNode.hostname && (
                <div className="property-item">
                  <span className="property-label">Hostname</span>
                  <span className="property-value">{selectedNode.hostname}</span>
                </div>
              )}
              {selectedNode.latency_ms !== undefined && (
                <div className="property-item">
                  <span className="property-label">Latency</span>
                  <span className="property-value">{selectedNode.latency_ms} ms</span>
                </div>
              )}
              {selectedNode.is_gateway && (
                <div style={{ marginTop: '12px', padding: '6px 10px', background: 'rgba(46, 160, 67, 0.15)', color: 'var(--success-color)', borderRadius: '4px', textAlign: 'center', fontSize: '12px', fontWeight: 600 }}>
                  Default Gateway
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Main Graph Area */}
      <main className="main-content glass-panel" style={{ position: 'relative' }}>
         <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 10, display: 'flex', gap: '10px' }}>
            <button className="btn" style={{ fontSize: '12px', padding: '6px 12px', background: 'var(--panel-bg)' }} onClick={handleExportJSON} disabled={topology.nodes.length === 0}>
               <Download size={14} /> Export JSON
            </button>
         </div>
         <NetworkGraph topologyData={topology} onNodeSelect={setSelectedNode} />
      </main>
    </div>
  );
}

export default App;
