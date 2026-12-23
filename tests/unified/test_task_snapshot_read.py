"""Committed read view: independent WAL connections, no shared writer cursor."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
from backend.core.unified_store import UnifiedStore

def task(store):
    p=store.register_project(source="work", display_name="snapshot fixture", data_origin="test")
    t=store.create_task(project_id=p["project_id"],kind="work",title="fixed task",input_refs=[],acceptance={},data_origin="test")
    return t["task_id"]

def test_committed_snapshot_separate_from_writer(tmp_path):
    p=tmp_path/"snapshot #% file.sqlite";w=UnifiedStore(p)
    try:
        tid=task(w)
        w.conn.execute("BEGIN")
        w.conn.execute("UPDATE tasks SET title=? WHERE task_id=?",("not committed",tid))
        assert w.get_task(tid)["title"]=="not committed"
        assert w.read_task_snapshot(tid)["title"]=="fixed task"
        w.conn.rollback()
        assert w.read_task_snapshot(tid)["title"]=="fixed task"
        assert w.read_task_snapshot("0"*32) is None
        r=UnifiedStore.open_readonly(p)
        try:assert r.get_task(tid)["task_id"]==tid
        finally:r.close()
    finally:w.close()

def test_simultaneous_committed_snapshots(tmp_path):
    w=UnifiedStore(tmp_path/"wal.sqlite");tid=task(w)
    def write():
        for i in range(20):
            a,_=w.create_attempt(tid,idempotency_key="new"+str(i),execution_mode="MANUAL_COPY",data_origin="test")
            w.set_task_lifecycle(tid,"ACTIVE",current_attempt_id=a["attempt_id"])
    barrier=Barrier(3)
    def read():
        barrier.wait(5);seen=0
        for _ in range(30):
            t=w.read_task_snapshot(tid)
            if t["current_attempt_id"]:
                assert t["current_attempt_id"] in {a["attempt_id"] for a in t["attempts"]}
                seen+=1
            assert all(x["task_id"]==tid for x in t["attempts"])
        return seen
    try:
        with ThreadPoolExecutor(max_workers=3) as ex:
            a=ex.submit(read);b=ex.submit(read)
            barrier.wait(5);write()
            a.result(20);b.result(20)
        assert len(w.read_task_snapshot(tid)["attempts"])==20
    finally:w.close()
