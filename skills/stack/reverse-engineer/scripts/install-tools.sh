#!/bin/sh
# Installs the latest hash-checked releases of the reverse-engineer skill's optional third-party tools into
# the per-user tools root ($REVERSE_ENGINEER_TOOLS, or the macOS/Linux default below). No admin rights, no PATH change:
# the reverse-engineer tools look there first. Needs curl, tar and unzip.
# Usage: sh install-tools.sh jdk ghidra jadx ilspycmd   (any subset)
set -eu

[ "$#" -gt 0 ] || { echo "usage: $0 jdk|ghidra|jadx|ilspycmd ..." >&2; exit 2; }
case "$(uname -s)" in
  Darwin) os=mac; default="$HOME/Library/Application Support/reverse-engineer/tools" ;;
  Linux) os=linux; default="${XDG_DATA_HOME:-$HOME/.local/share}/reverse-engineer/tools" ;;
  *) echo "unsupported system $(uname -s); on Windows use install-tools.ps1" >&2; exit 2 ;;
esac
root="${REVERSE_ENGINEER_TOOLS:-$default}"
case "$(uname -m)" in arm64 | aarch64) arch=aarch64 ;; *) arch=x64 ;; esac
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# The functions below set $url to the latest archive and $hash to the value its publisher lists.

jdk_release() {
  lts="$(curl -fsSL https://api.adoptium.net/v3/info/available_releases | grep -o '"most_recent_lts": *[0-9]*' | grep -o '[0-9]*$')"
  url="$(curl -fsS -o /dev/null -w '%{redirect_url}' "https://api.adoptium.net/v3/binary/latest/$lts/ga/$os/$arch/jdk/hotspot/normal/eclipse")"
  [ -n "$url" ] || { echo "no Temurin JDK $lts for $os $arch" >&2; exit 1; }
  hash="$(curl -fsSL "$url.sha256.txt")"
  hash="${hash%% *}"
}

# $1: JSON whose objects list a hash field ($2) and a URL field ($3), in either order; $4: regex on the URL.
pick() {
  pair="$(printf '%s\n' "$1" | grep -oE "[{}]|\"($2|$3)\": *\"[^\"]*\"" | awk -F'"' -v h="$2" -v u="$3" -v re="$4" '
    /^[{}]/ { if (!done && url ~ re && hash != "") { print url, hash; done = 1 } url = hash = ""; next }
    $2 == h { hash = $4 }
    $2 == u { url = $4 }')"
  url="${pair% *}"
  hash="${pair#* }"
}

# $1: repository; $2: regex on the asset URL.
# GH_TOKEN or GITHUB_TOKEN, when set, lifts the anonymous GitHub API limit (60 requests an hour per IP).
github_release() {
  api="https://api.github.com/repos/$1/releases/latest"
  token="${GH_TOKEN:-${GITHUB_TOKEN:-}}"
  if [ -n "$token" ]; then
    json="$(curl -fsSL -H "Authorization: Bearer $token" "$api")" || json=""
  else
    json="$(curl -fsSL "$api")" || json=""
  fi
  [ -n "$json" ] || { echo "cannot read the latest release of $1 (GitHub API rate limit? set GH_TOKEN)" >&2; exit 1; }
  pick "$json" digest browser_download_url "$2"
  hash="${hash#sha256:}"
  [ -n "$url" ] || { echo "no release asset with a hash matching $2 in $1" >&2; exit 1; }
}

sdk_release() {
  case "$os" in mac) rid=osx ;; *) rid=linux ;; esac
  case "$arch" in aarch64) rid="$rid-arm64" ;; *) rid="$rid-x64" ;; esac
  json="$(curl -fsSL https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json)"
  pick "$json" hash url "/dotnet-sdk-[0-9.]+-$rid[.]tar[.]gz\$"
  [ -n "$url" ] || { echo "no .NET 10 SDK for $rid" >&2; exit 1; }
}

# Downloads $url, checks it against $hash, then extracts it into $1 (zip by extension, else tar.gz).
fetch() {
  curl -fsSL --proto '=https' -o "$tmp/archive" "$url"
  bits=256
  [ "${#hash}" -eq 128 ] && bits=512
  if command -v "sha${bits}sum" >/dev/null 2>&1; then
    actual="$("sha${bits}sum" <"$tmp/archive")"
  else
    actual="$(shasum -a "$bits" <"$tmp/archive")"
  fi
  [ "${actual%% *}" = "$hash" ] || { echo "hash mismatch for $url, nothing was extracted" >&2; exit 1; }
  mkdir -p "$1"
  case "$url" in
    *.zip) unzip -qo "$tmp/archive" -d "$1" ;;
    *) tar -xzf "$tmp/archive" -C "$1" ;;
  esac
  rm -f "$tmp/archive"
}

for tool in "$@"; do
  case "$tool" in
    jdk)
      jdk_release
      fetch "$root"
      ;;
    ghidra)
      github_release NationalSecurityAgency/ghidra '[.]zip$'
      fetch "$root"
      ;;
    jadx)
      # The CLI archive, not jadx-gui.
      github_release skylot/jadx '/jadx-[0-9.]+[.]zip$'
      fetch "$root/jadx"
      chmod +x "$root/jadx/bin/jadx" "$root/jadx/bin/jadx-gui"
      ;;
    ilspycmd)
      # Reuse an installed .NET 10+ SDK, else install one into the tools root.
      if command -v dotnet >/dev/null 2>&1 && dotnet --list-sdks | grep -qE '^[1-9][0-9]\.'; then
        dotnet=dotnet
      else
        sdk_release
        fetch "$root/dotnet"
        dotnet="$root/dotnet/dotnet"
      fi
      "$dotnet" tool update ilspycmd --tool-path "$root/dotnet-tools"
      ;;
    *) echo "unknown tool $tool (jdk, ghidra, jadx, ilspycmd)" >&2; exit 2 ;;
  esac
  echo "installed $tool into $root"
done
