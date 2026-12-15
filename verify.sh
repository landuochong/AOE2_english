#!/bin/bash
set -eu
cd "$(dirname "$0")"
root=$PWD
cmake --build openage-master/bin -j6 >demo-build.log 2>&1
(ulimit -f 512; ./run-river.sh) >demo.log 2>&1
grep -q "Rescue round trip completed" demo.log
python3 export-trips.py
grep -v "^TRIP " demo.log | tail -5
cd openage-master/bin
./run test -a >"$root/tests.log" 2>&1
tail -1 "$root/tests.log"
