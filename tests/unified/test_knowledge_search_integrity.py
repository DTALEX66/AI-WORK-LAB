import sqlite3,json
from design_lab import knowledge_library as k
class FixtureDB(sqlite3.Connection):
    def close(self):pass
ID='kentry-'+'a'*32; GOOD='kentry-'+'f'*32; STAMP='2026-12-23T00:00:00Z'
def test_search_integrity():
    c=sqlite3.connect(':memory:',factory=FixtureDB);c.row_factory=sqlite3.Row;c.executescript(k._STATE.read_text());c.executescript(k._JUDGEMENT_STATE.read_text());lib=object.__new__(k.KnowledgeLibrary);lib._connect=lambda:c
    def fields(title,body):return k._fields(dict(entry_type='PROMPT',title=title,summary='synthetic',domain_tags=['test'],task_tags=['test'],target_tools=['test'],body=body,applicability='synthetic',limits='synthetic',source={'sourceId':'fixture'},related_capability_ids=[],recommended=True),for_revision=False)
    c.execute('INSERT INTO knowledge_entry VALUES(?,?,?,?)',(ID,None,STAMP,'fixture'));c.execute('INSERT INTO knowledge_entry VALUES(?,?,?,?)',(GOOD,None,STAMP,'fixture'))
    try:
        for n in (1,2,3):
            doc=k._document(ID,n,fields('fixture '+str(n),'版本正文 '+str(n)),created_at=STAMP,created_by='fixture',supersedes=None);raw=doc.copy()
            if n==3:raw['body']='污染但保留旧摘要';raw['source']={**doc['source'],'license':'forged','licenseStatus':'reviewed'}
            c.execute('INSERT INTO knowledge_entry_revision VALUES(?,?,?,?,?,?,?,?,?,?)',(ID,n,doc['entry_type'],doc['title'],doc['summary'],doc['content_sha256'],int(doc['recommended']),doc['created_at'],doc['created_by'],k._canonical(raw)))
        lib._write_revision(c,GOOD,1,fields('干净标题','合成正常内容'),created_by='fixture',supersedes=None);c.execute('INSERT INTO knowledge_entry_fts VALUES(?,?,?,?,?,?,?)',(ID,3,'fixture 3','synthetic','污染但保留旧摘要','test','test'));c.commit()
        ids=lambda r:{x['knowledge_entry_id'] for x in r['entries']}
        browse=lib.search();assert ids(browse)=={ID,GOOD};bad=next(x for x in browse['entries'] if x['knowledge_entry_id']==ID);assert bad['revision']==3 and bad['title']=='fixture 3';assert bad['license']==bad['source_version']==k.UNKNOWN and bad['license_status']=='unknown' and not bad['target_tools'];assert '不可读' in bad['summary'] and any('不可读' in x for x in browse['does_not_say'])
        assert not lib.search(query='污染')['entries'];assert not lib.search(query='保留旧')['entries'];assert ID in ids(lib.search(query='fixture 3'));assert ids(lib.search(target='test'))=={GOOD}
        before=list(map(tuple,c.execute('SELECT * FROM knowledge_entry_revision ORDER BY entry_id,revision')));r=lib.rebuild_index();assert r['indexed']==1 and r['index']['rows']==2 and r['index']['indexed']==1;assert [x[0] for x in c.execute('SELECT entry_id FROM knowledge_entry_fts')]==[GOOD];assert list(map(tuple,c.execute('SELECT * FROM knowledge_entry_revision ORDER BY entry_id,revision')))==before;assert ids(lib.search())=={ID,GOOD}
    finally:sqlite3.Connection.close(c)
if __name__=='__main__':test_search_integrity();print('PASS six search/rebuild invariants')
