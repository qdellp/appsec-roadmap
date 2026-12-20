#!/usr/bin/env bash
# Для Ubuntu x86_64. Установка в текущий каталог без sudo.
set -euo pipefail
[[ "$(uname -sm)" == "Linux x86_64" ]] || { echo "Нужны бинарные файлы под вашу ОС и архитектуру"; exit 1; }
mkdir -p .tools reports
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
fetch() {
  local repo=$1 version=$2 name=$3 platform=$4 hash=$5
  local archive="${name}_${version}_${platform}.tar.gz"
  curl -fsSL --retry 2 "https://github.com/$repo/releases/download/v$version/$archive" -o "$temp/$archive"
  echo "$hash  $temp/$archive" | sha256sum --check
  tar -xzf "$temp/$archive" -C .tools "$name"
  ".tools/$name" version
}
fetch gitleaks/gitleaks 8.30.1 gitleaks linux_x64 551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
fetch aquasecurity/trivy 0.77.0 trivy Linux-64bit c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6
