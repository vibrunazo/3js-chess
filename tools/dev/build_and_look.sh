#!/usr/bin/env bash
# tools/dev/build_and_look.sh <village[.piece]> [lineup query] : build in Blender, then screenshot into .scratch/
v=$1; q=${2:-}; o="${BLENDER:-blender}"
"$o" -b --factory-startup --python-exit-code 1 --python tools/blender/build.py -- $v 2>&1 | grep -E "BUILT|Error|error:|File|assert|not in the kit"
node tools/dev/shot.mjs "tools/dev/lineup.html?v=${v%%.*}$q" ".scratch/${v%%.*}.png" 1500 ${H:-460}
