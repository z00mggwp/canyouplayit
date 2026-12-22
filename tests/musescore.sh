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
<museScore version="3.01"><Plugin><path>$P/canyouplayit/canyouplayit.qml</path><load>1</load><SC><key>Ctrl+Shift+F8</key></SC></Plugin></museScore>
X
openbox &
"$M" "$PWD/tests/example.musicxml" > dist/window.txt 2>&1 &
# The first start asks about statistics and has a wizard
for i in $(seq 30); do
  sleep 2
  W=$(xdotool search --onlyvisible --name "." getwindowname %@ 2>/dev/null | sort -u | tr '\n' ';'); echo "$i: $W"
  case "$W" in *Wizard*) xdotool search --name "Wizard" windowactivate --sync key Escape; continue;; esac
  case "$W" in *xample*|*"Three Hands"*) [ $i -gt 8 ] && break;; esac
  [ $i -eq 5 ] && xdotool key Escape
done
import -window root dist/start.png
MAIN=$(xdotool search --onlyvisible --name "MuseScore 3" | head -1); [ -n "$MAIN" ] && xdotool windowactivate --sync "$MAIN"
xdotool key ctrl+shift+F8; sleep 5
if ! xdotool search --onlyvisible --name "Can You Play|canyouplayit|Plugin" >/dev/null; then
  find "$HOME" -name plugins.xml -printf '%p %s\n'; find "$HOME" -name plugins.xml -exec grep -A4 canyou {} + | head
  xdotool key alt+p; sleep 2; import -window root dist/menu.png; xdotool key Up; xdotool key Return; sleep 5
fi
import -window root dist/window.png
xdotool search --onlyvisible --name "." getwindowname %@ | sort -u
P=$(xdotool search --onlyvisible --name "Can You Play|canyouplayit|Plugin" | tail -1)
if [ -n "$P" ]; then
  xdotool windowmove "$P" 850 150; sleep 1; eval "$(xdotool getwindowgeometry --shell "$P")"; echo "plugin at $X $Y $WIDTH $HEIGHT"
  # The frame of the window counts twice in the answer of xdotool
  Y=$((Y - 20)); click() { xdotool mousemove $((X + $1)) $((Y + $2)) click 1; sleep 2; import -window root "dist/$3.png"; }
  click 200 170 chosen
  click $((WIDTH - 165)) $((HEIGHT - 37)) red
  click 280 $((HEIGHT - 37)) tenth
fi
exit 0
