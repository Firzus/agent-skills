#requires -Version 7.4
[CmdletBinding()]
param([switch]$DryRun, [switch]$Orca, [switch]$T3,
    [ValidateSet('reverse-engineer','tauri-agent-kit')][string]$Application,
    [ValidateSet('test','check')][string]$Action)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path -Parent $PSScriptRoot
$localAction = $T3 -and $Application -and $PWD.Path -ceq $root
if (!$localAction -and ($Orca -or $T3)) {
    # A worktree may start from a remote branch that predates the versioned hooks.
    $checkout = $PWD.Path
    $common = git -C $root rev-parse --path-format=absolute --git-common-dir
    $actual = git -C $checkout rev-parse --path-format=absolute --git-common-dir
    if (!$common -or $LASTEXITCODE -or $actual -cne $common -or
        !(Test-Path -LiteralPath "$checkout/.git" -PathType Leaf)) {
        throw 'Expected a linked worktree of this repository.'
    }
    $root = $checkout
}
$install = {
    if ($T3 -and !$Application) {
        Write-Host 'Ready. Application actions install their own dependencies.'
        return
    }
    foreach ($app in 'reverse-engineer','tauri-agent-kit') {
        if ($Application -and $app -ne $Application) { continue }
        Push-Location "cli/$app"
        try {
            if ($app -eq 'reverse-engineer') {
                npm ci --prefer-offline --no-audit --no-fund
                if ($Action) { npm run $Action }
            } else {
                vp install --frozen-lockfile --prefer-offline
                # The CLI test runs the packaged entry point from dist.
                if ($Action -eq 'test') { vp run build }
                if ($Action) { vp run $Action }
            }
        } finally { Pop-Location }
    }
}
if ($DryRun) { return $install.ToString().Trim() }
if (!$localAction -and !(Test-Path -LiteralPath "$root/.git" -PathType Leaf)) {
    throw 'Run setup in a linked worktree.'
}
Push-Location -LiteralPath $root
try {
    $admin = git rev-parse --absolute-git-dir
    $deadline = [datetime]::UtcNow.AddMinutes(5)
    $guard = $null
    while (!$guard) {
        try {
            $guard = [IO.File]::Open("$admin/cli-$Application.lock", 'OpenOrCreate', 'ReadWrite', 'None')
        } catch [IO.IOException] {
            if ([datetime]::UtcNow -ge $deadline) { throw }
            Start-Sleep -Milliseconds 200
        }
    }
    # Keep the lock through the command because npm ci replaces node_modules.
    try { & $install } finally { $guard.Dispose() }
    if ($LASTEXITCODE) { throw "Setup failed ($LASTEXITCODE)." }
} finally { Pop-Location }
