from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class Device(BaseModel):
    ip: str = Field(..., description="The IP address of the device")
    mac: str = Field(..., description="The MAC address of the device")
    vendor: Optional[str] = Field(None, description="The vendor name mapped from MAC OUI")
    latency_ms: Optional[float] = Field(None, description="Response time in milliseconds")
    is_gateway: bool = Field(False, description="Whether this device is the default gateway")
    hostname: Optional[str] = Field(None, description="Resolved hostname if available")

class NodeData(Device):
    id: str = Field(..., description="Unique node ID, typically the IP address")
    label: str = Field(..., description="Display label, typically IP or Hostname")

class EdgeData(BaseModel):
    source: str = Field(..., description="Source node ID")
    target: str = Field(..., description="Target node ID")
    label: Optional[str] = Field(None, description="Connection type or latency")

class GraphData(BaseModel):
    nodes: List[Dict[str, NodeData]] = Field(..., description="List of nodes for Cytoscape.js format")
    edges: List[Dict[str, EdgeData]] = Field(..., description="List of edges for Cytoscape.js format")

class ScanRequest(BaseModel):
    subnet: str = Field(..., description="Subnet to scan in CIDR notation, e.g., 192.168.1.0/24", examples=["192.168.1.0/24"])

class ScanState(BaseModel):
    is_scanning: bool = Field(..., description="Whether a scan is currently active")
    last_scan_time: Optional[str] = Field(None, description="Timestamp of the last completed scan")
    device_count: int = Field(0, description="Number of devices found in the last scan")
    error: Optional[str] = Field(None, description="Any error encountered during scanning")
