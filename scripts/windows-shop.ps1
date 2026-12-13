param(
    [ValidateSet('Start','Backup','Stop')][string]$Action='Start',
    [string]$HomeDir=(Join-Path $env:LOCALAPPDATA 'DokanGhor\Pilot'),
    [string]$PgBin=$env:PG_BIN,
    [ValidateRange(1024,65535)][int]$PgPort=55432,
    [ValidateRange(1024,65535)][int]$WebPort=5193,
    [switch]$NoBrowser,
    [switch]$CheckOnly,
    [switch]$VerifyRestore
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$jar=Join-Path $root 'apps\api\target\dokan_ghor.jar'
if(!$PgBin){
    $cmd=Get-Command pg_ctl.exe -ErrorAction SilentlyContinue
    if($cmd){$PgBin=Split-Path $cmd.Source}
    else{
        foreach($major in 17,16,18){
            $candidate=Join-Path $env:ProgramFiles "PostgreSQL\$major\bin"
            if(Test-Path "$candidate\pg_ctl.exe"){$PgBin=$candidate;break}
        }
    }
}
if(!$PgBin -or !(Test-Path "$PgBin\pg_ctl.exe")){throw 'Install PostgreSQL 17 with command-line tools or set PG_BIN to its bin folder.'}
$data=Join-Path $HomeDir 'pgdata'
$key=Join-Path $HomeDir 'postgres.dpapi'
$appKey=Join-Path $HomeDir 'shop.dpapi'
$ctl=Join-Path $PgBin 'pg_ctl.exe'
$log=Join-Path $HomeDir 'postgres.log'
function Test-ShopPort([int]$Port){
    $client=New-Object Net.Sockets.TcpClient
    try{$client.Connect('127.0.0.1',$Port);return $true}catch{return $false}finally{$client.Dispose()}
}
function Read-ShopKey([string]$Path){
    $secret=Get-Content -LiteralPath $Path -Raw | ConvertTo-SecureString
    return (New-Object System.Net.NetworkCredential('', $secret)).Password
}
function New-ShopKey([string]$Path){
    if(Test-Path $Path){return}
    $bytes=New-Object byte[] 32
    $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
    try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
    $token=[BitConverter]::ToString($bytes).Replace('-','')
    $cipher=ConvertTo-SecureString $token -AsPlainText -Force | ConvertFrom-SecureString
    [IO.File]::WriteAllText($Path,$cipher)
}
if($Action -eq 'Stop'){
    if(!(Test-Path "$data\postmaster.pid")){Write-Host 'Database already stopped.';return}
    if(!(Test-Path $key)){throw 'Unrecognized data folder.'}
    & $ctl -D $data -m fast -w stop
    if($LASTEXITCODE){throw 'Could not stop the pilot database.'}
    return
}
if($Action -eq 'Backup'){
    foreach($tool in 'psql','pg_dump','pg_restore'){
        if(!(Test-Path "$PgBin\$tool.exe")){throw "Backup requires $tool.exe. Set PG_BIN to a full PostgreSQL installation matching the server."}
    }
}
if($Action -eq 'Start'){
    if(!(Test-Path $jar)){throw 'Application JAR missing. Extract the full release or run npm run local:build.'}
    if($env:JAVA_HOME){$java=Join-Path $env:JAVA_HOME 'bin\java.exe'}
    else{$java=(Get-Command java.exe -ErrorAction SilentlyContinue).Source}
    if(!$java -or !(Test-Path $java)){throw 'Install Java 21 and set JAVA_HOME.'}
    if((Test-ShopPort $WebPort) -or $WebPort -eq $PgPort){throw "Port $WebPort is busy or conflicts with PostgreSQL. Choose another WebPort."}
}
if(!(Test-Path "$data\PG_VERSION")){
    if($Action -ne 'Start' -or (Test-Path $data)){throw 'Missing or incomplete pilot cluster. Check the data folder before continuing.'}
    New-Item -ItemType Directory -Path $HomeDir -Force | Out-Null
    New-ShopKey $key
    New-ShopKey $appKey
    $tempKey=Join-Path $HomeDir ([guid]::NewGuid().ToString('N')+'.tmp')
    try{
        [IO.File]::WriteAllText($tempKey,(Read-ShopKey $key))
        & "$PgBin\initdb.exe" -D $data -U postgres -E UTF8 --locale=C -A scram-sha-256 "--pwfile=$tempKey"
        if($LASTEXITCODE){throw 'Database initialization failed.'}
    }finally{if(Test-Path $tempKey){Remove-Item -LiteralPath $tempKey}}
}
if(!(Test-Path $key) -or !(Test-Path $appKey)){throw 'Unrecognized pilot database. Do not overwrite existing credentials.'}
if(!(Test-Path "$data\postmaster.pid")){
    if(Test-ShopPort $PgPort){throw "Database port $PgPort already occupied."}
    & $ctl -D $data -l $log -o "-p $PgPort -h 127.0.0.1" -w start
    if($LASTEXITCODE){throw "Check $log"}
}
if((Get-Content "$data\postmaster.pid")[3] -ne "$PgPort"){throw 'Pilot is running on a different port.'}
$env:PGHOST='127.0.0.1'
$env:PGPORT="$PgPort"
$env:PGUSER='postgres'
$env:PGPASSWORD=Read-ShopKey $key
$env:PGDATABASE='postgres'
$env:SPRING_DATASOURCE_PASSWORD=Read-ShopKey $appKey
if(!(Test-Path "$PgBin\psql.exe")){
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $driver=Join-Path $HomeDir 'postgresql.jar'
    $archive=[IO.Compression.ZipFile]::OpenRead($jar)
    try{
        $entry=$archive.Entries | Where-Object FullName -like 'BOOT-INF/lib/postgresql-*.jar' | Select-Object -First 1
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$driver,$true)
    }finally{$archive.Dispose()}
}
function Invoke-ShopQuery([string]$Query){
    if($driver){$result=$Query | & $java --class-path $driver "$PSScriptRoot\PilotDatabase.java"}
    else{$result=$Query | & "$PgBin\psql.exe" -X -qAt -v ON_ERROR_STOP=1}
    if($LASTEXITCODE){throw 'Pilot database query failed.'}
    return $result
}
try{
    $exists=Invoke-ShopQuery "SELECT count(*) FROM pg_database WHERE datname='dokan_pilot'"
    if($Action -eq 'Backup'){
        if($exists -ne '1'){throw 'No shop to back up.'}
        $folder=Join-Path $HomeDir 'backups'
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
        $dump=Join-Path $folder ("shop-"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.dump')
        & "$PgBin\pg_dump.exe" -Fc -f "$dump.partial" dokan_pilot
        if($LASTEXITCODE){throw 'Backup failed.'}
        & "$PgBin\pg_restore.exe" -l "$dump.partial" | Out-Null
        if($LASTEXITCODE){throw 'Backup catalogue unreadable.'}
        Move-Item -LiteralPath "$dump.partial" -Destination $dump
        Write-Host "Backup saved to $dump"
        return
    }
    if($VerifyRestore){
        if($exists -ne '1'){throw 'Missing restored pilot database.'}
        $env:PGDATABASE='dokan_pilot'
        $versions=Invoke-ShopQuery "SELECT string_agg(version,',' ORDER BY installed_rank) FROM flyway_schema_history WHERE success AND version IS NOT NULL"
        if($versions -ne (1..15 -join ',')){throw 'Restored migration history does not match versions 1 through 15.'}
        if((Invoke-ShopQuery "SELECT count(*) FROM shop_users WHERE role='ADMIN' AND active AND length(password_hash)>0") -eq '0'){throw 'No active owner in the restored shop.'}
        Write-Host 'Restored migrations V1 to V15 and active owner verified before startup.'
    }
    if((Invoke-ShopQuery "SELECT count(*) FROM pg_roles WHERE rolname='dokan_app'") -eq '0'){
        if($VerifyRestore){throw 'Restored application role missing.'}
        Invoke-ShopQuery "CREATE ROLE dokan_app LOGIN PASSWORD '$env:SPRING_DATASOURCE_PASSWORD'"
    }
    if($exists -eq '0'){Invoke-ShopQuery 'CREATE DATABASE dokan_pilot OWNER dokan_app'}
    $env:PGDATABASE='dokan_pilot'
    $first=(Invoke-ShopQuery "SELECT to_regclass('public.shop_users') IS NULL") -in @('t','true')
    if(!$first){$first=(Invoke-ShopQuery 'SELECT count(*) FROM shop_users') -eq '0'}
}finally{Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue}
if($first){
    if(!$env:ADMIN_PASSWORD){
        $password=Read-Host 'Choose an initial admin password (12-72 UTF-8 bytes, at least 12 characters)' -AsSecureString
        $env:ADMIN_PASSWORD=(New-Object System.Net.NetworkCredential('', $password)).Password
    }
    if($env:ADMIN_PASSWORD.Trim().Length -lt 12 -or [Text.Encoding]::UTF8.GetByteCount($env:ADMIN_PASSWORD) -gt 72){throw 'Invalid password length. Run Start again.'}
}else{Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue}
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$PgPort/dokan_pilot"
$env:SPRING_DATASOURCE_USERNAME='dokan_app'
$env:SERVER_ADDRESS='127.0.0.1'
$env:SERVER_PORT="$WebPort"
$url="http://127.0.0.1:$WebPort/login"
$app=Start-Process -FilePath $java -ArgumentList ('-jar "'+$jar+'"') -NoNewWindow -PassThru
Remove-Item Env:ADMIN_PASSWORD,Env:SPRING_DATASOURCE_PASSWORD -ErrorAction SilentlyContinue
for($i=0;$i -lt 100;$i++){
    if($app.HasExited){throw 'Application stopped. Check the startup messages above.'}
    try{$ready=(Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 -Uri $url).StatusCode -eq 200}catch{$ready=$false}
    if($ready){break}
    Start-Sleep 1
}
if(!$ready){Stop-Process -InputObject $app;throw 'Login did not become ready.'}
Write-Host "Dokan Ghor ready at $url. Sign in as admin. Press Ctrl+C to end the app."
try{
    if($CheckOnly){
        foreach($path in '/store','/assets/boot.js'){
            $response=Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$WebPort$path"
            if($response.StatusCode -ne 200){throw "Failed to load $path"}
        }
        Write-Host 'Login, store and JavaScript checks passed.'
    }else{
        if(!$NoBrowser){Start-Process $url}
        while(!$app.WaitForExit(1000)){}
    }
}finally{if(!$app.HasExited){Stop-Process -InputObject $app}}

