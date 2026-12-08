"""Staging hors canon des cycles PNJPJ. Aucun reseau, modele ou horloge."""
import argparse
import contextlib
import hashlib
import json
import os
import time
from pathlib import Path


def read(file):
    return json.loads(Path(file).read_text(encoding="utf-8-sig"))


def write(file, value):
    file = Path(file)
    file.parent.mkdir(parents=True, exist_ok=True)
    tmp = file.with_name(file.name + ".tmp-" + str(os.getpid()))
    with tmp.open("w", encoding="utf-8") as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.flush()
        os.fsync(stream.fileno())
    for attempt in range(40):
        try:
            os.replace(tmp, file)
            break
        except PermissionError:
            if attempt == 39:
                raise
            time.sleep(0.025)


@contextlib.contextmanager
def locked(file, timeout=5):
    lock = str(file) + ".lock"
    started = time.monotonic()
    while True:
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            break
        except FileExistsError:
            if time.monotonic() - started >= timeout:
                raise
            time.sleep(0.025)
    try:
        yield
    finally:
        os.close(fd)
        os.unlink(lock)


def create(file, spec):
    """Le roster est explicite ; un siege humain reste une entree humaine."""
    if Path(file).exists():
        raise ValueError("cycle already exists")
    people = spec.get("participants", [])
    ids = [p["id"] for p in people]
    if not ids or len(ids) != len(set(ids)):
        raise ValueError("explicit unique participants required")
    if any(p.get("controller") not in {"human", "pilot"} for p in people):
        raise ValueError("controller must be human or pilot")
    if not spec.get("id") or not spec.get("start_source"):
        raise ValueError("cycle id and canonical starting source required")
    write(file, {**spec, "horizon_days": 3, "phase": "collecting",
                 "paused": True, "lots": {}, "resolution": None, "scenes": []})


def check_collect(file, actor, controller="pilot"):
    state = read(file)
    if state.get("paused") is not False:
        raise ValueError("game paused: collection/model launch forbidden")
    if state["phase"] != "collecting":
        raise ValueError("collection is closed")
    people = {p["id"]: p for p in state["participants"]}
    if actor not in people or people[actor]["controller"] != controller:
        raise ValueError("actor/controller not authorized")
    if actor in state["lots"]:
        raise ValueError("actor already collected; do not wake twice")
    return state


def deposit(file, actor, action, source, controller="pilot", lock_timeout=5):
    with locked(file, timeout=lock_timeout):
        state = check_collect(file, actor, controller)
        if action.get("mode") not in {"agir", "dire"} or not action.get("texte", "").strip() or not source:
            raise ValueError("action and private perception source required")
        state["lots"][actor] = {"action": action, "perception_source": source,
                                 "controller": controller}
        write(file, state)


def seal(file):
    with locked(file):
        state = read(file)
        if state["phase"] != "collecting":
            raise ValueError("invalid phase")
        missing = set(p["id"] for p in state["participants"]) - set(state["lots"])
        if missing:
            raise ValueError("missing participants: " + ", ".join(sorted(missing)))
        state["phase"] = "strategic_resolution"
        state["collection_sha256"] = hashlib.sha256(json.dumps(state["lots"], sort_keys=True).encode()).hexdigest()
        write(file, state)
    return state


def resolution_packet(file):
    state = read(file)
    if state["phase"] != "strategic_resolution":
        raise ValueError("all participants must be collected and sealed first")
    return {"type": "global_strategic_resolution", "cycle_id": state["id"],
            "start_source": state["start_source"], "horizon_days": 3,
            "collection_sha256": state["collection_sha256"], "lots": state["lots"],
            "creations": state.get("creations", {}),
            "audience": "MJ coordination only; never copy other lots into actor perception",
            "instructions": "Resolve simultaneously by causal dependencies, resources and private knowledge. Preserve unresolved actor/human choices. Record actual proofs, conflicts and interruptions; no automatic three-day clock jump. Then select detailed scenes, not administrative monologues."}


def record_resolution(file, receipt):
    with locked(file):
        state = read(file)
        if state["phase"] != "strategic_resolution" or receipt.get("collection_sha256") != state["collection_sha256"]:
            raise ValueError("wrong phase or stale collection")
        proofs = receipt.get("proofs")
        if (not receipt.get("source") or not isinstance(proofs, list) or not proofs
                or not all(isinstance(proof, str) and proof.strip() for proof in proofs)
                or not isinstance(receipt.get("unresolved_choices"), list)):
            raise ValueError("actual MJ resolution source, proofs and unresolved choices required")
        state["resolution"] = receipt
        state["phase"] = "detailed_scenes"
        write(file, state)


