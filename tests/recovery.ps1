# Disposable populated Windows snapshot rehearsal. Never uses the live pilot directory.
param([int]$SourcePort=56423,[int]$RestorePort=56424)
$ErrorActionPreference='Stop'
$base=Join-Path $env:TEMP ('dg-recovery-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $base | Out-Null
$env:DG_CHECK_PASSWORD=[guid]::NewGuid().ToString()
$env:ADMIN_PASSWORD=$env:DG_CHECK_PASSWORD
$java=Join-Path $env:JAVA_HOME 'bin\java.exe'
$ctl=Join-Path $env:PG_BIN 'pg_ctl.exe'
$root=Split-Path $PSScriptRoot
$launcher=Join-Path $root 'scripts\windows-shop.ps1'
$snapshot=Join-Path $root 'scripts\pilot-snapshot.ps1'
$jar=Join-Path $root 'apps\api\target\dokan_ghor.jar'
$check=Join-Path $PSScriptRoot 'RecoveryCheck.java'
$driver=Join-Path $base 'check-driver.jar'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($jar)
try{
    $entry=$zip.Entries | Where-Object FullName -like 'BOOT-INF/lib/postgresql-*.jar' | Select-Object -First 1
    [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$driver)
}finally{$zip.Dispose()}
function Invoke-RecoveryRun([string]$Folder,[int]$Port,[switch]$Seed){
    $data=Join-Path $Folder 'pgdata'
    $env:PGPORT="$Port"
    $env:SPRING_DATASOURCE_PASSWORD=[Net.NetworkCredential]::new('',(Get-Content "$Folder\shop.dpapi" -Raw | ConvertTo-SecureString)).Password
    $env:SPRING_DATASOURCE_USERNAME='dokan_app'
    $env:SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$Port/dokan_pilot"
    $env:SERVER_ADDRESS='127.0.0.1'
    $env:SERVER_PORT='5194'
    $app=$null
    & $ctl -D $data -l "$Folder\postgres.log" -o "-p $Port -h 127.0.0.1" -s -w start
    if($LASTEXITCODE){throw 'Failed to start disposable database'}
    try{
        $app=Start-Process -FilePath $java -WindowStyle Hidden -ArgumentList ('-jar "'+$jar+'"') -PassThru -RedirectStandardOutput "$Folder\app.log" -RedirectStandardError "$Folder\error.log"
        for($i=0;$i -lt 90;$i++){
            if($app.HasExited){throw "Check $Folder\app.log"}
            if(Select-String 'Started DokanGhor' "$Folder\app.log" -Quiet){break}
            Start-Sleep 1
        }
        if($i -eq 90 -or $app.HasExited){throw 'Test server did not start'}
        if($Seed){
            $env:DG_FIXTURE_PHOTO=& $java $check photo
            & node (Join-Path $PSScriptRoot 'live.mjs') --close-day --seed-recovery | Out-Host
        }else{
            & node (Join-Path $PSScriptRoot 'live.mjs') --verify-recovery | Out-Host
        }
        if($LASTEXITCODE){throw 'Application recovery checks failed'}
        $app.Kill()
        $app.WaitForExit()
        $manifest=& $java --class-path $driver $check
        if($LASTEXITCODE -or !$manifest){throw 'Database comparison failed'}
        $manifest | Set-Content (Join-Path $Folder 'manifest.txt')
    }finally{
        if($app -and !$app.HasExited){$app.Kill();$app.WaitForExit()}
        & $ctl -D $data -m fast -s -w stop
        if($LASTEXITCODE){throw 'Database did not stop'}
    }
}
Write-Host "Disposable recovery folder $base"
try{
    & $launcher -HomeDir $base -PgPort $SourcePort -WebPort 5194 -CheckOnly
}finally{
    if(Test-Path "$base\pgdata\postmaster.pid"){& $launcher -Action Stop -HomeDir $base}
}
Invoke-RecoveryRun $base $SourcePort -Seed
$before=Get-Content "$base\manifest.txt"
& $snapshot -Action Save -HomeDir $base
& $snapshot -Action Rehearse -HomeDir $base -PgPort $RestorePort -WebPort 5194
$target=Get-ChildItem -LiteralPath $base -Directory -Filter 'rehearsal-*'
Invoke-RecoveryRun $target.FullName $RestorePort
$after=Get-Content (Join-Path $target.FullName 'manifest.txt')
if(Compare-Object $before $after -CaseSensitive){throw 'Restored data differs from source'}
Write-Host "Verified $($before.Count) table and sequence digests. Both clusters stopped."
