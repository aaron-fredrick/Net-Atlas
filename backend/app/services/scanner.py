import asyncio
import socket
import logging
from typing import List, Dict, Optional
from scapy.all import ARP, Ether, srp, conf
from app.schemas.models import Device
from app.services.oui_lookup import MacVendorResolver

logger = logging.getLogger(__name__)

class NetworkScanner:
    def __init__(self):
        self.resolver = MacVendorResolver()

    def get_default_gateway(self) -> Optional[str]:
        """Returns the default gateway IP address via Scapy configuration."""
        try:
            # conf.route.route("0.0.0.0") returns (iface, gateway, ip)
            return conf.route.route("0.0.0.0")[2]
        except Exception as e:
            logger.warning(f"Could not determine default gateway: {e}")
            return None

    def _sync_scan(self, subnet: str, timeout: int = 2) -> List[Dict[str, any]]:
        """Synchronously performs the ARP scan using scapy's srp function."""
        arp_req = ARP(pdst=subnet)
        broadcast = Ether(dst="ff:ff:ff:ff:ff:ff")
        packet = broadcast / arp_req

        try:
            # srp operates at layer 2
            answered, _ = srp(packet, timeout=timeout, verbose=0)
        except PermissionError:
            logger.error("Permission denied. Scapy requires root/administrator privileges to open raw sockets.")
            raise Exception("Root/Administrator privileges required for network scanning.")
        except Exception as e:
            logger.error(f"ARP scan failed: {e}")
            raise

        devices = []
        for sent, received in answered:
            # Calculate latency if timestamps are available, fallback to 0.0 otherwise
            latency_ms = 0.0
            if hasattr(sent, 'sent_time') and hasattr(received, 'time'):
                latency_ms = float((received.time - sent.sent_time) * 1000)

            devices.append({
                'ip': received.psrc, 
                'mac': received.hwsrc,
                'latency_ms': round(latency_ms, 2)
            })
            
        return devices

    async def scan_subnet(self, subnet: str, timeout: int = 2) -> List[Device]:
        """Asynchronously scans a subnet and resolves device contexts."""
        logger.info(f"Initiating ARP scan for {subnet}...")
        
        # Execute the blocking Scapy function in a separate thread
        raw_devices = await asyncio.to_thread(self._sync_scan, subnet, timeout)
        
        gw_ip = self.get_default_gateway()
        devices = []
        
        # Process each device concurrently for vendor and hostname lookup
        for d in raw_devices:
            ip = d['ip']
            mac = d['mac']
            latency_ms = d['latency_ms']
            
            # Resolve vendor
            vendor = await self.resolver.get_vendor(mac)
            
            # Resolve hostname
            try:
                hostname, _, _ = await asyncio.to_thread(socket.gethostbyaddr, ip)
            except Exception:
                hostname = None

            devices.append(Device(
                ip=ip,
                mac=mac,
                vendor=vendor,
                latency_ms=latency_ms,
                is_gateway=(ip == gw_ip),
                hostname=hostname
            ))
            
        logger.info(f"ARP scan complete. Discovered {len(devices)} active hosts.")
        return devices
