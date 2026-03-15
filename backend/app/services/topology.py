import networkx as nx
import logging
from typing import List, Optional
from app.schemas.models import Device, GraphData, NodeData, EdgeData

logger = logging.getLogger(__name__)

class TopologyMapper:
    """Class responsible for transforming device models into graphical representations."""
    
    def build_graph(self, devices: List[Device], default_gateway: Optional[str] = None) -> GraphData:
        """Constructs a NetworkX graph from a list of scanned devices."""
        G = nx.Graph()
        gateway_node_id = None
        
        for d in devices:
            node_id = d.ip
            label = d.hostname if d.hostname else d.ip
            
            if d.is_gateway or (default_gateway and d.ip == default_gateway):
                gateway_node_id = node_id

            G.add_node(
                node_id,
                ip=d.ip,
                mac=d.mac,
                vendor=d.vendor,
                latency_ms=d.latency_ms,
                is_gateway=d.is_gateway,
                hostname=d.hostname,
                label=label
            )

        # Build star topology branching from Gateway
        if gateway_node_id:
            logger.info(f"Building star topology around Gateway IP: {gateway_node_id}")
            for node in G.nodes():
                if node != gateway_node_id:
                    G.add_edge(gateway_node_id, node, label="LAN Connectivity")
        else:
            # Build abstract star topology centering a virtual switch if no distinct gateway is detected
            logger.info("No Gateway detected. Building topology around a central Virtual Switch.")
            virtual_switch_id = "switch_0"
            G.add_node(
                virtual_switch_id, 
                label="Local Switch", 
                ip="N/A", 
                mac="N/A", 
                is_gateway=False
            )
            for d in devices:
                G.add_edge(virtual_switch_id, d.ip, label="Layer 2")

        # Extract data for Cytoscape Format
        nodes_out = []
        for n, attributes in G.nodes(data=True):
            nd = NodeData(id=str(n), **attributes)
            nodes_out.append({"data": nd.model_dump()})

        edges_out = []
        for idx, (source, target, attributes) in enumerate(G.edges(data=True)):
            ed = EdgeData(source=str(source), target=str(target), label=attributes.get("label"))
            # Cytoscape edge ID can just be omitted, Cytoscape handles implicit Edge IDs nicely,
            # but providing data object directly inside the schema mapping.
            edges_out.append({"data": ed.model_dump()})

        return GraphData(nodes=nodes_out, edges=edges_out)
