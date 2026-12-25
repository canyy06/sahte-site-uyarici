#!/usr/bin/env bash
# Node kurulu değilse VS Code'un içindeki Node ile çalıştırır: scripts/node.sh --test
if command -v node >/dev/null; then exec node "$@"; fi
ELECTRON_RUN_AS_NODE=1 exec "$LOCALAPPDATA/Programs/Microsoft VS Code/Code.exe" "$@"
