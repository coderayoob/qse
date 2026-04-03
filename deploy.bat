@echo off
echo ========================================
echo Quick Safety Est. Deployment Script
echo ========================================
echo.

echo Creating deployment package...
echo.

REM Create deployment directory
if not exist "deployment" mkdir "deployment"
if not exist "deployment\qse" mkdir "deployment\qse"
if not exist "deployment\qse\accounts" mkdir "deployment\qse\accounts"
if not exist "deployment\qse\accounts\api" mkdir "deployment\qse\accounts\api"
if not exist "deployment\qse\amc" mkdir "deployment\qse\amc"
if not exist "deployment\qse\assets" mkdir "deployment\qse\assets"
if not exist "deployment\qse\projects" mkdir "deployment\qse\projects"
if not exist "deployment\qse\purchase" mkdir "deployment\qse\purchase"
if not exist "deployment\qse\shareholders" mkdir "deployment\qse\shareholders"

echo Copying frontend files...
xcopy "dist\*" "deployment\qse\accounts\" /E /I /Y >nul
copy "index.html" "deployment\qse\accounts\" >nul

echo Copying API files...
copy "a90\api\*.php" "deployment\qse\accounts\api\" >nul

echo Creating folder placeholders...
echo Quick Safety Est. AMC module> "deployment\qse\amc\index.html"
echo Quick Safety Est. Assets module> "deployment\qse\assets\index.html"
echo Quick Safety Est. Projects module> "deployment\qse\projects\index.html"
echo Quick Safety Est. Purchase module> "deployment\qse\purchase\index.html"
echo Quick Safety Est. Shareholders module> "deployment\qse\shareholders\index.html"

echo.
echo Deployment package created in 'deployment' folder
echo.
echo Structure:
echo    deployment/
echo    qse/
echo      accounts/      (Main ERP application)
echo        api/         (API files)
echo        assets/      (Frontend assets)
echo        index.html
echo      amc/
echo      assets/
echo      projects/
echo      purchase/
echo      shareholders/
echo.
echo To deploy:
echo 1. Upload the 'deployment\qse' folder to your web server
echo 2. Place it in your web root directory
echo 3. Access your application at: http://your-domain.com/qse/accounts/
echo 4. Test the API at: http://your-domain.com/qse/accounts/api/test.html
echo.
