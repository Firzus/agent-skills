function Get-WorkspaceServers {
    $prefix = [regex]::Escape($checkout.Replace('\','/').TrimEnd('/') + '/')
    foreach ($item in Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='bun.exe' OR Name='deno.exe' OR Name='esbuild.exe' OR Name='vite.exe' OR Name='vp.exe'") {
        $command = ([string]$item.CommandLine).Replace('\','/')
        # Only a checkout-local executable or script identifies its owner. A port alone is insufficient.
        if ($command -notmatch "(?:^|[\s`"'])$prefix" -and
            !([string]$item.ExecutablePath).StartsWith("$checkout\", [StringComparison]::OrdinalIgnoreCase)) { continue }
        if ($command -match '(?i)(?:^|[/\s])(?:vite(?:-plus)?|expo|metro|next|convex|concurrently|webpack|tsx|esbuild|react-native|dev-server|server|watch)(?:[./\s"\x27-]|$)') {
            $item
        }
    }
}

function Stop-WorkspaceServers([string[]]$Allowed) {
    foreach ($item in @(Get-WorkspaceServers)) {
        if ($PSBoundParameters.ContainsKey('Allowed') -and "$($item.ProcessId):$($item.CreationDate.Ticks)" -notin $Allowed) { continue }
        $live = Get-Process -Id $item.ProcessId -ErrorAction SilentlyContinue
        if (!$live -or $live.HasExited -or !$live.StartTime -or
            [Math]::Abs(($live.StartTime - $item.CreationDate).TotalMilliseconds) -gt 1) { continue }
        if ($live.MainWindowHandle -ne 0) { throw "Close $($item.Name) first." }
        try {
            $live.Kill()
            if (!$live.WaitForExit(5000)) { throw "Server $($item.ProcessId) did not stop." }
        } catch [InvalidOperationException] { if (!$live.HasExited) { throw } }
    }
    if (Get-WorkspaceServers) { throw 'A development server is still active.' }
}
