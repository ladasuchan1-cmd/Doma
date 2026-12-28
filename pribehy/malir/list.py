"""Náhledový arch: python list.py vystup.png vyska id id …"""
import sys
from PIL import Image
v=int(sys.argv[2]); o=[Image.open(f'ven/{n}.png').convert('RGB') for n in sys.argv[3:]]; o=[i.resize((int(i.width*v/i.height),v),Image.LANCZOS) for i in o]
rady=[[]]; w=0
for i in o:
    if w+i.width>1500: rady.append([]); w=0
    rady[-1].append(i); w+=i.width+6
W=max(sum(i.width+6 for i in r) for r in rady); b=Image.new('RGB',(W,len(rady)*(v+6)),'white'); y=0
for r in rady:
    x=0
    for i in r: b.paste(i,(x,y)); x+=i.width+6
    y+=v+6
b.save(sys.argv[1]); print(b.size)
