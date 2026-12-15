#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/opt/flex/bin:/opt/homebrew/opt/llvm/bin:$PATH"
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.$PWD/nyan-master.insteadOf" GIT_CONFIG_VALUE_0=https://github.com/SFTtech/nyan
cd openage-master
if [ ! -x .venv/bin/python ]; then uv sync --frozen; fi
./configure --compiler=/opt/homebrew/opt/llvm/bin/clang++ --download-nyan -- -DCMAKE_OSX_SYSROOT=macosx -DPython3_EXECUTABLE="$PWD/.venv/bin/python" -DDISABLE_SUBPROJECT_UPDATES=OFF -DFLEX_EXECUTABLE=/usr/bin/flex
cmake --build bin -j 6
