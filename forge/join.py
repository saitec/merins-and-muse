import json,glob,os
p='../site/src/machines/sheets.json'; m=json.load(open(p)) if os.path.exists(p) else {}
for f in sorted(glob.glob('man/*.json')): m.update(json.load(open(f)))
json.dump(m,open(p,'w'),separators=(',',':')); print(len(m), {k:[round(x) for x in v['bounds']] for k,v in m.items()})
