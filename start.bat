@echo off
echo.
echo  ====================================================
echo   TrustChain — Starting Backend Server
echo  ====================================================
echo.

cd /d "%~dp0backend"

if not exist node_modules (
    echo  Installing dependencies...
    npm install
    echo.
)

echo  Seeding demo data (first time setup)...
node utils/seedData.js
echo.

echo  Starting TrustChain server...
echo  Open http://localhost:5000 in your browser
echo.
npm start
pause
