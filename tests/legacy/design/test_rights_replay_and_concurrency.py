"""Synthetic rights ledger identity and transaction regressions; no service/host/real rights."""
import sqlite3
import threading
import uuid

import pytest
from types import SimpleNamespace

from design_lab import rights_review
from design_lab.assurance import rights_ledger
from design_lab.runtime.state_resources import state_schema


def _doc(name, decision='DENIED', **optional):
    return dict(schemaVersion='design-lab/rights-decision/v1',
                decision_id=name, use_scope='synthetic-scope', decision=decision,
                decided_by='Synthetic Tester', decided_at='2026-01-01T00:00:00Z',
                **optional)


def _open(uri, timeout=2):
    c = sqlite3.connect(uri, uri=True, timeout=timeout)
    c.row_factory = sqlite3.Row
    c.execute('PRAGMA foreign_keys=ON')
    return c


def _state(uri):
    c = _open(uri)
    c.executescript(state_schema('design-lab-state-assets-v1.sql').read_text())
    c.executescript(state_schema('design-lab-state-rights-v1.sql').read_text())
    c.executemany('INSERT INTO project VALUES(?,?,?)',
                  [(p, p, '2026-01-01T00:00:00Z') for p in ('A', 'B')])
    c.commit()
    return c


def _uri():
    if sqlite3.sqlite_version_info < (3, 36, 0):
        pytest.skip('SQLite memdb VFS unavailable; disk transaction regression remains')
    return 'file:/synthetic-rights-' + uuid.uuid4().hex + '?vfs=memdb'


def _review(connection):
    # Real facade/ledger; only project lookup and opening are isolated to synthetic DB.
    service = SimpleNamespace(paths=None, get_project=lambda p: p in ('A', 'B'))
    review = rights_review.RightsReview(service)
    review._connect = connection
    return review


def _rows(c):
    return [tuple(row) for row in c.execute(
        'SELECT decision_id,project_id,supersedes,actor_kind,document_json '
        'FROM rights_decision ORDER BY decision_id')]


def _call(fn):
    try:
        return ('OK', fn())
    except rights_review.RightsReviewError as e:
        return ('REFUSED', e.status, e.code)
    except rights_ledger.RightsLedgerError as e:
        return ('REFUSED', e.code)


def test_replay_identity_and_historical_replay():
    uri = _uri()
    with _state(uri) as c:
        for i in ('prior-A1', 'prior-A2'):
            rights_ledger.record(c, project_id='A', document=_doc(i, 'APPROVED'))
        rights_ledger.record(c, project_id='B', document=_doc('prior-B', 'APPROVED'))
        review = _review(lambda: _open(uri))
        payload = _doc('one-id', note=None)
        original = review.record('A', payload, supersedes='prior-A1')
        assert 'note' not in original
        before = _rows(c)
        assert review.record('A', _doc('one-id'), supersedes='prior-A1') == original
        for project, previous, document in [
            ('B', 'prior-A1', payload), ('B', None, payload), ('B', 'prior-B', payload),
            ('A', None, payload), ('A', 'prior-A2', payload),
            ('A', 'prior-A1', dict(payload, decision='APPROVED')),
        ]:
            assert _call(lambda: review.record(project, document, supersedes=previous)) == (
                'REFUSED', 409, 'RIGHTS_DECISION_ID_TAKEN')
            assert _rows(c) == before
        rights_ledger.record(c, project_id='B', document=_doc('cli-id'), actor_kind='HUMAN')
        before = _rows(c)
        assert _call(lambda: review.record('B', _doc('cli-id'))) == (
            'REFUSED', 409, 'RIGHTS_DECISION_ID_TAKEN')
        assert _rows(c) == before
        review.record('A', _doc('successor', 'APPROVED'), supersedes='one-id')
        before = _rows(c)
        assert review.record('A', payload, supersedes='prior-A1') == original
        assert _rows(c) == before
        assert all(d['decision_id'] != 'one-id' for d in review.list('B')['decisions'])
    c.close()


