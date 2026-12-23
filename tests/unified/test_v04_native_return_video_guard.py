"""Native supplement preflight must share the final video-result refusal, before storing bytes."""
import base64
from backend.core.binding import canonical_digest
from backend.core import video_return
from tests.unified.test_v04_design_loop import _handed_off_attempt, _design_result_document

def test_video_native_supplement_refused_before_blob(server):
    ctx=_handed_off_attempt(server,'video-native-refusal')
    path=f"/api/v1/attempts/{ctx['attempt_id']}"
    status,a=server.client.get(path); assert status==200
    task=server.unified.get_task(a['task_id'])
    # Synthetic storage fixture: no media byte decoding/FFprobe or professional evidence claimed.
    body=b'fixture-only video body; no media validation claim'
    ref={'role':video_return.VIDEO_ROLE,'media_type':video_return.VIDEO_MIME,'sha256':video_return.digest(body),'byte_size':len(body)}
    raw={**_design_result_document(ctx,'video-storage-fixture'),'returnedVideo':ref}
    r,_=server.unified.record_handoff_result(expected_revision=a['revision'],video_bytes=body,task_id=a['task_id'],attempt_id=a['attempt_id'],pack_id=None,subject_fingerprint=a['binding_sha256'],artifact_refs=[],content_sha256=canonical_digest(raw),raw=raw,data_origin='test',binding={'project_id':task['project_id'],'binding_sha256':a['binding_sha256']})
    native=b'gimp xcf v022\0synthetic opaque bytes'
    form={'confirmed':True,'file_format':'xcf','binding_sha256':a['binding_sha256'],'content_base64':base64.b64encode(native).decode(),'amend_result_id':r['result_id']}
    code,answer=server.client.post(path+'/attachments/editable-original',form)
    con=server.unified.conn
    present=con.execute("SELECT 1 FROM sqlite_master WHERE name='manual_native_returns' AND type='table'").fetchone()
    slots=tuple(con.execute('SELECT COUNT(*),COALESCE(SUM(length(body)),0) FROM manual_native_returns').fetchone()) if present else (0,0)
    candidate={k:answer['artifact'][k] for k in ('id','sha256')} if code==201 else {'id':'native-return-'+'0'*32,'sha256':'sha256:'+'0'*64}
    final=server.client.post(path+'/results',{'amend_result_id':r['result_id'],'editable_original_ref':candidate})
    print('registration',code,answer.get('error'),'slots',slots,'link',final[0],final[1].get('error'))
    assert (final[0],final[1]['error'])==(409,'VIDEO_RESULT_NATIVE_AMENDMENT_UNSUPPORTED')
    assert server.unified.get_result(r['result_id'])==r
    assert server.unified.read_result_video_bytes(r['result_id'])==body
    assert len(server.unified.list_results(attempt_id=a['attempt_id']))==1
    assert (code,answer.get('error'),slots)==(409,'VIDEO_RESULT_NATIVE_AMENDMENT_UNSUPPORTED',(0,0))
