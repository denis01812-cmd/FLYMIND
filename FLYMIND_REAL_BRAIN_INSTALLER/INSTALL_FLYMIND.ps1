$ErrorActionPreference = 'Stop'

$DataRoot = 'D:\СОХРАНЕНИЯ ЯНДЕКСА\FLYMIND_DATA'
$Generated = Join-Path $DataRoot 'generated'
$Connectome = Join-Path $Generated 'connectome.bin.gz'
$Metadata = Join-Path $Generated 'neuron_meta.json'
$Target = 'D:\СОХРАНЕНИЯ ЯНДЕКСА\FLYMIND_REAL'
$Commit = '9191824d17871b7851645782d53d23f213ddb938'
$ZipPath = Join-Path $env:TEMP 'flymind-flybrain-source.zip'
$Stage = Join-Path $env:TEMP ('flymind-flybrain-' + [guid]::NewGuid().ToString('N'))
$ArchiveUrl = "https://codeload.github.com/snedea/flybrain/zip/$Commit"

Write-Host 'FLYMIND REAL BRAIN INSTALLER' -ForegroundColor Cyan
Write-Host 'Проверяю собранный коннектом...' -ForegroundColor Cyan

if (!(Test-Path -LiteralPath $Connectome)) { throw "Не найден $Connectome. Сначала собери connectome.bin.gz." }
if (!(Test-Path -LiteralPath $Metadata)) { throw "Не найден $Metadata. Сначала собери neuron_meta.json." }

$binaryInfo = Get-Item -LiteralPath $Connectome
if ($binaryInfo.Length -lt 1000000) { throw 'connectome.bin.gz выглядит слишком маленьким.' }
$meta = Get-Content -LiteralPath $Metadata -Raw -Encoding UTF8 | ConvertFrom-Json
if ([int]$meta.neuron_count -ne 139255 -or [int]$meta.edge_count -ne 2698236) {
    throw "Неожиданные метаданные: neurons=$($meta.neuron_count), edges=$($meta.edge_count)."
}

if (Test-Path -LiteralPath $Target) {
    throw "Папка назначения уже существует: $Target. Чтобы избежать перезаписи, установщик остановлен. Переименуй существующую папку или выбери другое место в INSTALL_FLYMIND.ps1."
}

$curl = Get-Command curl.exe -ErrorAction Stop
Write-Host 'Скачиваю исходный FlyBrain (зафиксированная версия)...' -ForegroundColor Cyan
& $curl.Source -fL --retry 3 --show-error $ArchiveUrl -o $ZipPath
if ($LASTEXITCODE -ne 0) { throw 'Не удалось скачать архив FlyBrain с GitHub.' }

New-Item -ItemType Directory -Force -Path $Stage | Out-Null
Expand-Archive -LiteralPath $ZipPath -DestinationPath $Stage -Force
$repo = Get-ChildItem -LiteralPath $Stage -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'index.html') } | Select-Object -First 1
if (!$repo) { throw 'В архиве не найден корень FlyBrain с index.html.' }

New-Item -ItemType Directory -Force -Path $Target | Out-Null
$Engine = Join-Path $Target 'engine'
Move-Item -LiteralPath $repo.FullName -Destination $Engine

$EngineData = Join-Path $Engine 'data'
New-Item -ItemType Directory -Force -Path $EngineData | Out-Null
Copy-Item -LiteralPath $Connectome -Destination (Join-Path $EngineData 'connectome.bin.gz') -Force
Copy-Item -LiteralPath $Metadata -Destination (Join-Path $EngineData 'neuron_meta.json') -Force

$PackageDir = $PSScriptRoot
Copy-Item -LiteralPath (Join-Path $PackageDir 'flymind-life.js') -Destination (Join-Path $Engine 'flymind-life.js') -Force
Copy-Item -LiteralPath (Join-Path $PackageDir 'flymind-life.css') -Destination (Join-Path $Engine 'flymind-life.css') -Force

