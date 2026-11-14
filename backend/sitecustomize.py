"""Auto-loaded by Python when running inside backend/ to prioritize pure-Python .vendor packages."""
from pathlib import Path
import sys

_vendor_dir = str(Path(__file__).resolve().parent / ".vendor")
if _vendor_dir not in sys.path:
    sys.path.insert(0, _vendor_dir)

