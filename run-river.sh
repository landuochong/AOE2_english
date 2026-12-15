#!/bin/bash
set -eu
cd "$(dirname "$0")/openage-master"
root=$PWD
mkdir -p assets/converted/river
cp assets/river/{modpack.toml,valley.nyan} assets/converted/river/
cd bin
if [ ! -f "$root/assets/converted/engine/modpack.toml" ]; then
  ./run convert-export-api "$root/assets/converted"
fi
./run test gamestate::tests::river_valley
python3 -c 'import subprocess; subprocess.run(["./run","test","-d","gamestate.tests.simulation_demo","1"],check=True,timeout=8)'
