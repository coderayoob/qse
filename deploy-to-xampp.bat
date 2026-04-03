@echo off
echo 🚀 Starting WCC ERP System Deployment to XAMPP...

echo Building frontend application...
call npm run build

if %errorlevel% neq 0 (
    echo ❌ Frontend build failed!
    pause
    exit /b %errorlevel%
)

echo ✅ Frontend built successfully!

REM Create deployment directories if they don't exist
if not exist "C:\xampp\htdocs\api" mkdir "C:\xampp\htdocs\api"
if not exist "C:\xampp\htdocs\a90" mkdir "C:\xampp\htdocs\a90"

echo Copying API files to backend directory...
copy api.php "C:\xampp\htdocs\api\api.php" /Y
copy config.php "C:\xampp\htdocs\api\config.php" /Y

echo Copying built frontend to XAMPP htdocs...
xcopy /E /I /Y "dist\*" "C:\xampp\htdocs\a90\"

echo Creating htaccess files for routing...
echo Options -MultiViews > "C:\xampp\htdocs\a90\.htaccess"
echo RewriteEngine On >> "C:\xampp\htdocs\a90\.htaccess"
echo RewriteCond %%{REQUEST_FILENAME} !-f >> "C:\xampp\htdocs\a90\.htaccess"
echo RewriteRule ^ index.html [QSA,L] >> "C:\xampp\htdocs\a90\.htaccess"

echo ✅ Deployment completed successfully!
echo.
echo 📁 Directory structure created:
echo    C:\xampp\htdocs\a90/ - Frontend application
echo    C:\xampp\htdocs\api/ - Backend API
echo.
echo 🌐 Access your application at: http://localhost/a90/
echo 🌐 API endpoint: http://localhost/api/api.php
echo.
echo 🔐 Ensure your web server has PHP enabled and MySQL connection configured in config.php
echo.
pause