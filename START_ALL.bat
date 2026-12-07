@echo off
title SIMHASTHA SMART - Full System
color 3F
echo.
echo  =====================================================
echo   SIMHASTHA SMART - AI Crowd Management System
echo   Starting all servers...
echo  =====================================================
echo.

:: Start Backend in new window
start "SIMHASTHA Backend :8000" cmd /k "cd /d d:\Crowd Nova\backend && node server.js"

:: Start AI Microservice (YOLO11) in new window
start "SIMHASTHA AI Service :8001" cmd /k "cd /d d:\Crowd Nova\ai-service && START_AI.bat"

:: Wait 2 seconds
timeout /t 2 /nobreak >nul

:: Start Frontend in new window  
start "SIMHASTHA Frontend :5173" cmd /k "cd /d d:\Crowd Nova\frontend && npm run dev"

:: Wait 3 seconds then open browser
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo  =====================================================
echo   All 3 servers started!
echo   Backend     -> http://localhost:8000
echo   AI Service  -> http://localhost:8001 (YOLO11)
echo   Frontend    -> http://localhost:5173 (opening now...)
echo  =====================================================
echo.
pause
