@echo off
setlocal
title Twin Paradox Lab — Windows Launcher

:: Switch to this batch file's folder (handles relative/absolute relocation)
cd /d "%~dp0"

echo =====================================================================
echo                     TWIN PARADOX LAB LAUNCHER
echo          Hands-On Demonstration & Special Relativity Lab
echo =====================================================================
echo.

:: Detect Python or Py launcher
set PYTHON_CMD=
where python >nul 2>&1
if %ERRORLEVEL% equ 0 (
    set PYTHON_CMD=python
) else (
    where py >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        set PYTHON_CMD=py
    )
)

if not "%PYTHON_CMD%"=="" (
    :: Run Python server runner (auto port select, duplicate avoidance, browser launch)
    %PYTHON_CMD% "%~dp0server.py"
    exit /b 0
)

:: Fallback if Python is not installed
echo [NOTICE] Python was not found on this machine.
echo.
echo For full local server capabilities, installing Python from python.org
echo is recommended.
echo.
echo Opening index.html directly in your default browser...
start "" "%~dp0index.html"
echo.
echo Website launched in fallback direct-file mode.
echo Press any key to close this launcher window.
pause >nul
