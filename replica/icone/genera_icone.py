import re,json,sys
exec(open('replica/icone/mappa_icone.py').read())
LU=sys.argv[1]; OUT=sys.argv[2]
I={}
for n in sorted(set(M.values())):
    s=open(f"{LU}/{n}.svg").read()
    inner=s.split(">",2)[2] if s.startswith("<!--") else s.split(">",1)[1]
    inner=inner.rsplit("</svg>",1)[0]
    inner=re.sub(r"\s+"," ",inner).replace(" />","/>").replace("> <","><").strip()
    I[n]=inner
E={k:v for k,v in M.items()}
js=open('replica/icone/icone_tpl.js').read().replace("__I__",json.dumps(I,ensure_ascii=False)).replace("__E__",json.dumps(E,ensure_ascii=False)).replace("__D__",json.dumps(DOT,ensure_ascii=False))
open(OUT,"w").write(js); print(len(I),"icone",len(js),"byte")
