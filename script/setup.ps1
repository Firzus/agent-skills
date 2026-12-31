#requires -Version 7.4
[CmdletBinding()]
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path -Parent $PSScriptRoot
$install = {
    Push-Location cli/reverse-engineer
    try { npm ci --prefer-offline --no-audit --no-fund } finally { Pop-Location }
    Push-Location cli/tauri-agent-kit
    try { vp install --frozen-lockfile --prefer-offline } finally { Pop-Location }
}
if ($DryRun) { return $install.ToString().Trim() }
if (!(Test-Path -LiteralPath "$root/.git" -PathType Leaf)) {
    throw 'Run setup in a linked worktree.'
}
Push-Location -LiteralPath $root
try {
    & $install
    if ($LASTEXITCODE) { throw "Setup failed ($LASTEXITCODE)." }
} finally { Pop-Location }
