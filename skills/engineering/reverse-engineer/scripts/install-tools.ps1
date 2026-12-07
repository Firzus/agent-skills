<#
.SYNOPSIS
Installs optional third-party tools of the reverse-engineer skill into the per-user tools root.

.DESCRIPTION
Downloads the latest official releases (Temurin JDK, Ghidra, the jadx CLI, ilspycmd), checks each archive
against the hash its publisher lists before extracting it, and installs them into
$env:REVERSE_ENGINEER_TOOLS, or %LOCALAPPDATA%\reverse-engineer\tools by default.
Needs no admin rights and changes no PATH: the reverse-engineer tools look there first.

.EXAMPLE
powershell -NoProfile -ExecutionPolicy RemoteSigned -File install-tools.ps1 jdk jadx
#>
param(
  [Parameter(Mandatory = $true, ValueFromRemainingArguments = $true)]
  [ValidateSet('jdk', 'ghidra', 'jadx', 'ilspycmd')]
  [string[]] $Tools
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = if ($env:REVERSE_ENGINEER_TOOLS) { $env:REVERSE_ENGINEER_TOOLS } else { Join-Path $env:LOCALAPPDATA 'reverse-engineer\tools' }
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'aarch64' } else { 'x64' }
# Windows' own curl and tar: from Git Bash, GNU tar (which cannot read zip) comes first on PATH.
$curl = Join-Path $env:SystemRoot 'System32\curl.exe'
$tar = Join-Path $env:SystemRoot 'System32\tar.exe'

# Each Get-*Release function returns the URL of the latest archive, then the hash its publisher lists.
function Get-JdkRelease {
  $lts = (Invoke-RestMethod https://api.adoptium.net/v3/info/available_releases).most_recent_lts
  # Windows on Arm runs the x64 JDK when Temurin has no native build of this version.
  foreach ($cpu in @($arch, 'x64')) {
    $assets = Invoke-RestMethod "https://api.adoptium.net/v3/assets/latest/$lts/hotspot?image_type=jdk&vendor=eclipse&os=windows&architecture=$cpu"
    $package = $assets | Select-Object -First 1 | ForEach-Object { $_.binary.package }
    if ($package) { return $package.link, $package.checksum }
  }
  throw "no Temurin JDK $lts for Windows"
}

# GH_TOKEN or GITHUB_TOKEN, when set, lifts the anonymous GitHub API limit (60 requests an hour per IP).
function Get-GitHubRelease([string] $Repo, [string] $Pattern) {
  $token = if ($env:GH_TOKEN) { $env:GH_TOKEN } else { $env:GITHUB_TOKEN }
  $headers = @{}
  if ($token) { $headers.Authorization = "Bearer $token" }
  try {
    $latest = Invoke-RestMethod "https://api.github.com/repos/$Repo/releases/latest" -Headers $headers
  } catch {
    throw "cannot read the latest release of $Repo (GitHub API rate limit? set GH_TOKEN): $($_.Exception.Message)"
  }
  $asset = $latest.assets | Where-Object name -Match $Pattern | Select-Object -First 1
  if (-not $asset) { throw "no release asset matching $Pattern in $Repo" }
  return $asset.browser_download_url, ($asset.digest -replace '^sha256:')
}

function Get-SdkRelease {
  $rid = if ($arch -eq 'aarch64') { 'win-arm64' } else { 'win-x64' }
  $channel = Invoke-RestMethod https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json
  $sdk = $channel.releases[0].sdk.files | Where-Object { $_.rid -eq $rid -and $_.name -like '*.zip' } | Select-Object -First 1
  if (-not $sdk) { throw "no .NET 10 SDK for $rid" }
  return $sdk.url, $sdk.hash
}

# Not Get-FileHash: Windows PowerShell started from PowerShell 7 can fail to load its module.
function Assert-Hash([string] $File, [string] $Expected) {
  $algorithm = if ($Expected.Length -eq 128) { [Security.Cryptography.SHA512]::Create() } else { [Security.Cryptography.SHA256]::Create() }
  $stream = [IO.File]::OpenRead($File)
  try { $actual = [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace('-', '') } finally { $stream.Dispose() }
  if ($actual -ne $Expected) { throw "hash mismatch, nothing was extracted: expected $Expected, got $actual" }
}

function Install-Archive([string[]] $Release, [string] $Destination) {
  $url, $hash = $Release
  $file = Join-Path ([IO.Path]::GetTempPath()) "re-download-$([guid]::NewGuid())"
  try {
    & $curl -fsSL --proto '=https' -o $file $url
    if ($LASTEXITCODE) { throw "download failed: $url" }
    Assert-Hash $file $hash
    New-Item -ItemType Directory -Force $Destination | Out-Null
    & $tar -xf $file -C $Destination
    if ($LASTEXITCODE) { throw "extract failed: $url" }
  } finally {
    Remove-Item $file -Force -ErrorAction SilentlyContinue
  }
}

foreach ($tool in $Tools) {
  switch ($tool) {
    'jdk' { Install-Archive (Get-JdkRelease) $root }
    'ghidra' { Install-Archive (Get-GitHubRelease 'NationalSecurityAgency/ghidra' '\.zip$') $root }
    # The CLI archive, not jadx-gui.
    'jadx' { Install-Archive (Get-GitHubRelease 'skylot/jadx' '^jadx-[\d.]+\.zip$') (Join-Path $root 'jadx') }
    'ilspycmd' {
      # Reuse an installed .NET 10+ SDK, else install one into the tools root.
      $dotnet = (Get-Command dotnet -ErrorAction SilentlyContinue).Source
      if (-not $dotnet -or -not ((& $dotnet --list-sdks) -match '^(1\d|[2-9]\d)\.')) {
        Install-Archive (Get-SdkRelease) (Join-Path $root 'dotnet')
        $dotnet = Join-Path $root 'dotnet\dotnet.exe'
      }
      & $dotnet tool update ilspycmd --tool-path (Join-Path $root 'dotnet-tools')
      if ($LASTEXITCODE) { throw 'dotnet tool update ilspycmd failed' }
    }
  }
  Write-Output "installed $tool into $root"
}
