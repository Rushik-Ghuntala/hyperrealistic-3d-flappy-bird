#!/bin/sh
# art/out/*.png -> src/tex/*.webp
cd "$(dirname "$0")/out"
ffmpeg -loglevel error -y -i leaf_c.png -i leaf_n.png -filter_complex "[1]format=gbrp,extractplanes=b[a];[0][a]alphamerge" -frames:v 1 leaf_ca.png
cwebp -quiet -q 86 -alpha_q 90 -exact leaf_ca.png -o ../../src/tex/leaf.webp &
cwebp -quiet -q 88 -resize 2048 2048 leaf_n.png -o ../../src/tex/leafn.webp &
for f in rock bark peb moss;do cwebp -quiet -q 84 ${f}_c.png -o ../../src/tex/$f.webp & cwebp -quiet -q 88 ${f}_n.png -o ../../src/tex/${f}n.webp & done;wait

if [ -f jun_c.png ];then ffmpeg -loglevel error -y -i jun_c.png -i jun_n.png -filter_complex "[1]format=gbrp,extractplanes=b[a];[0][a]alphamerge" -frames:v 1 jun_ca.png
cwebp -quiet -q 86 -alpha_q 90 -exact jun_ca.png -o ../../src/tex/jun.webp;cwebp -quiet -q 86 -resize 2048 2048 jun_n.png -o ../../src/tex/junn.webp;fi
