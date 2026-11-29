
$ErrorActionPreference = "Stop"

$Container = "elite-postgres"
$DbUser = "elite_user"

$TestDb = "elite_restore_test_" + `
    (Get-Date -Format "yyyyMMddHHmmss")

$Root = Split-Path -Parent $PSScriptRoot

$BackupDir = Join-Path $Root "backups"

$Backup = Get-ChildItem $BackupDir -Filter "*.dump" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if (!$Backup) {
    throw "Backup not found"
}

$ExpectedHash = (
    Get-Content "$($Backup.FullName).sha256" -Raw
).Trim()

$ActualHash = (
    Get-FileHash $Backup.FullName -Algorithm SHA256
).Hash

if ($ExpectedHash -ne $ActualHash) {
    throw "Backup checksum mismatch"
}

$RemoteFile = "/tmp/$TestDb.dump"

try {
    docker cp $Backup.FullName "${Container}:${RemoteFile}"

    if ($LASTEXITCODE -ne 0) {
        throw "Archive copy failed"
    }

    docker exec $Container createdb `
        -U $DbUser $TestDb

    if ($LASTEXITCODE -ne 0) {
        throw "Cannot create test database"
    }

    docker exec $Container pg_restore `
        -U $DbUser `
        -d $TestDb `
        --no-owner `
        --no-privileges `
        --exit-on-error `
        $RemoteFile

    if ($LASTEXITCODE -ne 0) {
        throw "Database restore failed"
    }

    docker exec $Container psql `
        -U $DbUser `
        -d $TestDb `
        -c "\dt"

    docker exec $Container psql `
        -U $DbUser `
        -d $TestDb `
        -v ON_ERROR_STOP=1 `
        -c "SELECT COUNT(*) FROM elite_customers;"

    if ($LASTEXITCODE -ne 0) {
        throw "Restored data verification failed"
    }

    Write-Host "Restore test successful"
    Write-Host "Test database: $TestDb"

}
finally {
    docker exec $Container rm -f $RemoteFile
}
