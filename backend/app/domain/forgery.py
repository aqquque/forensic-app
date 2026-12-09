"""Поиск противоречивых улик (возможная подтасовка)."""
from .consistency import travel_minutes


def detect_forgery(case) -> list[dict]:
    contradictions: list[dict] = []
    ev = case.evidence

    for i in range(len(ev)):
        for j in range(i + 1, len(ev)):
            e1, e2 = ev[i], ev[j]

            if (e1.subject and e2.subject and e1.subject == e2.subject
                    and e1.location and e2.location and e1.location != e2.location
                    and e1.time is not None and e2.time is not None):
                dt = abs(e1.time - e2.time)
                required = travel_minutes(e1.location, e2.location)
                if dt < required:
                    contradictions.append({
                        "evidenceIds": [e1.id, e2.id],
                        "reason": (
                            f"«{e1.subject}» не может быть в «{e1.location}» "
                            f"(t={e1.time}) и «{e2.location}» (t={e2.time}) — "
                            f"разница {dt} мин, нужно ≥{required} мин."
                        ),
                        "severity": "high" if dt == 0 else "medium",
                    })

            if (e1.type == "ballistic" and e2.type == "testimony"
                    and e1.time is not None and e2.time is not None
                    and "выстрел" in e2.description.lower()
                    and abs(e1.time - e2.time) > 30):
                contradictions.append({
                    "evidenceIds": [e1.id, e2.id],
                    "reason": (
                        f"Баллистика (t={e1.time}) и показание о выстреле "
                        f"(t={e2.time}) расходятся более чем на 30 мин."
                    ),
                    "severity": "medium",
                })

    return contradictions