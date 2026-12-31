# temporary: drives the app and prints small screenshots into the log
A=$ANDROID_HOME/platform-tools/adb
sudo apt-get install -y -q imagemagick >/dev/null 2>&1
shot() { sleep ${2:-4}; $A exec-out screencap -p > /tmp/$1.png; convert /tmp/$1.png -resize 360x -quality 60 /tmp/$1.jpg; echo "@@$1 $(base64 -w0 /tmp/$1.jpg)"; }
top() { $A shell dumpsys activity activities | grep -m1 topResumedActivity; }
tap() { $A shell input tap $1 $2; }
tail -3 /tmp/emu.log; $A shell wm size; $A shell dumpsys package com.google.android.webview | grep -m1 versionName
sleep 20; $A shell settings put global airplane_mode_on 1; $A shell cmd connectivity airplane-mode enable
$A shell input keyevent 82
pip install -q pillow 2>&1 | tail -1
for V in old new old new; do
$A uninstall com.pakistan3datlas.app >/dev/null 2>&1; $A install /tmp/$V.apk
$A shell am start -W -n com.pakistan3datlas.app/.MainActivity | grep Total; sleep 35; $A shell input tap 540 759; sleep 3
python3 app/film.py $V
done
