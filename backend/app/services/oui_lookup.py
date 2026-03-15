import asyncio
import logging
from mac_vendor_lookup import AsyncMacLookup

logger = logging.getLogger(__name__)

class MacVendorResolver:
    def __init__(self):
        self.lookup = AsyncMacLookup()
        self._initialized = False

    async def initialize(self):
        """Initializes the OUI database by downloading the latest mapping."""
        if not self._initialized:
            try:
                # downloads to ~/.cache/mac-vendors.txt
                await self.lookup.update_vendors()
                self._initialized = True
                logger.info("MAC Vendor DB updated successfully.")
            except Exception as e:
                logger.warning(f"Failed to update MAC Vendor DB: {e}. Falling back to cached or no results.")

    async def get_vendor(self, mac: str) -> str:
        """Resolves a MAC address to a vendor name asynchronously."""
        if not self._initialized:
            await self.initialize()
            
        try:
            vendor = await self.lookup.lookup(mac)
            return vendor
        except Exception:
            return "Unknown"
