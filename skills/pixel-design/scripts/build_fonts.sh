#!/bin/sh
# Rebuild the four bundled fonts from their ASCII sources.
cd "$(dirname "$0")/.." || exit 1
b="python3 scripts/build_font.py"
$b assets/src/px-text.txt assets/fonts/px-text.woff2 --name "PX Text" &&
$b assets/src/px-text.txt assets/fonts/px-text-bold.woff2 --name "PX Text" --bold &&
$b assets/src/px-poster.txt assets/fonts/px-poster.woff2 --name "PX Poster" --rows 10 --caps --space 4 &&
$b assets/src/px-poster.txt assets/fonts/px-poster-outline.woff2 --name "PX Poster Outline" --rows 10 --caps --space 4 --outline
