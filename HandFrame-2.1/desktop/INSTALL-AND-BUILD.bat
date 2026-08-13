@echo off
cd /d "%~dp0"
title Build HandFrame Installer
call npm install
if errorlevel 1 (pause&exit /b 1)
call npm run dist
if errorlevel 1 (pause&exit /b 1)
explorer "%CD%\dist"
pause
