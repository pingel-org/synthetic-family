#!/usr/bin/env bash
# Installs the xynoros launcher from Xynoros/cli's newest release, checked
# against the release's checksums and its build provenance.
set -euo pipefail

case "$(uname -m)" in
  x86_64) arch=amd64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) echo "Xynoros/cli publishes no Linux build for $(uname -m)" >&2; exit 1 ;;
esac

download=/tmp/xynoros-release
mkdir -p "$download"
gh release download --repo Xynoros/cli --dir "$download" --clobber \
  --pattern "xynoros_*_linux_${arch}.tar.gz" --pattern checksums.txt
cd "$download"
sha256sum --check --ignore-missing checksums.txt
archive="$(ls xynoros_*_linux_"${arch}".tar.gz)"
gh attestation verify --repo Xynoros/cli "$archive"
tar -xzf "$archive" xynoros
sudo install -m 0755 xynoros /usr/local/bin/xynoros
xynoros --version
