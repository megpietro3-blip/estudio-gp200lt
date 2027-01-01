import io, plistlib, zipfile
from PIL import Image
for model in ('LT','GP200'):
    with zipfile.ZipFile('dist/Estudio-'+model+'-Mac.zip') as z:
        root=next(p for p in z.namelist() if p.endswith('.app/Contents/'))
        info=plistlib.loads(z.read(root+'Info.plist'))
        assert not info['LSUIElement']
        icon=Image.open(io.BytesIO(z.read(root+'Resources/'+info['CFBundleIconFile'])))
        sizes={w*scale for w,h,scale in icon.info['sizes']}
        assert {16,32,64,128,256,512,1024} <= sizes, sizes
        launcher=z.read(root+'MacOS/'+info['CFBundleExecutable'])
        assert b'open -W -na' in launcher
        assert b'xattr' not in launcher and b'com.apple.quarantine' not in launcher
        print(model, sorted(sizes))
