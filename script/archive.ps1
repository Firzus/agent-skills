#requires -Version 7.4
[CmdletBinding(DefaultParameterSetName='Preview')]
param(
    [Parameter(Mandatory, ParameterSetName='Orca')][switch]$Orca,
    [Parameter(ParameterSetName='Preview')][switch]$DryRun,
    [Parameter(Mandatory, ParameterSetName='Backup')][switch]$Backup,
    [Parameter(ParameterSetName='Backup')][switch]$IncludePostgres,
    [Parameter(ParameterSetName='Backup')][string]$Checkout,
    [Parameter(Mandatory, ParameterSetName='Verify')][string]$Verify,
    [Parameter(Mandatory, ParameterSetName='Restore')][string]$Restore,
    [Parameter(Mandatory, ParameterSetName='Restore')][string]$Destination,
    [Parameter(ParameterSetName='Preview')]
    [Parameter(ParameterSetName='Backup')][string]$ArchiveRoot = 'D:\Archives\Orca'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = 'agent-skills'
if (!(Test-Path -LiteralPath "$root/.git")) { throw 'Expected a checkout root.' }

if ($Orca) {
    # Orca may start from a remote branch that predates the versioned hooks.
    $checkout = $PWD.Path
    $common = git -C $root rev-parse --path-format=absolute --git-common-dir
    $actual = git -C $checkout rev-parse --path-format=absolute --git-common-dir
    if (!$common -or $LASTEXITCODE -or $actual -ne $common -or
        !(Test-Path -LiteralPath "$checkout/.git" -PathType Leaf)) {
        throw 'Expected a linked worktree of this repository.'
    }
    $params = @{ Backup = $true; Checkout = $checkout }
    $snapshot = & $PSCommandPath @params | ConvertFrom-Json
    if (!$snapshot.backupVerified) { throw 'Backup verification failed.' }
    $snapshot | ConvertTo-Json -Compress
    return
}

$exclude = '(^|/)node_modules/$|^cli/tauri-agent-kit/src-tauri/target/$'
if (!$DryRun) {
    $options = switch ($PSCmdlet.ParameterSetName) {
        'Backup' {
            if (!$Backup) { throw 'Specify -Backup.' }
            'backup'; $project; $ArchiveRoot; '--exclude'; $exclude
            if ($Checkout) { '--checkout'; $Checkout }
            if ($IncludePostgres) { '--postgres' }
        }
        'Verify' { 'verify'; $project; $Verify }
        'Restore' { 'restore'; $project; $Restore; '--destination'; $Destination }
        default { throw 'Choose -DryRun, -Backup, -Verify or -Restore.' }
    }
    python -E -P "$PSScriptRoot/worktree_archive.py" @options
    if ($LASTEXITCODE) { throw "Archive operation failed ($LASTEXITCODE)." }
    return
}

function Read-Git([string[]]$Arguments) {
    # Preserve NUL separators and literal filenames, including spaces and Unicode.
    $info = [Diagnostics.ProcessStartInfo]::new('git')
    $info.WorkingDirectory = $root
    foreach ($key in 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR') {
        $info.Environment.Remove($key) | Out-Null
    }
    $info.UseShellExecute = $false
    $info.RedirectStandardOutput = $true
    $info.StandardOutputEncoding = [Text.Encoding]::UTF8
    foreach ($arg in @('--no-optional-locks', '--no-lazy-fetch') + $Arguments) {
        $info.ArgumentList.Add($arg)
    }
    $process = [Diagnostics.Process]::Start($info)
    try {
        $output = $process.StandardOutput.ReadToEnd()
        $process.WaitForExit()
        if ($process.ExitCode) { throw "Git $($Arguments[0]) failed. Inventory incomplete." }
        return $output.TrimEnd([char[]]"`r`n")
    } finally { $process.Dispose() }
}

$admin = Read-Git @('rev-parse', '--absolute-git-dir')
$head = Read-Git @('rev-parse', '--verify', 'HEAD')
$branch = Read-Git @('branch', '--show-current')
# Remote-tracking refs are a local estimate. Never fetch during a preview.
$local = Read-Git @('rev-list', '--count', 'HEAD', '--not', '--remotes')
$status = Read-Git @('status', '--porcelain=v1', '-z', '--no-renames',
    '--ignore-submodules=none', '--ignored=matching', '--untracked-files=normal')
$items = foreach ($entry in $status.Split([char]0, [StringSplitOptions]::RemoveEmptyEntries)) {
    $code = $entry.Substring(0, 2)
    $path = $entry.Substring(3)
    $plan = if ($code -eq '!!' -and $path -match $exclude) {
        'Exclude generated directory'
    } elseif ($path -match '(^|/)(\.env[^/]*|\.npmrc|\.adsense-token\.json|[^/]+\.(key|pem|pfx|p12|jks))$') {
        'Require encrypted backup'
    } elseif ($path -match '\.(sqlite3?|db)(-wal|-shm)?$') {
        'Require consistent database snapshot'
    } elseif ($path.EndsWith('/')) {
        'Review directory contents before backup'
    } elseif ($code -eq '!!') {
        'Review ignored file'
    } elseif ($code -eq '??') {
        'Preserve untracked file'
    } else {
        'Preserve index and working tree changes'
    }
    [pscustomobject]@{ status = $code; path = $path; plan = $plan }
}

[pscustomobject]@{
    mode = 'simulation'
    backupVerified = $false
    safeToRemove = $false
    project = $project
    checkout = $root
    destination = "$ArchiveRoot\$project\$($head.Substring(0, 12))-$([guid]::NewGuid().ToString('N'))"
    branch = if ($branch) { $branch } else { '(detached)' }
    head = $head
    commitsOutsideRemoteRefs = [int]$local
    changes = @($items | Where-Object status -ne '!!').Count
    entries = @($items)
    localPathsPresent = @('cli/reverse-engineer/node_modules', 'cli/tauri-agent-kit/node_modules' | Where-Object { Test-Path -LiteralPath "$root/$_" })
    gitOperationsPending = @('MERGE_HEAD', 'rebase-apply', 'rebase-merge', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG' |
        Where-Object { Test-Path -LiteralPath "$admin/$_" })
    plannedSteps = @(
        'Preserve HEAD and its history in a Git bundle, including unpublished commits.'
        'Capture staged and unstaged changes separately. Review grouped directories and encrypt sensitive data.'
        'Review local diagnostics and private captures before archiving.'
        'Verify SHA-256 checksums, bundle integrity and a test restore before considering removal.'
    )
} | ConvertTo-Json -Depth 4
