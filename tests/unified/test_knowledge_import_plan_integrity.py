"""Canonical knowledge integrity across duplicate import and live plan reference."""
import copy,sqlite3,json
import pytest
from design_lab import knowledge_library as k, assistance_plan as a
class DB(sqlite3.Connection):
    def close(self):pass
STAMP='2026-12-23T00:00:00Z'
def setup():
    c=sqlite3.connect(':memory:',factory=DB);c.row_factory=sqlite3.Row;c.executescript(k._STATE.read_text());c.executescript(k._JUDGEMENT_STATE.read_text());lib=object.__new__(k.KnowledgeLibrary);lib._connect=lambda:c;return c,lib
def value(version='1',body='真实合成正文'):
    return dict(entry_type='PROMPT',title='合成提示',summary='fixture',domain_tags=['test'],task_tags=['test'],target_tools=['test'],body=body,applicability='synthetic',limits='synthetic',source={'sourceId':'fixture','version':version},related_capability_ids=[],recommended=True,imported_by='fixture',supersedes=None)
def seed(c,id,rev,val,corruption=None):
    f=k._fields(val,for_revision=False);d=k._document(id,rev,f,created_at=STAMP,created_by='fixture',supersedes=None);x=copy.deepcopy(d)
    if corruption=='body':x['body']='tampered'
    if corruption=='source':x['source']['version']='999'
    raw='{broken' if corruption=='syntax' else k._canonical(x)
    c.execute('INSERT OR IGNORE INTO knowledge_entry VALUES(?,?,?,?)',(id,None,STAMP,'fixture'));c.execute('INSERT INTO knowledge_entry_revision VALUES(?,?,?,?,?,?,?,?,?,?)',(id,rev,d['entry_type'],d['title'],d['summary'],d['content_sha256'],int(d['recommended']),d['created_at'],d['created_by'],raw));c.commit();return d
def canonical(c):return [tuple(r) for r in c.execute('SELECT * FROM knowledge_entry_revision ORDER BY entry_id,revision')]
@pytest.mark.parametrize('case',['duplicate','bad-body','bad-source','malformed-history','conflict','versioned','new'])
def test_import_integrity(case):
    c,l=setup();id=k._import_id('fixture','1')
    try:
        if case in ('duplicate','bad-body','bad-source','versioned','conflict'):
            seed(c,id,1,value(),{'bad-body':'body','bad-source':'source'}.get(case))
        if case=='malformed-history':
            other='kentry-'+'a'*32;seed(c,other,1,value('5'),'syntax');seed(c,other,2,value('6'))
        old=canonical(c)
        if case in ('bad-body','bad-source','malformed-history','conflict'):
            with pytest.raises(k.KnowledgeLibraryError) as caught:
                l.import_entry(value(body='different') if case=='conflict' else value('2') if case=='malformed-history' else value())
            assert caught.value.code==('KNOWLEDGE_IMPORT_VERSION_CONFLICT' if case=='conflict' else 'KNOWLEDGE_IMPORT_HISTORY_UNREADABLE')
            assert canonical(c)==old and not c.in_transaction
        else:
            r=l.import_entry(value('2') if case=='versioned' else value());assert r['outcome']=={'duplicate':'DUPLICATE','versioned':'VERSIONED','new':'CREATED'}[case],r['outcome']
            assert len(canonical(c))==len(old)+(case!='duplicate') and not c.in_transaction
            if case=='duplicate':assert r['entry']['body']==value()['body'] and canonical(c)==old
    finally:sqlite3.Connection.close(c)
@pytest.mark.parametrize('case',['current','bad-current','changed','bad-newer','missing'])
def test_plan_reference_integrity(case):
    c,l=setup();id=k._import_id('fixture','1')
    try:
        d=seed(c,id,1,value(),'body' if case=='bad-current' else None)
        if case in ('changed','bad-newer'):seed(c,id,2,value('2'),'source' if case=='bad-newer' else None)
        if case=='missing':id='kentry-'+'b'*32
        refs=[dict(kind='KNOWLEDGE',id=id,revision=1,sha256=d['content_sha256'])];p=object.__new__(a.AssistancePlans);before=canonical(c)
        status=p._live_references(c,'project-fixture',refs)[0][0];assert status['recorded_revision']==1 and status['recorded_sha256']==d['content_sha256'];assert status['state']=={'current':'CURRENT','bad-current':'MISSING','changed':'CHANGED','bad-newer':'MISSING','missing':'MISSING'}[case],status
        if case in ('bad-current','bad-newer','missing'):assert status['current_revision'] is None and status['current_sha256'] is None
        if case=='changed':assert status['current_revision']==2 and status['current_sha256']!=d['content_sha256']
        assert canonical(c)==before
    finally:sqlite3.Connection.close(c)

@pytest.mark.parametrize('corruption',[None,'body','source'])
def test_new_plain_reference_rejects_unreadable_current(corruption):
    c,l=setup();id=k._import_id('fixture','1')
    try:
        d=seed(c,id,1,value(),corruption)
        before=canonical(c)
        if corruption:
            with pytest.raises(a.AssistancePlanError) as caught:
                a._resolve_references(c,'project-fixture',[{'kind':'KNOWLEDGE','id':id}])
            assert caught.value.code=='ASSISTANCE_PLAN_REFERENCE_INTEGRITY_MISMATCH'
        else:
            assert a._resolve_references(c,'project-fixture',[{'kind':'KNOWLEDGE','id':id}])==[
                {'kind':'KNOWLEDGE','id':id,'revision':1,'sha256':d['content_sha256']}]
        assert canonical(c)==before
    finally:sqlite3.Connection.close(c)
