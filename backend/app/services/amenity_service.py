from typing import Any
from sqlalchemy.orm import Session, joinedload
from app.models import Amenity, Resource
from app.services.knowledge_service import strip_accents


CATEGORY_SYNONYMS: dict[str, str] = {
    "court": "court",
    "san": "court",
    "the thao": "court",
    "cau long": "court",
    "tennis": "court",
    "bong ro": "court",
    "bong chuyen": "court",
    "pickleball": "court",
    "bbq": "bbq",
    "nuong": "bbq",
    "bep nuong": "bbq",
    "choi nuong": "bbq",
    "pool": "pool",
    "be boi": "pool",
    "boi": "pool",
    "gym": "gym",
    "may tap": "gym",
    "the duc": "gym",
}


def serialize_amenity(amenity: Amenity, include_resources: bool = True) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": amenity.id,
        "code": amenity.code,
        "name": amenity.name,
        "category": amenity.category,
        "open_time": amenity.open_time,
        "close_time": amenity.close_time,
        "requires_booking": amenity.requires_booking,
        "min_duration_min": amenity.min_duration_min,
        "max_duration_min": amenity.max_duration_min,
        "advance_days_min": amenity.advance_days_min,
        "advance_days_max": amenity.advance_days_max,
        "max_per_day_per_apartment": amenity.max_per_day_per_apartment,
        "slot_mode": amenity.slot_mode,
        "shifts": amenity.shifts or [],
        "allowed_zones": amenity.allowed_zones,
        "fee_note": amenity.fee_note,
        "rules": amenity.rules,
        "simulation_note": "Dữ liệu & quy tắc mô phỏng phục vụ học tập (Ocean Park 1 Demo)",
    }
    if include_resources:
        data["resources"] = [
            {
                "id": r.id,
                "code": r.code,
                "name": r.name,
                "capacity": r.capacity,
                "location_detail": r.location_detail,
                "allowed_zones": r.allowed_zones,
                "status": r.status,
            }
            for r in amenity.resources
        ]
    return data


def search_amenities(
    db: Session,
    query: str | None = None,
    category: str | None = None,
) -> list[dict[str, Any]]:
    amenities = db.query(Amenity).options(joinedload(Amenity.resources)).order_by(Amenity.id).all()

    norm_cat = None
    if category and category.strip():
        c_clean = strip_accents(category.strip().lower())
        norm_cat = CATEGORY_SYNONYMS.get(c_clean, c_clean)

    norm_q = strip_accents(query.strip().lower()) if query and query.strip() else None

    results: list[dict[str, Any]] = []
    for am in amenities:
        if norm_cat and am.category.lower() != norm_cat:
            continue
        if norm_q:
            haystack = strip_accents(
                f"{am.code} {am.name} {am.category} {am.rules} "
                + " ".join(f"{r.code} {r.name} {r.location_detail}" for r in am.resources)
            ).lower()
            # Match either full query substring or any meaningful token
            tokens = [t for t in norm_q.split() if t not in {"san", "khu", "cho", "toi", "tim", "hoi", "dat"}]
            if norm_q not in haystack and not (tokens and all(t in haystack for t in tokens)):
                continue
        results.append(serialize_amenity(am))

    return results

