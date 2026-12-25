@echo off
cd /d "%~dp0"
set "PATH=%SystemRoot%\System32;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 or later from https://nodejs.org then run this again.
  pause
  exit /b 1
)
if not exist node_modules\groq-sdk call npm install
if not exist node_modules\tesseract.js call npm install
node build.cjs
node server.cjs --open
pause
