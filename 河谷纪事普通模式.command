#!/bin/zsh
set -eu
cd "${0:A:h}/freeaoe"
if [[ ! -x build/freeaoe || ! -r demo/Data/empires2_x1.dat ]]; then
  print -u2 '未找到本机 FreeAOE 程序或试玩数据，请检查 freeaoe/build 与 freeaoe/demo。'
  exit 1
fi
exec ./启动游戏.command --game-sample=valley
