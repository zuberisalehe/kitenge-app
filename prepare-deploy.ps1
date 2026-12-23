$ErrorActionPreference = "Stop"
$projectRoot = $PSScriptRoot
$deployFolder = Join-Path $projectRoot "dist"

New-Item -ItemType Directory -Path $deployFolder -Force | Out-Null
foreach ($file in @("index.html", "app.js", "styles.css", "config.js", "manifest.webmanifest", "service-worker.js", "favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-512-maskable.png", "_headers")) {
  Copy-Item -LiteralPath (Join-Path $projectRoot $file) -Destination (Join-Path $deployFolder $file) -Force
}

$vendorFolder = Join-Path $deployFolder "vendor"
New-Item -ItemType Directory -Path $vendorFolder -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot "vendor\supabase-js-2.116.0.min.js") -Destination (Join-Path $vendorFolder "supabase-js-2.116.0.min.js") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "vendor\SUPABASE-JS-LICENSE.txt") -Destination (Join-Path $vendorFolder "SUPABASE-JS-LICENSE.txt") -Force

Write-Host "Faili za kuchapisha ziko kwenye: $deployFolder"
