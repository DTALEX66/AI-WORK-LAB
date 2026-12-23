"""Real loopback synthetic rights contract: optional fields may be omitted, strict gate retained."""
import http.client,json,secrets,threading
from pathlib import Path
from contextlib import closing
from design_lab.http_service import make_server
from design_lab.service import ProjectService
from design_lab.assurance import rights_ledger


def test_rights_optional_fields_closed_contract(tmp_path, monkeypatch):
    root=tmp_path/'synthetic-project'
    root.mkdir()
    (root/'AGENTS.md').write_text('# synthetic rights HTTP fixture',encoding='utf-8')
    monkeypatch.delenv('PROJECT_LOCAL_ROOT',raising=False)
    svc=ProjectService(root);project=svc.create_project('Synthetic rights fixture')['id']
    token=secrets.token_hex(32);server=make_server(svc,token,0)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();path=f'/api/projects/{project}/rights'
    def call(method,doc=None,raw=None):
     headers={'Authorization':'Bearer '+token}
     if method=='POST':headers['Content-Type']='application/json'
     with closing(http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=20)) as c:
      c.request(method,path,body=raw if raw is not None else json.dumps(doc) if doc is not None else None,headers=headers)
      r=c.getresponse();return r.status,json.loads(r.read())
    def d(i,**kwargs):
     return dict(decision_id=i,schemaVersion='design-lab/rights-decision/v1',use_scope='synthetic-scope',decision='DENIED',decided_by='Synthetic Tester',decided_at='2026-01-01T00:00:00Z',**kwargs)
    try:
     base=d('one'); first=call('POST',base);print('minimal HTTP',first,flush=True);assert first==(201,base)
     assert call('POST',d('one',territory=None,license_ref=None,note=None))==(201,base)
     optional=set(rights_ledger.optional_field_names());required=set(rights_ledger.required_field_names())
     for i,k in enumerate(sorted(optional)):
      value=d('opt'+str(i),**{k:'optional value'});assert call('POST',value)==(201,value)
     for k in sorted(required):
      value=d('missing');del value[k];status,err=call('POST',value);assert (status,err['error'])==(400,'INVALID_PROJECT_FIELDS')
     for k in ('unknown','supersedes','actor_kind','juror'):
      status,err=call('POST',d('bad',**{k:'bad'}));assert (status,err['error'])==(400,'INVALID_PROJECT_FIELDS')
     for k,v in [('territory',12),('license_ref',[]),('note',{}),('decision','FAKE'),('use_scope',' '),('decided_at','yesterday'),('decided_by','review-agent'),('decided_by',None)]:
      value=d('bad');value[k]=v;assert call('POST',value)[0]==400,(k,call('POST',value))
     assert call('POST',raw='{"decision_id":"x","decision_id":"y"}')[0]==400
     status,view=call('GET');assert status==200 and view['project_id']==project and view['decision_count']==4
     assert {x['decision_id'] for x in view['decisions']}=={'one','opt0','opt1','opt2'}
     print('PASS 4 synthetic records, required/optional/null replay/type/unknown/duplicate-key checks')
    finally:
     server.shutdown();server.server_close();thread.join(timeout=5)
