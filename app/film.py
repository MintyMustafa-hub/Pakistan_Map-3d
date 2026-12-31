import subprocess,time,sys,io,os
from PIL import Image,ImageChops
A=os.environ['ANDROID_HOME']+'/platform-tools/adb'
def sh(*a): return subprocess.run([A,'shell',*a],capture_output=True)
def grab():
    t=time.time(); raw=subprocess.run([A,'exec-out','screencap'],capture_output=True).stdout
    w,h=int.from_bytes(raw[:4],'little'),int.from_bytes(raw[4:8],'little'); return t,Image.frombytes('RGBA',(w,h),raw[-w*h*4:]).convert('RGB').resize((108,240)).crop((0,18,108,234))
def film(name,x,y,secs):
    _,before=grab(); subprocess.Popen([A,'shell','input','tap',str(x),str(y)]); t0=time.time(); f=[]
    while time.time()-t0<secs: f.append(grab())
    end=f[-1][1]
    def diff(a,b): return sum(1 for p in ImageChops.difference(a,b).convert('L').getdata() if p>24)
    first=next((t-t0 for t,i in f if diff(i,before)>150),None)
    done=next((t-t0 for t,i in f if diff(i,end)<60),None)
    print(f'FILM {sys.argv[1]} {name}: first change {first and round(first,1)} s, finished {done and round(done,1)} s, frames {len(f)}, changed {diff(before,end)}',flush=True)
for r in (1,2):
    film(f'to trade {r}',468,198,14); film(f'to atlas {r}',222,198,20)
film('to trade 3',468,198,14); film('trade panel',187,2259,14)
