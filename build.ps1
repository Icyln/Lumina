$ErrorActionPreference = "Stop"
npm run check
if ($LASTEXITCODE -ne 0) { throw "Validation failed." }
npm run build
if ($LASTEXITCODE -ne 0) { throw "Production build failed." }
Write-Host "Production build completed." -ForegroundColor Green
