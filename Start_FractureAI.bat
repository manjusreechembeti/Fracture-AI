
@echo off
title FractureAI Startup
cd /d D:\FractureAI

echo =================================
echo       FRACTUREAI STARTUP
echo =================================

echo Checking Flask server...

curl -s http://127.0.0.1:5000/api/status >nul

if errorlevel 1 (
    echo Starting FractureAI production WSGI backend...
    start "FractureAI Production Server" cmd /k "cd /d D:\FractureAI && python backend\wsgi.py"
) else (
    echo FractureAI server already running.
)

echo Waiting for FractureAI...
set /a count=0

:CHECK
curl -s http://127.0.0.1:5000/api/status >nul
if not errorlevel 1 goto OPEN

set /a count+=1
if %count% GEQ 30 goto ERROR

timeout /t 2 /nobreak >nul
goto CHECK

:OPEN
echo Opening FractureAI...
start http://127.0.0.1:5000
exit /b 0

:ERROR
echo Flask server did not respond.
echo Please check the backend window.
pause
