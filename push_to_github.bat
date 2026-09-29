@echo off
title IdeaDrop - Push to GitHub
cd /d "%~dp0"
echo ======================================================
echo    IdeaDrop Desktop - Pushing full version to GitHub
echo ======================================================
echo.
echo Pushing main branch and tags...
git push -u origin main --tags
if %errorlevel% neq 0 (
    echo.
    echo [!] Push failed or cancelled.
    pause
    exit /b %errorlevel%
)

echo.
echo Pushing dev-complete branch...
git push origin dev-complete
if %errorlevel% neq 0 (
    echo.
    echo [!] Push dev-complete failed.
    pause
    exit /b %errorlevel%
)

echo.
echo ======================================================
echo    SUCCESS: All branches and tags pushed to GitHub!
echo    Repo: https://github.com/itskhalidreda/IdeaDrop
echo ======================================================
echo.
pause
