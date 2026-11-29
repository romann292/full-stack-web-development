@echo off
rem ------------------------------------------------------------
rem  Build and run the FixFlow NestJS server (http://localhost:3000/api)
rem  Works on any machine: uses the Node.js on PATH and this script's
rem  own folder, so there are no hard-coded user paths.
rem ------------------------------------------------------------
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo Node.js was not found on PATH. Install the LTS version of Node.js from https://nodejs.org and try again.
    exit /b 1
)

rem NestJS 10 tooling needs a modern Node.js (old copies, e.g. one installed through Python, fail)
for /f "tokens=1 delims=v." %%V in ('node -v') do set NODE_MAJOR=%%V
if %NODE_MAJOR% LSS 20 (
    echo This project needs Node.js 20 or newer, but "node -v" shows:
    node -v
    echo Install the LTS version of Node.js from https://nodejs.org and try again.
    exit /b 1
)

rem Install or update packages (quick when they are already up to date)
echo Installing dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 exit /b 1

rem Rebuild so dist\ always matches the current source code
echo Building...
call npm run build
if errorlevel 1 exit /b 1

rem If port 3000 is occupied (e.g. an old server still running), stop that process.
rem Match ":3000 " exactly so ports like 30001 are not touched.
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /C:":3000 " ^| findstr LISTENING') do (
    echo Stopping PID %%P that is using port 3000...
    taskkill /PID %%P /F >nul 2>nul
)

node dist\main.js