class _Race:
    def __init__(self, guard):
        self.guard = guard
        self.first_ready = threading.Event()
        self.second_trying = threading.Event()
        self.second_acquired = threading.Event()
        self.first_committed = threading.Event()
        self.barrier = threading.Barrier(2)
        self.begin = [0, 0]
        self.lock_blocks_second = []

    def proxy(self, conn, second):
        race = self

        class Cursor:
            def __init__(self, cursor):
                self.cursor = cursor

            def fetchone(self):
                row = self.cursor.fetchone()
                self.cursor.close()
                # Old unprotected path: both guards deterministically observe absence.
                if row is None:
                    if not second:
                        race.first_ready.set()
                    race.barrier.wait(timeout=3)
                    if second:
                        assert race.first_committed.wait(3)
                return row

        class Proxy:
            def __getattr__(self, name):
                return getattr(conn, name)

            def execute(self, sql, params=()):
                if sql == 'BEGIN IMMEDIATE':
                    race.begin[int(second)] += 1
                    if second:
                        race.second_trying.set()
                    result = conn.execute(sql, params)
                    if second:
                        race.second_acquired.set()
                    else:
                        race.first_ready.set()
                        assert race.second_trying.wait(3)
                        race.lock_blocks_second.append(not race.second_acquired.wait(.05))
                    return result
                result = conn.execute(sql, params)
                if not conn.in_transaction and race.guard(sql):
                    return Cursor(result)
                return result

            def commit(self):
                conn.commit()
                if not second:
                    race.first_committed.set()

        return Proxy()


def _race_test(mode, uri=None):
    uri = uri or _uri()
    root = _state(uri)
    rights_ledger.record(root, project_id='A', document=_doc('prior', 'APPROVED'))
    guard = (lambda sql: 'FROM rights_decision WHERE decision_id = ?' in sql
             if mode == 'same-id' else
             sql.startswith('SELECT 1 FROM rights_decision WHERE supersedes ='))
    race = _Race(guard)
    results = [None, None]

    def worker(second):
        c = _open(uri)
        proxy = race.proxy(c, second)
        try:
            name = 'same-id' if mode == 'same-id' else ('second' if second else 'first')
            if mode == 'same-id' or mode == 'mixed' and not second:
                fn = lambda: _review(lambda: proxy).record('A', _doc(name), supersedes='prior')
            else:
                fn = lambda: rights_ledger.record(proxy, project_id='A', document=_doc(name),
                                                   actor_kind='HUMAN', supersedes='prior')
            results[int(second)] = _call(fn)
        except BaseException as exc:
            results[int(second)] = ('UNEXPECTED', type(exc).__name__, str(exc))
        finally:
            c.close()

    t = threading.Thread(target=worker, args=(False,))
    u = threading.Thread(target=worker, args=(True,))
    t.start()
    assert race.first_ready.wait(3)
    u.start()
    t.join(5)
    u.join(5)
    assert not t.is_alive() and not u.is_alive()
    rows = _rows(root)
    conflicts = rights_ledger.unlinked_scope_conflicts(root, project_id='A')
    root.close()
    return results, rows, conflicts, race.begin, race.lock_blocks_second


def test_concurrent_replay_same_identity():
    results, rows, conflicts, begin, waited = _race_test('same-id')
    assert results[0] == results[1] == ('OK', _doc('same-id'))
    assert len(rows) == 2 and not conflicts
    assert begin == [1, 1] and waited == [True]


def test_concurrent_different_successors_cli_and_http():
    for mode in ('cli', 'mixed'):
        results, rows, conflicts, begin, waited = _race_test(mode)
        assert results[0][0] == 'OK'
        assert results[1] == ('REFUSED', 'RIGHTS_ALREADY_SUPERSEDED')
        assert len(rows) == 2 and not conflicts
        assert begin == [1, 1] and waited == [True]


def test_existing_transaction_and_lock_refusal():
    uri = _uri()
    root = _state(uri)
    root.execute('BEGIN IMMEDIATE')
    statements = []
    root.set_trace_callback(statements.append)
    assert rights_ledger.record(root, project_id='A', document=_doc('prior')) == _doc('prior')
    assert not root.in_transaction
    assert not any(s == 'BEGIN IMMEDIATE' for s in statements)
    root.set_trace_callback(None)
    root.execute('BEGIN IMMEDIATE')
    review = _review(lambda: _open(uri, timeout=.02))
    assert _call(lambda: review.record('A', _doc('busy'))) == (
        'REFUSED', 503, 'RIGHTS_DATABASE_REFUSED')
    root.rollback()
    assert not root.in_transaction
    assert len(_rows(root)) == 1
    assert review.record('A', _doc('busy')) == _doc('busy')
    assert len(_rows(root)) == 2
    root.close()

def test_real_disk_concurrency(tmp_path):
    # Test-only DBs, kept in pytest's explicitly project-local basetemp by the runner.
    for mode in ('same-id', 'cli', 'mixed'):
        uri = (tmp_path / (mode + '.sqlite3')).as_uri()
        results, rows, conflicts, begin, waited = _race_test(mode, uri)
        assert results[0][0] == 'OK'
        if mode == 'same-id':
            assert results[0] == results[1] == ('OK', _doc('same-id'))
        else:
            assert results[1] == ('REFUSED', 'RIGHTS_ALREADY_SUPERSEDED')
        assert len(rows) == 2 and not conflicts
        assert begin == [1, 1] and waited == [True]
