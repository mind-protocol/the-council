# Démarre la table de Philadelphie si elle ne tourne pas déjà (port 8141).
#   powershell -ExecutionPolicy Bypass -File demarrer.ps1            démarre si besoin
#   powershell -ExecutionPolicy Bypass -File demarrer.ps1 -Relancer  arrête puis redémarre (la partie est gardée)
param([switch]$Relancer)
$racine = $PSScriptRoot
$port = (Get-Content (Join-Path $racine 'config.json') -Raw | ConvertFrom-Json).port
$journal = Join-Path $racine 'journal-serveur'
New-Item -ItemType Directory -Force $journal | Out-Null
$ecoute = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ecoute -and $Relancer) { Stop-Process -Id $ecoute.OwningProcess -Force; Start-Sleep 1; $ecoute = $null }
if ($ecoute) { "Le serveur tourne deja (processus $($ecoute.OwningProcess)) : http://localhost:$port/"; exit 0 }
$date = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
Start-Process node -ArgumentList 'serveur.mjs' -WorkingDirectory $racine -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $journal "$date.log") -RedirectStandardError (Join-Path $journal "$date.err")
Start-Sleep 2
$ecoute = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ecoute) { "Serveur demarre (processus $($ecoute.OwningProcess)) : http://localhost:$port/" } else { "Le serveur n'a pas demarre : voir $journal\$date.err"; exit 1 }