def scene(file, packet):
    with locked(file):
        state = read(file)
        if state["phase"] != "detailed_scenes":
            raise ValueError("strategic resolution required before scenes")
        required = ("id", "target_mj", "characters", "location", "moment", "stakes",
                    "tension", "entry_point", "desired_change", "alignment_source", "resolution_source")
        if any(not packet.get(k) for k in required) or packet["resolution_source"] != state["resolution"]["source"]:
            raise ValueError("complete aligned scene tied to current resolution required")
        if any(p["id"] == packet["id"] for p in state["scenes"]):
            raise ValueError("scene already queued")
        state["scenes"].append({**packet, "status": "prepared_not_sent",
            "form": "Concrete dramatic exchange: short lines, actions/reactions, conflict and turning point. Stop at unresolved important actor choices. No long monologue or administrative report."})
        write(file, state)


def resolve(file, coordinator):
    """Un vrai MJ, via sa porte officielle et son verrou de monde existant."""
    state = read(file)
    if state.get("paused") is not False:
        raise ValueError("game paused")
    packet = resolution_packet(file)
    folder = Path(file).parent
    packet_file = folder / "mj-resolution-packet.json"
    receipt_file = folder / "mj-resolution-receipt.json"
    if receipt_file.exists():
        raise ValueError("previous receipt exists: review before any new MJ call")
    write(packet_file, packet)
    from agents.expose import mj
    message = ("Cycle global trois jours, collecte complete. Lis le paquet prive "
               + str(packet_file) + ". Le hash de collecte est " + state["collection_sha256"]
               + ". Resous les decisions collectees depuis la source initiale, sans doubler les "
               "actions anterieures. N'invente aucun choix humain. N'appelle pas vingt-deux MJ "
               "en parallele ; tu es l'unique coordinateur ecrivain. Consigne les effets reels "
               "avec les outils canoniques du MJ et les bonnes audiences. Ecris ensuite "
               + str(receipt_file) + " en JSON : collection_sha256, source (reference verifiable "
               "du resultat), proofs (references precises des effets inscrits), unresolved_choices "
               "(liste, vide si aucun), scene_commands (liste de scenes alignees a jouer ensuite "
               "avec id,target_mj,characters,location,moment,stakes,tension,entry_point,desired_change,"
               "alignment_source,resolution_source). Pas de faux recu, ni de scene declaree jouee "
               "parce qu'elle est commandee. Decris les choix ouverts au lieu de les fermer.")
    if state.get("creations"):
        message += (" Les citoyens ont réalisé eux-mêmes leurs créations dans leurs ateliers. "
                    "Contrôle les fichiers et preuves du paquet ; une intention ou un rapport seul "
                    "ne prouve pas une réalisation. Les erreurs restent des erreurs. Les meilleures "
                    "créations peuvent recevoir des $MIND, mais aucun montant ou versement n'est "
                    "autorisé par cette seule promesse. Tous les citoyens, Nova comprise, ont 100 % "
                    "de liberté de décision. Chaque MJ attitré recevra ensuite les preuves de son "
                    "personnage et la résolution commune ; garde un seul responsable par effet.")
    answer = mj.appeler_mj(coordinator, message, "CYCLE_STRATEGIQUE")
    (folder / "mj-resolution-answer.txt").write_text(answer, encoding="utf-8")
    if not receipt_file.exists():
        raise ValueError("MJ returned without receipt: actual answer preserved, review required")
    receipt = read(receipt_file)
    record_resolution(file, receipt)
    for command in receipt.get("scene_commands", []):  # issues de CE recu : on les y rattache, le MJ abrege la source
        scene(file, dict(command, resolution_source=receipt["source"]))
    return read(file)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["create", "deposit", "seal", "packet", "resolution", "scene", "resolve"])
    parser.add_argument("--cycle", required=True)
    parser.add_argument("--input")
    parser.add_argument("--actor")
    parser.add_argument("--coordinator", default="rhaenyra")
    parser.add_argument("--controller", choices=["human", "pilot"], default="human")
    args = parser.parse_args()
    data = read(args.input) if args.input else None
    if args.command == "create": create(args.cycle, data)
    elif args.command == "deposit": deposit(args.cycle, args.actor, data["action"], data["perception_source"], args.controller)
    elif args.command == "seal": seal(args.cycle)
    elif args.command == "packet": print(json.dumps(resolution_packet(args.cycle), ensure_ascii=False, indent=2))
    elif args.command == "resolution": record_resolution(args.cycle, data)
    elif args.command == "scene": scene(args.cycle, data)
    elif args.command == "resolve": resolve(args.cycle, args.coordinator)

