# para cada pedaleira: junta tudo em um HTML so e monta o .app dentro de um zip com permissao de execucao.  uso: python mac/build.py
import json,os,re,base64,zipfile,io,plistlib,hashlib,sys,time
from PIL import Image
VER='2.34'; os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.makedirs('dist',exist_ok=True); rd=lambda p:open(p,encoding='utf8').read()
def source(model, name):
    shared=os.path.join("common",name)
    return shared if os.path.isfile(shared) else os.path.join(model,name)

def build(LT,S,NAME,ASCII,FILE,ZIP,BID,EXE):
    h=rd(S+'index.html'); safe=lambda s:s.replace('</script','<\\/script').replace('<!--','<\\!--')
    css=rd(S+'app.css'); icon=open('mac/pkg/icon.png','rb').read()
    im=Image.open(io.BytesIO(icon)).convert('RGBA'); b=io.BytesIO(); im.resize((64,64),Image.LANCZOS).save(b,'PNG')
    h=h.replace('href="/icon.png"','href="data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()+'"',1)
    csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\'; style-src \'unsafe-inline\'; img-src data: blob:; worker-src blob:; media-src blob:; connect-src https://estudio-timbres.cantinho-rp.workers.dev https://generativelanguage.googleapis.com; form-action \'none\'; base-uri \'none\'">'
    h=h.replace('<meta charset="utf-8">','<meta charset="utf-8">'+csp,1)
    h=h.replace('<link rel="stylesheet" href="/app.css">','<style>\n'+css+'\n</style>',1)
    data={'ver':VER,'catalog':json.loads(rd(S+'catalog.json')),'drums':json.loads(rd(source(S,'drums.json')))}
    if LT: data['template']=rd(source(S,'template.txt')).strip()
    data.update(worker=rd(source(S,'engine/kmodel.js'))+'\n'+rd(source(S,'engine/calworker.js')),firmware=json.loads(rd(S+'firmware.json')))
    h=h.replace('<!--DATA-->','<script>window.APPDATA='+safe(json.dumps(data,ensure_ascii=False,separators=(',',':')))+';</script>',1)
    def js(m):
        n=m.group(1); p=S+n if n in('app.js','core.js','guard.js') else S+'engine/'+n
        return '<script'+(' type="module"' if 'type="module"' in m.group(0) else '')+'>\n'+safe(rd(source(S,p[len(S):])))+'\n</script>'
    h=re.sub(r'<script(?: type="module")? src="/([\w.]+)"></script>',js,h)
    left=re.findall(r'(?:src|href)="/[^"]*"',h); assert not left,left
    open('dist/'+FILE,'w',encoding='utf8',newline='\n').write(h); hb=h.encode()
    def chunk(tag,data):
        return tag.encode('ascii')+(8+len(data)).to_bytes(4,'big')+data
    sizes={'icp4':16,'icp5':32,'ic11':32,'ic12':64,'ic07':128,'ic08':256,'ic13':256,'ic09':512,'ic14':512,'ic10':1024}
    icons=[]
    for tag,n in sizes.items():
        png=io.BytesIO()
        im.resize((n,n),Image.LANCZOS).save(png,'PNG')
        icons.append(chunk(tag,png.getvalue()))
    ic=io.BytesIO(chunk('icns',b''.join(icons)))
    pl=plistlib.dumps({'CFBundleName':NAME,'CFBundleDisplayName':NAME,'CFBundleIdentifier':BID,'CFBundleVersion':VER,'CFBundleShortVersionString':VER,'CFBundlePackageType':'APPL','CFBundleExecutable':EXE,'CFBundleIconFile':'icon.icns','CFBundleInfoDictionaryVersion':'6.0','LSMinimumSystemVersion':'11.0','LSArchitecturePriority':['arm64','x86_64'],'LSRequiresNativeExecution':True,'LSUIElement':False,'NSHighResolutionCapable':True})
    A=ASCII+'.app/'
    with zipfile.ZipFile('dist/'+ZIP,'w',zipfile.ZIP_DEFLATED) as z:
        def put(n,b,mode):
            i=zipfile.ZipInfo(n,time.localtime()[:6]); i.create_system=3; i.external_attr=mode<<16|(0x10 if n.endswith('/') else 0); i.compress_type=zipfile.ZIP_DEFLATED if b else zipfile.ZIP_STORED; z.writestr(i,b)
        for d in ('','Contents/','Contents/MacOS/','Contents/Resources/'): put(A+d,b'',0o40755)
        put(A+'Contents/Info.plist',pl,0o100644); put(A+'Contents/PkgInfo',b'APPL????',0o100644); put(A+'Contents/MacOS/'+EXE,rd('mac/pkg/launcher.sh').replace('\r','').replace('@ASCII@',ASCII).replace('@NAME@',NAME).replace('@FILE@',FILE).replace('@VER@',VER).replace('@FEED@','lt-mac.txt' if LT else 'gp200-mac.txt').encode(),0o100755)
        put(A+'Contents/Resources/icon.icns',ic.getvalue(),0o100644); put(A+'Contents/Resources/'+FILE,hb,0o100644)
        put('Se o app nao abrir - '+FILE,hb,0o100644)
    print(ZIP,'html',len(hb),hashlib.sha256(hb).hexdigest()[:16])
build(False,'gp200/src/','Estúdio GP-200','Estudio GP-200','Estudio-GP200.html','Estudio-GP200-Mac.zip','br.estudio.gp200','estudio-gp200')
build(True,'src/','Estúdio LT','Estudio LT','Estudio-LT.html','Estudio-LT-Mac.zip','br.estudio.gp200lt','estudio-lt')
