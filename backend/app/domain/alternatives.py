"""Генерация альтернативных версий, объясняющих улики."""
from itertools import combinations
from .consistency import Event, Reconstruction, check_consistency


def build_alternatives(case, max_versions: int = 5) -> list[dict]:
    key_locations = sorted({e.location for e in case.evidence if e.location})
    suspects = [s for s in case.subjects if s != "victim"]
    versions: list[dict] = []

    for suspect in suspects:
        events = []
        for loc in key_locations:
            loc_ev = [e for e in case.evidence if e.location == loc]
            if not loc_ev:
                continue
            times = [e.time for e in loc_ev if e.time is not None]
            t = int(sum(times) / len(times)) if times else 120
            events.append(Event(subject=suspect, location=loc, time=t))
        used = {e.id for e in case.evidence
                if e.subject == suspect or e.subject is None}
        rec = Reconstruction(events=events, used_evidence_ids=used)
        ok, viol = check_consistency(case, rec)
        versions.append({
            "name": f"Всё сделал {suspect}",
            "events": [e.__dict__ for e in events],
            "usedEvidenceIds": sorted(used),
            "consistent": ok,
            "violations": viol,
            "score": _score(case, used, ok),
        })

    if len(suspects) >= 2 and key_locations:
        for combo in combinations(suspects, 2):
            events, used = [], set()
            for idx, suspect in enumerate(combo):
                loc = key_locations[idx % len(key_locations)]
                loc_ev = [e for e in case.evidence
                          if e.location == loc and
                          (e.subject == suspect or e.subject is None)]
                times = [e.time for e in loc_ev if e.time is not None]
                t = int(sum(times) / len(times)) if times else 120 + idx * 10
                events.append(Event(subject=suspect, location=loc, time=t))
                used.update(e.id for e in loc_ev)
            rec = Reconstruction(events=events, used_evidence_ids=used)
            ok, viol = check_consistency(case, rec)
            versions.append({
                "name": f"Раздельное участие: {', '.join(combo)}",
                "events": [e.__dict__ for e in events],
                "usedEvidenceIds": sorted(used),
                "consistent": ok,
                "violations": viol,
                "score": _score(case, used, ok),
            })

    versions.sort(key=lambda v: (v["consistent"], v["score"]), reverse=True)
    return versions[:max_versions]


def _score(case, used: set[str], consistent: bool) -> float:
    coverage = len(used) / max(len(case.evidence), 1)
    penalty = 0.0 if consistent else 0.5
    return round(coverage - penalty, 2)