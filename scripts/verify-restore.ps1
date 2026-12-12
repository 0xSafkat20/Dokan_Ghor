param([Parameter(Mandatory)][string]$Dump)
$ErrorActionPreference = 'Stop'
$file = Get-Item -LiteralPath $Dump
if ($file.PSIsContainer -or $file.Extension -ne '.dump') { throw 'Select a completed .dump file' }
$name = 'dokan-check-' + [guid]::NewGuid().ToString('N')
function Invoke-CheckDocker {
    docker @args
    if ($LASTEXITCODE -ne 0) { throw 'Restore check failed' }
}
Invoke-CheckDocker run --detach --rm --network none --name $name -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine
try {
    Invoke-CheckDocker cp $file.FullName "${name}:/tmp/check.dump"
    Invoke-CheckDocker exec $name sh -ec 'for i in $(seq 1 60); do pg_isready -h 127.0.0.1 -U postgres && exit 0; sleep 1; done; exit 1'
    Invoke-CheckDocker exec $name pg_restore -U postgres --no-owner --no-acl --exit-on-error -d postgres /tmp/check.dump
    Invoke-CheckDocker exec $name psql -U postgres -v ON_ERROR_STOP=1 -c 'SELECT count(*) AS sales, sum(total) AS gross_poisha FROM cash_sales; SELECT status,count(*) FROM units GROUP BY status; SELECT count(*) AS suppliers FROM suppliers;'
} finally {
    docker stop $name | Out-Null
}
