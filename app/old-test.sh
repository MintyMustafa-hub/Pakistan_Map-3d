A=$ANDROID_HOME/platform-tools/adb
sudo apt-get install -y -q imagemagick >/dev/null 2>&1
shot() { $A exec-out screencap -p > /tmp/$1.png; convert /tmp/$1.png -resize 360x -quality 60 /tmp/$1.jpg; echo "@@$1 $(base64 -w0 /tmp/$1.jpg)"; }
$A root; sleep 5; $A wait-for-device; $A shell dumpsys package com.google.android.webview | grep -m1 versionName
sleep 25; $A install app/android/app/build/outputs/apk/debug/app-debug.apk
$A shell am start -W -n com.pakistan3datlas.app/.MainActivity | grep -E 'State|Time'
sleep 35; shot launch
P=$($A shell pidof com.pakistan3datlas.app); echo "APP $P"
R=$($A shell ps -A -o PID,NAME | grep 'webview:sandboxed' | awk '{print $1}' | head -1); echo "RENDERER $R"
$A shell top -H -b -n1 -m 8 -p $R | tail -9
$A shell top -H -b -n1 -m 6 -p $P | tail -7
for i in 1 2; do $A shell debuggerd -b $R | grep -A14 -E '"(Chrome|CrRenderer|binder|sandboxed|.*webview)' | head -40; sleep 3; done
$A forward tcp:9222 localabstract:webview_devtools_remote_$P; timeout 60 node app/dbg.mjs
sleep 60; shot later; $A shell top -H -b -n1 -m 4 -p $R | tail -5
$A logcat -d | grep -iE 'Capacitor/Console|chromium|webviewchromium|gralloc|Fatal|SIG' | grep "$P\|$R" | cut -c1-250 | tail -20
