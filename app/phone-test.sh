# temporary: drives the app and prints small screenshots into the log
A=$ANDROID_HOME/platform-tools/adb
sudo apt-get install -y -q imagemagick >/dev/null 2>&1
shot() { sleep ${2:-4}; $A exec-out screencap -p > /tmp/$1.png; convert /tmp/$1.png -resize 360x -quality 60 /tmp/$1.jpg; echo "@@$1 $(base64 -w0 /tmp/$1.jpg)"; }
top() { $A shell dumpsys activity activities | grep -m1 topResumedActivity; }
tap() { $A shell input tap $1 $2; }
tail -3 /tmp/emu.log; $A shell wm size; $A shell dumpsys package com.google.android.webview | grep -m1 versionName
sleep 20; $A shell settings put global airplane_mode_on 1; $A shell cmd connectivity airplane-mode enable
$A shell input keyevent 82
APK=release; false && [ "$($A shell getprop ro.build.version.sdk)" = 36 ] && APK=debug
$A install app/android/app/build/outputs/apk/$APK/app-$APK.apk
$A logcat -c
$A shell am start -W -n com.pakistan3datlas.app/.MainActivity
at() { $A shell uiautomator dump /sdcard/u.xml >/dev/null; $A shell cat /sdcard/u.xml | tr '>' '\n' | grep -E "(text|content-desc)=\"$1" | grep -v 'bounds="\[0,0\]' | head -1 | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+' | grep -oE '[0-9]+' | paste -sd' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
go() { P=$(at "$1"); echo "tap $1 at $P"; [ -n "$P" ] && tap $P; }
shot launch 15; go "Got it"; sleep 1
go "Trade routes"; shot trade 1; $A shell input keyevent 4; shot back1 1; top
go "Trade routes"; sleep 1; go "Themes"; sleep 1; go "Night"; shot tradenight 2
$A shell input keyevent 4; sleep 1; go "Explore"; shot tradepanel 2; $A shell input keyevent 4; sleep 1; go "Relief map"; shot atlasnight 2; top
go "Menu"; sleep 1; go "Privacy"; shot privacy 2; $A shell input keyevent 4; shot back2 1; top
go "Trade routes"; sleep 1; go "Menu"; sleep 1; go "Report a mistake"; sleep 5; top
$A shell am start -n com.pakistan3datlas.app/.MainActivity >/dev/null; sleep 2
$A shell settings put system accelerometer_rotation 0; $A shell settings put system user_rotation 1; shot landscape 4; $A shell settings put system user_rotation 0; sleep 3
$A shell input keyevent 4; sleep 1; $A shell input keyevent 4; sleep 1; $A shell input keyevent 4; sleep 2; top
$A logcat -d | grep -iE 'FATAL|AndroidRuntime: (java|Caused)' | tail
