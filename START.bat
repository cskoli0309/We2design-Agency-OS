@echo off
echo.
echo  ==========================================
echo   AgencyOS - we2design
echo  ==========================================
echo.

echo  [1/3] Installing packages...
call npm install

echo.
echo  [2/3] Setting up database...
call npm run setup

echo.
echo  [3/3] Starting app...
echo.
echo  ==========================================
echo   Open your browser: http://localhost:3000
echo   Login: chaitanya@we2design.in
echo   Password: admin123
echo  ==========================================
echo.
call npm run dev
