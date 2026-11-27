$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (!(Test-Path '.env')) { Copy-Item '.env.example' '.env'; Write-Warning 'Fill .env before connecting external services.' }
Write-Host 'Start each service in a separate terminal:'
Write-Host 'pnpm dev:admin'
Write-Host 'pnpm dev:store'
Write-Host 'pnpm dev:api'
Write-Host 'pnpm dev:branch'
Write-Host 'pnpm dev:server'
