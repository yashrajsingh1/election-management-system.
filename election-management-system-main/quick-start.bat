@echo off
echo ========================================
echo   BLP Election Management System
echo ========================================
echo.

echo Starting simple server (frontend only)...
echo This will show you the user interface.
echo.
echo For full functionality with database:
echo 1. Install MongoDB
echo 2. Install Node.js dependencies
echo 3. Run the full server
echo.

echo Starting server on http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

node simple-server.js

pause
