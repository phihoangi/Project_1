"""Ocean Park 1 Resident AI Service Backend."""
from pathlib import Path
import sys

_vendor_dir = str(Path(__file__).resolve().parent.parent / ".vendor")
if _vendor_dir not in sys.path:
    sys.path.insert(0, _vendor_dir)
