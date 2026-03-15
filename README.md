# NetAtlas

NetAtlas is a robust network discovery and visualization tool. It scans a designated subnet using ARP, resolves MAC addresses into manufacturer names via OUI lookups, and dynamically maps the network topology into an interactive web dashboard.

## Features
- **Network Discovery**: Discovers live hosts using Scapy-driven ARP sweeps.
- **Device Identification**: Identifies device vendors automatically using OUI databases.
- **Topology Generation**: Infers the shape of the network and gateway points, forming a beautiful graph.
- **Interactive UI**: A sleek, dark-mode, glassmorphic UI built using React and Cytoscape.js.
- **Export**: Built-in JSON export for the network topology graph.

## Tech Stack
- **Backend**: Python 3.11+, FastAPI, Scapy, NetworkX
- **Frontend**: React, Vite, Cytoscape.js, vanilla CSS
- **Infrastructure**: Docker & Docker Compose

## Getting Started

### Prerequisites
- Docker and Docker Compose installed.
- (Optional) If running natively, Python scripts must be executed with root/administrator privileges to allow `scapy` to open raw sockets.

### Run with Docker Compose (Recommended)
This approach spins up both the FastAPI backend and React frontend instantly.

```bash
docker-compose up --build
```
*Note for Linux Users: The backend container runs in `network_mode: host` and `privileged: true` to inject ARP packets securely into your local subnet.*

### Run Natively (Without Docker)
If you do not have Docker installed, you can run the backend and frontend separately.

#### 1. Start the Backend
**Important Requirements:**
- Python 3.11+
- You must run your terminal as an **Administrator** (Windows) or use `sudo` (Linux), because `scapy` requires raw socket access to send ARP packets.
- **Windows Users:** You must have [Npcap](https://npcap.com/) installed (ensure "Install Npcap in WinPcap API-compatible Mode" is selected during installation) for `scapy` to interface with your network adapters.

Open an Administrator powershell/terminal:
```powershell
cd backend
pip install -r requirements.txt

# Run the FastAPI server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Start the Frontend
Open a new (regular) terminal window:
```powershell
cd frontend
npm install

# Start the Vite React app
npm run dev
```

The Dashboard UI will now be available at `http://localhost:3000`.

- **Dashboard UI**: `http://localhost:3000`
- **FastAPI Specs (Swagger)**: `http://localhost:8000/docs`

### Architecture Diagram
The following architecture dictates how data flows from user initiation down to raw socket handling:

```mermaid
graph TD;
    User((User)) -->|Browser| Frontend[React UI + Cytoscape]
    Frontend -->|REST API| Backend[FastAPI Server]
    Backend --> Scanner[Scapy Scanner & Worker]
    Backend --> Topology[NetworkX Graph Engine]
    Backend --> VendorLookup[MAC OUI Resolver Database]
    Scanner -.->|ARP| LocalNetwork((Local Subnet))
```

## Screenshots
### Main Graph Interface
*(UI Screenshot placeholder - update path as needed)*
![Dashboard Screenshot](./docs/images/dashboard_placeholder.png)

## License
MIT License
