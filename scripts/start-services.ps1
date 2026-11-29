$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot

Set-Location $Root

$Ready = $false

for ($i = 0; $i -lt 60; $i++) {

    docker info 2>$null | Out-Null

    if ($LASTEXITCODE -eq 0) {
        $Ready = $true
        break
    }

    Start-Sleep -Seconds 5
}

if (!$Ready) {
    throw "Docker is not ready"
}

docker start n8n elite-postgres

if ($LASTEXITCODE -ne 0) {
    throw "Container startup failed"
}

$Services = @(
    @{
        Name = "Client Bot"
        Env = "telegram/.env"
        File = "telegram/polling.mjs"
    },
    @{
        Name = "Manager Bot"
        Env = "telegram/manager.env"
        File = "telegram/manager-polling.mjs"
    },
    @{
        Name = "Analytics"
        Env = "analytics/.env"
        File = "analytics/server.mjs"
    },
    @{
        Name = "Monitoring"
        Env = "monitoring/.env"
        File = "monitoring/health-check.mjs"
    }
)

foreach ($Service in $Services) {

    if (!(Test-Path $Service.Env)) {
        throw "Missing env file: $($Service.Env)"
    }

    if (!(Test-Path $Service.File)) {
        throw "Missing service file: $($Service.File)"
    }
}

$Running = @{}

try {
    while ($true) {

        foreach ($Service in $Services) {

            $Name = $Service.Name

            if (
                !$Running.ContainsKey($Name) -or
                $Running[$Name].HasExited
            ) {

                Write-Host "Starting $Name"

                $Running[$Name] = Start-Process `
                    -FilePath "node.exe" `
                    -ArgumentList @(
                        "--env-file=$($Service.Env)",
                        $Service.File
                    ) `
                    -WorkingDirectory $Root `
                    -NoNewWindow `
                    -PassThru
            }
        }

        Start-Sleep -Seconds 15
    }
}
finally {
    foreach ($Process in $Running.Values) {
        if (!$Process.HasExited) {
            Stop-Process -Id $Process.Id
        }
    }
}