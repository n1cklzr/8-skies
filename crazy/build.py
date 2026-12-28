#!/usr/bin/env python3
"""Makes the CrazyGames version out of the game: python3 crazy/build.py [file.zip]
Writes crazy.html, the page to try it on our own site (their toolkit runs in its practice mode there, with pretend adverts), and,
when a name is given, the zip that is uploaded in the CrazyGames Developer Portal (there the page is called index.html)."""
import os,re,sys,zipfile
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');rd=lambda n:open(os.path.join(R,n),encoding='utf8').read()
s=rd('index.html')
def cut(p,new='',n=1):
    global s
    s,k=re.subn(p,lambda m:new,s,flags=re.S)
    assert k>=n,p
for p in(r'<link rel="manifest"[^>]*>\n',r'<link rel="apple-touch-icon"[^>]*>\n',r'<meta name="(apple-mobile|mobile-web-app)[^>]*>\n',r'<script src="app\.js"></script>\n'):cut(p)
scripts=re.findall(r'<script (?:async )?src="([^"]+)"',s)
# the game's scripts wait until CrazyGames has answered, but are fetched in the meantime
s=re.sub(r'<script (?:async )?src="','<script type="game" src="',s)
cut('</head>','<script id="cgsdk" async src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n'+''.join(f'<link rel="preload" as="script" href="{f}">\n' for f in scripts)+'<link rel="preload" as="fetch" href="cars.bin" crossorigin>\n</head>')
cut('</body>','<script src="crazy.js"></script>\n</body>')
trial=s.replace('<head>\n','<head>\n<script>if(!/useLocalSdk/.test(location.search))location.replace(location.pathname+"?useLocalSdk=true"+location.search.replace("?","&"))</script>\n<meta name="robots" content="noindex">\n',1)
open(os.path.join(R,'crazy.html'),'w',encoding='utf8').write(trial)
if len(sys.argv)>1:
    files=eval(re.search(r'FILES=(\[.*?\]);',rd('sw.js'),re.S).group(1))
    files=[f for f in files if f not in('./','index.html','app.js','manifest.webmanifest','crazy.html','crazy.js','icons/icon-180.png','icons/icon-512.png')]+['crazy.js']
    with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        z.writestr('index.html',s)
        for f in files:z.write(os.path.join(R,f),f)
    print(len(files)+1,'files,',round(os.path.getsize(sys.argv[1])/1e6,2),'MB')
