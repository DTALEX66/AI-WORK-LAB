import json, ast
from pathlib import Path
import pytest
from scripts import verify_isolated_install as verify

def test_checkpoint_is_not_final_and_tracks_each_observed_stage(tmp_path):
    final = tmp_path / 'verify-report.json'
    progress = tmp_path / 'verify-report.json.run.in-progress.json'
    verify.publish_report(final, {'overall':'PASS','old':True})
    before = final.read_bytes()
    report={'overall':'PASS','finished_at':'prior','legacy_stage_results':{'installed':{'exit_code':0}}}
    rows=[{'id':'legacy-regression','class':'installed-behavior','verdict':'PASS'}]
    verify.checkpoint_report(progress,report,rows,['legacy-regression'])
    r=json.loads(progress.read_text()); assert r['overall']=='IN_PROGRESS' and r['complete'] is False
    assert 'finished_at' not in r and r['legacy_stage_results']['installed']['exit_code']==0
    assert r['by_class']['installed-behavior']['pass']==1 and final.read_bytes()==before
    rows.append({'id':'source-audit-in-clean-checkout','class':'source-audit','verdict':'BLOCKED'})
    verify.checkpoint_report(progress,report,rows,['legacy-regression','source-audit-in-clean-checkout'])
    r=json.loads(progress.read_text()); assert r['failed_required']==r['blocked']==['source-audit-in-clean-checkout']
    assert final.read_bytes()==before

def test_replace_failure_preserves_previous_atomic_receipt(tmp_path,monkeypatch):
    path=tmp_path/'verify-report.json'; verify.publish_report(path,{'overall':'FAIL','prior':True}); before=path.read_bytes()
    def fail(*args): raise OSError('PLANTED_ATOMIC_REPLACE_FAILURE')
    monkeypatch.setattr(verify.os,'replace',fail)
    with pytest.raises(OSError,match='PLANTED_ATOMIC_REPLACE_FAILURE'): verify.publish_report(path,{'overall':'PASS'})
    assert path.read_bytes()==before
    assert len(list(tmp_path.glob('.verify-report.json.*.tmp')))==1

def test_legacy_required_record_precedes_mixed_and_final_precedes_cleanup():
    src=Path(verify.__file__).read_text(encoding='utf-8')
    ast.parse(src)
    assert src.index('record_and_checkpoint("legacy-regression", "PASS"')<src.index('installed = run_regression(python, workdir / "regression-installed"')
    assert src.index('publish_report(report_path, report)')<src.index('settled = store.settle_task(')

def test_real_child_interruption_preserves_nonfinal_checkpoint(tmp_path):
    import subprocess, sys, time, os
    progress=tmp_path/'interrupt.in-progress.json'
    final=tmp_path/'verify-report.json'
    verify.publish_report(final,{'overall':'PASS','prior':True})
    before=final.read_bytes()
    code=("from scripts.verify_isolated_install import checkpoint_report;"
          "from pathlib import Path;import sys,time;"
          "checkpoint_report(Path(sys.argv[1]),{},[{'id':'one','class':'installed-behavior','verdict':'PASS'}],['one']);"
          "print('CHECKPOINT_READY',flush=True);time.sleep(60)")
    child=subprocess.Popen([sys.executable,'-B','-c',code,str(progress)],
                           env={**os.environ,'PYTHONPATH':str(Path(verify.__file__).resolve().parents[1])},
                           stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        deadline=time.monotonic()+10
        while not progress.exists() and child.poll() is None and time.monotonic()<deadline: time.sleep(.05)
        assert progress.is_file()
        child.terminate()
        assert child.wait(timeout=10)!=0
        r=json.loads(progress.read_text())
        assert r['overall']=='IN_PROGRESS' and r['complete'] is False and r['checks'][0]['id']=='one'
        assert final.read_bytes()==before
    finally:
        if child.poll() is None: child.kill();child.wait(timeout=10)
