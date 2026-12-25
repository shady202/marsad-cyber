#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node.js 22 or newer from https://nodejs.org then run this again."; exit 1; }
[ -f dist/index.html ] || { echo "First start: preparing Marsad Cyber, this takes a minute."; npm install && npm run build || exit 1; }
( sleep 2; (open http://localhost:4700 || xdg-open http://localhost:4700) >/dev/null 2>&1 ) &
node server/index.mjs
