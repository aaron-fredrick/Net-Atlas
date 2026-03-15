import React, { useState, useEffect, useCallback, useRef } from 'react';
import CytoscapeComponent from 'react-cytoscapejs';
import cytoscape from 'cytoscape';

// We could use an extra layout like cose-bilkent if we wanted, but default cose is fine for now

const NetworkGraph = ({ topologyData, onNodeSelect }) => {
  const [cy, setCy] = useState(null);

  useEffect(() => {
    if (cy && topologyData && topologyData.nodes) {
      // Re-run layout when data changes
      const layout = cy.layout({
        name: 'cose',
        idealEdgeLength: 100,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 30,
        randomize: false,
        componentSpacing: 100,
        nodeRepulsion: 400000,
        edgeElasticity: 100,
        nestingFactor: 5,
        gravity: 80,
        numIter: 1000,
        initialTemp: 200,
        coolingFactor: 0.95,
        minTemp: 1.0
      });
      layout.run();
    }
  }, [cy, topologyData]);

  // Handle Graph Selection
  useEffect(() => {
    if (cy) {
      cy.on('tap', 'node', (evt) => {
        const node = evt.target;
        if (onNodeSelect) {
          onNodeSelect(node.data());
        }
      });
      
      cy.on('tap', (evt) => {
        if(evt.target === cy){
          if (onNodeSelect) {
            onNodeSelect(null);
          }
        }
      });
    }
  }, [cy, onNodeSelect]);

  const elements = [
    ...(topologyData?.nodes || []),
    ...(topologyData?.edges || [])
  ];

  const style = [
    {
      selector: 'node',
      style: {
        'background-color': '#58a6ff',
        'label': 'data(label)',
        'color': '#e6edf3',
        'text-outline-width': 2,
        'text-outline-color': '#0d1117',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'font-size': '12px',
        'font-family': 'Inter',
        'width': 40,
        'height': 40,
        'transition-property': 'background-color, border-width, width, height',
        'transition-duration': 0.2
      }
    },
    {
      selector: 'node[is_gateway = true]',
      style: {
        'background-color': '#2ea043',
        'shape': 'hexagon',
        'width': 50,
        'height': 50,
        'border-width': 4,
        'border-color': '#fff'
      }
    },
    {
      selector: 'node:selected',
      style: {
        'border-width': 4,
        'border-color': '#f85149',
        'width': 45,
        'height': 45
      }
    },
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': 'rgba(139, 148, 158, 0.4)',
        'target-arrow-color': 'rgba(139, 148, 158, 0.4)',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier',
        'label': 'data(label)',
        'font-size': '10px',
        'color': '#8b949e',
        'text-rotation': 'autorotate',
        'text-margin-y': -10,
        'text-outline-width': 2,
        'text-outline-color': '#0d1117'
      }
    }
  ];

  if (!topologyData || !topologyData.nodes || topologyData.nodes.length === 0) {
    return (
      <div className="cy-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b949e' }}>
        No Network Data. Initiate a scan to build topology.
      </div>
    );
  }

  return (
    <CytoscapeComponent
      elements={elements}
      style={{ width: '100%', height: '100%' }}
      stylesheet={style}
      layout={{ name: 'preset' }}
      cy={(cy) => { setCy(cy) }}
      className="cy-container"
      wheelSensitivity={0.2}
    />
  );
};

export default NetworkGraph;
