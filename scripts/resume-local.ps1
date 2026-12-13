# Resume the existing local pilot on its original Windows machine.
param([string]$HomeDir='C:\workspace\dg23')
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$env:JAVA_HOME=Join-Path $HomeDir 'jdk21.0.13_1'
$env:SPRING_DATASOURCE_USERNAME='dokan_local'
$env:SPRING_DATASOURCE_PASSWORD=Get-Content -Raw (Join-Path $HomeDir 'app-pw')
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://127.0.0.1:5441/dokan_local'
$env:SERVER_PORT='5193'
$server=Join-Path $HomeDir 'pg\bin\postgres.exe'
if(!(Test-Path (Join-Path $HomeDir 'local\PG_VERSION'))){throw 'Existing PostgreSQL cluster missing.'}
function Test-DokanPort([int]$Port) {
    $client=New-Object Net.Sockets.TcpClient
    try{$client.Connect('127.0.0.1',$Port);return $true}catch{return $false}finally{$client.Dispose()}
}
if(Test-DokanPort 5193){Write-Host 'Port 5193 already in use. Check http://127.0.0.1:5193/login';return}
if(!(Test-DokanPort 5441)){
    Start-Process -FilePath $server -WorkingDirectory $HomeDir -WindowStyle Hidden -ArgumentList '-D local -p 5441 -h 127.0.0.1'
    for($i=0;$i -lt 30 -and !(Test-DokanPort 5441);$i++){Start-Sleep -Seconds 1}
    if(!(Test-DokanPort 5441)){throw 'PostgreSQL did not start.'}
}
npm.cmd run local
