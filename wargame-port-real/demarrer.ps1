# Démarre le serveur de la table s'il ne tourne pas déjà (port 8137). Sans danger à relancer : s'il tourne, rien ne se passe.
#   powershell -ExecutionPolicy Bypass -File demarrer.ps1            démarre si besoin
#   powershell -ExecutionPolicy Bypass -File demarrer.ps1 -Relancer  arrête puis redémarre (les agents en cours sont repris)
param([switch]$Relancer)
$racine = $PSScriptRoot
$port = 8137
$journal = Join-Path $racine 'journal-serveur'
New-Item -ItemType Directory -Force $journal | Out-Null
$ecoute = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ecoute -and $Relancer) { Stop-Process -Id $ecoute.OwningProcess -Force; Start-Sleep 1; $ecoute = $null }
if ($ecoute) { "Le serveur tourne déjà (processus $($ecoute.OwningProcess))."; exit 0 }
$date = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
Start-Process node -ArgumentList 'serveur.mjs' -WorkingDirectory $racine -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $journal "$date.log") -RedirectStandardError (Join-Path $journal "$date.err")
Start-Sleep 3
$ecoute = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ecoute) { "Serveur démarré (processus $($ecoute.OwningProcess)) : http://localhost:$port/" } else { "Le serveur n'a pas démarré : voir $journal\$date.err"; exit 1 }
