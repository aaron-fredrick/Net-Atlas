import logging
from fastapi import APIRouter, HTTPException, BackgroundTasks
from app.schemas.models import ScanRequest, ScanState, GraphData
from app.services.scanner import NetworkScanner
from app.services.topology import TopologyMapper

router = APIRouter()
logger = logging.getLogger(__name__)

# Global state to track scan status in memory
# For a production app this could be put into Redis
current_state = ScanState(
    is_scanning=False,
    last_scan_time=None,
    device_count=0,
    error=None
)

# Store the latest graph locally in memory
latest_graph_data = GraphData(nodes=[], edges=[])

# Instances
scanner = NetworkScanner()
mapper = TopologyMapper()

async def execute_scan(subnet: str):
    """Background task to execute the network scan."""
    global current_state, latest_graph_data
    try:
        current_state.is_scanning = True
        current_state.error = None
        logger.info(f"Starting scan on subnet: {subnet}")
        
        devices = await scanner.scan_subnet(subnet)
        
        graph = mapper.build_graph(devices, default_gateway=scanner.get_default_gateway())
        
        latest_graph_data = graph
        current_state.device_count = len(devices)
        
        from datetime import datetime
        current_state.last_scan_time = datetime.now().isoformat()
        
    except Exception as e:
        logger.error(f"Scan failed: {e}")
        current_state.error = str(e)
    finally:
        current_state.is_scanning = False
        logger.info("Scan task finished.")


@router.post("/scan", response_model=ScanState)
async def start_scan(request: ScanRequest, background_tasks: BackgroundTasks):
    """Initiates a background network scan."""
    if current_state.is_scanning:
        raise HTTPException(status_code=400, detail="A scan is already in progress.")
    
    background_tasks.add_task(execute_scan, request.subnet)
    return current_state


@router.get("/scan/status", response_model=ScanState)
async def get_scan_status():
    """Returns the current state of the network scanner."""
    return current_state


@router.get("/topology", response_model=GraphData)
async def get_topology():
    """Returns the most recent network topology graph data."""
    if not latest_graph_data.nodes:
        raise HTTPException(status_code=404, detail="No topology data available. Run a scan first.")
    return latest_graph_data
