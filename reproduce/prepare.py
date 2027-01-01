"""Restore the original archived round snapshot, without network requests."""
from pathlib import Path
from zipfile import ZipFile

base = Path(__file__).resolve().parent / "jan2"
with ZipFile(base / "vakio_1.zip") as source:
    payload = source.read("Vakio_1.txt")
if not payload.startswith(b"Vakio 1 Draw:100587 "):
    raise ValueError("The archived snapshot is not the expected round 100587.")
target = base / "vakio_1.txt"
if target.exists() and target.read_bytes() != payload:
    raise ValueError("The existing snapshot differs; it was not overwritten.")
target.write_bytes(payload)
print("Round 100587 snapshot ready:", len(payload), "bytes")
