@echo off
rem Starts the Worklog Checker: its own database, the local app, and your browser.
title Worklog Checker
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and start this again.
  pause
  exit /b 1
)
if not exist "dist\Worklog-Checker.html" (
  echo Building the app for the first time, this takes a minute...
  call npm install --no-audit --no-fund
  call npm run build
)
node server\main.mjs --open
if errorlevel 1 pause
