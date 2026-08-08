@echo off
setlocal
cd /d "%~dp0"
title MOJIKORO Local Server

where node >nul 2>nul
if errorlevel 1 (
  echo [MOJIKORO] Node.js 20 or newer is required.
  echo Download it from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [MOJIKORO] Installing required packages...
  call npm install
  if errorlevel 1 (
    echo [MOJIKORO] Package installation failed.
    pause
    exit /b 1
  )
)

if not exist "public\data\dict\manifest.json" (
  echo [MOJIKORO] Preparing the Japanese dictionary...
  call npm run data:build
  if errorlevel 1 (
    echo [MOJIKORO] Dictionary preparation failed. Check data\raw\.
    pause
    exit /b 1
  )
)

set "MOJIKORO_URL=http://127.0.0.1:4173/"
set "MOJIKORO_RUNNING="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:":4173 .*LISTENING"') do set "MOJIKORO_RUNNING=%%P"

if defined MOJIKORO_RUNNING (
  start "" "%MOJIKORO_URL%"
  exit /b 0
)

echo [MOJIKORO] Starting locally at %MOJIKORO_URL%
echo Close this window or press Ctrl+C to stop the site.
start "" powershell -NoProfile -WindowStyle Hidden -Command "$u='%MOJIKORO_URL%'; for($i=0; $i -lt 80; $i++){ try { $r=Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 1; if($r.StatusCode -ge 200){ Start-Process $u; exit } } catch {}; Start-Sleep -Milliseconds 250 }; Start-Process $u"
call npm run dev -- --host 127.0.0.1 --port 4173

endlocal
