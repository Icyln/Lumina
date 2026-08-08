$ErrorActionPreference = "Stop"

function Write-Step([string]$Message) {
    Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Find-PostgresTool([string]$ToolName) {
    $command = Get-Command $ToolName -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }

    $root = Join-Path $env:ProgramFiles "PostgreSQL"
    if (Test-Path $root) {
        $candidate = Get-ChildItem -Path $root -Filter "$ToolName.exe" -Recurse -ErrorAction SilentlyContinue |
            Where-Object { $_.FullName -match "\\bin\\" } |
            Sort-Object FullName -Descending |
            Select-Object -First 1
        if ($candidate) { return $candidate.FullName }
    }
    return $null
}

function Read-Default([string]$Prompt, [string]$Default) {
    $value = Read-Host "$Prompt [$Default]"
    if ([string]::IsNullOrWhiteSpace($value)) { return $Default }
    return $value.Trim()
}

Write-Host "Lumina local setup — PostgreSQL without Docker" -ForegroundColor Green

Write-Step "Checking Node.js and npm"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is not installed or is not available in PATH. Install Node.js 22.12 or newer, then reopen PowerShell."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is not available. Reinstall Node.js, then reopen PowerShell."
}
$nodeVersion = (& node -p "process.versions.node").Trim()
$nodeSupported = (& node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22 || (a===22 && b>=12) ? 0 : 1)")
if ($LASTEXITCODE -ne 0) { throw "Lumina requires Node.js 22.12 or newer. Installed version: $nodeVersion" }
Write-Host "Node.js $nodeVersion"

Write-Step "Collecting PostgreSQL connection details"
$dbHost = Read-Default "PostgreSQL host" "localhost"
$dbPort = Read-Default "PostgreSQL port" "5432"
$dbName = Read-Default "Database name" "lumina"
$dbUser = Read-Default "Database user" "postgres"
if ($dbName -notmatch '^[A-Za-z0-9_]+$') {
    throw "Database name may contain only letters, numbers, and underscores."
}

$securePassword = Read-Host "PostgreSQL password" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $dbPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}
if ([string]::IsNullOrWhiteSpace($dbPassword)) { throw "A PostgreSQL password is required." }

$psql = Find-PostgresTool "psql"
$createdb = Find-PostgresTool "createdb"
$env:PGPASSWORD = $dbPassword
try {
    if ($psql) {
        Write-Step "Checking the PostgreSQL server"
        & $psql -h $dbHost -p $dbPort -U $dbUser -d postgres -v ON_ERROR_STOP=1 -c "SELECT version();" | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Could not connect to PostgreSQL. Check the service, username, password, host, and port." }

        $exists = (& $psql -h $dbHost -p $dbPort -U $dbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$dbName';").Trim()
        if ($exists -ne "1") {
            Write-Step "Creating database '$dbName'"
            if ($createdb) {
                & $createdb -h $dbHost -p $dbPort -U $dbUser $dbName
            }
            else {
                & $psql -h $dbHost -p $dbPort -U $dbUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE `"$dbName`";"
            }
            if ($LASTEXITCODE -ne 0) { throw "The database could not be created. Create '$dbName' in pgAdmin, then run this script again." }
        }
        else {
            Write-Host "Database '$dbName' already exists."
        }
    }
    else {
        Write-Warning "psql was not found. The script will continue, but the database '$dbName' must already exist."
    }
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Step "Creating the local environment file"
$encodedUser = [Uri]::EscapeDataString($dbUser)
$encodedPassword = [Uri]::EscapeDataString($dbPassword)
$connection = "postgresql://${encodedUser}:${encodedPassword}@${dbHost}:${dbPort}/${dbName}?schema=public"
$sessionSecret = (& node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))").Trim()
$cronSecret = (& node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))").Trim()
@"
DATABASE_URL="$connection"
SESSION_SECRET="$sessionSecret"
CRON_SECRET="$cronSecret"
NEXT_PUBLIC_APP_NAME="Lumina"
BIBLE_API_URL="https://bible-api.com"
API_BIBLE_KEY=""
API_BIBLE_URL="https://rest.api.bible/v1"
"@ | Set-Content -Path ".env" -Encoding UTF8
Write-Host ".env created with unique local secrets."

Write-Step "Installing project packages"
npm install
if ($LASTEXITCODE -ne 0) { throw "Package installation failed. Check your internet connection and npm access, then run npm install again." }

Write-Step "Generating the database client"
npm run db:generate
if ($LASTEXITCODE -ne 0) { throw "Prisma client generation failed." }

Write-Step "Creating database tables"
npm run db:deploy
if ($LASTEXITCODE -ne 0) { throw "Database migration failed. Check DATABASE_URL and PostgreSQL permissions." }

Write-Step "Adding plans, figures, sample Scripture, and the demo account"
npm run db:seed
if ($LASTEXITCODE -ne 0) { throw "Database seed failed." }

Write-Step "Checking supplied figure and brand assets"
npm run verify:assets
if ($LASTEXITCODE -ne 0) { throw "Asset verification failed." }

Write-Host "`nLumina setup is complete." -ForegroundColor Green
Write-Host "Start it with: .\start.ps1"
Write-Host "Demo account: demo@lumina.app / Welcome123!"
Write-Host "Optional: add API_BIBLE_KEY or BIBLE_API_KEY to .env for licensed Bible versions and chapter audio."
