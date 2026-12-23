# Fixed native originals: manual PSD and XCF

The project task handoff can preserve one manually returned original per attempt.
Up to 8 MiB uses the original bounded small-file path. Active first returns
and eligible same-round supplements over 8 MiB and up to 64 MiB use a
separate confirmed staging path. Choose **单独保全可编辑原件** for a PSD v1 or XCF, confirm the
round, then explicitly attach the receipt to the result. A separately returned
PNG/JPEG is still the preview. For a result missing its original, the existing
supplement action creates a new revision in that round; the original revision
and its previous decisions do not change. Historical reads go to the result ID,
original ID and content digest; a newer result cannot supply the old original.

The service checks fixed-length file identification, bounded PSD section framing
and SHA-256 byte integrity, based on the [Adobe PSD file
specification](https://www.adobe.com/devnet-apps/photoshop/fileformatashtml/).
It does not decode layers, decompress image data, inspect linked dependencies,
open Photoshop or GIMP, or judge appearance/editability. PSD v2/PSB, cloud
documents, PDFs, Office and 3D files are not accepted by the editable-original route. A download is
opaque user-requested bytes, not a host integration or a professional signature.
Video-result native amendments remain unsupported.

The large-file path adds authenticated, same-origin staging and fixed-result
stream endpoints; no caller-supplied source path, host launch, model, network
destination, or separate database was added. An authorized first small PSD insertion updates the
old XCF-only slot constraint and copies the existing receipt rows in one SQLite
transaction; failure rolls back that transaction. IDs, scope, timestamps and
bytes are preserved. The upgrade can transiently consume space proportional
to existing attachments and must not be forced outside the normal write path.

Large files are hashed and staged in sequential 1 MiB blocks. Staging reserves at
most 64 MiB across open transfers for this workspace and expires after an hour;
exact replay is idempotent, changed blocks and another attempt are refused.
Sealing verifies the recognized top-level format, size and computed digest in
the same SQLite snapshot that makes the original receipt durable. The user then
attaches that receipt to one result; the staging session alone never creates
a result or runs any approval. The legacy small-file and XCF receipts stay
readable. Cancellation only drops unsealed chunks; SQLite may keep free pages.

For same-round supplements, the staging session and sealed receipt include the
exact base result ID from the task's current version. Only a result still
missing a native original, with its original preview and no pending return, can
receive it. Every block/seal/attach rechecks active task and base scope. A stale
or changed base, archived task, mismatched upload, video result or a second
supplement is refused. Confirming adds a new result revision, never revises the
old hash or copies earlier decisions to the new revision. Current Phase 4 local
databases are migrated by adding a nullable base column on the next allowed
staging write; old native registrations remain readable without a base.

Fixed download requires an exact result identity and the local session. In
supported Chromium, the client uses its origin-private filesystem for temporary
streamed bytes, rechecks the receipt digest, then creates the user download.
If this browser feature is unavailable it refuses instead of buffering the whole
file in memory. Other browser engines, larger originals and professional host
opening are not qualified.

Reproduce real HTTP and disk restart checks with:
```powershell
python -B -m pytest -q tests/unified/test_v04_psd_return.py tests/unified/test_v04_native_return.py tests/unified/test_large_native_supplement.py
```
After rebuilding the workbench, the optional Windows real Chrome probe
`apps/workbench/tests/fixed-psd-return-browser.py` checks the actual file picker,
explicit result attachment, fixed download extension/bytes, full-screen and
cold restart against fresh isolated synthetic data.

The Windows Chrome large supplement probe is
`apps/workbench/tests/fixed-large-psd-supplement-browser.py`.


## Separate opaque PDF print export

The packaging design contract distinguishes the editable source and a final
print export. In an active first handoff result, AIWORK can attach an externally
produced PDF print file (64 bytes to 64 MiB) beside a separately imported
PNG/JPEG preview and an optional PSD/XCF editable source. The PDF can never
substitute either role; select and confirm it in **PDF 印刷交付档** and separately
choose attachment when returning the preview. PDF-only or video submissions,
same-round PDF supplements, other Office formats and 3D files are out of scope.

The PDF uses the same ordered bounded staging transport but independent
per-attempt slot and tables within the existing SQLite database. Existing
editable-original rows are not moved or rewritten. Active unsealed upload
reservations share the existing 64 MiB workspace limit across both roles.
After an explicit seal/key validation, the same scoped result transaction
checks the exact PDF receipt before creating a result. The historical result
references it by role, source, immutable identity and byte digest. A later
native-original supplement can preserve an already fixed PDF only after
rechecking its bytes, without copying old review decisions.

The service recognizes a restricted [ISO 32000 envelope](https://pdfa.org/iso-32000-22020-clause-7-syntax/):
a supported header, a final trailer, and a bounded offset to the cross-reference
table/stream object. It does not parse object graphs, open the document,
render any page, follow links, execute any embedded content or verify actual
PDF/X conformance, embedded fonts, trim/bleed, CMYK or print quality. It serves
only the same opaque bytes as an attachment, not as an embedded PDF viewer.
The review returns PDF/X validation as NOT_RUN; identity and byte verification
do not replace human acceptance. The preview is representative and not a
statement that it matches PDF pages.

See `tests/unified/test_print_export.py` and
`apps/workbench/tests/fixed-print-export-browser.py` for isolated real replay.


## Optional fixed packaging handoff contract

No generic draft/design task gains a print or packaging requirement. In the
desktop design handoff form, the optional packaging section loads the approved
directory only on request. The operator can read the required roles and
explicitly use the displayed contract. Only the exact bundled packaging pack
0.1.0 / handoff contract 1.0.0 is currently selectable. The backend, not the
browser, reads and verifies the authoritative bytes (including known SHA-256);
only then does it snapshot the original bytes and identity in the existing
task acceptance document. Unknown identities or forged/corrupt content refuse.
The readback from an existing task uses its saved bytes, not a live catalogue
replacement; existing task-pack acceptance digests bind the snapshot.

The task retains four official required roles. PSD editable bytes and a
separate PDF print export can be checked by identity; XCF is not one of the
contract's specified editable formats. The independent dieline PDF may be attached in its own role; preserving those
bytes does not demonstrate that the file can be edited or is a correct technical
die. ZIP handoff remains unimplemented. Preview and print PDF do not count as a
dieline; even submitting the same exact file twice under the two names is refused. PDF/X assessment and professional acceptance
remain NOT_RUN. An opted-in incomplete contract cannot pass technical or
professional completion; a valid approval token alone does not override the
missing roles. Ordinary unbound tasks still follow their original workflow.


## Scoped independent dieline PDF

Only an active first return under an explicitly selected packaging contract
can register a separate dieline. One such PDF (64 bytes–64 MiB) can coexist
with an independently pinned raster preview, editable PSD source and print
PDF. All three file slots are independent and pending reservations use the
same 64 MiB workspace cap. Initial registration and the fixed-result attach
verify the same contract, attempt, distinct file identity and bytes. The
dieline is read by historical result ID; new rounds never inherit references
or decisions, and a same-round source supplement can carry the already fixed dieline
only after rechecking it without copying any verification.

The old native delivery ZIP endpoint verifies and streams an archive created
by an authorized native job. It is not the packaging ZIP for these independent
manual-result files. This change does not build a ZIP or claim any professional
handoff, actual dieline editability, PDF/X check, PDF rendering or host opening.
