# TEST ONLY. Prints small copies of the pictures in the build log, for whoever can read the log but not download files.
import base64, glob, io, os, sys
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    im = Image.open(f).convert('RGB'); im = im.resize((420, round(im.height * 420 / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=62, optimize=True); t = base64.b64encode(b.getvalue()).decode()
    print('PIC>' + os.path.basename(f)); [print('PIC|' + t[i:i + 3000]) for i in range(0, len(t), 3000)]; print('PIC<')
