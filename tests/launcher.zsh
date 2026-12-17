#!/bin/zsh
# Test routing in isolation, without opening a dialog or starting a real match.
set -eu
cd "${0:A:h}/.."
sandbox=$(mktemp -d)
trap 'rm -f "$sandbox"/{河谷纪事.command,河谷纪事普通模式.command,osascript,open}; rmdir "$sandbox"' EXIT
cp 河谷纪事.command "$sandbox/"
cd -P "$sandbox"
cat > osascript <<'MOCK'
#!/bin/zsh
dialog=$(cat)
[[ "$dialog" == *'default button "普通模式" cancel button "取消"'* ]] || exit 1
print -r -- "$selection"
MOCK
printf '%s\n' '#!/bin/zsh' 'echo native' > 河谷纪事普通模式.command
printf '%s\n' '#!/bin/zsh' 'echo "$1"' > open
chmod +x osascript open 河谷纪事普通模式.command
export PATH="$PWD:$PATH"
[[ "$(selection=普通模式 ./河谷纪事.command)" == native ]]
[[ "$(selection=游侠模式 ./河谷纪事.command)" == "$PWD/ranger.html" ]]
[[ -z "$(selection=取消 ./河谷纪事.command)" ]]
echo 'PASS launcher routing'
