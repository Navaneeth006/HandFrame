@echo off
cd /d "%~dp0"
title HandFrame
if not exist "node_modules\electron\dist\electron.exe" (
 echo Installing HandFrame desktop engine...
 call npm install
 if errorlevel 1 (echo Node.js 20+ is required.&pause&exit /b 1)
)
call npm start
