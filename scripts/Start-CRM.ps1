param([switch]$Install)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root 'leads_crm_backend'
$frontend = Join-Path $root 'leads_crm_frontend'

function Fail($message) {
    Write-Host "ERROR: $message" -ForegroundColor Red
    exit 1
}

function Ensure-Node {
    if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
        if (Get-Command winget -ErrorAction SilentlyContinue) {
            Write-Host "Node.js missing. Attempting installation using winget..." -ForegroundColor Yellow
            winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { Fail 'Automatic Node.js installation failed. Install Node.js LTS manually and run this launcher again.' }
            $env:PATH = [Environment]::GetEnvironmentVariable('PATH','Machine') + ';' + [Environment]::GetEnvironmentVariable('PATH','User')
        } else {
            Fail 'Node.js missing and winget unavailable. Install Node.js 22.12+ (LTS) from https://nodejs.org and run again.'
        }
    }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Node.js installed but not in PATH. Reopen the launcher after install.' }
    $versionText = (& node -v).TrimStart('v')
    $version = [version]$versionText
    $supported = ($version.Major -eq 20 -and $version -ge [version]'20.19.0') -or ($version.Major -ge 22 -and $version -ge [version]'22.12.0')
    if (-not $supported) { Fail "Found Node.js v$versionText. Vite 8 requires Node.js >=20.19 or >=22.12; install a supported LTS version." }
    Write-Host "Node.js $versionText detected." -ForegroundColor Green
}

function New-Secret {
    $bytes = New-Object byte[] 64
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return ([BitConverter]::ToString($bytes)).Replace('-','').ToLowerInvariant()
}

function Ensure-Environment {
    $backendEnv = Join-Path $backend '.env'
    if (-not (Test-Path $backendEnv)) {
        $access = New-Secret
        $refresh = New-Secret
        @(
          'NODE_ENV=development', 'PORT=5000',
          'MONGO_URI=mongodb://127.0.0.1:27017/leads_crm',
          "JWT_ACCESS_SECRET=$access", "JWT_REFRESH_SECRET=$refresh",
          'CLIENT_URL=http://localhost:5173', 'EMAIL_USER=', 'EMAIL_APP_PASSWORD='
        ) | Set-Content -Path $backendEnv -Encoding Ascii
        Write-Host 'Created backend .env with new unique JWT secrets.' -ForegroundColor Green
    } else {
        Write-Host 'Existing backend .env preserved.'
    }
    $frontendEnv = Join-Path $frontend '.env'
    if (-not (Test-Path $frontendEnv)) {
        'VITE_API_URL=http://localhost:5000/api' | Set-Content -Path $frontendEnv -Encoding Ascii
        Write-Host 'Created frontend .env.' -ForegroundColor Green
    } else {
        Write-Host 'Existing frontend .env preserved.'
    }
}

function Install-Packages($directory) {
    Write-Host "Installing npm dependencies in $directory ..." -ForegroundColor Cyan
    Push-Location $directory
    try {
        & npm.cmd install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { Fail "npm install failed in $directory. Verify your internet connection." }
    } finally { Pop-Location }
}

Ensure-Node
Ensure-Environment
if ($Install -or -not (Test-Path (Join-Path $backend 'node_modules'))) { Install-Packages $backend }
if ($Install -or -not (Test-Path (Join-Path $frontend 'node_modules'))) { Install-Packages $frontend }

# MongoDB is a separate database service, not an npm dependency.
$envFile = Get-Content (Join-Path $backend '.env')
$isLocalMongo = $envFile | Where-Object { $_ -match '^MONGO_URI=mongodb://(127\.0\.0\.1|localhost)(:27017)?/' }
if ($isLocalMongo) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $attempt = $client.BeginConnect('127.0.0.1', 27017, $null, $null)
        if (-not $attempt.AsyncWaitHandle.WaitOne(1000, $false)) {
            Write-Host 'WARNING: Local MongoDB is not listening on 127.0.0.1:27017. Start MongoDB or set MONGO_URI to an Atlas URI.' -ForegroundColor Yellow
        } else {
            try { $client.EndConnect($attempt) } catch { Write-Host 'WARNING: MongoDB TCP connection failed.' -ForegroundColor Yellow }
        }
    } catch {
        Write-Host 'WARNING: MongoDB is not running. Backend will not start until the database is available.' -ForegroundColor Yellow
    } finally { $client.Dispose() }
}

Write-Host 'Starting CRM backend and frontend in separate consoles...' -ForegroundColor Green
Start-Process -FilePath 'cmd.exe' -WorkingDirectory $backend -ArgumentList '/k', 'title Leads CRM Backend && npm run dev'
Start-Process -FilePath 'cmd.exe' -WorkingDirectory $frontend -ArgumentList '/k', 'title Leads CRM Frontend && npm run dev -- --host localhost'
Start-Sleep -Seconds 3
Start-Process 'http://localhost:5173'
Write-Host 'CRM URL: http://localhost:5173' -ForegroundColor Green
Write-Host 'Stop services by closing their two console windows or pressing Ctrl+C in each.'
