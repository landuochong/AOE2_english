#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
for project in openage nyan; do
  if [[ -e "$project-master" ]]; then
    echo "$project-master 已存在，保留本地工作区" >&2
    continue
  fi
  if [[ "$project" == openage ]]; then
    rev=1d5fa9e5d47a95a4d114f992b4aa80b0c733b413
  else
    rev=f64ed1e9db08ffb6de66f9136cef8cd82e2ca00c
  fi
  tmp=$(mktemp -d "./.$project-XXXXXX")
  curl -fsSL --retry 3 "https://codeload.github.com/SFTtech/$project/tar.gz/$rev" |
    tar -xz --strip-components=1 -C "$tmp"
  git init -q -b master "$tmp"
  git -C "$tmp" apply "../native/$project.patch"
  if [[ "$project" == openage ]]; then
    cp -R native/openage/assets native/openage/libopenage "$tmp/"
  fi
  git -C "$tmp" add -A
  git -C "$tmp" -c user.name=Local -c user.email=local@localhost commit -qm "$project $rev with River Valley changes"
  mv "$tmp" "$project-master"
done
