@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22.18 or newer first. & pause & exit /b 1)
node Dokan_Ghor_Studio.js
pause
