
$ErrorActionPreference = "Stop"

$Container = "elite-postgres"
$DbUser = "elite_user"
$Database = "elite_detailing"

$Root = Split-Path -Parent $PSScriptRoot

$BackupDir = Join-Path $Root "backups"

New-Item `
    -ItemType Directory `
    -Force `
    -Path $BackupDir | Out-Null

$Timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"

$Filename = "elite_$Timestamp.dump"

$RemoteFile = "/tmp/$Filename"

$LocalFile = Join-Path $BackupDir $Filename

try {
    Write-Host "Creating PostgreSQL backup..."

    docker exec $Container pg_dump `
        -U $DbUser `
        -d $Database `
        -Fc `
        -f $RemoteFile

    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump failed"
    }

    docker exec $Container pg_restore `
        --list $RemoteFile | Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Backup archive validation failed"
    }

    docker cp "${Container}:${RemoteFile}" $LocalFile

    if ($LASTEXITCODE -ne 0) {
        throw "Backup copy failed"
    }

    if (
        !(Test-Path $LocalFile) -or
        (Get-Item $LocalFile).Length -eq 0
    ) {
        throw "Backup file is missing or empty"
    }

    $Hash = Get-FileHash `
        -Path $LocalFile `
        -Algorithm SHA256

    $Hash.Hash | Set-Content "$LocalFile.sha256"

    Write-Host "Backup completed: $LocalFile"
    Write-Host "Size: $((Get-Item $LocalFile).Length) bytes"

}
finally {
    docker exec $Container rm -f $RemoteFile
}
