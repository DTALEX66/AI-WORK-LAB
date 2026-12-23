"""Authentic local result roles: opaque PDF, independent raster, editable PSD."""
import base64
import hashlib
from pathlib import Path
import sqlite3
import subprocess
import sys
from types import SimpleNamespace
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from backend.core.native_upload_stage import BLOCK, LIMIT
from tests.unified.test_native_upload_stage import _boot_with_drained_logs, _put, _stop
from tests.unified.test_v04_design_loop import _design_result_document, _import_asset, _synthetic_png
from tests.unified.test_v04_psd_return import fixture, packet, psd


def write_pdf(path, padding=0):
    """Write a readable one-page synthetic PDF with an unused opaque stream."""
    with path.open("wb") as f:
        offsets = [0]
        f.write(b"%PDF-1.7\n%\xc2\xc3\xc4\xc5\n")
        for body in (b"<< /Type /Catalog /Pages 2 0 R >>",
                     b"<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
                     b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>"):
            offsets.append(f.tell())
            f.write(str(len(offsets)-1).encode() + b" 0 obj\n" + body + b"\nendobj\n")
        if padding:
            offsets.append(f.tell())
            f.write(b"4 0 obj\n<< /Length " + str(padding).encode() + b" >>\nstream\n")
            part = b"x" * BLOCK
            for at in range(0, padding, BLOCK):
                f.write(part[:min(BLOCK, padding-at)])
            f.write(b"\nendstream\nendobj\n")
        offset = f.tell()
        f.write(b"xref\n0 " + str(len(offsets)).encode() + b"\n0000000000 65535 f \n")
        for n in offsets[1:]:
            f.write(f"{n:010d} 00000 n \n".encode())
        f.write(b"trailer\n<< /Size " + str(len(offsets)).encode() + b" /Root 1 0 R >>\nstartxref\n" +
                str(offset).encode() + b"\n%%EOF\n")


def _start(client, root, attempt, size, digest):
    return client.post(root, {"confirmed":True,"file_format":"pdf","byte_size":size,
                              "expected_sha256":digest,"binding_sha256":attempt["binding_sha256"]})


def test_print_document_coexists_with_psd_and_raster_after_cold_recovery(tmp_path):
    repo = Path(__file__).resolve().parents[2]
    workspace = tmp_path/"workspace"
    subprocess.run([sys.executable,"-B","-m","backend","--workspace",str(workspace),"--init"],
                   cwd=repo,check=True,capture_output=True)
    path = tmp_path/"sample.pdf"
    write_pdf(path, LIMIT - 1024)
    size = path.stat().st_size
    assert LIMIT-1024 < size <= LIMIT
    with path.open("rb") as f:
        expected = "sha256:" + hashlib.file_digest(f,"sha256").hexdigest()
    p1, _, client = _boot_with_drained_logs(workspace)
    try:
        service = SimpleNamespace(client=client)
        ctx, attempt_url, attempt = fixture(service,"print-three-distinct-roles")
        other_ctx, other_url, _ = fixture(service,"print-other-project")
        png = _synthetic_png(4,4,(10,40,90))
        preview = _import_asset(service,ctx["design_project_id"],png,"print-preview")["asset"]
        raster = {key:preview[key] for key in ("id","version_id","sha256")}
        first = client.post(attempt_url+"/attachments/editable-original", packet(attempt, psd()))
        assert first[0] == 201, first
        native_art = first[1]["artifact"]
        native_ref = {key:native_art[key] for key in ("id","sha256")}
        root = attempt_url+"/print-upload-staging"
        code, stage = _start(client,root,attempt,size,expected)
        assert code == 201, stage
        upload = root+"/"+stage["upload_id"]
        assert client.get(other_url+"/print-upload-staging/"+stage["upload_id"])[0] == 404
        with path.open("rb") as f:
            assert _put(client,upload,0,f.read(BLOCK))[0] == 200
    finally:
        _stop(p1)
    p2, _, client = _boot_with_drained_logs(workspace)
    try:
        assert client.get(upload)[1]["next_offset"] == BLOCK
        with path.open("rb") as f:
            f.seek(BLOCK)
            for at, chunk in enumerate(iter(lambda:f.read(BLOCK), b""), 1):
                assert _put(client,upload,at*BLOCK,chunk)[0] == 200
        code, seal = client.post(upload+"/seal",{"confirmed":True})
        assert code == 201 and seal["artifact"]["role"] == "print_export", seal
        assert client.post(upload+"/seal",{"confirmed":True}) == (200, seal)
        print_ref = {key:seal["artifact"][key] for key in ("id","sha256")}
        other = _import_asset(SimpleNamespace(client=client), other_ctx["design_project_id"], png, "other-preview")["asset"]
        other_raster = {key:other[key] for key in ("id","version_id","sha256")}
        wrong = client.post(other_url+"/results", {"result":_design_result_document(
            other_ctx, "print-cross-project", returnedAsset=other_raster), "data_origin":"test", "print_export_ref":print_ref})
        assert wrong == (404, {"error":"UPLOAD_STAGE_NOT_FOUND"})
        doc = _design_result_document(ctx,"distinct-pdf-return",returnedAsset=raster)
        assert client.post(attempt_url+"/results", {
            "result":_design_result_document(ctx,"missing-preview"),
            "data_origin":"test","print_export_ref":print_ref})[0] == 409
        assert client.post(attempt_url+"/results", {
            "result":doc,"data_origin":"test","print_export_ref":native_ref})[0] == 400
        code, result = client.post(attempt_url+"/results", {
            "result":doc,"data_origin":"test","print_export_ref":print_ref,"editable_original_ref":native_ref})
        assert code == 201, result
        result_url = "/api/v1/results/"+result["result"]["result_id"]
        code, checked = client.post(result_url+"/verifications", {"axis":"technical"})
        assert code == 201 and checked["outcome"]=="BLOCKED", checked
        assert checked["checks"]["print_export_bytes_verified"] is True and checked["checks"]["pdf_x_validation"]=="NOT_RUN"
    finally:
        _stop(p2)
    p3, _, client = _boot_with_drained_logs(workspace)
    try:
        assert len({p1.pid,p2.pid,p3.pid}) == 3
        code, data = client.get(result_url+"?view=attachments")
        assert code == 200 and data["roles"]["exchange"]["asset"]["role"] == "print_export"
        assert data["roles"]["exchange"]["pdf_x_validation"] == "NOT_RUN"
        assert data["roles"]["editable_original"]["asset"]["id"] == native_ref["id"]
        assert base64.b64decode(client.get(result_url+"?view=preview")[1]["content_base64"]) == png
        assert base64.b64decode(client.get(result_url+"?view=editable-original")[1]["content_base64"]) == psd()
        received = hashlib.sha256()
        auth = {"Authorization":"Bearer "+client.token}
        stream = f"http://127.0.0.1:{client.port}{result_url}/print-export-content"
        with urlopen(Request(stream,headers=auth),timeout=8) as response:
            assert int(response.headers["Content-Length"]) == size
            assert response.headers["Content-Type"] == "application/octet-stream"
            assert response.headers["Content-Disposition"].startswith("attachment;")
            for chunk in iter(lambda:response.read(BLOCK),b""):
                received.update(chunk)
        assert "sha256:"+received.hexdigest() == expected
        with sqlite3.connect(workspace/".project-local/ai-work-lab/unified.sqlite3") as conn:
            conn.execute("UPDATE print_upload_chunk SET body=zeroblob(size) WHERE upload_id=? AND start=?",
                         (stage["upload_id"], BLOCK))
        assert client.get(result_url+"?view=exchange")[0] == 409
        assert client.get(result_url+"?view=editable-original")[0] == 200
        assert client.get(result_url+"?view=preview")[0] == 200
    finally:
        _stop(p3)


def test_pdf_name_or_header_alone_never_registers_a_print_export(server):
    _, path, attempt = fixture(server,"print-fake")
    upload = path+"/print-upload-staging"
    junk = b"%PDF-1.7\n" + b"0"*100 + b"\nstartxref\n12\n%%EOF\n"
    digest = "sha256:"+hashlib.sha256(junk).hexdigest()
    code, result = _start(server.client, upload, attempt, len(junk), digest)
    assert code == 201, result
    upload += "/"+result["upload_id"]
    assert _put(server.client,upload,0,junk)[0] == 200
    code, result = server.client.post(upload+"/seal",{"confirmed":True})
    assert (code,result["error"]) == (409,"NATIVE_RETURN_BYTES_UNVERIFIED")

def test_small_print_survives_later_native_supplement_without_carrying_approval(server, tmp_path):
    ctx, path, attempt = fixture(server, "small-print-then-native")
    png = _synthetic_png(4, 4, (50, 20, 10))
    imported = _import_asset(server, ctx["design_project_id"], png, "print-small-preview")["asset"]
    raster = {key: imported[key] for key in ("id", "version_id", "sha256")}
    file = tmp_path / "small-print.pdf"
    write_pdf(file)
    document = file.read_bytes()
    digest = "sha256:" + hashlib.sha256(document).hexdigest()
    route = path + "/print-upload-staging"
    code, stage = _start(server.client, route, attempt, len(document), digest)
    assert code == 201, stage
    staged = route + "/" + stage["upload_id"]
    assert _put(server.client, staged, 0, document)[0] == 200
    code, sealed = server.client.post(staged + "/seal", {"confirmed": True})
    assert code == 201, sealed
    print_ref = {key: sealed["artifact"][key] for key in ("id", "sha256")}
    code, older = server.client.post(path + "/results", {
        "result": _design_result_document(ctx, "print-first", returnedAsset=raster),
        "data_origin": "test", "print_export_ref": print_ref})
    assert code == 201, older
    old = older["result"]
    older_route = "/api/v1/results/" + old["result_id"]
    assert server.client.post(older_route + "/verifications", {"axis":"technical"})[0] == 201
    _, anchored = server.client.get(older_route)
    assert anchored["verifications"]
    code, stored = server.client.post(path + "/attachments/editable-original",
                                     {**packet(attempt, psd()), "amend_result_id": old["result_id"]})
    assert code == 201, stored
    ref = {key: stored["artifact"][key] for key in ("id", "sha256")}
    code, amended = server.client.post(path + "/results", {
        "amend_result_id": old["result_id"], "editable_original_ref": ref})
    assert code == 201, amended
    new = amended["result"]
    new_route = "/api/v1/results/" + new["result_id"]
    assert new["raw"]["returnedPrintExport"] == print_ref and not new["verifications"]
    assert server.client.get(older_route) == (200, anchored)
    for result_route in (older_route, new_route):
        value = server.client.get(result_route + "?view=exchange")[1]
        assert value["asset"]["sha256"] == digest and value["pdf_x_validation"] == "NOT_RUN"
