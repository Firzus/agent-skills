#requires -Version 7.4
[CmdletBinding(DefaultParameterSetName='Preview')]
param(
    [Parameter(Mandatory, ParameterSetName='Orca')][switch]$Orca,
    [Parameter(ParameterSetName='Preview')][switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$checkout = $PWD.Path
$common = git -C $root rev-parse --path-format=absolute --git-common-dir
$actual = git -C $checkout rev-parse --path-format=absolute --git-common-dir
if (!$common -or $LASTEXITCODE -or $actual -ne $common -or
    !(Test-Path -LiteralPath "$checkout/.git" -PathType Leaf)) {
    throw 'Expected a linked worktree of this repository.'
}

function Assert-DisposableCheckout([switch]$PassChanges) {
    $registered = git -C $checkout -c core.quotePath=false worktree list --porcelain
    $location = 'worktree ' + $checkout.Replace('\','/')
    $record = ($registered -join [char]10) -split '\n\n' |
        Where-Object { ($_ -split '\n')[0] -eq $location }
    if ($LASTEXITCODE -or !$record -or $record -match '(?m)^(locked|prunable|detached)\b') {
        throw 'Expected a registered, unlocked worktree on a branch.'
    }
    $changes = git --no-optional-locks -C $checkout status --porcelain --untracked-files=normal --ignore-submodules=none
    if ($LASTEXITCODE) { throw 'Cannot inspect local changes.' }
    if (!$Orca -and $changes) { throw 'Save or discard local changes before removing this workspace.' }
    $local = git -C $checkout rev-list -1 HEAD --not --remotes
    if ($LASTEXITCODE -or $local) { throw 'Publish local commits before removing this workspace.' }
    $admin = git -C $checkout rev-parse --absolute-git-dir
    if ($LASTEXITCODE) { throw 'Cannot identify this checkout.' }
    foreach ($file in 'index.lock','MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-apply','rebase-merge','sequencer','BISECT_LOG') {
        if (Test-Path -LiteralPath "$admin/$file") { throw 'Finish the pending Git operation first.' }
    }
    if ($PassChanges) { return [bool]$changes }
}

# Orca owns terminal shutdown and Git removal. Never remove the directory from inside this hook.
$dirty = Assert-DisposableCheckout -PassChanges
if (!$Orca) {
    [pscustomobject]@{ mode='simulation'; checkout=$checkout; backup=$false; action='Stop development servers and let Orca remove the worktree' } | ConvertTo-Json
    return
}
. "$PSScriptRoot/cleanup.ps1"
# Orca checks for edits after the hook. A cancelled discard must keep all resources.
if ($dirty) {
    $servers = @(Get-WorkspaceServers | ForEach-Object { "$($_.ProcessId):$($_.CreationDate.Ticks)" })
    $state = @{ checkout=$checkout; servers=$servers }
    if (!$servers.Count) { return }
    $ticket = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($state | ConvertTo-Json -Compress)))
    $options = @{ WorkingDirectory=$root }
    if ($IsWindows) { $options.WindowStyle = 'Hidden' }
    Start-Process -FilePath (Get-Process -Id $PID).Path @options -ArgumentList @(
        '-NoProfile', '-NonInteractive', '-File', ('"' + $PSScriptRoot + '/after-removal.ps1"'), $ticket
    )
    return
}

Stop-WorkspaceServers
Assert-DisposableCheckout
