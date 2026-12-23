"""A historical test verdict is immutable; current fixed video bytes still must verify."""
import pytest
from backend.core.binding import canonical_digest
from backend.core import video_return
from backend.core.unified_store import StoreError
from tests.unified.test_v04_design_loop import _handed_off_attempt,_design_result_document

def test_current_video_fixed_evidence_corruption_and_recovery(server):
    db=server.unified; body=b'fixture-only video body; no media validation claim'
    def make(tag):
        ctx=_handed_off_attempt(server,tag,professional_required=False)
        status,a=server.client.get(f"/api/v1/attempts/{ctx['attempt_id']}"); assert status==200
        t=db.get_task(a['task_id']); assert not t['professional_required']
        # synthetic fixture bytes and test-only verdict; this is not FFprobe or a human's signoff.
        ref={'role':video_return.VIDEO_ROLE,'media_type':video_return.VIDEO_MIME,'sha256':video_return.digest(body),'byte_size':len(body)}
        raw={**_design_result_document(ctx,tag),'returnedVideo':ref}
        r,_=db.record_handoff_result(expected_revision=a['revision'],video_bytes=body,task_id=a['task_id'],attempt_id=a['attempt_id'],pack_id=None,subject_fingerprint=a['binding_sha256'],artifact_refs=[],content_sha256=canonical_digest(raw),raw=raw,data_origin='test',binding={'project_id':t['project_id'],'binding_sha256':a['binding_sha256']})
        return t,r,ref
    t,r,ref=make('video-current-integrity'); other,other_result,_=make('video-same-hash-other')
    verdict=db.record_verification(result_id=r['result_id'],axis='technical',outcome='PASS',subject_fingerprint=r['content_sha256'],evidence_refs=[ref['sha256']],data_origin='test',checks={'returned_video_bytes_verified':True},current_validity='CURRENT')
    db.set_task_lifecycle(t['task_id'],'COMPLETED'); original=db.get_result(r['result_id'])
    url=f"/api/v1/tasks/{t['task_id']}/completion"; vurl=f"/api/v1/results/{r['result_id']}?view=returned-video"
    assert server.client.get(url)[1]['supported'] is True
    assert server.client.get(vurl)[0]==200
    for mode in ('corrupt','missing','restore'):
        if mode=='corrupt':db.conn.execute('UPDATE result_video_returns SET bytes=? WHERE result_id=?',(b'!'*len(body),r['result_id']))
        elif mode=='missing':db.conn.execute('DELETE FROM result_video_returns WHERE result_id=?',(r['result_id'],))
        else:db.conn.execute('INSERT INTO result_video_returns(result_id,bytes) VALUES (?,?)',(r['result_id'],body))
        db.conn.commit(); before=db.conn.total_changes
        rc=server.client.get(vurl)[0];status,support=server.client.get(url);direct=db.completion_support(t['task_id']);assert status==200
        faults=[x for x in db.integrity_report()['problems'] if x['kind']=='COMPLETION_UNSUPPORTED' and x['id']==t['task_id']]
        print(mode,rc,support['supported'],direct['supported'],support['historical_fact'],bool(faults))
        assert db.conn.total_changes==before
        assert db.read_result_video_bytes(other_result['result_id'])==body
        assert db.get_result(r['result_id'])==original and db.get_verification(verdict['verification_id'])==verdict and db.get_task(t['task_id'])['lifecycle']=='COMPLETED'
        if mode!='restore':
            assert (rc,support['supported'],direct['supported'],support['historical_fact'],bool(faults))==(422,False,False,True,True)
            assert support['chain']['returned_video_validity']=='UNVERIFIABLE'
            with pytest.raises(StoreError,match='COMPLETION_UNSUPPORTED'):db.set_task_lifecycle(t['task_id'],'COMPLETED')
            assert db.conn.total_changes==before
        else:
            assert (rc,support['supported'],direct['supported'],bool(faults))==(200,True,True,False)
            assert support['chain']['returned_video_validity']=='CURRENT'
