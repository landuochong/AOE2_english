#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p art/estates art/fauna
case "$1" in estates|fauna) file=$1;; *) exit 2;; esac
shift
/Applications/Blender45.app/Contents/MacOS/Blender -b --factory-startup -Y --python-exit-code 1 -P "tools/$file.py" -- "$@" >"/private/tmp/river-$file.log" 2>&1 || { tail -15 "/private/tmp/river-$file.log"; exit 1; }