$Index = Join-Path $Engine 'index.html'
$html = Get-Content -LiteralPath $Index -Raw -Encoding UTF8
if ($html -notmatch 'flymind-life\.css') {
    $html = $html.Replace('</head>', "  <link rel=`"stylesheet`" href=`"./flymind-life.css`">`r`n</head>")
}
if ($html -notmatch 'flymind-life\.js') {
    $html = $html.Replace('</body>', "  <script src=`"./flymind-life.js`"></script>`r`n</body>")
}
Set-Content -LiteralPath $Index -Value $html -Encoding UTF8

$runScript = @'
$ErrorActionPreference = 'Stop'
$port = 8765
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
try { $listener.Start(); $listener.Stop() } catch { throw "Порт $port уже занят. Закрой другое окно локального сервера и повтори." }
$python = (Get-Command py.exe -ErrorAction Stop).Source
Write-Host "FLYMIND запущен: http://127.0.0.1:$port/" -ForegroundColor Cyan
$webRoot = Join-Path $PSScriptRoot 'engine'
if (!(Test-Path -LiteralPath (Join-Path $webRoot 'index.html'))) { throw "Не найдена страница игры: $webRoot" }
Start-Process -FilePath $python -ArgumentList "-3 -m http.server $port --bind 127.0.0.1" -WorkingDirectory $webRoot
Start-Sleep -Seconds 2
Start-Process "http://127.0.0.1:$port/"
Write-Host 'Не закрывай окно сервера, пока игра запущена. Для остановки нажми Ctrl+C в окне сервера.' -ForegroundColor Yellow
'@
Set-Content -LiteralPath (Join-Path $Target 'RUN_FLYMIND.ps1') -Value $runScript -Encoding UTF8

$readme = @'
FLYMIND REAL BRAIN — INSTALLATION

1) The installer copies your validated generated/connectome.bin.gz and neuron_meta.json into engine/data/.
2) It downloads the upstream FlyBrain source at commit 9191824d17871b7851645782d53d23f213ddb938.
3) It adds a life-story layer: Mira is 18, starts with an apartment and 1,000 RUB, and can buy food. Bought food is inserted into FlyBrain's own `food` array. The upstream app then sends proximity/contact signals into its neural simulation.
4) Run RUN_FLYMIND.ps1 from this folder. It starts a local HTTP server and opens the game in your default browser. Do not open engine/index.html directly as file:// because the worker fetches local data files.

Engine status in the game must show: FlyWire model active, 139,255 neurons, 2,698,236 connections.

Scientific limits:
- This is a connectome-based leaky integrate-and-fire simulation, not a biological brain scan that reproduces consciousness.
- 21,955 neurons were placed in GENERIC_CENTRAL by the upstream converter (15.8% of the neurons).
- 17,067 edges had an unknown neurotransmitter type and the converter treated them as excitatory by default.
- The upstream FlyBrain engine approximates the ventral nerve cord motor layer; the brain connectome does not include the complete body nervous system.
- Game age, parents, apartment, money and shop prices are fictional game mechanics. Real fruit flies do not live 18 years.
- Food products currently all map to the same food-nearby / food-contact sensory pathway; different tastes and nutrition are not yet modeled.

Data provenance: FlyWire FAFB v783-derived data. The converter and upstream browser simulator are from https://github.com/snedea/flybrain . The upstream project declares an MIT license; retain its LICENSE file in engine/.
Your original Feather and NPY source files are not changed or deleted.
'@
Set-Content -LiteralPath (Join-Path $Target 'README_FLYMIND.txt') -Value $readme -Encoding UTF8

Write-Host ''
Write-Host 'УСТАНОВКА ЗАВЕРШЕНА' -ForegroundColor Green
Write-Host "Папка игры: $Target"
Write-Host "Коннектом: $((Get-Item (Join-Path $EngineData 'connectome.bin.gz')).Length) bytes"
Write-Host 'Следующая команда:' -ForegroundColor Cyan
Write-Host "powershell -ExecutionPolicy Bypass -File `"$(Join-Path $Target 'RUN_FLYMIND.ps1')`""
Write-Host 'Если браузер не открылся, вручную запусти RUN_FLYMIND.ps1.'

Remove-Item -LiteralPath $Stage -Recurse -Force -ErrorAction SilentlyContinue
