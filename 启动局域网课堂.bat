@echo off
cd /d "%~dp0"
title ClassFlow Local Server
echo ============================================
echo   ClassFlow Classroom Server
echo   Keep this window open. Do NOT close it.
echo ============================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install https://nodejs.org
  pause
  exit /b
)
node server.js 8080
echo.
echo Server stopped. Check any error message above.
pause
