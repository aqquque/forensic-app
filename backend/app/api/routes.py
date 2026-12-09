"""HTTP-роуты FastAPI."""
import json
from pathlib import Path
from types import SimpleNamespace

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..domain.consistency import Event, Reconstruction, check_consistency
from ..domain.alternatives import build_alternatives
from ..domain.forgery import detect_forgery

router = APIRouter(prefix="/api")
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"


def _load_raw(case_id: str) -> dict:
    path = DATA_DIR / f"{case_id}.json"
    if not path.exists():
        raise HTTPException(404, f"Дело {case_id} не найдено")
    return json.loads(path.read_text(encoding="utf-8"))


def _to_case_object(raw: dict) -> SimpleNamespace:
    evidence = [SimpleNamespace(**e) for e in raw["evidence"]]
    return SimpleNamespace(
        id=raw["id"],
        title=raw["title"],
        description=raw["description"],
        subjects=raw["subjects"],
        locations=raw["locations"],
        evidence=evidence,
    )


class EventIn(BaseModel):
    subject: str
    location: str
    time: int
    label: str = ""


class CheckIn(BaseModel):
    events: list[EventIn]
    usedEvidenceIds: list[str] = []
    ignoredEvidenceIds: list[str] = []


@router.get("/cases")
def list_cases():
    cases = []
    for p in sorted(DATA_DIR.glob("case_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        cases.append({
            "id": d["id"],
            "title": d["title"],
            "evidenceCount": len(d["evidence"]),
        })
    return cases


@router.get("/cases/{case_id}")
def get_case(case_id: str):
    return _load_raw(case_id)


@router.post("/cases/{case_id}/check")
def check(case_id: str, body: CheckIn):
    case = _to_case_object(_load_raw(case_id))
    rec = Reconstruction(
        events=[Event(**e.dict()) for e in body.events],
        used_evidence_ids=set(body.usedEvidenceIds),
        ignored_evidence_ids=set(body.ignoredEvidenceIds),
    )
    ok, violations = check_consistency(case, rec)
    return {
        "consistent": ok,
        "violations": violations,
        "eventCount": len(rec.events),
    }


@router.post("/cases/{case_id}/expert")
def expert(case_id: str):
    case = _to_case_object(_load_raw(case_id))
    return build_alternatives(case)


@router.post("/cases/{case_id}/forgery")
def forgery(case_id: str):
    case = _to_case_object(_load_raw(case_id))
    return detect_forgery(case)