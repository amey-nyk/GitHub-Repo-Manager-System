@echo off
chcp 65001 >nul
title PT Repo Manager - Starting Application Stack...
echo ===================================================
echo [!] PT Repo Manager - One-Click Application Startup
echo ===================================================
echo.

:: 1. Verify .env configuration
if not exist ".env" (
    echo [*] .env file not found! Copying from .env.example...
    copy .env.example .env >nul
)
if not exist "apps\backend\.env" (
    copy .env apps\backend\.env >nul
)
if not exist "apps\frontend\.env" (
    copy .env apps\frontend\.env >nul
)

:: 2. Start PostgreSQL in Docker when available; otherwise use a local instance.
echo [*] [1/3] Preparing PostgreSQL...
docker info >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    docker stop pt_repo_frontend pt_repo_backend >nul 2>&1
    docker compose up postgres -d
    if %ERRORLEVEL% NEQ 0 (
        echo [X] Docker PostgreSQL startup failed.
        pause
        exit /b %ERRORLEVEL%
    )
) else (
    echo [!] Docker Desktop is not running. Using PostgreSQL at localhost:5432.
)

:: 3. Push Database Schema
echo [*] [2/3] Synchronizing database schema with Prisma...
call pnpm db:push
if %ERRORLEVEL% NEQ 0 (
    echo [X] Database schema push failed.
    pause
    exit /b %ERRORLEVEL%
)

:: 4. Launch Application Servers
echo [*] [3/3] Launching Backend API & Frontend Dashboard...
echo.
echo ---------------------------------------------------
echo [+] Frontend: http://localhost:5173
echo [+] Backend:  http://localhost:3000
echo ---------------------------------------------------
echo Opening browser in 3 seconds...
timeout /t 3 /nobreak >nul
start http://localhost:5173

call pnpm dev
