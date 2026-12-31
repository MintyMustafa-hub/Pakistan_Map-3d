# temporary: drives the app and prints small screenshots into the log
A=$ANDROID_HOME/platform-tools/adb
sudo apt-get install -y -q imagemagick >/dev/null 2>&1
shot() { sleep ${2:-4}; $A exec-out screencap -p > /tmp/$1.png; convert /tmp/$1.png -resize 360x -quality 60 /tmp/$1.jpg; echo "@@$1 $(base64 -w0 /tmp/$1.jpg)"; }
top() { $A shell dumpsys activity activities | grep -m1 topResumedActivity; }
tap() { $A shell input tap $1 $2; }
tail -3 /tmp/emu.log; $A shell wm size; $A shell dumpsys package com.google.android.webview | grep -m1 versionName
sleep 20; $A shell settings put global airplane_mode_on 1; $A shell cmd connectivity airplane-mode enable
$A shell input keyevent 82
APK=debug; false && [ "$($A shell getprop ro.build.version.sdk)" = 36 ] && APK=debug
$A install app/android/app/build/outputs/apk/$APK/app-$APK.apk
$A logcat -c
$A shell am start -W -n com.pakistan3datlas.app/.MainActivity
at() { $A shell uiautomator dump /sdcard/u.xml >/dev/null; $A shell cat /sdcard/u.xml | tr '>' '\n' | grep -E "(text|content-desc)=\"$1" | grep -v 'bounds="\[0,0\]' | head -1 | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+' | grep -oE '[0-9]+' | paste -sd' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
go() { P=$(at "$1"); echo "tap $1 at $P"; [ -n "$P" ] && tap $P; }
sleep 45; P=$($A shell pidof com.pakistan3datlas.app); $A forward tcp:9222 localabstract:webview_devtools_remote_$P; timeout 170 node app/perf.mjs
$A shell am force-stop com.pakistan3datlas.app; $A shell am start -n com.pakistan3datlas.app/.MainActivity >/dev/null; sleep 25
tap 468 198; shot trade 4; tap 187 2259; shot panel 5; $A shell input keyevent 4; sleep 3
tap 903 198; sleep 4; tap 300 2010; sleep 4; $A shell input keyevent 4; shot tradenight 4
$A shell input keyevent 4; shot atlasnight 4; top
