#requires -Version 7.4
[CmdletBinding(DefaultParameterSetName='Preview')]
param(
    [Parameter(Mandatory, ParameterSetName='Orca')][switch]$Orca,
    [Parameter(Mandatory, ParameterSetName='T3')][switch]$T3,
    [Parameter(ParameterSetName='Preview')][switch]$DryRun
)
$ErrorActionPreference = 'Stop'
# T3 closes the settle terminal only on success. Direct invocations and Orca
# still report failures to their callers.
trap {
    if ($T3 -and $env:T3CODE_PROJECT_ROOT) {
        $message = "Settle incomplete: $($_.Exception.Message)"
        Write-Warning $message
        try {
            $logs = Join-Path ([Environment]::GetFolderPath('LocalApplicationData', 'DoNotVerify')) 'T3/logs'
            [IO.Directory]::CreateDirectory($logs) | Out-Null
            Add-Content -LiteralPath "$logs/settle.log" -Value "$(Get-Date -Format o) $PWD $message"
        } catch { Write-Warning 'Cannot write the settle log.' }
        exit 0
    }
    throw $_
}
$root = Split-Path -Parent $PSScriptRoot
$checkout = $PWD.Path
$common = git -C $root rev-parse --path-format=absolute --git-common-dir
$actual = git -C $checkout rev-parse --path-format=absolute --git-common-dir
if (!$common -or $LASTEXITCODE -or $actual -cne $common -or
    !(Test-Path -LiteralPath "$checkout/.git" -PathType Leaf)) {
    throw 'Expected a linked worktree of this repository.'
}

function Assert-RegisteredCheckout {
    $registered = git -C $checkout -c core.quotePath=false worktree list --porcelain
    $location = 'worktree ' + $checkout.Replace('\','/')
    $record = ($registered -join [char]10) -split '\n\n' |
        Where-Object { ($_ -split '\n')[0] -ceq $location }
    if ($LASTEXITCODE -or !$record -or $record -match '(?m)^(locked|prunable)\b' -or
        (!$T3 -and $record -match '(?m)^detached\b')) {
        throw 'Expected a registered, unlocked worktree.'
    }
}

# T3 starts cleanup after settlement and owns the worktree and branch.
if ($T3) {
    Assert-RegisteredCheckout
    Write-Host "Releasing $checkout"
    . "$PSScriptRoot/cleanup.ps1"
    Stop-WorkspaceServers
    return
}

function Assert-DisposableCheckout([switch]$PassChanges) {
    Assert-RegisteredCheckout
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
    $physical = git -C $checkout rev-parse --show-toplevel
    if ($LASTEXITCODE -or !$physical) { throw 'Cannot identify the workspace.' }
    $state = @{ checkout=$checkout; servers=$servers; physical=$physical }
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
