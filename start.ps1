$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path .env)) {
    function New-DokanGhorPassword {
        $bytes = New-Object byte[] 24
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        [Convert]::ToBase64String($bytes)
    }
    @("SHOP_NAME=Dokan_Ghor","DB_NAME=dokan_ghor","DB_USER=dokan_ghor","ADMIN_PASSWORD=$(New-DokanGhorPassword)","DB_PASSWORD=$(New-DokanGhorPassword)") | Set-Content .env -Encoding ascii
    Write-Host 'Generated local passwords in .env. Keep this file private.'
}
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { throw 'Check Docker Desktop and the build output.' }
Write-Host 'After startup, visit http://localhost:8080 and sign in with admin using the initial ADMIN_PASSWORD in .env.'
