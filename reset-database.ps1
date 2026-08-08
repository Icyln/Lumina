$ErrorActionPreference = "Stop"
Write-Warning "This deletes all Lumina users, reading history, notes, plans, and settings in the configured database."
$answer = Read-Host "Type RESET to continue"
if ($answer -ne "RESET") {
    Write-Host "Reset cancelled."
    exit 0
}
npm run db:push -- --force-reset
if ($LASTEXITCODE -ne 0) { throw "Database reset failed." }
npm run db:seed
if ($LASTEXITCODE -ne 0) { throw "Database seed failed." }
Write-Host "Lumina database reset complete." -ForegroundColor Green
