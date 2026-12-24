"""Check old evidence artifacts only; never promotes these to the R10 browser gate."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,json,sys
sha=lambda b:hashlib.sha256(b).hexdigest()
expected={'R7':'517fefcae530552eaedc046be926455b978e08af16d846b55e1b2d2435bc82b4','R8':'57ba4f474a643667731a0f12c8e6c2ea444799bd92eb1bf569dc52adda3a1869'}
paths=dict(zip(expected,map(Path,sys.argv[1:3])))
assert len(paths)==2,'supply R7 and R8 original evidence ZIP'
result={'scope':'historical real-browser evidence re-read, NOT current R10 run','stages':{},'blocking':['R10 independently verified final source only; no official final build and no same-version browser/host evidence','R7 targeted receipts without per-row source/bundle identity are historical supporting evidence, not admissible in new candidate batch','R8 initial browser receipts are not final R8 source evidence; master/detail geometry changed later','New full-Fit effective viewport and independent scrolling checks cannot be inferred from prior intersection-only screenshots.']}
for stage,p in paths.items():
 b=p.read_bytes();assert sha(b)==expected[stage],(stage,'wrong ZIP SHA')
 with ZipFile(p) as z:
  index=json.loads(z.read('evidence-index.json' if stage=='R7' else 'index.json'));rows=index['files'];assert len({x['path']for x in rows})==len(rows)
  for row in rows:assert sha(z.read(row['path']))==row['sha256'],(stage,row['path'])
  summary={'zip_sha256':sha(b),'member_checks':len(rows),'screenshots':sum(x['path'].endswith('.jpg') for x in rows)}
  def read(name):return json.loads(z.read(name))
  g=read('governance/receipt.json')['results'];assert len(g)==2 and all(len(x['actual'])==12 and len({r['id']for r in x['actual']})==12 and not(x['writes']or x['errors']or x['bad'])for x in g);summary['governance_test_records']={x['key']:len(x['actual']) for x in g}
  p=read('prompt/browser-receipt.json')['results'];assert len(p)==2 and all(x['actualRows']==2 and len(set(x['values']))==2 and not(x['writes']or x['errors']or x['bad'])for x in p);summary['fixed_prompt_records']={x['key']:x['actualRows'] for x in p}
  if stage=='R7':
   m=read('matrix-frozen/browser-receipt.json');assert m['bundle']==index['runtime_sha'] and m['cssSha']==index['css_sha'];r=m['rows'];assert len(r)==58 and len({(x['route'],x['key'])for x in r})==58
   for x in r:
    w,h=map(int,x['key'].split('x'));i=x['info'];assert i['top']==[0,0,w,56] and i['rail']==[0,56,80,h-56] and i['scroll'][0]<=i['scroll'][1] and i['route'][3]>100 and not(x['pageErrors']or x['writes']or x['badHttp']);assert '正在读回当前视图' not in i['visibleText'];assert f"matrix-frozen/{x['key']}-{x['route']}.jpg" in z.namelist()
   summary['same_version_matrix']=len(r);summary['bundle_sha']=m['bundle'];summary['css_sha']=m['cssSha']
   c=read('canvas/receipt.json')['results'];assert len(c)==2
   for x in c:
    a=x['actual'];assert len(a)==12 and len({r['id']for r in a})==12 and all(r['width']>0 and r['height']>0 and len(r['sha256'])==64 for r in a);assert x['boxSelected']==12 and x['peakFirstBatch']==2 and '12' in x['capText'] and '8' in x['capText'];assert len(x['cancelledRequests'])<=2 and set(x['offscreenReads']).issubset(x['visibleAtBatch']);assert not(x['writes']or x['errors']or x['bad'])
   summary['canvas_real_fixed_images']={x['key']:len(x['actual'])for x in c};summary['canvas_scope']='prior probe proved intersection visibility, content SHA and max2 requests; not new complete-fit coverage/overlay gate'
  else:
   rt=read('resource/browser-receipt.json');assert len(rt['rows'])==2
   for x in rt['rows']:assert x['knowledge']==6 and x['prompts']==3 and x['toolCount']==7 and len(x['rev'])==2 and x['rev'][0][1]!=x['rev'][1][1] and not(x['writes']or x['errs']or x['bad'])
   summary['resource_initial_r8']={x['key']:{'knowledge':x['knowledge'],'prompts':x['prompts'],'tool_registrations':x['toolCount'],'fixed_knowledge_revisions':len(x['rev'])}for x in rt['rows']};summary['initial_bundle_sha']=rt['bundle'];summary['initial_css_sha']=rt['css'];summary['status']='initial R8 browser only, later R8 changes compiled but not re-run'
  result['stages'][stage]=summary
print(json.dumps(result,indent=2,ensure_ascii=False))
