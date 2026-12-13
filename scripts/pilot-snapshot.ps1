param(
    [ValidateSet('Save','Rehearse')][string]$Action='Save',
    [string]$HomeDir=(Join-Path $env:LOCALAPPDATA 'DokanGhor\Pilot'),
    [string]$Archive,
    [ValidateRange(1024,65535)][int]$PgPort=55433,
    [ValidateRange(1024,65535)][int]$WebPort=5194
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$HomeDir=(Resolve-Path -LiteralPath $HomeDir).Path
$folder=Join-Path $HomeDir 'backups'
$data=Join-Path $HomeDir 'pgdata'
$keys='postgres.dpapi','shop.dpapi'
if($Action -eq 'Save'){
    if(Test-Path "$data\postmaster.pid"){throw 'Stop the app and run 4-Stop-Database.cmd before saving a snapshot.'}
    foreach($name in $keys+@('pgdata\PG_VERSION','pgdata\global\pg_control')){
        if(!(Test-Path -LiteralPath (Join-Path $HomeDir $name) -PathType Leaf)){throw "Missing $name"}
    }
    if((Get-Item -LiteralPath $data).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked data folders are unsupported.'}
    if(Get-ChildItem -LiteralPath $data -Recurse -Force -Attributes ReparsePoint){throw 'Linked storage requires a logical dump.'}
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $Archive=Join-Path $folder ("pilot-"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.zip')
    $control=[IO.File]::Open("$data\global\pg_control",'Open','Read','Read')
    try{
        [IO.Compression.ZipFile]::CreateFromDirectory($data,"$Archive.partial",'Fastest',$true)
        $zip=[IO.Compression.ZipFile]::Open("$Archive.partial",'Update')
        try{
            foreach($name in $keys){
                [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $HomeDir $name),$name) | Out-Null
            }
        }finally{$zip.Dispose()}
        if(Test-Path "$data\postmaster.pid"){throw 'Database started during snapshot. Discard the partial file.'}
        $hash=(Get-FileHash -LiteralPath "$Archive.partial" -Algorithm SHA256).Hash
        [IO.File]::WriteAllText("$Archive.sha256",$hash)
        Move-Item -LiteralPath "$Archive.partial" -Destination $Archive
    }finally{$control.Dispose()}
    Write-Host "Snapshot saved to $Archive. Protect both files. Rehearse with 6-Rehearse-Recovery.cmd."
    return
}
if(!$Archive){
    $Archive=(Get-ChildItem -LiteralPath $folder -Filter 'pilot-*.zip' -File | Sort-Object Name -Descending | Select-Object -First 1).FullName
}
if(!$Archive){throw 'No local snapshot available.'}
$Archive=(Resolve-Path -LiteralPath $Archive).Path
if((Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash -ne [IO.File]::ReadAllText("$Archive.sha256").Trim()){throw 'Snapshot checksum mismatch.'}
$target=Join-Path $HomeDir ('rehearsal-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $target | Out-Null
Write-Host "Restoring $Archive to isolated folder $target"
[IO.Compression.ZipFile]::ExtractToDirectory($Archive,$target)
foreach($name in $keys+@('pgdata\PG_VERSION','pgdata\global\pg_control')){
    if(!(Test-Path -LiteralPath (Join-Path $target $name) -PathType Leaf)){throw "Incomplete snapshot. Missing $name"}
}
if(Test-Path "$target\pgdata\postmaster.pid"){throw 'Snapshot contains a database process marker.'}
$launcher=Join-Path $PSScriptRoot 'windows-shop.ps1'
try{
    & $launcher -Action Start -HomeDir $target -PgPort $PgPort -WebPort $WebPort -CheckOnly -VerifyRestore
}finally{
    if(Test-Path "$target\pgdata\postmaster.pid"){
        & $launcher -Action Stop -HomeDir $target -PgPort $PgPort -WebPort $WebPort
    }
}
Write-Host 'Recovery rehearsal passed. The restored copy is stopped. Protect the isolated folder.'
