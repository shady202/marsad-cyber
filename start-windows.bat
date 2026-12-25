@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or newer from https://nodejs.org then run this again. & pause & exit /b)
if not exist dist\index.html (echo First start: preparing Marsad Cyber, this takes a minute. & call npm install & call npm run build)
if not exist dist\index.html (echo Marsad Cyber could not be prepared. Check your internet connection and try again. & pause & exit /b)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:4700"
node server/index.mjs
pause
