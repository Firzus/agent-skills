#requires -Version 7.4
param([Parameter(Mandatory)][string]$Ticket)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$state = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Ticket)) | ConvertFrom-Json
$checkout = [IO.Path]::GetFullPath($state.checkout)
if ($checkout -ne $state.checkout -or $checkout -eq $root) { throw 'Invalid linked checkout.' }

function Test-RemovalComplete {
    if (Test-Path -LiteralPath $checkout) { return $false }
    $entries = git -C $root -c core.quotePath=false worktree list --porcelain
    if ($LASTEXITCODE -or !$entries) { throw 'Cannot verify worktree registration.' }
    return $entries -notcontains ('worktree ' + $checkout.Replace('\','/'))
}

# Git can unlink the directory before it unregisters the worktree.
$deadline = [DateTime]::UtcNow.AddMinutes(3)
while (!(Test-RemovalComplete)) {
    if ([DateTime]::UtcNow -ge $deadline) { return }
    Start-Sleep -Seconds 1
}

# The initial request and the confirmation may each start a waiter.
$key = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($checkout)))
$mutex = [Threading.Mutex]::new($false, "OrcaArchive-$key")
try {
    if (!$mutex.WaitOne(0)) { return }
    try {
        if (!(Test-RemovalComplete)) { return }
        . "$PSScriptRoot/cleanup.ps1"
        Stop-WorkspaceServers -Allowed $state.servers -OriginalPath $state.physical
    } finally { $mutex.ReleaseMutex() }
} finally { $mutex.Dispose() }
