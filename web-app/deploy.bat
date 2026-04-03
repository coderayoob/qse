@echo off
echo Building WCC Web Application...
echo.

REM Build the application
npm run build

if %errorlevel% neq 0 (
    echo Build failed!
    pause
    exit /b %errorlevel%
)

echo.
echo Build completed successfully!
echo.
echo Files are ready in the 'dist' folder.
echo.
echo To deploy:
echo 1. Upload the contents of the 'dist' folder to your web host
echo 2. Point your domain to the uploaded files
echo 3. Ensure your host supports static file hosting
echo.
echo For detailed instructions, see README.md
echo.
pause