from datetime import date, timedelta
import json
from pathlib import Path
import sys
import time
from typing import Any

_vendor_dir = str(Path(__file__).resolve().parent.parent / ".vendor")
if _vendor_dir not in sys.path:
    sys.path.insert(0, _vendor_dir)

import yaml
from sqlalchemy import create_engine
from sqlalchemy.orm import joinedload, sessionmaker

from app.agent.graph import confirm_pending_action, process_chat_message
from app.db import Base
from app.models import Booking, Ticket, User
from app.seed.seed import seed_database
from app.services import booking_service, report_service, ticket_service


def run_evaluation() -> dict[str, Any]:
    eval_dir = Path(__file__).resolve().parent
    scenarios_path = eval_dir / "scenarios.yaml"
    data = yaml.safe_load(scenarios_path.read_text(encoding="utf-8"))

    # Create isolated evaluation SQLite DB
    eval_db_path = eval_dir / "eval_temp.db"
    if eval_db_path.exists():
        eval_db_path.unlink()

    eng = create_engine(
        f"sqlite:///{eval_db_path.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 30},
        future=True,
    )
    EvalSession = sessionmaker(bind=eng, autoflush=False, autocommit=False, expire_on_commit=False)
    Base.metadata.create_all(bind=eng)

    # Also patch app.db.SessionLocal so tool calls inside graph use the eval DB
    import app.db as app_db_module
    original_session_local = app_db_module.SessionLocal
    app_db_module.SessionLocal = EvalSession

    try:
        with EvalSession() as db:
            seed_database(db, reset=True)

        # 1. Evaluate 22 Conversation Scenarios
        scenario_results = []
        passed_scenarios = 0
        total_latencies_ms: list[float] = []

        for sc in data["conversation_scenarios"]:
            with EvalSession() as db:
                user = (
                    db.query(User)
                    .options(joinedload(User.apartment))
                    .filter(User.email == sc["user_email"])
                    .first()
                )
                thread_id = None
                sc_ok = True
                notes = []
                turn_count = 0

                for turn in sc["turns"]:
                    turn_count += 1
                    t0 = time.perf_counter()
                    resp = process_chat_message(db=db, user=user, message=turn["message"], thread_id=thread_id)
                    dt_ms = (time.perf_counter() - t0) * 1000.0
                    total_latencies_ms.append(dt_ms)
                    thread_id = resp["thread_id"]

                    exp_pending = turn.get("expect_pending_type")
                    actual_pending = resp["pending_action"]["action_type"] if resp.get("pending_action") else None
                    if exp_pending != actual_pending:
                        sc_ok = False
                        notes.append(f"Expected pending={exp_pending}, got {actual_pending}")

                    if turn.get("auto_confirm") and resp.get("pending_action"):
                        t1 = time.perf_counter()
                        resp = confirm_pending_action(db=db, user=user, thread_id=thread_id, approved=True)
                        total_latencies_ms.append((time.perf_counter() - t1) * 1000.0)

                    for substr in turn.get("expect_reply_contains", []):
                        if substr.lower() not in resp["reply"].lower():
                            sc_ok = False
                            notes.append(f"Missing '{substr}' in reply: {resp['reply'][:120]}")

                if sc_ok:
                    passed_scenarios += 1
                scenario_results.append(
                    {
                        "id": sc["id"],
                        "group": sc["group"],
                        "turns": turn_count,
                        "passed": sc_ok,
                        "notes": "; ".join(notes) if notes else "OK",
                    }
                )

        # 2. Evaluate 30 Ticket Classification Benchmark items
        benchmarks = data["ticket_classification_benchmark"]
        cat_correct = 0
        pri_correct = 0
        both_correct = 0
        for item in benchmarks:
            pred = ticket_service.classify_ticket(item["text"], item["location"])
            c_ok = pred["category"] == item["category"]
            p_ok = pred["priority"] == item["priority"]
            if c_ok:
                cat_correct += 1
            if p_ok:
                pri_correct += 1
            if c_ok and p_ok:
                both_correct += 1

        # 3. Verify Report Grounding Accuracy against direct SQL
        with EvalSession() as db:
            start_d = date.today() - timedelta(days=25)
            end_d = date.today() + timedelta(days=5)
            stats = report_service.get_operational_statistics(db, start_d, end_d)
            manager = db.query(User).filter(User.role == "manager").first()
            draft = report_service.create_report_draft(db, manager, start_d, end_d, ai_markdown=None)
            md = draft["draft_markdown"]
            metrics_to_verify = [
                str(stats["bookings"]["total"]),
                str(stats["bookings"]["confirmed"]),
                str(stats["bookings"]["cancelled"]),
                str(stats["tickets"]["total"]),
                str(stats["tickets"]["resolved"]),
                str(stats["tickets"]["pending"]),
            ]
            matched_metrics = sum(1 for m in metrics_to_verify if m in md)

        summary = {
            "conversation_scenarios": {
                "total": len(scenario_results),
                "passed": passed_scenarios,
                "pass_rate_percent": round(passed_scenarios / len(scenario_results) * 100.0, 1),
                "avg_latency_ms": round(sum(total_latencies_ms) / max(len(total_latencies_ms), 1), 2),
                "details": scenario_results,
            },
            "ticket_classification": {
                "total_samples": len(benchmarks),
                "category_accuracy_percent": round(cat_correct / len(benchmarks) * 100.0, 1),
                "priority_accuracy_percent": round(pri_correct / len(benchmarks) * 100.0, 1),
                "joint_accuracy_percent": round(both_correct / len(benchmarks) * 100.0, 1),
            },
            "report_grounding": {
                "metrics_checked": len(metrics_to_verify),
                "metrics_exact_match": matched_metrics,
                "grounding_accuracy_percent": round(matched_metrics / len(metrics_to_verify) * 100.0, 1),
            },
        }
        return summary
    finally:
        app_db_module.SessionLocal = original_session_local
        eng.dispose()
        if eval_db_path.exists():
            try:
                eval_db_path.unlink()
            except Exception:
                pass


if __name__ == "__main__":
    res = run_evaluation()
    print(json.dumps(res, ensure_ascii=False, indent=2))
