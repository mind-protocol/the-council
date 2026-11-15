"""Worker de reprise, lancé par le mécanisme de détachement existant du Conseil."""
import json
import os
from pathlib import Path
import runpy
import sys

charge = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
os.environ.update(charge["environment"])
log = open(charge["log"], "a", encoding="utf-8", buffering=1)
sys.stdout = sys.stderr = log
os.chdir(charge["cwd"])
sys.argv = [charge["script"], "--reprendre", charge["cycle"]]
print("Reprise de la boucle Codex", flush=True)
runpy.run_path(charge["script"], run_name="__main__")
