# API & Tool Contracts: FT-05 — Operational Reporting

## REST Endpoints (Manager-only: `require_role("manager")`)

| Method | Path | Request / Query | Response |
|---|---|---|---|
| `GET` | `/api/reports/stats` | `?from=YYYY-MM-DD&to=YYYY-MM-DD` | `200 StatsJSON` |
| `POST` | `/api/reports/draft` | `CreateReportDraftRequest { start_date, end_date, use_ai }` | `200 ReportDTO (status='draft')` |
| `GET` | `/api/reports` | – | `200 list[ReportDTO]` |
| `PUT` | `/api/reports/{report_id}` | `UpdateReportRequest { final_markdown }` | `200 ReportDTO` / `404` |
| `POST` | `/api/reports/{report_id}/approve` | – | `200 ReportDTO (status='approved')` / `404` |

## Agent Tool
- `get_operational_statistics(start_date: str, end_date: str)` — Chỉ bind cho vai trò `manager`.
