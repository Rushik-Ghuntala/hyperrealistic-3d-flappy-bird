#!/bin/sh
# sculpt -> groom and bake in Blender -> game files. art/fauna.sh deer fox ... (default: all)
cd "$(dirname "$0")/.."; B=/Applications/Blender.app/Contents/MacOS/Blender
one(){ [ -n "$SCULPTED" ] || node art/fauna.mjs $1 >/dev/null; KIND=$1 $B -b --python art/fauna.py 2>&1 | grep -E "DONE|Error|error|line [0-9]" ; cwebp -quiet -q 84 art/out/an_$1_c.png -o src/tex/fauna/$1_c.webp; cwebp -quiet -q 82 art/out/an_$1_n.png -o src/tex/fauna/$1_n.webp; }
i=0;for k in ${@:-deer fox bear rabbit capy duck duckling swan turtle frog finch macaw egret fish};do one $k & i=$((i+1));[ $((i%2)) = 0 ] && wait;done;wait
