$ErrorActionPreference='Stop'
$script=Join-Path $PSScriptRoot '..\scripts\pilot-snapshot.ps1'
$fixture=Join-Path $env:TEMP ('snapshot-guards-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path "$fixture\pgdata" | Out-Null
function Assert-Rejection($action,$pattern){
    try{& $script -HomeDir $fixture -Action $action}
    catch{if($_.Exception.Message -match $pattern){return};throw}
    throw "Expected rejection for $pattern"
}
Assert-Rejection Save 'Missing postgres.dpapi'
[IO.File]::WriteAllText("$fixture\pgdata\postmaster.pid",'1234')
Assert-Rejection Save 'Stop the app'
New-Item -ItemType Directory -Path "$fixture\backups" | Out-Null
Assert-Rejection Rehearse 'No local snapshot'
[IO.File]::WriteAllText("$fixture\backups\pilot-test.zip",'damaged')
[IO.File]::WriteAllText("$fixture\backups\pilot-test.zip.sha256",('0'*64))
Assert-Rejection Rehearse 'checksum mismatch'
if(Get-ChildItem -LiteralPath $fixture -Filter 'rehearsal-*'){throw 'Invalid snapshot was extracted'}
Write-Host 'Four snapshot safety checks passed.'
