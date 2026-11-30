.PHONY: help check spec-validate spec-render test eval build up down logs seed

help:
	@echo "Ocean Park 1 AI Agent — DevOps Commands"
	@echo "  make check          - Chay toan bo kiem tra CI tai local (spec + pytest + eval + frontend build)"
	@echo "  make spec-validate  - Kiem tra tinh hop le Spec (FT -> UC -> US -> AC -> TC)"
	@echo "  make spec-render    - Dong bo SPEC.md, TRACEABILITY_MATRIX.md, TEST_CASES.md, test_cases.csv"
	@echo "  make test           - Chay backend pytest"
	@echo "  make eval           - Chay AI Agent & RAG Quality Gate (22 kich ban + 30 mau + SQL grounding)"
	@echo "  make build          - Kiem tra TypeScript & build frontend"
	@echo "  make up             - Khoi chay full stack local bang Docker Compose"
	@echo "  make down           - Dung Docker Compose"
	@echo "  make logs           - Xem log Docker Compose"
	@echo "  make seed           - Khoi tao lai du lieu mau SQLite"

spec-validate:
	python scripts/spec_cli.py validate

spec-render:
	python scripts/spec_cli.py render

test:
	cd backend && python -m pytest -v

eval:
	cd backend && python -m eval.run_eval --check

build:
	cd frontend && npm run typecheck && npm run build

check: spec-validate test eval build
	@echo "All local CI checks PASSED!"

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f

seed:
	cd backend && python -m app.seed.seed --reset
