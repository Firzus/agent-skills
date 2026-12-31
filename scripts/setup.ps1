#requires -Version 7.4
[CmdletBinding()]
param([switch]$DryRun, [switch]$Orca)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path -Parent $PSScriptRoot
if ($Orca) {
    # Orca may start from a remote branch that predates the versioned hooks.
    $checkout = $PWD.Path
    $common = git -C $root rev-parse --path-format=absolute --git-common-dir
    $actual = git -C $checkout rev-parse --path-format=absolute --git-common-dir
    if (!$common -or $LASTEXITCODE -or $actual -ne $common -or
        !(Test-Path -LiteralPath "$checkout/.git" -PathType Leaf)) {
        throw 'Expected a linked worktree of this repository.'
    }
    $root = $checkout
}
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
