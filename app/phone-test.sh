# temporary: drives the app and prints small screenshots into the log
A=$ANDROID_HOME/platform-tools/adb
sudo apt-get install -y -q imagemagick >/dev/null 2>&1
shot() { sleep ${2:-4}; $A exec-out screencap -p > /tmp/$1.png; convert /tmp/$1.png -resize 360x -quality 60 /tmp/$1.jpg; echo "@@$1 $(base64 -w0 /tmp/$1.jpg)"; }
top() { $A shell dumpsys activity activities | grep -m1 topResumedActivity; }
tap() { $A shell input tap $1 $2; }
tail -3 /tmp/emu.log; $A shell wm size; $A shell dumpsys package com.google.android.webview | grep -m1 versionName
sleep 20; $A shell settings put global airplane_mode_on 1; $A shell cmd connectivity airplane-mode enable
$A shell input keyevent 82
APK=release; [ "$($A shell getprop ro.build.version.sdk)" = 36 ] && APK=debug
$A install app/android/app/build/outputs/apk/$APK/app-$APK.apk
$A logcat -c
$A shell am start -W -n com.pakistan3datlas.app/.MainActivity
shot launch 15; top
$A logcat -d | grep -iE 'Capacitor|chromium|cr_|WebGL|GLES|ANR' | cut -c1-260 | tail -40
if [ $APK = debug ]; then P=$($A shell pidof com.pakistan3datlas.app); $A forward tcp:9222 localabstract:webview_devtools_remote_$P; timeout 60 node app/dbg.mjs; fi
shot later 45; $A shell top -b -n1 -m 6 | tail -7
$A shell uiautomator dump /sdcard/u.xml >/dev/null; $A shell cat /sdcard/u.xml | grep -oE 'text="[^"]+"[^>]*bounds="[^"]+"' | sed -E 's/" .*bounds=/ /' | head -60
at() { $A shell uiautomator dump /sdcard/u.xml >/dev/null; $A shell cat /sdcard/u.xml | tr '>' '\n' | grep -E "(text|content-desc)=\"$1" | grep -v 'bounds="\[0,0\]' | head -1 | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+' | grep -oE '[0-9]+' | paste -sd' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
go() { P=$(at "$1"); echo "tap $1 at $P"; [ -n "$P" ] && tap $P; }
go "Got it"; sleep 1; go "Themes"; shot themes
go "Night"; shot night; $A shell input keyevent 4; shot back1 2; top
go "Explore"; shot explore; go "Find a place"; $A shell input text Quetta; shot keyboard
$A shell input keyevent 4; sleep 1; $A shell input keyevent 4; shot back2 2; top
go "Menu"; shot menu 2; go "Privacy"; shot privacy; $A shell input keyevent 4; shot back3; top
go "Trade routes"; shot trade 8; $A shell input keyevent 4; shot back4 6; top
go "Menu"; sleep 1; go "Report a mistake"; sleep 5; top; $A shell am start -n com.pakistan3datlas.app/.MainActivity >/dev/null; sleep 2
$A shell input keyevent 4; sleep 1; $A shell input keyevent 4; sleep 3; top
$A shell am start -n com.pakistan3datlas.app/.MainActivity >/dev/null; $A shell settings put system accelerometer_rotation 0; $A shell settings put system user_rotation 1; shot landscape 6
$A logcat -d | grep -iE 'Console|FATAL|AndroidRuntime: (java|Caused)' | cut -c1-220 | tail -40
