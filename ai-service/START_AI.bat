@echo off
title Simhastha Smart AI Service
echo ========================================
echo   SIMHASTHA SMART - AI Crowd Intelligence
echo ========================================
echo.

cd /d "%~dp0"

:: Check if virtual environment exists
if not exist "venv" (
    echo Creating Python virtual environment...
    python -m venv venv
    echo.
    echo Installing dependencies... (this may take a few minutes)
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
    echo.
    echo Dependencies installed!
) else (
    call venv\Scripts\activate.bat
)

echo.
echo Starting AI Service on http://localhost:8001
echo.
echo YOLO11 model will auto-download on first run (~6MB)
echo CSRNet: %~dp0weights\csrnet_shanghai.pth (optional)
echo.
echo Press Ctrl+C to stop.
echo ========================================
echo.

python main.py

pause
