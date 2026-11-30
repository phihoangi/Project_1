#!/usr/bin/env python3
"""
Spec-Driven Development CLI for Project_1 (Ocean Park 1 AI Agent).

Hierarchy & ID Standard:
  FT-XX               Feature (Chức năng)
  └── UC-XX           Use Case
      └── US-XX.YY    User Story
          └── AC-XX.YY.ZZ      Acceptance Criteria
              └── TC-XX.YY.ZZ.NN   Test Case

Usage examples:
  python scripts/spec_cli.py list features
  python scripts/spec_cli.py list ucs --ft FT-02
  python scripts/spec_cli.py list us --uc UC-03
  python scripts/spec_cli.py list ac --us US-03.01
  python scripts/spec_cli.py list tc --ft FT-02 --type negative
  python scripts/spec_cli.py show AC-03.01.01
  python scripts/spec_cli.py tree FT-02
  python scripts/spec_cli.py search "race condition"
  python scripts/spec_cli.py trace
  python scripts/spec_cli.py validate
  python scripts/spec_cli.py render
  python scripts/spec_cli.py export --format csv --out specs/test_cases.csv
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

REPO_ROOT = Path(__file__).resolve().parent.parent
SPECS_DIR = REPO_ROOT / "specs"
TESTS_DIR = REPO_ROOT / "backend" / "tests"
EVAL_SCENARIOS_FILE = REPO_ROOT / "backend" / "eval" / "scenarios.yaml"

RE_FT = re.compile(r"^FT-\d{2}$")
RE_UC = re.compile(r"^UC-\d{2}$")
RE_US = re.compile(r"^US-(\d{2})\.(\d{2})$")
RE_AC = re.compile(r"^AC-(\d{2})\.(\d{2})\.(\d{2})$")
RE_TC = re.compile(r"^TC-(\d{2})\.(\d{2})\.(\d{2})\.(\d{2})$")

VALID_TC_TYPES = {"positive", "negative", "boundary", "security", "concurrency", "e2e"}
VALID_PRIORITIES = {"P0", "P1", "P2"}
VALID_LAYERS = {"unit", "api", "eval", "manual"}
VALID_STATUSES = {"implemented", "planned", "manual", "deprecated"}


@dataclass
class SpecRepo:
    features: list[dict[str, Any]] = field(default_factory=list)
    ucs: list[dict[str, Any]] = field(default_factory=list)
    uss: list[dict[str, Any]] = field(default_factory=list)
    acs: list[dict[str, Any]] = field(default_factory=list)
    tcs: list[dict[str, Any]] = field(default_factory=list)
    by_id: dict[str, tuple[str, dict[str, Any]]] = field(default_factory=dict)
    raw_files: list[tuple[Path, dict[str, Any]]] = field(default_factory=list)


def load_specs(specs_dir: Path = SPECS_DIR) -> SpecRepo:
    repo = SpecRepo()
    if not specs_dir.exists():
        return repo

    spec_files = sorted(specs_dir.glob("FT-*/spec.yaml"))
    for path in spec_files:
        with path.open("r", encoding="utf-8") as f:
            data = yaml.safe_load(f) or {}
        repo.raw_files.append((path, data))

        ft = data.get("feature", {})
        ft_id = ft.get("id", "")
        ft_entry = {
            **ft,
            "_file": str(path.relative_to(REPO_ROOT)).replace("\\", "/"),
            "_folder": path.parent.name,
            "use_cases": [],
        }
        repo.features.append(ft_entry)
        if ft_id:
            repo.by_id[ft_id] = ("FT", ft_entry)

        for uc in data.get("use_cases", []) or []:
            uc_id = uc.get("id", "")
            uc_entry = {
                **uc,
                "feature_id": ft_id,
                "feature_name": ft.get("name", ""),
                "_file": ft_entry["_file"],
                "user_stories": [],
            }
            ft_entry["use_cases"].append(uc_entry)
            repo.ucs.append(uc_entry)
            if uc_id:
                repo.by_id[uc_id] = ("UC", uc_entry)

            for us in uc.get("user_stories", []) or []:
                us_id = us.get("id", "")
                us_entry = {
                    **us,
                    "feature_id": ft_id,
                    "feature_name": ft.get("name", ""),
                    "uc_id": uc_id,
                    "uc_name": uc.get("name", ""),
                    "_file": ft_entry["_file"],
                    "acceptance_criteria": [],
                }
                uc_entry["user_stories"].append(us_entry)
                repo.uss.append(us_entry)
                if us_id:
                    repo.by_id[us_id] = ("US", us_entry)

                for ac in us.get("acceptance_criteria", []) or []:
                    ac_id = ac.get("id", "")
                    ac_entry = {
                        **ac,
                        "feature_id": ft_id,
                        "feature_name": ft.get("name", ""),
                        "uc_id": uc_id,
                        "uc_name": uc.get("name", ""),
                        "us_id": us_id,
                        "us_title": us.get("title", ""),
                        "_file": ft_entry["_file"],
                        "test_cases": [],
                    }
                    us_entry["acceptance_criteria"].append(ac_entry)
                    repo.acs.append(ac_entry)
                    if ac_id:
                        repo.by_id[ac_id] = ("AC", ac_entry)

                    for tc in ac.get("test_cases", []) or []:
                        tc_id = tc.get("id", "")
                        tc_entry = {
                            **tc,
                            "feature_id": ft_id,
                            "feature_name": ft.get("name", ""),
                            "uc_id": uc_id,
                            "uc_name": uc.get("name", ""),
                            "us_id": us_id,
                            "us_title": us.get("title", ""),
                            "ac_id": ac_id,
                            "ac_title": ac.get("title", ""),
                            "_file": ft_entry["_file"],
                        }
                        ac_entry["test_cases"].append(tc_entry)
                        repo.tcs.append(tc_entry)
                        if tc_id:
                            repo.by_id[tc_id] = ("TC", tc_entry)

    return repo


def _collect_existing_test_refs() -> tuple[set[str], set[str]]:
    """Scan pytest functions and eval scenarios for cross-checking TC automation links."""
    pytest_funcs: set[str] = set()
    if TESTS_DIR.exists():
        for py_file in TESTS_DIR.rglob("test_*.py"):
            content = py_file.read_text(encoding="utf-8")
            rel = str(py_file.relative_to(REPO_ROOT)).replace("\\", "/")
            for m in re.finditer(r"^def\s+(test_[a-zA-Z0-9_]+)\s*\(", content, re.MULTILINE):
                pytest_funcs.add(f"{rel}::{m.group(1)}")
                pytest_funcs.add(m.group(1))

    eval_ids: set[str] = set()
    if EVAL_SCENARIOS_FILE.exists():
        with EVAL_SCENARIOS_FILE.open("r", encoding="utf-8") as f:
            data = yaml.safe_load(f) or {}
        for sc in data.get("conversation_scenarios", []) or []:
            if sc.get("id"):
                eval_ids.add(str(sc["id"]))
        if data.get("ticket_classification_benchmark"):
            eval_ids.add("ticket_classification_benchmark")

    return pytest_funcs, eval_ids


def validate_specs(repo: SpecRepo) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    seen_ids: dict[str, str] = {}

    if not repo.features:
        errors.append("Không tìm thấy file spec nào trong specs/FT-*/spec.yaml.")
        return errors, warnings

    pytest_funcs, eval_ids = _collect_existing_test_refs()

    # Check GitHub Spec Kit Constitution
    constitution_path = REPO_ROOT / ".specify" / "memory" / "constitution.md"
    if not constitution_path.exists():
        errors.append("Thiếu tệp Hiến chương Spec Kit '.specify/memory/constitution.md'.")
    else:
        const_text = constitution_path.read_text(encoding="utf-8")
        if "[PROJECT_NAME]" in const_text or "[PRINCIPLE_1_NAME]" in const_text:
            errors.append("Tệp '.specify/memory/constitution.md' vẫn còn placeholder mẫu chưa điền.")

    required_speckit_files = [
        "plan.md",
        "tasks.md",
        "data-model.md",
        "quickstart.md",
        "contracts/api.md",
        "checklists/requirements.md",
    ]

    def register_id(item_id: str, context: str) -> None:
        if not item_id:
            errors.append(f"[{context}] Thiếu trường 'id'.")
            return
        if item_id in seen_ids:
            errors.append(f"[{context}] Trùng ID '{item_id}' (đã tồn tại ở {seen_ids[item_id]}).")
        else:
            seen_ids[item_id] = context

    for ft in repo.features:
        ft_id = ft.get("id", "")
        ctx_ft = ft["_file"]
        register_id(ft_id, ctx_ft)
        if not RE_FT.match(ft_id):
            errors.append(f"[{ctx_ft}] Feature ID '{ft_id}' sai định dạng (chuẩn: FT-XX, ví dụ FT-01).")
        if not ft["_folder"].startswith(ft_id):
            errors.append(f"[{ctx_ft}] Tên thư mục '{ft['_folder']}' phải bắt đầu bằng '{ft_id}'.")
        if not ft.get("name"):
            errors.append(f"[{ft_id}] Thiếu 'name'.")
        if not ft["use_cases"]:
            errors.append(f"[{ft_id}] Chức năng phải có ít nhất 1 Use Case (UC).")

        ft_dir = SPECS_DIR / ft["_folder"]
        for rel_art in required_speckit_files:
            if not (ft_dir / rel_art).exists():
                errors.append(f"[{ft_id}] Thiếu tệp chuẩn Spec Kit: specs/{ft['_folder']}/{rel_art}")

        for uc in ft["use_cases"]:
            uc_id = uc.get("id", "")
            register_id(uc_id, f"{ft_id}")
            if not RE_UC.match(uc_id):
                errors.append(f"[{ft_id}] UC ID '{uc_id}' sai định dạng (chuẩn: UC-XX, ví dụ UC-01).")
            if not uc.get("name"):
                errors.append(f"[{uc_id}] Thiếu 'name'.")
            if not uc.get("actors"):
                warnings.append(f"[{uc_id}] Nên khai báo danh sách 'actors'.")
            if not uc["user_stories"]:
                errors.append(f"[{uc_id}] Use Case phải có ít nhất 1 User Story (US).")

            uc_num = uc_id.split("-")[1] if RE_UC.match(uc_id) else ""

            for us in uc["user_stories"]:
                us_id = us.get("id", "")
                register_id(us_id, uc_id)
                m_us = RE_US.match(us_id)
                if not m_us:
                    errors.append(f"[{uc_id}] US ID '{us_id}' sai định dạng (chuẩn: US-{uc_num}.YY).")
                elif m_us.group(1) != uc_num:
                    errors.append(f"[{uc_id}] US ID '{us_id}' không khớp mã cha '{uc_id}' (phải là US-{uc_num}.YY).")
                if not us.get("title"):
                    errors.append(f"[{us_id}] Thiếu 'title'.")
                if not us.get("story"):
                    warnings.append(f"[{us_id}] Nên có mô tả User Story dạng 'Là ..., tôi muốn ..., để ...'.")
                if not us["acceptance_criteria"]:
                    errors.append(f"[{us_id}] User Story phải có ít nhất 1 Acceptance Criteria (AC).")

                us_num = m_us.group(2) if m_us else ""

                for ac in us["acceptance_criteria"]:
                    ac_id = ac.get("id", "")
                    register_id(ac_id, us_id)
                    m_ac = RE_AC.match(ac_id)
                    if not m_ac:
                        errors.append(f"[{us_id}] AC ID '{ac_id}' sai định dạng (chuẩn: AC-{uc_num}.{us_num}.ZZ).")
                    elif m_ac.group(1) != uc_num or m_ac.group(2) != us_num:
                        errors.append(
                            f"[{us_id}] AC ID '{ac_id}' không khớp mã cha '{us_id}' (phải là AC-{uc_num}.{us_num}.ZZ)."
                        )
                    for field_name in ("title", "given", "when", "then"):
                        if not ac.get(field_name):
                            errors.append(f"[{ac_id}] Thiếu trường bắt buộc '{field_name}'.")
                    if not ac["test_cases"]:
                        errors.append(f"[{ac_id}] Acceptance Criteria chưa có Test Case (TC) nào.")

                    ac_num = m_ac.group(3) if m_ac else ""

                    for tc in ac["test_cases"]:
                        tc_id = tc.get("id", "")
                        register_id(tc_id, ac_id)
                        m_tc = RE_TC.match(tc_id)
                        if not m_tc:
                            errors.append(
                                f"[{ac_id}] TC ID '{tc_id}' sai định dạng (chuẩn: TC-{uc_num}.{us_num}.{ac_num}.NN)."
                            )
                        elif (
                            m_tc.group(1) != uc_num
                            or m_tc.group(2) != us_num
                            or m_tc.group(3) != ac_num
                        ):
                            errors.append(
                                f"[{ac_id}] TC ID '{tc_id}' không khớp mã cha '{ac_id}' "
                                f"(phải là TC-{uc_num}.{us_num}.{ac_num}.NN)."
                            )

                        tc_type = tc.get("type", "")
                        if tc_type not in VALID_TC_TYPES:
                            errors.append(f"[{tc_id}] 'type'='{tc_type}' không hợp lệ (hợp lệ: {sorted(VALID_TC_TYPES)}).")
                        tc_pri = tc.get("priority", "")
                        if tc_pri not in VALID_PRIORITIES:
                            errors.append(f"[{tc_id}] 'priority'='{tc_pri}' không hợp lệ (hợp lệ: {sorted(VALID_PRIORITIES)}).")
                        for req_f in ("title", "steps", "expected"):
                            if not tc.get(req_f):
                                errors.append(f"[{tc_id}] Thiếu trường bắt buộc '{req_f}'.")

                        auto = tc.get("automation") or {}
                        layer = auto.get("layer", "manual")
                        status = tc.get("status", "planned")
                        if layer not in VALID_LAYERS:
                            errors.append(f"[{tc_id}] 'automation.layer'='{layer}' không hợp lệ.")
                        if status not in VALID_STATUSES:
                            errors.append(f"[{tc_id}] 'status'='{status}' không hợp lệ.")

                        ref = auto.get("ref")
                        if status == "implemented" and layer in {"unit", "api", "eval"}:
                            if not ref:
                                warnings.append(f"[{tc_id}] Status là 'implemented' nhưng thiếu 'automation.ref'.")
                            elif layer in {"unit", "api"} and ref not in pytest_funcs:
                                warnings.append(f"[{tc_id}] Không tìm thấy pytest ref '{ref}' trong backend/tests/.")
                            elif layer == "eval":
                                ref_tokens = [r.strip() for r in str(ref).split(",")]
                                for tok in ref_tokens:
                                    if tok not in eval_ids:
                                        warnings.append(
                                            f"[{tc_id}] Không tìm thấy eval scenario '{tok}' trong backend/eval/scenarios.yaml."
                                        )

    return errors, warnings


def _print_table(headers: list[str], rows: list[list[str]]) -> None:
    if not rows:
        print("(Không có dữ liệu phù hợp)")
        return
    widths = [len(h) for h in headers]
    for row in rows:
        for i, cell in enumerate(row):
            widths[i] = max(widths[i], len(cell))

    def fmt_row(cols: list[str]) -> str:
        return " | ".join(c.ljust(widths[i]) for i, c in enumerate(cols))

    print(fmt_row(headers))
    print("-+-".join("-" * w for w in widths))
    for row in rows:
        print(fmt_row(row))


def _md_escape(val: Any) -> str:
    text = str(val or "").replace("\n", "<br>").replace("|", "\\|")
    return text.strip()


def _md_table(headers: list[str], rows: list[list[str]]) -> str:
    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
    ]
    for r in rows:
        lines.append("| " + " | ".join(_md_escape(c) for c in r) + " |")
    return "\n".join(lines)


def _filter_items(items: list[dict[str, Any]], args: argparse.Namespace) -> list[dict[str, Any]]:
    res = items
    if getattr(args, "ft", None):
        ft_q = args.ft.upper()
        res = [x for x in res if x.get("feature_id", x.get("id", "")).upper() == ft_q]
    if getattr(args, "uc", None):
        uc_q = args.uc.upper()
        res = [x for x in res if x.get("uc_id", x.get("id", "")).upper() == uc_q]
    if getattr(args, "us", None):
        us_q = args.us.upper()
        res = [x for x in res if x.get("us_id", x.get("id", "")).upper() == us_q]
    if getattr(args, "ac", None):
        ac_q = args.ac.upper()
        res = [x for x in res if x.get("ac_id", x.get("id", "")).upper() == ac_q]
    if getattr(args, "type", None):
        res = [x for x in res if str(x.get("type", "")).lower() == args.type.lower()]
    if getattr(args, "priority", None):
        res = [x for x in res if str(x.get("priority", "")).upper() == args.priority.upper()]
    if getattr(args, "layer", None):
        res = [x for x in res if str((x.get("automation") or {}).get("layer", "")).lower() == args.layer.lower()]
    if getattr(args, "status", None):
        res = [x for x in res if str(x.get("status", "")).lower() == args.status.lower()]
    if getattr(args, "actor", None):
        aq = args.actor.lower()
        res = [x for x in res if any(aq in str(a).lower() for a in (x.get("actors") or []))]
    return res


def cmd_list(repo: SpecRepo, args: argparse.Namespace) -> int:
    entity = args.entity.lower()
    if entity in ("ft", "feature", "features"):
        rows = []
        for ft in repo.features:
            ucs = ft["use_cases"]
            uss = [u for uc in ucs for u in uc["user_stories"]]
            acs = [a for us in uss for a in us["acceptance_criteria"]]
            tcs = [t for ac in acs for t in ac["test_cases"]]
            rows.append([
                ft["id"],
                ft.get("name", ""),
                ft.get("status", "active"),
                str(len(ucs)),
                str(len(uss)),
                str(len(acs)),
                str(len(tcs)),
            ])
        _print_table(["FT ID", "Tên chức năng", "Trạng thái", "UC", "US", "AC", "TC"], rows)
        return 0

    if entity in ("uc", "ucs"):
        items = _filter_items(repo.ucs, args)
        rows = [
            [
                x["id"],
                x["feature_id"],
                x.get("name", ""),
                ", ".join(x.get("actors", [])),
                str(len(x["user_stories"])),
                str(sum(len(us["acceptance_criteria"]) for us in x["user_stories"])),
                str(sum(len(ac["test_cases"]) for us in x["user_stories"] for ac in us["acceptance_criteria"])),
            ]
            for x in items
        ]
        _print_table(["UC ID", "FT ID", "Tên Use Case", "Tác nhân", "US", "AC", "TC"], rows)
        return 0

    if entity in ("us", "uss", "stories"):
        items = _filter_items(repo.uss, args)
        rows = [
            [
                x["id"],
                x["uc_id"],
                x["feature_id"],
                x.get("title", ""),
                str(len(x["acceptance_criteria"])),
                str(sum(len(ac["test_cases"]) for ac in x["acceptance_criteria"])),
            ]
            for x in items
        ]
        _print_table(["US ID", "UC ID", "FT ID", "Tiêu đề User Story", "AC", "TC"], rows)
        return 0

    if entity in ("ac", "acs"):
        items = _filter_items(repo.acs, args)
        rows = [
            [
                x["id"],
                x["us_id"],
                x["uc_id"],
                x["feature_id"],
                x.get("title", ""),
                ", ".join(x.get("rules", [])),
                str(len(x["test_cases"])),
            ]
            for x in items
        ]
        _print_table(["AC ID", "US ID", "UC ID", "FT ID", "Tiêu đề AC", "Quy tắc", "TC"], rows)
        return 0

    if entity in ("tc", "tcs", "tests"):
        items = _filter_items(repo.tcs, args)
        rows = [
            [
                x["id"],
                x["ac_id"],
                x["uc_id"],
                x["feature_id"],
                x.get("type", ""),
                x.get("priority", ""),
                (x.get("automation") or {}).get("layer", "manual"),
                x.get("status", ""),
                x.get("title", ""),
            ]
            for x in items
        ]
        _print_table(["TC ID", "AC ID", "UC ID", "FT ID", "Loại", "ƯT", "Tầng", "Trạng thái", "Tên Test Case"], rows)
        print(f"\nTổng cộng: {len(items)} Test Case(s).")
        return 0

    print(f"Loại đối tượng không hỗ trợ: {entity}. Chọn: features | ucs | us | ac | tc")
    return 1


def cmd_show(repo: SpecRepo, args: argparse.Namespace) -> int:
    target = args.id.strip().upper()
    if target not in repo.by_id:
        print(f"Không tìm thấy ID '{target}'.")
        return 1

    kind, item = repo.by_id[target]
    print(f"=== [{kind}] {target} ===")
    if kind == "FT":
        print(f"Tên chức năng : {item.get('name')}")
        print(f"Mô tả         : {item.get('description')}")
        print(f"FR / NFR      : {', '.join(item.get('fr_refs', []))} | {', '.join(item.get('nfr_refs', []))}")
        print(f"Agent Tools   : {', '.join(item.get('tools', [])) or 'Không'}")
        print(f"Tệp nguồn     : {item.get('_file')}")
        print(f"\nUse Cases ({len(item['use_cases'])}):")
        for uc in item["use_cases"]:
            print(f"  - {uc['id']}: {uc.get('name')}")
    elif kind == "UC":
        print(f"Thuộc         : {item['feature_id']} ({item['feature_name']})")
        print(f"Tên Use Case  : {item.get('name')}")
        print(f"Tác nhân      : {', '.join(item.get('actors', []))}")
        print(f"Mục tiêu      : {item.get('goal', '')}")
        print(f"\nUser Stories ({len(item['user_stories'])}):")
        for us in item["user_stories"]:
            print(f"  - {us['id']}: {us.get('title')}")
    elif kind == "US":
        print(f"Chuỗi cha     : {item['feature_id']} -> {item['uc_id']}")
        print(f"Tiêu đề       : {item.get('title')}")
        print(f"User Story    : {item.get('story')}")
        print(f"\nAcceptance Criteria ({len(item['acceptance_criteria'])}):")
        for ac in item["acceptance_criteria"]:
            print(f"  - {ac['id']}: {ac.get('title')} ({len(ac['test_cases'])} TCs)")
    elif kind == "AC":
        print(f"Chuỗi cha     : {item['feature_id']} -> {item['uc_id']} -> {item['us_id']}")
        print(f"Tiêu đề       : {item.get('title')}")
        print(f"Quy tắc       : {', '.join(item.get('rules', [])) or '-'}")
        print(f"Given         : {item.get('given')}")
        print(f"When          : {item.get('when')}")
        print(f"Then          : {item.get('then')}")
        print(f"\nTest Cases tương ứng ({len(item['test_cases'])}):")
        for tc in item["test_cases"]:
            auto = tc.get("automation") or {}
            print(f"  - {tc['id']} [{tc.get('type')}/{tc.get('priority')}/{auto.get('layer')}]: {tc.get('title')}")
    elif kind == "TC":
        auto = item.get("automation") or {}
        print(f"Chuỗi cha     : {item['feature_id']} -> {item['uc_id']} -> {item['us_id']} -> {item['ac_id']}")
        print(f"Tiêu đề       : {item.get('title')}")
        print(f"Loại / ƯT     : {item.get('type')} / {item.get('priority')}")
        print(f"Trạng thái    : {item.get('status')} (layer={auto.get('layer')}, ref={auto.get('ref') or '-'})")
        if item.get("preconditions"):
            print(f"Điều kiện đầu : {item.get('preconditions')}")
        print("Các bước:")
        steps = item.get("steps", [])
        if isinstance(steps, list):
            for idx, st in enumerate(steps, 1):
                print(f"  {idx}. {st}")
        else:
            print(f"  {steps}")
        print(f"Kết quả mong đợi: {item.get('expected')}")
    return 0


def cmd_tree(repo: SpecRepo, args: argparse.Namespace) -> int:
    root_id = args.id.strip().upper() if args.id else None
    features = repo.features
    if root_id:
        if root_id not in repo.by_id:
            print(f"Không tìm thấy ID '{root_id}'.")
            return 1
        kind, item = repo.by_id[root_id]
        if kind == "FT":
            features = [item]
        elif kind == "UC":
            _print_uc_tree(item, "")
            return 0
        elif kind == "US":
            _print_us_tree(item, "")
            return 0
        elif kind == "AC":
            _print_ac_tree(item, "")
            return 0
        else:
            print(f"{item['id']}: {item.get('title')}")
            return 0

    for ft in features:
        print(f"{ft['id']} — {ft.get('name')}")
        ucs = ft["use_cases"]
        for i, uc in enumerate(ucs):
            is_last_uc = i == len(ucs) - 1
            prefix_uc = "└── " if is_last_uc else "├── "
            child_prefix = "    " if is_last_uc else "│   "
            print(f"{prefix_uc}{uc['id']}: {uc.get('name')}")
            _print_uc_children(uc, child_prefix)
    return 0


def _print_uc_tree(uc: dict[str, Any], indent: str) -> None:
    print(f"{indent}{uc['id']}: {uc.get('name')} ({uc['feature_id']})")
    _print_uc_children(uc, indent)


def _print_uc_children(uc: dict[str, Any], indent: str) -> None:
    uss = uc["user_stories"]
    for j, us in enumerate(uss):
        is_last = j == len(uss) - 1
        branch = "└── " if is_last else "├── "
        next_indent = indent + ("    " if is_last else "│   ")
        print(f"{indent}{branch}{us['id']}: {us.get('title')}")
        _print_us_children(us, next_indent)


def _print_us_tree(us: dict[str, Any], indent: str) -> None:
    print(f"{indent}{us['id']}: {us.get('title')} ({us['feature_id']} -> {us['uc_id']})")
    _print_us_children(us, indent)


def _print_us_children(us: dict[str, Any], indent: str) -> None:
    acs = us["acceptance_criteria"]
    for k, ac in enumerate(acs):
        is_last = k == len(acs) - 1
        branch = "└── " if is_last else "├── "
        next_indent = indent + ("    " if is_last else "│   ")
        print(f"{indent}{branch}{ac['id']}: {ac.get('title')}")
        _print_ac_children(ac, next_indent)


def _print_ac_tree(ac: dict[str, Any], indent: str) -> None:
    print(f"{indent}{ac['id']}: {ac.get('title')} ({ac['feature_id']} -> {ac['uc_id']} -> {ac['us_id']})")
    _print_ac_children(ac, indent)


def _print_ac_children(ac: dict[str, Any], indent: str) -> None:
    tcs = ac["test_cases"]
    for m, tc in enumerate(tcs):
        is_last = m == len(tcs) - 1
        branch = "└── " if is_last else "├── "
        auto = tc.get("automation") or {}
        print(f"{indent}{branch}{tc['id']} [{tc.get('type')}/{auto.get('layer')}]: {tc.get('title')}")


def cmd_search(repo: SpecRepo, args: argparse.Namespace) -> int:
    q = args.keyword.strip().lower()
    hits: list[list[str]] = []
    for item_id, (kind, obj) in repo.by_id.items():
        blob = json.dumps(
            {k: v for k, v in obj.items() if k not in ("use_cases", "user_stories", "acceptance_criteria", "test_cases")},
            ensure_ascii=False,
        ).lower()
        if q in blob:
            label = obj.get("name") or obj.get("title") or ""
            parent = (
                obj.get("ac_id")
                or obj.get("us_id")
                or obj.get("uc_id")
                or obj.get("feature_id")
                or "-"
            )
            if parent == item_id:
                parent = "-"
            hits.append([kind, item_id, parent, label])
    _print_table(["Loại", "ID", "Cha trực tiếp", "Tiêu đề / Tên"], hits)
    print(f"\nTìm thấy {len(hits)} mục khớp từ khóa '{args.keyword}'.")
    return 0


def cmd_trace(repo: SpecRepo, args: argparse.Namespace) -> int:
    tcs = _filter_items(repo.tcs, args)
    acs = _filter_items(repo.acs, args)
    covered_acs = sum(1 for a in acs if a["test_cases"])
    impl_tcs = sum(1 for t in tcs if t.get("status") == "implemented")
    print(
        f"Tổng quan truy vết: {len(repo.features)} FT | {len(repo.ucs)} UC | "
        f"{len(repo.uss)} US | {len(acs)} AC (độ phủ TC: {covered_acs}/{len(acs)}) | "
        f"{len(tcs)} TC (đã tự động hóa/triển khai: {impl_tcs}/{len(tcs)})\n"
    )
    rows = [
        [
            t["feature_id"],
            t["uc_id"],
            t["us_id"],
            t["ac_id"],
            t["id"],
            t.get("type", ""),
            (t.get("automation") or {}).get("ref") or "-",
            t.get("status", ""),
        ]
        for t in tcs
    ]
    _print_table(["FT", "UC", "US", "AC", "TC", "Loại", "Automation Ref", "Trạng thái"], rows)
    return 0


def cmd_validate(repo: SpecRepo, _args: argparse.Namespace) -> int:
    errors, warnings = validate_specs(repo)
    if warnings:
        print(f"CẢNH BÁO ({len(warnings)}):")
        for w in warnings:
            print(f"  [WARN] {w}")
    if errors:
        print(f"LỖI ({len(errors)}):")
        for e in errors:
            print(f"  [ERROR] {e}")
        return 1
    print(
        f"HỢP LỆ 100%: {len(repo.features)} FT, {len(repo.ucs)} UC, "
        f"{len(repo.uss)} US, {len(repo.acs)} AC, {len(repo.tcs)} TC "
        f"(0 lỗi, {len(warnings)} cảnh báo)."
    )
    return 0


def _render_feature_md(ft: dict[str, Any]) -> str:
    ucs = ft["use_cases"]
    uss = [u for uc in ucs for u in uc["user_stories"]]
    acs = [a for us in uss for a in us["acceptance_criteria"]]
    tcs = [t for ac in acs for t in ac["test_cases"]]

    lines: list[str] = [
        f"# {ft['id']}: {ft.get('name', '')}",
        "",
        f"> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*",
        "",
        "## 1. Thông tin Chức năng",
        "",
        f"- **Mã chức năng (ID):** `{ft['id']}`",
        f"- **Trạng thái:** `{ft.get('status', 'active')}`",
        f"- **Mô tả:** {ft.get('description', '')}",
        f"- **Yêu cầu liên quan:** FR: `{', '.join(ft.get('fr_refs', [])) or '-'}` | NFR: `{', '.join(ft.get('nfr_refs', [])) or '-'}`",
        f"- **Agent Tools:** `{', '.join(ft.get('tools', [])) or 'Không có'}`",
        f"- **API / Services liên quan:** `{', '.join(ft.get('code_refs', [])) or '-'}`",
        f"- **Thống kê:** **{len(ucs)}** UC · **{len(uss)}** US · **{len(acs)}** AC · **{len(tcs)}** TC",
        "",
        "## 2. Tổng quan Use Cases",
        "",
        _md_table(
            ["UC ID", "Tên Use Case", "Tác nhân", "Số US", "Số AC", "Số TC"],
            [
                [
                    f"`{uc['id']}`",
                    uc.get("name", ""),
                    ", ".join(uc.get("actors", [])),
                    str(len(uc["user_stories"])),
                    str(sum(len(us["acceptance_criteria"]) for us in uc["user_stories"])),
                    str(sum(len(ac["test_cases"]) for us in uc["user_stories"] for ac in us["acceptance_criteria"])),
                ]
                for uc in ucs
            ],
        ),
        "",
        "---",
        "",
        "## 3. Đặc tả chi tiết (UC → US → AC → TC)",
        "",
    ]

    for uc in ucs:
        lines.append(f"### {uc['id']}: {uc.get('name', '')}")
        lines.append("")
        lines.append(f"- **Tác nhân:** {', '.join(uc.get('actors', []))}")
        if uc.get("goal"):
            lines.append(f"- **Mục tiêu:** {uc['goal']}")
        lines.append("")

        for us in uc["user_stories"]:
            lines.append(f"#### {us['id']}: {us.get('title', '')}")
            lines.append("")
            if us.get("story"):
                lines.append(f"> {us['story']}")
                lines.append("")

            for ac in us["acceptance_criteria"]:
                rules_str = f" *(Quy tắc: {', '.join(ac.get('rules', []))})*" if ac.get("rules") else ""
                lines.append(f"##### `{ac['id']}` — {ac.get('title', '')}{rules_str}")
                lines.append("")
                lines.append(f"- **Given:** {ac.get('given', '')}")
                lines.append(f"- **When:** {ac.get('when', '')}")
                lines.append(f"- **Then:** {ac.get('then', '')}")
                lines.append("")

                tc_rows = []
                for tc in ac["test_cases"]:
                    auto = tc.get("automation") or {}
                    steps = tc.get("steps", [])
                    steps_str = "; ".join(steps) if isinstance(steps, list) else str(steps)
                    tc_rows.append([
                        f"`{tc['id']}`",
                        tc.get("title", ""),
                        f"`{tc.get('type', '')}`",
                        f"`{tc.get('priority', '')}`",
                        steps_str,
                        tc.get("expected", ""),
                        f"`{auto.get('layer', 'manual')}`" + (f" (`{auto['ref']}`)" if auto.get("ref") else ""),
                        f"`{tc.get('status', '')}`",
                    ])
                lines.append(
                    _md_table(
                        ["TC ID", "Tên Test Case", "Loại", "ƯT", "Các bước / Đầu vào", "Kết quả mong đợi", "Kiểm thử", "Trạng thái"],
                        tc_rows,
                    )
                )
                lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def _render_traceability_matrix_md(repo: SpecRepo) -> str:
    total_ac = len(repo.acs)
    covered_ac = sum(1 for a in repo.acs if a["test_cases"])
    total_tc = len(repo.tcs)
    impl_tc = sum(1 for t in repo.tcs if t.get("status") == "implemented")
    cov_pct = (covered_ac / total_ac * 100.0) if total_ac else 0.0
    impl_pct = (impl_tc / total_tc * 100.0) if total_tc else 0.0

    lines: list[str] = [
        "# Ma trận Truy vết Yêu cầu & Kiểm thử (Traceability Matrix)",
        "",
        "> *Tự động sinh từ `specs/FT-*/spec.yaml` bằng lệnh `python scripts/spec_cli.py render`. Không chỉnh sửa tay.*",
        "",
        "## 1. Tổng hợp Độ phủ Spec",
        "",
        f"- **Tổng số Chức năng (`FT`):** {len(repo.features)}",
        f"- **Tổng số Use Case (`UC`):** {len(repo.ucs)}",
        f"- **Tổng số User Story (`US`):** {len(repo.uss)}",
        f"- **Tổng số Acceptance Criteria (`AC`):** {total_ac} (độ phủ TC: **{covered_ac}/{total_ac} = {cov_pct:.1f}%**)",
        f"- **Tổng số Test Case (`TC`):** {total_tc} (đã gắn kiểm thử tự động: **{impl_tc}/{total_tc} = {impl_pct:.1f}%**)",
        "",
        "## 2. Danh mục Chức năng (`FT`)",
        "",
        _md_table(
            ["FT ID", "Tên chức năng", "Danh sách UC", "US", "AC", "TC", "Tài liệu chi tiết"],
            [
                [
                    f"`{ft['id']}`",
                    ft.get("name", ""),
                    ", ".join(f"`{uc['id']}`" for uc in ft["use_cases"]),
                    str(sum(len(uc["user_stories"]) for uc in ft["use_cases"])),
                    str(sum(len(us["acceptance_criteria"]) for uc in ft["use_cases"] for us in uc["user_stories"])),
                    str(
                        sum(
                            len(ac["test_cases"])
                            for uc in ft["use_cases"]
                            for us in uc["user_stories"]
                            for ac in us["acceptance_criteria"]
                        )
                    ),
                    f"[SPEC](./{ft['_folder']}/SPEC.md) · [plan](./{ft['_folder']}/plan.md) · [tasks](./{ft['_folder']}/tasks.md) · [data](./{ft['_folder']}/data-model.md) · [api](./{ft['_folder']}/contracts/api.md) · [check](./{ft['_folder']}/checklists/requirements.md)",
                ]
                for ft in repo.features
            ],
        ),
        "",
        "## 3. Bảng Truy vết Đầy đủ (`FT → UC → US → AC → TC`)",
        "",
        _md_table(
            ["FT", "UC", "US", "AC", "TC", "Loại", "ƯT", "Tên Test Case", "Tầng / Ref", "Trạng thái"],
            [
                [
                    f"`{t['feature_id']}`",
                    f"`{t['uc_id']}`",
                    f"`{t['us_id']}`",
                    f"`{t['ac_id']}`",
                    f"`{t['id']}`",
                    f"`{t.get('type', '')}`",
                    f"`{t.get('priority', '')}`",
                    t.get("title", ""),
                    f"`{(t.get('automation') or {}).get('layer', 'manual')}`"
                    + (f" ({(t.get('automation') or {}).get('ref')})" if (t.get("automation") or {}).get("ref") else ""),
                    f"`{t.get('status', '')}`",
                ]
                for t in repo.tcs
            ],
        ),
        "",
    ]
    return "\n".join(lines)


def _render_test_cases_md(repo: SpecRepo) -> str:
    lines: list[str] = [
        "# Danh sách Test Cases Tổng hợp (TC Catalog)",
        "",
        "> *Tự động sinh từ `specs/FT-*/spec.yaml` bằng `python scripts/spec_cli.py render`. Có thể xuất file Excel/CSV tại [`test_cases.csv`](./test_cases.csv).*",
        "",
        f"**Tổng cộng:** `{len(repo.tcs)}` Test Cases trải đều trên `{len(repo.acs)}` Acceptance Criteria thuộc `{len(repo.features)}` Chức năng.",
        "",
    ]
    for ft in repo.features:
        ft_tcs = [t for t in repo.tcs if t["feature_id"] == ft["id"]]
        lines.append(f"## {ft['id']} — {ft.get('name', '')} ({len(ft_tcs)} TCs)")
        lines.append("")
        rows = []
        for t in ft_tcs:
            auto = t.get("automation") or {}
            steps = t.get("steps", [])
            steps_str = "; ".join(steps) if isinstance(steps, list) else str(steps)
            rows.append([
                f"`{t['id']}`",
                f"`{t['uc_id']}` / `{t['ac_id']}`",
                t.get("title", ""),
                f"`{t.get('type', '')}` / `{t.get('priority', '')}`",
                steps_str,
                t.get("expected", ""),
                f"`{auto.get('layer', 'manual')}`" + (f": `{auto['ref']}`" if auto.get("ref") else ""),
                f"`{t.get('status', '')}`",
            ])
        lines.append(
            _md_table(
                ["TC ID", "UC / AC", "Tên Test Case", "Loại / ƯT", "Các bước", "Kết quả mong đợi", "Tự động hóa", "Trạng thái"],
                rows,
            )
        )
        lines.append("")
    return "\n".join(lines)


def _export_tcs_csv_text(tcs: list[dict[str, Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow([
        "FT_ID",
        "Feature_Name",
        "UC_ID",
        "UC_Name",
        "US_ID",
        "US_Title",
        "AC_ID",
        "AC_Title",
        "TC_ID",
        "TC_Title",
        "Type",
        "Priority",
        "Preconditions",
        "Steps",
        "Expected_Result",
        "Automation_Layer",
        "Automation_Ref",
        "Status",
    ])
    for t in tcs:
        auto = t.get("automation") or {}
        steps = t.get("steps", [])
        steps_str = " | ".join(steps) if isinstance(steps, list) else str(steps)
        writer.writerow([
            t["feature_id"],
            t["feature_name"],
            t["uc_id"],
            t["uc_name"],
            t["us_id"],
            t["us_title"],
            t["ac_id"],
            t["ac_title"],
            t["id"],
            t.get("title", ""),
            t.get("type", ""),
            t.get("priority", ""),
            t.get("preconditions", ""),
            steps_str,
            t.get("expected", ""),
            auto.get("layer", "manual"),
            auto.get("ref", ""),
            t.get("status", ""),
        ])
    return buf.getvalue()


def _build_index_json(repo: SpecRepo) -> dict[str, Any]:
    return {
        "summary": {
            "features": len(repo.features),
            "use_cases": len(repo.ucs),
            "user_stories": len(repo.uss),
            "acceptance_criteria": len(repo.acs),
            "test_cases": len(repo.tcs),
            "ac_with_tc": sum(1 for a in repo.acs if a["test_cases"]),
            "tc_implemented": sum(1 for t in repo.tcs if t.get("status") == "implemented"),
        },
        "features": [
            {
                "id": ft["id"],
                "name": ft.get("name", ""),
                "status": ft.get("status", "active"),
                "file": ft["_file"],
                "use_cases": [uc["id"] for uc in ft["use_cases"]],
            }
            for ft in repo.features
        ],
        "use_cases": [
            {
                "id": uc["id"],
                "feature_id": uc["feature_id"],
                "name": uc.get("name", ""),
                "actors": uc.get("actors", []),
                "user_stories": [us["id"] for us in uc["user_stories"]],
            }
            for uc in repo.ucs
        ],
        "user_stories": [
            {
                "id": us["id"],
                "uc_id": us["uc_id"],
                "feature_id": us["feature_id"],
                "title": us.get("title", ""),
                "story": us.get("story", ""),
                "acceptance_criteria": [ac["id"] for ac in us["acceptance_criteria"]],
            }
            for us in repo.uss
        ],
        "acceptance_criteria": [
            {
                "id": ac["id"],
                "us_id": ac["us_id"],
                "uc_id": ac["uc_id"],
                "feature_id": ac["feature_id"],
                "title": ac.get("title", ""),
                "rules": ac.get("rules", []),
                "given": ac.get("given", ""),
                "when": ac.get("when", ""),
                "then": ac.get("then", ""),
                "test_cases": [tc["id"] for tc in ac["test_cases"]],
            }
            for ac in repo.acs
        ],
        "test_cases": [
            {
                "id": tc["id"],
                "ac_id": tc["ac_id"],
                "us_id": tc["us_id"],
                "uc_id": tc["uc_id"],
                "feature_id": tc["feature_id"],
                "title": tc.get("title", ""),
                "type": tc.get("type", ""),
                "priority": tc.get("priority", ""),
                "status": tc.get("status", ""),
                "automation": tc.get("automation", {}),
            }
            for tc in repo.tcs
        ],
    }


def cmd_render(repo: SpecRepo, _args: argparse.Namespace) -> int:
    errors, warnings = validate_specs(repo)
    if errors:
        print("Không thể render vì spec có lỗi. Vui lòng sửa trước:")
        for e in errors:
            print(f"  [ERROR] {e}")
        return 1

    # 1. Render per-feature SPEC.md
    for ft in repo.features:
        out_path = SPECS_DIR / ft["_folder"] / "SPEC.md"
        out_path.write_text(_render_feature_md(ft), encoding="utf-8", newline="\n")

    # 2. Render master TRACEABILITY_MATRIX.md
    (SPECS_DIR / "TRACEABILITY_MATRIX.md").write_text(
        _render_traceability_matrix_md(repo), encoding="utf-8", newline="\n"
    )

    # 3. Render consolidated TEST_CASES.md
    (SPECS_DIR / "TEST_CASES.md").write_text(
        _render_test_cases_md(repo), encoding="utf-8", newline="\n"
    )

    # 4. Render JSON index
    (SPECS_DIR / "index.json").write_text(
        json.dumps(_build_index_json(repo), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )

    # 5. Render Excel-friendly UTF-8 BOM CSV
    (SPECS_DIR / "test_cases.csv").write_text(
        _export_tcs_csv_text(repo.tcs), encoding="utf-8-sig", newline="\n"
    )

    print(
        f"Đã render thành công:\n"
        f"  - {len(repo.features)} file specs/FT-*/SPEC.md\n"
        f"  - specs/TRACEABILITY_MATRIX.md\n"
        f"  - specs/TEST_CASES.md\n"
        f"  - specs/index.json\n"
        f"  - specs/test_cases.csv ({len(repo.tcs)} TCs)"
    )
    if warnings:
        print(f"Lưu ý: có {len(warnings)} cảnh báo (chạy `python scripts/spec_cli.py validate` để xem).")
    return 0


def cmd_export(repo: SpecRepo, args: argparse.Namespace) -> int:
    tcs = _filter_items(repo.tcs, args)
    fmt = args.format.lower()
    if fmt == "csv":
        content = _export_tcs_csv_text(tcs)
        encoding = "utf-8-sig"
    elif fmt == "json":
        content = json.dumps(tcs, ensure_ascii=False, indent=2) + "\n"
        encoding = "utf-8"
    elif fmt == "md":
        rows = [
            [
                f"`{t['id']}`",
                f"`{t['feature_id']}`",
                f"`{t['uc_id']}`",
                f"`{t['ac_id']}`",
                t.get("title", ""),
                f"`{t.get('type', '')}`",
                f"`{t.get('priority', '')}`",
                t.get("expected", ""),
                f"`{t.get('status', '')}`",
            ]
            for t in tcs
        ]
        content = _md_table(
            ["TC ID", "FT", "UC", "AC", "Tên Test Case", "Loại", "ƯT", "Kết quả mong đợi", "Trạng thái"],
            rows,
        ) + "\n"
        encoding = "utf-8"
    else:
        print(f"Định dạng không hỗ trợ: {fmt}")
        return 1

    if args.out:
        out_path = Path(args.out)
        if not out_path.is_absolute():
            out_path = REPO_ROOT / out_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(content, encoding=encoding)
        print(f"Đã xuất {len(tcs)} Test Cases ra {out_path}")
    else:
        print(content)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="spec_cli.py",
        description="CLI quản lý, kiểm tra và truy xuất Spec theo chuẩn FT -> UC -> US -> AC -> TC",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_list = sub.add_parser("list", help="Liệt kê danh sách features | ucs | us | ac | tc")
    p_list.add_argument("entity", choices=["features", "ucs", "us", "ac", "tc"])
    p_list.add_argument("--ft", help="Lọc theo mã chức năng (vd: FT-02)")
    p_list.add_argument("--uc", help="Lọc theo mã Use Case (vd: UC-03)")
    p_list.add_argument("--us", help="Lọc theo mã User Story (vd: US-03.01)")
    p_list.add_argument("--ac", help="Lọc theo mã Acceptance Criteria (vd: AC-03.01.01)")
    p_list.add_argument("--actor", help="Lọc UC theo tác nhân (vd: Resident, BQL)")
    p_list.add_argument("--type", help="Lọc TC theo loại (positive|negative|boundary|security|concurrency|e2e)")
    p_list.add_argument("--priority", help="Lọc TC theo mức ưu tiên (P0|P1|P2)")
    p_list.add_argument("--layer", help="Lọc TC theo tầng kiểm thử (unit|api|eval|manual)")
    p_list.add_argument("--status", help="Lọc TC theo trạng thái (implemented|planned|manual)")

    p_show = sub.add_parser("show", help="Xem chi tiết 1 mục bất kỳ theo ID (FT/UC/US/AC/TC)")
    p_show.add_argument("id", help="ID cần tra cứu (vd: FT-02, UC-03, US-03.01, AC-03.01.01, TC-03.01.01.01)")

    p_tree = sub.add_parser("tree", help="Hiển thị cây phân cấp FT -> UC -> US -> AC -> TC")
    p_tree.add_argument("id", nargs="?", help="Tùy chọn: ID gốc để thu gọn cây (vd: FT-02 hoặc UC-03)")

    p_search = sub.add_parser("search", help="Tìm kiếm từ khóa trên toàn bộ Spec")
    p_search.add_argument("keyword", help="Từ khóa cần tìm")

    p_trace = sub.add_parser("trace", help="Hiển thị bảng truy vết FT -> UC -> US -> AC -> TC")
    p_trace.add_argument("--ft", help="Lọc theo FT ID")
    p_trace.add_argument("--uc", help="Lọc theo UC ID")
    p_trace.add_argument("--us", help="Lọc theo US ID")
    p_trace.add_argument("--ac", help="Lọc theo AC ID")

    sub.add_parser("validate", help="Kiểm tra tính hợp lệ của toàn bộ Spec, ID và độ phủ AC -> TC")
    sub.add_parser("render", help="Sinh tự động SPEC.md, TRACEABILITY_MATRIX.md, TEST_CASES.md, index.json, test_cases.csv")

    p_export = sub.add_parser("export", help="Xuất danh sách Test Cases ra CSV / JSON / Markdown")
    p_export.add_argument("--format", choices=["csv", "json", "md"], default="csv")
    p_export.add_argument("--ft", help="Lọc theo FT ID")
    p_export.add_argument("--uc", help="Lọc theo UC ID")
    p_export.add_argument("--us", help="Lọc theo US ID")
    p_export.add_argument("--ac", help="Lọc theo AC ID")
    p_export.add_argument("--type", help="Lọc theo loại TC")
    p_export.add_argument("--priority", help="Lọc theo mức ưu tiên")
    p_export.add_argument("--status", help="Lọc theo trạng thái")
    p_export.add_argument("--out", help="Đường dẫn file xuất (nếu bỏ trống sẽ in ra stdout)")

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    repo = load_specs()

    dispatch = {
        "list": cmd_list,
        "show": cmd_show,
        "tree": cmd_tree,
        "search": cmd_search,
        "trace": cmd_trace,
        "validate": cmd_validate,
        "render": cmd_render,
        "export": cmd_export,
    }
    return dispatch[args.command](repo, args)


if __name__ == "__main__":
    raise SystemExit(main())
