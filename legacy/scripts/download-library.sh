#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p .downloads
if [ ! -f .downloads/as2.zip ]; then
  curl -L --fail -o .downloads/as2.zip.part 'https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip'
  mv .downloads/as2.zip.part .downloads/as2.zip
fi
python3 scripts/prepare_library.py
