"""A fixed knowledge detail must not display a corrupted revision as valid."""
import sqlite3
import json
import copy
import pytest
from design_lab import knowledge_library as k

class FixtureDB(sqlite3.Connection):
    def close(self):
        pass

ID='kentry-'+'a'*32
STAMP='2026-12-23T00:00:00Z'

def build(corrupt,rev):
    conn=sqlite3.connect(':memory:',factory=FixtureDB)
    conn.row_factory=sqlite3.Row
    conn.executescript(k._STATE.read_text())
    conn.executescript(k._JUDGEMENT_STATE.read_text())
    conn.execute('INSERT INTO knowledge_entry VALUES(?,?,?,?)',(ID,None,STAMP,'fixture'))
    for n in (1,2,3):
        fields=k._fields(dict(entry_type='PROMPT',title='fixture '+str(n),summary='synthetic',domain_tags=['test'],task_tags=['test'],target_tools=['test'],body='版本正文 '+str(n),applicability='synthetic',limits='synthetic',source={'sourceId':'fixture','version':str(n)},related_capability_ids=[],recommended=n==3),for_revision=n>1)
        doc=k._document(ID,n,fields,created_at=STAMP,created_by='fixture',supersedes=None)
        raw=k._canonical(doc)
        if n==rev:
            altered=copy.deepcopy(doc)
            if corrupt=='body': altered['body']='污染但保留旧摘要'
            elif corrupt=='source': altered['source']['allowedUsage']='伪造许可'
            elif corrupt=='identity': altered['knowledge_entry_id']='kentry-'+'b'*32
            elif corrupt=='number': altered['revision']=99
            elif corrupt=='row_meta': altered['recommended']=not altered['recommended']
            elif corrupt=='schema': altered['schemaVersion']='wrong'
            elif corrupt=='null': altered=None
            elif corrupt=='array': altered=['wrong']
            raw='{broken' if corrupt=='syntax' else json.dumps(altered,ensure_ascii=False,sort_keys=True)
        conn.execute('INSERT INTO knowledge_entry_revision VALUES(?,?,?,?,?,?,?,?,?,?)',(ID,n,doc['entry_type'],doc['title'],doc['summary'],doc['content_sha256'],int(doc['recommended']),doc['created_at'],doc['created_by'],raw))
    conn.execute('INSERT INTO knowledge_judgement VALUES(?,?,?,?,?,?,?,?,?)',('kjudge-'+'c'*32,ID,'RECOMMENDATION',1,'RECOMMENDED',None,'fixture','fixture',STAMP))
    conn.execute('INSERT INTO knowledge_judgement VALUES(?,?,?,?,?,?,?,?,?)',('kjudge-'+'d'*32,ID,'SOURCE_STATE',None,'ACTIVE',None,'fixture','fixture',STAMP))
    conn.commit()
    lib=object.__new__(k.KnowledgeLibrary)
    lib._connect=lambda:conn
    return lib,conn

def snapshot(conn):
    return [tuple(x) for x in conn.execute('SELECT * FROM knowledge_entry_revision ORDER BY revision')],[tuple(x) for x in conn.execute('SELECT * FROM knowledge_judgement ORDER BY rowid')],conn.total_changes

@pytest.mark.parametrize('corruption,rev',[(None,0),('body',1),('body',3),('source',1),('identity',3),('number',2),('row_meta',3),('schema',2),('null',2),('array',1),('syntax',3)])
def test_fixed_revision_never_substitutes_or_displays_corruption(corruption,rev):
    lib,conn=build(corruption,rev)
    before=snapshot(conn)
    try:
        d=lib.detail(ID)
        assert d['latest_revision']==3 and d['recommended_revision']==1 and d['recommendation_basis']=='recorded-judgement'
        assert d['source_state']['value']=='ACTIVE' and len(d['judgements'])==2
        assert [r['revision'] for r in d['revisions']]==[1,2,3]
        assert [r['readable'] for r in d['revisions']]==[not(corruption and x==rev) for x in (1,2,3)]
        assert d['unreadable_count']==int(bool(corruption))
        assert (d['current'] is None)==bool(corruption and rev==3)
        assert (d['recommended'] is None)==bool(corruption and rev==1)
        if d['current']: assert d['current']['body']=='版本正文 3'
        if d['recommended']: assert d['recommended']['body']=='版本正文 1'
        assert snapshot(conn)==before
    finally: sqlite3.Connection.close(conn)
