"""Z3-проверка логической непротиворечивости реконструкции."""
from dataclasses import dataclass, field
from z3 import Bool, Solver, And, BoolVal, sat


@dataclass
class Event:
    subject: str
    location: str
    time: int
    label: str = ""


@dataclass
class Reconstruction:
    events: list[Event]
    used_evidence_ids: set[str] = field(default_factory=set)
    ignored_evidence_ids: set[str] = field(default_factory=set)


# Минимальное время перемещения между локациями (в минутах)
# Ключи — пары названий, как в JSON дела. Порядок не важен: функция
# проверяет оба направления.
TRAVEL_TIME = {
    ("Квартира №12, Садовая 8", "Лестничная клетка, подъезд 2"): 2,
    ("Лестничная клетка, подъезд 2", "Двор дома Садовая 8"): 2,
    ("Квартира №12, Садовая 8", "Двор дома Садовая 8"): 4,
    ("Двор дома Садовая 8", "Кофейня «Тёплый угол» на углу"): 5,
    ("Лестничная клетка, подъезд 2", "Кофейня «Тёплый угол» на углу"): 6,
    ("Квартира №12, Садовая 8", "Кофейня «Тёплый угол» на углу"): 8,
}


def travel_minutes(a: str, b: str) -> int:
    if a == b:
        return 0
    return TRAVEL_TIME.get((a, b), TRAVEL_TIME.get((b, a), 12))


def check_consistency(case, reconstruction: Reconstruction):
    solver = Solver()
    event_vars = [Bool(f"ev_{i}") for i in range(len(reconstruction.events))]
    for v in event_vars:
        solver.add(v)

    violations: list[str] = []

    subjects = {e.subject for e in reconstruction.events}
    for subj in subjects:
        subj_events = [(i, e) for i, e in enumerate(reconstruction.events)
                       if e.subject == subj]
        for i in range(len(subj_events)):
            for j in range(i + 1, len(subj_events)):
                _, e1 = subj_events[i]
                _, e2 = subj_events[j]
                if e1.location == e2.location:
                    continue
                dt = abs(e1.time - e2.time)
                required = travel_minutes(e1.location, e2.location)
                if dt < required:
                    solver.add(And(event_vars[i], event_vars[j], BoolVal(False)))
                    violations.append(
                        f"«{subj}» не может быть в «{e1.location}» и «{e2.location}» "
                        f"с разницей {dt} мин (нужно минимум {required} мин)."
                    )

    for ev_id in reconstruction.used_evidence_ids:
        evidence = next((e for e in case.evidence if e.id == ev_id), None)
        if evidence is None:
            violations.append(f"Улика {ev_id} отсутствует в деле.")
            solver.add(BoolVal(False))
            continue
        explained = False
        for event in reconstruction.events:
            if evidence.subject and evidence.subject != event.subject:
                continue
            if evidence.location and evidence.location != event.location:
                continue
            if evidence.time is not None and abs(evidence.time - event.time) > 5:
                continue
            explained = True
            break
        if not explained:
            violations.append(
                f"Улика {ev_id} («{evidence.description}») не объяснена ни одним событием."
            )
            solver.add(BoolVal(False))

    return solver.check() == sat, violations