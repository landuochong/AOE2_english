#!/bin/bash
set -eu
src=$1
dest=$2
shift 2
for role in "$@"; do
 file=Peasant/MalePeasant.blend
 if [[ "$role" == female ]]; then file=FemalePeasants/FemalePeasant1.blend; fi
 /Applications/Blender45.app/Contents/MacOS/Blender -b --factory-startup -Y "$src/$file" --python-exit-code 1 -P tools/render_villagers.py -- "$role" "$dest" ${PREVIEW:-} >"$src/$role.log" 2>&1 || { tail -12 "$src/$role.log"; exit 1; }
 tail -5 "$src/$role.log"
done
