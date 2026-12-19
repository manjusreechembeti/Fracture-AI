@echo off
title FractureAI — Production AI Server
cd /d D:\FractureAI
echo ============================================================
echo   FRACTUREAI - DIRECT PY-TORCH ^& ONNX PRODUCTION SERVER
echo ============================================================
echo Starting Waitress WSGI server on http://127.0.0.1:5000 ...
echo.
python start.py
pause
