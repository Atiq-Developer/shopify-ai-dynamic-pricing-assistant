@echo off
echo Installing root dependencies...
call npm install
if %errorlevel% neq 0 exit /b %errorlevel%
echo Installing backend and frontend dependencies...
call npm run install:all
if %errorlevel% neq 0 exit /b %errorlevel%
echo Creating SQLite database...
cd backend
if not exist .env copy .env.example .env
call npm run db:init
if %errorlevel% neq 0 exit /b %errorlevel%
cd ..
echo Starting project...
call npm run dev
