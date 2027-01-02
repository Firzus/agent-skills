function Test-WorkspaceServer([string]$CommandLine, [string[]]$Paths) {
    $prefix = ($paths | ForEach-Object { [regex]::Escape($_ + '/') }) -join '|'
    # Only the launched entry point establishes ownership. Later arguments can
    # refer to a different worktree, even when both run the same development tool.
    $runtime = '(?:"(?:[^"]*/)?(?:node|bun|deno)(?:\.exe)?"|(?:\S*/)?(?:node|bun|deno)(?:\.exe)?)'
    $flags = '(?:--(?:enable-source-maps|no-warnings|inspect(?:-brk)?|experimental-[\w-]+|max-old-space-size)(?:=\S+)?\s+)*'
    $entry = '(?:vite-plus/dist/bin\.js|server\.js|(?:vp|vite-plus|vite|expo|metro|next|convex|webpack|react-native|dev-server)(?:\.exe|\.[cm]?js)?|(?:vite-plus|vite|next|expo|metro|webpack|@expo/cli|react-native)/(?:bin/|dist/)?(?:vp|cli|vite|next|expo)(?:\.[cm]?js)?)'
    $pattern = "^(?:$runtime\s+$flags)?[""']?(?<script>(?:$prefix)(?:(?:[^""'\s/]+/)*node_modules/(?:[^""'\s/]+/)*)?$entry)(?:[""']|\s|$)"
    $command = $CommandLine.Replace('\','/').Replace('//','/')
    if ($command -notmatch $pattern -or (!$IsWindows -and $command -cnotmatch $pattern)) { return $false }
    $entryPath = $Matches.script
    $arguments = $command.Substring($Matches[0].Length).TrimStart().TrimStart('"', "'")
    try { $normalized = [IO.Path]::GetFullPath($entryPath).Replace('\','/') } catch { return $false }
    # Windows can enable case sensitivity per directory. An ambiguous spelling
    # must never grant permission to terminate another checkout's process.
    $relative = $null
    foreach ($path in $Paths) {
        if ($normalized.StartsWith("$path/", [StringComparison]::Ordinal)) {
            $relative = $normalized.Substring($path.Length + 1)
            break
        }
    }
    if (!$relative -or $relative -match '(?:^|[/\s-])(?:mcp|lsp|language-server|t3code)(?:[/\s.-]|$)') { return $false }

    # Inspect the package or shim name, never a parent directory or later argument.
    # A nested repository has its own lifecycle, even under the same directory.
    $owner = $normalized.Substring(0, $normalized.Length - $relative.Length)
    $segments = $relative.Split('/')
    for ($i = 0; $i -lt $segments.Length - 1; $i++) {
        $owner = Join-Path $owner $segments[$i]
        if (Test-Path -LiteralPath (Join-Path $owner '.git')) { return $false }
        if ((Get-Item -LiteralPath $owner -Force -ErrorAction SilentlyContinue).LinkType) { return $false }
    }
    $cli = $relative -replace '^(?:.*/)?node_modules/', '' -replace '^\.bin/', ''
    # A mode or output directory named "test" or "build" is not a subcommand.
    $verb = ''
    $valueExpected = $false
    foreach ($token in [regex]::Matches($arguments, '"[^"]*"|''[^'']*''|\S+')) {
        $arg = $token.Value.Trim('"', "'")
        if ($valueExpected) { $valueExpected = $false; continue }
        if ($arg -in '--help','--version','-v','-h','--no-bundler') { return $false }
        if ($arg -in '--mode','-m','--outDir','--config','-c','--port','--base','--logLevel','--configLoader') {
            $valueExpected = $true
            continue
        }
        if ($arg.StartsWith('-')) { continue }
        if ($arg -in 'build','export','install','lint','check','test','pack') { return $false }
        if (!$verb -and $arg -in 'dev','serve','preview','start','run:ios','run:android') { $verb = $arg }
        elseif (!$verb -and $arguments -notmatch '^-') { $verb = $arg }
    }
    switch -Regex ($cli) {
        '^server\.js$' { return $true }
        '^(expo|@expo/cli)(/|\.|$)' {
            return (!$verb -or $verb.StartsWith('-') -or $verb -in 'start','run:android','run:ios')
        }
        '^(vp|vite-plus)(/|\.|$)' { return $verb -in 'dev','preview' }
        '^vite(/|\.|$)' { return (!$verb -or $verb.StartsWith('-') -or $verb -in 'dev','serve','preview') }
        '^webpack(/|\.|$)' { return $verb -eq 'serve' }
        '^(react-native|metro|next|convex)(/|\.|$)' { return $verb -in 'start','dev' }
        '^dev-server(\.|$)' { return $true }
        default { return $false }
    }
}

function Get-WorkspaceServers([string]$OriginalPath) {
    $ancestors = [Collections.Generic.HashSet[int]]::new()
    $parentId = $PID
    while ($parentId -and $ancestors.Add($parentId)) {
        $parentId = (Get-Process -Id $parentId -ErrorAction SilentlyContinue).Parent.Id
    }
    $physical = $checkout.Replace('\','/')
    if (Test-Path -LiteralPath $checkout) {
        $physical = git -C $checkout rev-parse --show-toplevel
        if ($LASTEXITCODE -or !$physical) { return }
    }
    if ($OriginalPath) { $physical = $OriginalPath }
    $paths = @($checkout.Replace('\','/'), $physical) | Select-Object -Unique
    # macOS resolves /tmp and /var to /private, but Node can retain the shell spelling.
    if ($IsMacOS -and $physical -cmatch '^/private/(tmp|var)/') {
        $alias = '/' + $Matches[1]
        if ([IO.Directory]::ResolveLinkTarget($alias, $true).FullName -ceq "/private$alias") {
            $paths = @($paths) + $physical.Substring('/private'.Length)
        }
    }
    $rows = if ($IsWindows) {
        Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='bun.exe' OR Name='deno.exe' OR Name='esbuild.exe' OR Name='vite.exe' OR Name='vp.exe'"
    } else {
        $flags = if ($IsMacOS) { '-axww' } else { 'axww' }
        foreach ($line in (ps $flags -o pid=,args=)) {
            if ($line -match '^\s*(\d+)\s+(.+)$') {
                [pscustomobject]@{ ProcessId=[int]$Matches[1]; CommandLine=$Matches[2] }
            }
        }
    }
    foreach ($row in $rows) {
        if ($ancestors.Contains($row.ProcessId)) { continue }
        if (!(Test-WorkspaceServer $row.CommandLine $paths)) { continue }
        if ($IsWindows) { $row; continue }
        try {
            $process = Get-Process -Id $row.ProcessId -ErrorAction Stop
            if ($process.ProcessName -notin 'node','bun','deno','esbuild','vite','vp') { continue }
            $started = $process.StartTime
            if (!$started -or $process.HasExited) { continue }
            [pscustomobject]@{ProcessId=$row.ProcessId; CreationDate=$started; Name=$process.Name}
        } catch { continue }
    }
}

function Stop-WorkspaceServers([string[]]$Allowed, [string]$OriginalPath) {
    # After Orca deletes the checkout there is no directory left to inspect.
    # Require the exact identities captured while it still existed.
    $captured = $PSBoundParameters.ContainsKey('Allowed')
    foreach ($item in @(Get-WorkspaceServers $OriginalPath)) {
        if ($PSBoundParameters.ContainsKey('Allowed') -and "$($item.ProcessId):$($item.CreationDate.Ticks)" -notin $Allowed) { continue }
        $live = Get-Process -Id $item.ProcessId -ErrorAction SilentlyContinue
        if (!$live -or $live.HasExited -or !$live.StartTime -or
            [Math]::Abs(($live.StartTime - $item.CreationDate).TotalMilliseconds) -gt 1) { continue }
        if ($live.MainWindowHandle -ne 0) { throw "Close $($item.Name) first." }
        try {
            $live.Kill()
            if ($IsWindows) {
                if (!$live.WaitForExit(5000)) { throw "Server $($item.ProcessId) did not stop." }
            } else {
                # An exited Unix child can remain visible until its parent reaps it.
                for ($i = 0; $i -lt 50; $i++) {
                    $state = ps -p $item.ProcessId -o stat=
                    if (!$state -or $state -match '^\s*Z') { break }
                    Start-Sleep -Milliseconds 100
                }
                if ($i -eq 50) { throw "Server $($item.ProcessId) did not stop." }
            }
        } catch [InvalidOperationException] { if (!$live.HasExited) { throw } }
    }
    if (!$captured -and (Get-WorkspaceServers)) { throw 'A development server is still active.' }
}
