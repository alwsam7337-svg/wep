@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python not found. Installing...
  winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
)
py server.py
pause
