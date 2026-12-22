#!/bin/bash
# Runs the plugin in the real MuseScore 3.6 on the example, and takes a picture of its window
cd "$(dirname "$0")/.."
M=$PWD/squashfs-root/AppRun; mkdir -p dist
timeout 90 "$M" -p "$PWD/tests/run.qml" -o dist/out.mscz tests/example.musicxml > dist/said.txt 2>&1
grep -aoE "(PART|FOUND) .*" dist/said.txt | tee dist/found.txt
[ -s dist/found.txt ] || { tail -20 dist/said.txt; exit 1; }
diff <(sed 's/ *$//' dist/found.txt) tests/expected.txt || exit 1

D=$HOME/.local/share/MuseScore/MuseScore3; P=$HOME/Documents/MuseScore3/Plugins
mkdir -p "$D" "$P" "$HOME/.config/MuseScore"; cp -r canyouplayit "$P/"
cat > "$D/plugins.xml" <<X
<?xml version="1.0" encoding="UTF-8"?>
<museScore version="3.01"><Plugin><path>$P/canyouplayit/canyouplayit.qml</path><load>1</load><SC><key>F9</key></SC></Plugin></museScore>
X
cat > "$HOME/.config/MuseScore/MuseScore3.ini" <<X
[General]
ui\\application\\startup\\firstStart=false
ui\\application\\startup\\showStartCenter=false
ui\\application\\startup\\showTours=false
ui\\application\\startup\\showSplashScreen=false
application\\welcome\\showTours=false
X
"$M" "$PWD/tests/example.musicxml" > dist/window.txt 2>&1 &
openbox & sleep 25; import -window root dist/start.png
xdotool key Escape; sleep 1; xdotool key F9; sleep 6; import -window root dist/window.png
xdotool search --name "" getwindowname %@ 2>/dev/null | sort -u | grep . | head -20
exit 0
