param(
    [Parameter(Position = 0)]
    [ValidateSet("help", "check", "spec-validate", "spec-render", "test", "eval", "build", "up", "down", "logs", "seed")]
    [string]$Task = "help"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

function Invoke-Step {
    param([string]$Title, [scriptblock]$Action)
    Write-Host "`n==> $Title" -ForegroundColor Cyan
    & $Action
    if ($LASTEXITCODE -ne 0) {
        throw "Step failed: $Title (exit code $LASTEXITCODE)"
    }
}

Push-Location $RepoRoot
try {
    switch ($Task) {
        "help" {
            Write-Host "Ocean Park 1 AI Agent - Windows DevOps Task Runner" -ForegroundColor Green
            Write-Host "  .\scripts\dev.ps1 check          # Chay toan bo CI local (spec + pytest + eval + frontend build)"
            Write-Host "  .\scripts\dev.ps1 spec-validate  # Kiem tra Spec (FT -> UC -> US -> AC -> TC)"
            Write-Host "  .\scripts\dev.ps1 spec-render    # Dong bo tai lieu Spec & CSV"
            Write-Host "  .\scripts\dev.ps1 test           # Chay backend pytest"
            Write-Host "  .\scripts\dev.ps1 eval           # Chay AI Agent & RAG Quality Gate"
            Write-Host "  .\scripts\dev.ps1 build          # Typecheck + Build frontend"
            Write-Host "  .\scripts\dev.ps1 up             # Chay full stack local voi Docker Compose"
            Write-Host "  .\scripts\dev.ps1 down           # Dung Docker Compose"
            Write-Host "  .\scripts\dev.ps1 logs           # Xem log container"
            Write-Host "  .\scripts\dev.ps1 seed           # Khoi tao lai du lieu mau SQLite"
        }
        "spec-validate" {
            Invoke-Step "Spec Validation" { python scripts/spec_cli.py validate }
        }
        "spec-render" {
            Invoke-Step "Spec Render" { python scripts/spec_cli.py render }
        }
        "test" {
            Invoke-Step "Backend Pytest" {
                Push-Location backend
                try { python -m pytest -v } finally { Pop-Location }
            }
        }
        "eval" {
            Invoke-Step "AI Agent & RAG Evaluation Quality Gate" {
                Push-Location backend
                try { python -m eval.run_eval --check } finally { Pop-Location }
            }
        }
        "build" {
            Invoke-Step "Frontend TypeCheck & Production Build" {
                Push-Location frontend
                try {
                    npm run typecheck
                    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
                    npm run build
                } finally { Pop-Location }
            }
        }
        "check" {
            & $PSCommandPath spec-validate
            & $PSCommandPath test
            & $PSCommandPath eval
            & $PSCommandPath build
            Write-Host "`n[OK] Tat ca kiem tra CI local deu PASS!" -ForegroundColor Green
        }
        "up" {
            Invoke-Step "Start Docker Compose Stack" { docker compose up --build -d }
            Write-Host "Frontend: http://localhost:5173 | Backend API Docs: http://localhost:8000/docs" -ForegroundColor Green
        }
        "down" {
            Invoke-Step "Stop Docker Compose Stack" { docker compose down }
        }
        "logs" {
            docker compose logs -f
        }
        "seed" {
            Invoke-Step "Reset & Seed SQLite Database" {
                Push-Location backend
                try { python -m app.seed.seed --reset } finally { Pop-Location }
            }
        }
    }
}
finally {
    Pop-Location
}
