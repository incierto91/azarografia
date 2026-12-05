"""Copia la opción de ícono elegida (config.json → icono, por omisión «a») a web/iconos/ con los nombres que usa el sitio:
icon-192.png, icon-512.png (any), icon-512-maskable.png, apple-touch-icon-180.png, favicon-32.png, favicon.ico, favicon.svg.
Uso: python3 iconos_elegir.py [a|b|c]   (antes: iconos.py e iconos_png.py)"""
import os,sys,json,shutil
from PIL import Image
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=os.path.join(B,"iconos_opciones");W=os.path.join(B,"web","iconos")
op=(sys.argv[1] if len(sys.argv)>1 else json.load(open(os.path.join(B,"config.json"))).get("icono","a")).lower()
os.makedirs(W,exist_ok=True)
for f in os.listdir(W): os.remove(os.path.join(W,f))
c=lambda a,b: shutil.copy(os.path.join(O,a),os.path.join(W,b))
c(f"opcion_{op}_any_192.png","icon-192.png");c(f"opcion_{op}_any_512.png","icon-512.png");c(f"opcion_{op}_512.png","icon-512-maskable.png")
c(f"opcion_{op}_180.png","apple-touch-icon-180.png");c(f"opcion_{op}_32.png","favicon-32.png");c(f"opcion_{op}_any.svg","favicon.svg")
im=Image.open(os.path.join(O,f"opcion_{op}_any_192.png")).convert("RGBA");im.save(os.path.join(W,"favicon.ico"),sizes=[(16,16),(32,32),(48,48)])
print("ícono elegido:",op,sorted(os.listdir(W)))
