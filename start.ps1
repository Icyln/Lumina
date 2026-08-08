$ErrorActionPreference = "Stop"
if (-not (Test-Path ".env")) {
    throw "The .env file is missing. Run .\setup.ps1 first."
}
if (-not (Test-Path "node_modules")) {
    Write-Host "Packages are not installed. Running npm install..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw "Package installation failed." }
}
Write-Host "Starting Lumina at http://localhost:3000" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop it."
npm run dev
