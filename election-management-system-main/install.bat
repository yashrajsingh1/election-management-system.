@echo off
echo Installing Election Management System Dependencies...
echo.

echo Step 1: Clearing npm cache...
npm cache clean --force

echo Step 2: Installing dependencies...
npm install express@latest
npm install mongoose@latest
npm install dotenv@latest
npm install bcrypt@latest
npm install jsonwebtoken@latest
npm install multer@latest
npm install --save-dev nodemon@latest

echo.
echo Installation complete!
echo.
echo To start the application:
echo npm run dev
echo.
echo Or manually:
echo node src/sindex.js
pause
