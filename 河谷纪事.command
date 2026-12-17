#!/bin/zsh
set -eu
cd "${0:A:h}"
choice=$(osascript <<'APPLESCRIPT'
try
    set picked to display dialog "普通模式直接指挥村民和军队。游侠模式在浏览器中选择地图和国家，保留自由探索与剧情冒险。" with title "河谷纪事 · 创建游戏" buttons {"取消", "游侠模式", "普通模式"} default button "普通模式" cancel button "取消"
    return button returned of picked
on error number -128
    return "取消"
end try
APPLESCRIPT
)
case "$choice" in
  普通模式) exec ./河谷纪事普通模式.command ;;
  游侠模式) exec open "$PWD/ranger.html" ;;
  取消) exit 0 ;;
  *) exit 1 ;;
esac
