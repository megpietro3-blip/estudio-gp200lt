# arquivos da atualizacao pelo proprio programa, para o ramo "atualizacoes". Rode depois do mac/build.py.  uso: python mac/pacotes.py
import re,os,zipfile,hashlib
from pathlib import Path
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); rd=lambda p:open(p,encoding='utf8').read()
VER=re.search(r"VER='([\d.]+)'",rd('mac/build.py')).group(1); LEVEL=re.search(r'const int Level = (\d+)',rd('host/Program.cs')).group(1)
assert 'AssemblyVersion("%s.0.0")'%VER in rd('host/Program.cs'),'a versao do Program.cs e a do mac/build.py sao diferentes'
for exe in ('EstudioLT.exe','EstudioGP200.exe'): assert ('%s.0.0'%VER).encode('utf-16-le') in open('dist/'+exe,'rb').read(),'dist/%s nao e a versao %s: rode o build.ps1 antes'%(exe,VER)
O='dist/atualizacoes'; os.makedirs(O,exist_ok=True); ps=rd('build.ps1'); lst=lambda t:re.findall(r"'([\w.\\]+)'",t)
base=lst(re.search(r'\$base=@\((.*?)\)\n',ps,re.S).group(1)); more,mais=map(lst,re.findall(r"\(\$base\+@\((.*?)\)\)",ps))
def put(feed,name,b,nivel=LEVEL): open(O+'/'+name,'wb').write(b); open(O+'/'+feed,'w',newline='\n').write('%s %s %s %s\n'%(VER,nivel,name,hashlib.sha256(b).hexdigest())); print(feed,name,len(b))
for feed,S,files,name in (('lt-win.txt','src/',base+more,'lt-win-%s.zip'),('gp200-win.txt','gp200/src/',base+mais,'gp200-win-%s.zip')):
    p=O+'/tmp'
    with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z:
        for f in files+['icon.png']:
            path=Path('common',f.replace('\\','/')); path=path if path.is_file() else Path(S,f.replace('\\','/'))
            b=(Path('host/icon.png') if f=='icon.png' else path).read_bytes(); z.writestr(zipfile.ZipInfo(f.split('\\')[-1],(2026,1,1,0,0,0)),b,zipfile.ZIP_DEFLATED)
    b=open(p,'rb').read(); os.remove(p); put(feed,name%VER,b)
for feed,exe,name in (('lt-win-exe.txt','EstudioLT.exe','lt-win-exe-%s.zip'),('gp200-win-exe.txt','EstudioGP200.exe','gp200-win-exe-%s.zip')):   # o programa inteiro, para quem ja tem a 2.17 ou mais nova
    p=O+'/tmp'
    with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z: z.writestr(zipfile.ZipInfo(exe,(2026,1,1,0,0,0)),open('dist/'+exe,'rb').read(),zipfile.ZIP_DEFLATED)
    b=open(p,'rb').read(); os.remove(p); put(feed,name%VER,b)
for feed,f,name in (('lt-mac.txt','Estudio-LT.html','lt-mac-%s.html'),('gp200-mac.txt','Estudio-GP200.html','gp200-mac-%s.html')): put(feed,name%VER,open('dist/'+f,'rb').read(),'1')   # no Mac a pagina inteira e trocada: o nivel do .exe nao vale la
