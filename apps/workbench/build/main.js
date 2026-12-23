/*! @panzoom/panzoom 4.6.0 — SPDX-License-Identifier: MIT
Copyright 2016-2019 Timmy Willison

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
/*!
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
*/
/*! OpenDesign split geometry — Apache-2.0; commit 7f5c0c0d96313388847a0a3aa66a87b7fb6b020d; adapted by AIWORK (pure layout subset).
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for describing the origin of the Work and
      reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Support. While redistributing the Work or
      Derivative Works thereof, You may choose to offer, and charge a
      fee for, acceptance of support, warranty, indemnity, or other
      liability obligations and/or rights consistent with this License.
      However, in accepting such obligations, You may act only on Your
      own behalf and on Your sole responsibility, not on behalf of any
      other Contributor, and only if You agree to indemnify, defend,
      and hold each Contributor harmless for any liability incurred by,
      or claims asserted against, such Contributor by reason of your
      accepting any such warranty or support.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright 2026 Open Design contributors

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
/*! FreeFrame elapsed-time helper — MIT; Copyright (c) 2026 Techiebutler; commit 38c8bf425d1ef3edb417095e896893ae56b00de6; adapted by AIWORK (elapsed-time subset).
MIT License

Copyright (c) 2026 Techiebutler

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/*! Media Chrome range mapping — MIT; commit fb04cf2db4d1fea49eacf52d4e4ebb4668309e68; adapted by AIWORK.
Copyright (c) 2020 Mux, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
let chosenDirection = null;
let designRequest = 0;
let boundSystems = [];
let submittedBrief = null;
let submittedDirection = null;
let briefBusy = false;
let directionBusy = false;
let bindBusy = false;
let revisionBriefTarget = null;
let revisionDirectionTarget = null;
let revisionBriefCarried = [];
let highlightBrief = null;
let highlightDirection = null;
let briefRevisionBusy = false;
let directionRevisionBusy = false;
let briefLineageRequest = 0;
let directionLineageRequest = 0;
const REVISION_BRIEF_IDLE = "在某一简报行点击「新版本」以载入该版本内容；保存会新增一个版本，不会改写旧版本。";
const REVISION_DIRECTION_IDLE = "在某一方向行点击「新版本」以载入该版本内容；保存会新增一个版本，不会改写旧版本。";
const uuid = () => crypto.randomUUID();
async function loadDesignSystems() {
  const current = epoch;
  const data = await api("/design-systems");
  if (current !== epoch) return;
  boundSystems = data.design_systems;
  const select = byId("design-system");
  select.replaceChildren(new Option("选择设计系统", ""));
  for (const system of boundSystems) select.append(new Option(`${system.title} · ${system.version} (${system.evidence_level})`, system.name));
  byId("design-systems").replaceChildren(
    ...boundSystems.map((system) => {
      const li = document.createElement("li");
      li.textContent = `${system.name} · ${system.title} · v${system.version} · ${system.evidence_level}`;
      return li;
    })
  );
}
const shortId = (id2) => id2.slice(-8);
function versionOf(id2, versions) {
  const known = versions.get(id2);
  return known === void 0 ? `未知版本（${shortId(id2)}）` : `版本 ${known}（${shortId(id2)}）`;
}
function versionState(supersededBy, versions) {
  return supersededBy === null ? "当前" : `已取代 → ${versionOf(supersededBy, versions)}`;
}
function rowButton(label2, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label2;
  element.onclick = () => Promise.resolve(action()).catch((error) => setStatus(errMsg(error), true));
  return element;
}
function renderDesignLayer(data) {
  const layer = data.design_layer;
  const briefVersions = /* @__PURE__ */ new Map();
  for (const row of layer.briefs) briefVersions.set(row.brief_id, row.version);
  const directionVersions = /* @__PURE__ */ new Map();
  const directionsById = /* @__PURE__ */ new Map();
  for (const row of layer.directions) {
    directionVersions.set(row.direction_id, row.version);
    directionsById.set(row.direction_id, row);
  }
  const activeBindingId = layer.active_binding ? layer.active_binding.binding_id : null;
  const focusRows = [];
  byId("design-briefs").replaceChildren(
    ...layer.briefs.map((brief) => {
      const li = document.createElement("li");
      li.tabIndex = -1;
      const refs = brief.reference_asset_ids.length;
      li.textContent = `BRIEF · ${brief.title} · ${brief.goals.join(" / ")}${brief.constraints ? ` · ${brief.constraints}` : ""} · 参考 ${refs} · v${brief.version} · ${versionState(brief.superseded_by, briefVersions)} · ${brief.spec_sha256}`;
      li.append(
        rowButton("新版本", () => loadBriefRevision(brief)),
        rowButton("版本链", () => loadBriefLineage(brief.brief_id))
      );
      if (brief.brief_id === highlightBrief) {
        li.classList.add("highlight");
        focusRows.push(li);
      }
      return li;
    })
  );
  byId("design-directions").replaceChildren(
    ...layer.directions.map((direction) => {
      const li = document.createElement("li");
      li.tabIndex = -1;
      const live = direction.superseded_by === null;
      li.textContent = `DIRECTION · ${direction.title} · ${direction.chosen ? `CHOSEN by ${direction.actor}` : "open"} · v${direction.version} · ${versionState(direction.superseded_by, directionVersions)} · 简报 ${shortId(direction.brief_id)} · ${direction.spec_sha256}`;
      if (direction.chosen && live) chosenDirection = direction;
      if (live) {
        const choose = document.createElement("button");
        choose.type = "button";
        choose.textContent = `选为方向 · ${shortId(direction.direction_id)}`;
        choose.onclick = () => chooseDirection(direction).catch((error) => setStatus(errMsg(error), true));
        li.append(choose);
      }
      li.append(
        rowButton("新版本", () => loadDirectionRevision(direction)),
        rowButton("版本链", () => loadDirectionLineage(direction.direction_id))
      );
      if (direction.direction_id === highlightDirection) {
        li.classList.add("highlight");
        focusRows.push(li);
      }
      return li;
    })
  );
  byId("design-bindings").replaceChildren(
    ...layer.bindings.length ? layer.bindings.map((binding) => {
      const li = document.createElement("li");
      const owner = directionsById.get(binding.direction_id);
      const state = binding.binding_id === activeBindingId ? "生效中" : owner && owner.superseded_by !== null ? "未生效 · 绑定留在已被取代的方向版本上，需重新建立" : "未生效 · 当前选定方向不是它";
      li.textContent = `BINDING · ${binding.design_system_name} · 绑定记录 v${binding.version} · 方向 ${shortId(binding.direction_id)} · ${state} · ${binding.spec_sha256}`;
      return li;
    }) : [info("design-bindings-empty")]
  );
  const notice = byId("design-binding-active");
  const active = layer.active_binding;
  const chosen = chosenDirection;
  if (active) {
    notice.classList.remove("warn");
    notice.textContent = `当前方向已绑定设计系统：${active.design_system_name}（设计契约已固定）。`;
  } else if (chosen && layer.bindings.length) {
    notice.classList.add("warn");
    notice.textContent = `当前选定方向「${chosen.title} · 版本 ${chosen.version}」没有生效的设计契约：已有的绑定记录仍留在旧的方向版本上，不会随新版本自动跟随——绑定需重新建立（选定设计系统后点「绑定设计系统」）。`;
  } else {
    notice.classList.remove("warn");
    notice.textContent = "选择方向并绑定设计系统后，后续 Build/Review 才有固定设计契约。";
  }
  if (focusRows.length) focusRows[0].focus();
}
function info(id2) {
  const li = document.createElement("li");
  li.id = id2;
  li.className = "empty";
  li.textContent = "尚未绑定设计系统。";
  return li;
}
async function refreshDesign() {
  if (!project) return;
  const current = epoch;
  const request2 = ++designRequest;
  setStatus("正在读取设计层：Brief / Direction / DesignSystem…");
  const data = await api(`/projects/${project}/design-layer`).catch((error) => {
    if (current !== epoch || request2 !== designRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== designRequest) return;
  chosenDirection = null;
  const briefSelect = byId("direction-brief");
  briefSelect.replaceChildren(new Option("选择简报", ""));
  for (const brief of data.design_layer.briefs)
    briefSelect.append(new Option(`${brief.title} · ${brief.brief_id.slice(-8)}`, brief.brief_id));
  renderDesignLayer(data);
  setStatus("设计层已读取。方向选择与绑定不代表制作完成或质量验收。");
}
async function createBrief(draft) {
  if (!draft.owner) throw new Error("未选择项目。");
  const title = draft.title.trim();
  const goals = draft.goals.map((goal) => goal.trim()).filter(Boolean);
  if (!title || !goals.length) throw new Error("请填写简报标题与至少一条目标。");
  const constraints = draft.constraints && draft.constraints.trim() ? draft.constraints.trim() : null;
  const references = draft.references;
  const body = {
    title,
    goals,
    constraints,
    reference_asset_ids: references,
    idempotency_key: ""
  };
  const identity = JSON.stringify({ owner: draft.owner, title, goals, constraints, references });
  if (!submittedBrief || submittedBrief.owner !== draft.owner || submittedBrief.identity !== identity)
    submittedBrief = { owner: draft.owner, identity, key: uuid() };
  body.idempotency_key = submittedBrief.key;
  await api(`/projects/${draft.owner}/briefs`, body);
}
async function submitBrief() {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  const title = byId("brief-title").value;
  if (briefBusy) return;
  const goalsRaw = byId("brief-goals").value.trim();
  const goals = goalsRaw ? goalsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
  const constraints = byId("brief-constraints").value.trim() || null;
  if (!title || !goals.length) {
    setStatus("请填写简报标题与至少一条目标。", true);
    return;
  }
  const references = selectedReferences();
  briefBusy = true;
  byId("brief-submit").disabled = true;
  try {
    await createBrief({ owner, title, goals, constraints, references });
    if (current !== epoch) return;
    byId("brief-title").value = "";
    byId("brief-goals").value = "";
    byId("brief-constraints").value = "";
    for (const box of Array.from(document.querySelectorAll('input[name="reference-asset"]')))
      box.checked = false;
    await refreshDesign();
    setStatus(`简报已持久化（引用 ${references.length} 个参考素材）；下一步在简报下立方向。`);
  } catch (error) {
    if (current === epoch) setStatus(`简报未确认：${errMsg(error)}。相同内容重试复用幂等键。`, true);
  } finally {
    briefBusy = false;
    byId("brief-submit").disabled = false;
  }
}
async function submitDirection() {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  if (directionBusy) return;
  const brief = byId("direction-brief").value;
  const title = byId("direction-title").value.trim();
  const colorMood = byId("direction-color").value.trim() || null;
  const typeMood = byId("direction-type").value.trim() || null;
  if (!brief || !title) {
    setStatus("请选择简报并填写方向标题。", true);
    return;
  }
  const body = { brief_id: brief, title, style_notes: null, color_mood: colorMood, typography_mood: typeMood, idempotency_key: "" };
  const identity = JSON.stringify({ owner, brief, title, colorMood, typeMood });
  if (!submittedDirection || submittedDirection.owner !== owner || submittedDirection.identity !== identity)
    submittedDirection = { owner, identity, key: uuid() };
  body.idempotency_key = submittedDirection.key;
  directionBusy = true;
  byId("direction-submit").disabled = true;
  try {
    const data = await api(`/projects/${owner}/directions`, body);
    if (current !== epoch) return;
    byId("direction-title").value = "";
    await refreshDesign();
    setStatus(`方向已排队：${data.direction.direction_id.slice(-8)}。请选择该方向并绑定设计系统。`);
  } catch (error) {
    if (current === epoch) setStatus(`方向未确认：${errMsg(error)}。相同内容重试复用幂等键。`, true);
  } finally {
    directionBusy = false;
    byId("direction-submit").disabled = false;
  }
}
async function chooseDirection(direction) {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  const actor = "workbench-user";
  const actorKind = "human";
  const body = { actor, actor_kind: actorKind, idempotency_key: uuid() };
  try {
    const data = await api(`/projects/${owner}/directions/${direction.direction_id}/choose`, body);
    if (current !== epoch) return;
    await refreshDesign();
    setStatus(`方向已选定：${data.direction.direction_id.slice(-8)}（${data.direction.actor}）。下一步绑定设计系统。`);
  } catch (error) {
    if (current === epoch) setStatus(`方向选择未确认：${errMsg(error)}`, true);
  }
}
async function bindDesignSystem() {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  if (bindBusy) return;
  const name = byId("design-system").value;
  const direction = chosenDirection;
  if (!name || !direction) {
    setStatus("请先选定方向，再选择要绑定的设计系统。", true);
    return;
  }
  const body = { design_system_name: name, idempotency_key: uuid() };
  bindBusy = true;
  byId("design-system-bind").disabled = true;
  try {
    const data = await api(`/projects/${owner}/directions/${direction.direction_id}/bind`, body);
    if (current !== epoch) return;
    await refreshDesign();
    setStatus(`设计系统已绑定：${data.binding.design_system_name}。设计契约已固定；制作与质量验收仍未执行。`);
  } catch (error) {
    if (current === epoch) setStatus(`设计系统绑定未确认：${errMsg(error)}`, true);
  } finally {
    bindBusy = false;
    byId("design-system-bind").disabled = false;
  }
}
function revisionHint(error) {
  const code = errMsg(error);
  if (code === "STALE_REVISION") return "该版本已被取代，服务端拒绝了这次修订（STALE_REVISION）。请从版本链里的最新版本继续。";
  if (code === "BRIEF_NOT_FOUND" || code === "DIRECTION_NOT_FOUND") return `该版本已不在当前项目中（${code}）；请刷新后重试。`;
  if (code === "UNAUTHORIZED") return "访问令牌无效或已过期（UNAUTHORIZED）；请断开后重新连接本机服务。";
  return `${code}；本次修订未被接受，服务端未写入任何内容。`;
}
function splitList(raw, maxLen, label2) {
  const items = raw ? raw.split(",").map((value) => value.trim()).filter(Boolean) : [];
  if (items.some((item) => item.length > maxLen)) throw new Error(`${label2}每项不能超过 ${maxLen} 个字符`);
  return items;
}
function loadBriefRevision(brief, focusForm = true) {
  revisionBriefTarget = brief;
  const boxes = Array.from(document.querySelectorAll('input[name="reference-asset"]'));
  const known = new Set(boxes.map((box) => box.value));
  for (const box of boxes) box.checked = brief.reference_asset_ids.includes(box.value);
  revisionBriefCarried = brief.reference_asset_ids.filter((id2) => !known.has(id2));
  byId("revision-brief-title").value = brief.title;
  byId("revision-brief-goals").value = brief.goals.join(", ");
  byId("revision-brief-constraints").value = brief.constraints ?? "";
  byId("revision-brief-target").textContent = `正在修订简报「${brief.title}」版本 ${brief.version}（${shortId(brief.brief_id)}）：内容已按该版本预填，勾选区对应它的参考素材。保存会新增一个版本，旧版本只保留为历史。` + (revisionBriefCarried.length ? `另有 ${revisionBriefCarried.length} 个参考素材不在当前勾选列表里，会原样保留。` : "") + (brief.superseded_by === null ? "" : " 注意：该版本已被取代，服务端会拒绝这次修订（STALE_REVISION），请改从版本链中的最新版本继续。");
  if (focusForm) byId("revision-brief-title").focus();
}
async function submitBriefRevision() {
  const current = epoch;
  const owner = project;
  const source = revisionBriefTarget;
  if (!owner || briefRevisionBusy) return;
  if (!source) {
    setStatus("请先在某一简报行点击「新版本」以载入要修订的内容。", true);
    return;
  }
  briefRevisionBusy = true;
  byId("brief-revision-submit").disabled = true;
  try {
    const title = byId("revision-brief-title").value.trim();
    const goals = splitList(byId("revision-brief-goals").value, 300, "目标");
    const constraints = byId("revision-brief-constraints").value.trim() || null;
    if (!title || !goals.length) throw new Error("修订需要标题与至少一条目标");
    const references = Array.from(/* @__PURE__ */ new Set([...selectedReferences(), ...revisionBriefCarried]));
    const data = await api(
      `/projects/${owner}/briefs/${source.brief_id}/revisions`,
      { title, goals, constraints, reference_asset_ids: references, idempotency_key: uuid() }
    );
    if (current !== epoch) return;
    highlightBrief = data.brief.brief_id;
    await refreshDesign();
    if (current !== epoch) return;
    await loadBriefLineage(data.brief.brief_id);
    if (current !== epoch) return;
    loadBriefRevision(data.brief, false);
    setStatus(`简报已保存为版本 ${data.brief.version}（${shortId(data.brief.brief_id)}）；版本 ${source.version} 只保留为历史，旧内容未被改写。`);
  } catch (error) {
    if (current === epoch) setStatus(`简报修订未确认：${revisionHint(error)}`, true);
  } finally {
    briefRevisionBusy = false;
    byId("brief-revision-submit").disabled = false;
  }
}
function loadDirectionRevision(direction, focusForm = true) {
  revisionDirectionTarget = direction;
  byId("revision-direction-title").value = direction.title;
  byId("revision-direction-notes").value = (direction.style_notes ?? []).join(", ");
  byId("revision-direction-color").value = direction.color_mood ?? "";
  byId("revision-direction-type").value = direction.typography_mood ?? "";
  byId("revision-direction-target").textContent = `正在修订方向「${direction.title}」版本 ${direction.version}（${shortId(direction.direction_id)}）：内容已按该版本预填。保存会新增一个版本，旧版本只保留为历史。` + (direction.chosen ? " 该版本是当前已选定方向：选定结论会随新版本带走，但设计系统绑定不会自动跟随，需重新建立。" : "") + (direction.superseded_by === null ? "" : " 注意：该版本已被取代，服务端会拒绝这次修订（STALE_REVISION），请改从版本链中的最新版本继续。");
  if (focusForm) byId("revision-direction-title").focus();
}
async function reviseDirection(draft) {
  if (!draft.owner) throw new Error("未选择项目。");
  if (!draft.directionId) throw new Error("请先选择要修订的方向版本。");
  const title = draft.title.trim();
  if (!title) throw new Error("修订需要方向标题");
  return api(
    `/projects/${draft.owner}/directions/${draft.directionId}/revisions`,
    {
      title,
      style_notes: draft.notes.length ? draft.notes : null,
      color_mood: draft.colorMood,
      typography_mood: draft.typeMood,
      idempotency_key: uuid()
    }
  );
}
async function submitDirectionRevision() {
  const current = epoch;
  const owner = project;
  const source = revisionDirectionTarget;
  if (!owner || directionRevisionBusy) return;
  if (!source) {
    setStatus("请先在某一方向行点击「新版本」以载入要修订的内容。", true);
    return;
  }
  directionRevisionBusy = true;
  byId("direction-revision-submit").disabled = true;
  try {
    const title = byId("revision-direction-title").value.trim();
    const notes = splitList(byId("revision-direction-notes").value, 300, "表现备注");
    const colorMood = byId("revision-direction-color").value.trim() || null;
    const typeMood = byId("revision-direction-type").value.trim() || null;
    if (!title) throw new Error("修订需要方向标题");
    const data = await reviseDirection({
      owner,
      directionId: source.direction_id,
      title,
      notes,
      colorMood,
      typeMood
    });
    if (current !== epoch) return;
    highlightDirection = data.direction.direction_id;
    await refreshDesign();
    if (current !== epoch) return;
    await loadDirectionLineage(data.direction.direction_id);
    if (current !== epoch) return;
    loadDirectionRevision(data.direction, false);
    setStatus(`方向已保存为版本 ${data.direction.version}（${shortId(data.direction.direction_id)}）；版本 ${source.version} 只保留为历史。` + (data.direction.chosen ? ` 选定结论已随新版本带走（${data.direction.actor}）；设计系统绑定未跟随，绑定需重新建立。` : ""));
  } catch (error) {
    if (current === epoch) setStatus(`方向修订未确认：${revisionHint(error)}`, true);
  } finally {
    directionRevisionBusy = false;
    byId("direction-revision-submit").disabled = false;
  }
}
async function loadBriefLineage(briefId) {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  const request2 = ++briefLineageRequest;
  setStatus("正在读取简报版本链…");
  const data = await api(`/projects/${owner}/briefs/${briefId}/lineage`).catch((error) => {
    if (current !== epoch || request2 !== briefLineageRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== briefLineageRequest) return;
  const versions = /* @__PURE__ */ new Map();
  for (const row of data.lineage.versions) versions.set(row.brief_id, row.version);
  const liveId = data.lineage.live_id;
  const live = liveId === null ? "—" : versionOf(liveId, versions);
  const first = data.lineage.versions.length ? data.lineage.versions[0] : null;
  byId("brief-lineage-title").textContent = `简报版本链 · 共 ${data.lineage.versions.length} 个版本 · 当前 ${live} · 起点 ${first ? `版本 ${first.version}` : "—"}`;
  byId("brief-lineage").replaceChildren(
    ...data.lineage.versions.map((row) => {
      const li = document.createElement("li");
      li.textContent = `版本 ${row.version} · ${versionState(row.superseded_by, versions)} · ${row.title} · ${row.goals.join(" / ")}${row.constraints ? ` · ${row.constraints}` : ""} · 参考 ${row.reference_asset_ids.length} · 记录于 ${row.created_at} · ${row.spec_sha256}`;
      return li;
    })
  );
  setStatus(`简报版本链已读回：共 ${data.lineage.versions.length} 个版本，当前 ${live}。`);
}
async function loadDirectionLineage(directionId) {
  const current = epoch;
  const owner = project;
  if (!owner) return;
  const request2 = ++directionLineageRequest;
  setStatus("正在读取方向版本链…");
  const data = await api(`/projects/${owner}/directions/${directionId}/lineage`).catch((error) => {
    if (current !== epoch || request2 !== directionLineageRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== directionLineageRequest) return;
  const versions = /* @__PURE__ */ new Map();
  for (const row of data.lineage.versions) versions.set(row.direction_id, row.version);
  const liveId = data.lineage.live_id;
  const live = liveId === null ? "—" : versionOf(liveId, versions);
  const first = data.lineage.versions.length ? data.lineage.versions[0] : null;
  byId("direction-lineage-title").textContent = `方向版本链 · 共 ${data.lineage.versions.length} 个版本 · 当前 ${live} · 起点 ${first ? `版本 ${first.version}` : "—"}`;
  byId("direction-lineage").replaceChildren(
    ...data.lineage.versions.map((row) => {
      const li = document.createElement("li");
      li.textContent = `版本 ${row.version} · ${versionState(row.superseded_by, versions)} · ${row.title} · ${row.chosen ? `已选定（${row.actor}）` : "未选定"} · 色彩 ${row.color_mood ?? "未指定"} · 字体 ${row.typography_mood ?? "未指定"} · 记录于 ${row.created_at} · ${row.spec_sha256}`;
      return li;
    })
  );
  setStatus(`方向版本链已读回：共 ${data.lineage.versions.length} 个版本，当前 ${live}。`);
}
function resetDesignRevision() {
  revisionBriefTarget = revisionDirectionTarget = null;
  revisionBriefCarried = [];
  highlightBrief = highlightDirection = null;
  byId("revision-brief-target").textContent = REVISION_BRIEF_IDLE;
  byId("revision-direction-target").textContent = REVISION_DIRECTION_IDLE;
  byId("brief-lineage-title").textContent = "";
  byId("direction-lineage-title").textContent = "";
  byId("design-binding-active").textContent = "";
}
const byId = (id2) => document.getElementById(id2);
let token = "";
let connected = false;
let connectGeneration = 0;
let project = "";
let epoch = 0;
let taskCursor = null;
let eventCursor = null;
let eventJob = "";
let pendingImport = null;
let busy = false;
let nativeCursor = null;
let eventRequest = 0;
let previewRequest = 0;
let verificationRequest = 0;
let taskRequest = 0;
let nativeRequest = 0;
let refreshRequest = 0;
let plansRequest = 0;
let submittedPlan = null;
let planBusy = false;
let patchSource = null;
let submittedPatch = null;
let patchBusy = false;
const setStatus = (text2, error = false) => {
  const el2 = byId("status");
  el2.textContent = text2;
  el2.classList.toggle("error", error);
  const main = typeof document.querySelector === "function" ? document.querySelector("body > main") : null;
  if (main && main.hidden) {
    const live = document.querySelector(".sr-status");
    if (live) live.textContent = text2;
  }
};
const errMsg = (error) => error instanceof Error ? error.message : String(error);
const dropSession = () => {
  token = "";
  connected = false;
  const badge = byId("connection");
  if (badge) badge.textContent = "未连接";
};
const READ_TIMEOUT_MS = 15e3;
const WRITE_TIMEOUT_MS = 45e3;
let pageGeneration = null;
const currentGeneration = () => pageGeneration ??= new AbortController();
function cancelPendingReads() {
  pageGeneration?.abort();
  pageGeneration = null;
}
class ReadDeadlineError extends Error {
}
class PageReadCancelledError extends Error {
}
class WriteOutcomeUnknownError extends Error {
  outcomeUnknown = true;
}
async function api(path, body, options = {}) {
  const isWrite = body !== void 0;
  const timeoutMs = options.timeoutMs ?? (isWrite ? WRITE_TIMEOUT_MS : READ_TIMEOUT_MS);
  const controller = new AbortController();
  let deadlineHit = false;
  const timer = setTimeout(() => {
    deadlineHit = true;
    controller.abort();
  }, timeoutMs);
  const cancel = () => controller.abort();
  const generation = isWrite ? null : currentGeneration();
  if (generation) generation.signal.addEventListener("abort", cancel, { once: true });
  options.signal?.addEventListener("abort", cancel, { once: true });
  let response;
  let bodySeen = false;
  let status = 0;
  let value;
  try {
    response = await fetch("/api" + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, ...body ? { "Content-Type": "application/json" } : {} },
      ...body ? { body: JSON.stringify(body) } : {},
      cache: "no-store",
      signal: controller.signal
    });
    bodySeen = true;
    status = response.status;
    value = await response.json();
  } catch (error) {
    if (deadlineHit) {
      const seconds = timeoutMs >= 1e3 ? Math.round(timeoutMs / 1e3) : timeoutMs / 1e3;
      if (isWrite)
        throw new WriteOutcomeUnknownError(
          `提交已发出，但 ${seconds} 秒内没有答复：结果待核对，不是失败。请先读回该资源确认服务端是否已经落库，再决定是否重发；同一个幂等键重发是安全的，但不要不看读回就重发。`
        );
      throw new ReadDeadlineError(
        `读取超时（${seconds} 秒未答复）：本次读取已放弃。读取没有产生任何写入，可以直接重试。`
      );
    }
    if (controller.signal.aborted) {
      if (isWrite)
        throw new WriteOutcomeUnknownError(
          "提交已发出，但答复在读取过程中被取消：结果待核对，不是失败。请先读回该资源确认服务端是否已经落库，再决定是否重发。"
        );
      throw new PageReadCancelledError(
        "页面已切换，本次读取已取消（没有产生写入）。重新进入该页会重新读取。"
      );
    }
    if (bodySeen) {
      throw new Error(`服务回复无法解析（HTTP ${status}，${errMsg(error)}）`);
    }
    throw new Error(`无法连接本机设计服务（${errMsg(error)}）`);
  } finally {
    clearTimeout(timer);
    generation?.signal.removeEventListener("abort", cancel);
    options.signal?.removeEventListener("abort", cancel);
  }
  if (response.status === 401) dropSession();
  if (!response.ok) {
    if (value.error === "PROJECT_PATH_TOO_LONG")
      throw new Error("项目路径过长，Windows 无法保存。请将项目放在较短的目录后重试。");
    const failure = new Error(value.error || "SERVICE_ERROR");
    failure.serviceEnvelope = value;
    failure.httpStatus = response.status;
    throw failure;
  }
  return value;
}
function setListNotice(listId, text2) {
  const list = byId(listId);
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text2;
  list.replaceChildren(li);
}
function button$2(list, label2, action) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label2;
  b.onclick = () => action().catch((error) => setStatus(errMsg(error), true));
  li.append(b);
  byId(list).append(li);
}
function resetProject() {
  submittedPlan = null;
  patchSource = submittedPatch = null;
  byId("patch-source").textContent = "请从已完成的 Illustrator 或 Photoshop 任务选择修改来源。";
  epoch++;
  taskCursor = eventCursor = null;
  eventJob = "";
  pendingImport = null;
  nativeCursor = null;
  byId("native-info").textContent = "";
  for (const id2 of [
    "assets",
    "tasks",
    "events",
    "native-assets",
    "reference-picker",
    "design-briefs",
    "design-directions",
    "design-bindings",
    "brief-lineage",
    "direction-lineage",
    "recent-plans"
  ])
    byId(id2).replaceChildren();
  byId("recent-plans-info").textContent = "未选项目，因此这一列没有读过任何方案。";
  resetDesignRevision();
  for (const id2 of ["preview", "retry-import", "more-tasks", "more-events", "more-native"]) byId(id2).hidden = true;
  byId("preview").removeAttribute("src");
  byId("preview-empty").hidden = false;
  byId("asset-info").textContent = "";
}
async function projects() {
  const data = await api("/projects");
  byId("project").replaceChildren(new Option("选择项目", ""));
  for (const p of data.projects) byId("project").append(new Option(p.name, p.id));
  if (!project) {
    let remembered = "";
    try {
      remembered = window.localStorage.getItem("design-lab:active-project") || "";
    } catch {
    }
    if (data.projects.some((p) => p.id === remembered)) project = remembered;
    else if (data.projects.length === 1) project = data.projects[0].id;
  }
  if (data.projects.some((p) => p.id === project)) byId("project").value = project;
}
function rememberProject$1() {
  try {
    window.localStorage.setItem("design-lab:active-project", project);
  } catch {
  }
}
async function loadEvents(job, append = false) {
  if (append && job !== eventJob) return;
  const current = epoch;
  const owner = project;
  const request2 = ++eventRequest;
  if (!append) {
    eventJob = job;
    eventCursor = null;
    byId("events").replaceChildren();
    byId("more-events").hidden = true;
  }
  const data = await api(
    `/projects/${owner}/tasks/${job}/events` + (append && eventCursor !== null ? `?after=${eventCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request2 !== eventRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== eventRequest) return;
  for (const event of data.events) {
    const li = document.createElement("li");
    li.textContent = `${event.at} · attempt ${event.attempt_no} · ${event.from_state || "NEW"} → ${event.to_state}`;
    byId("events").append(li);
  }
  eventCursor = data.next_cursor;
  byId("more-events").hidden = eventCursor === null;
}
async function tasks(append = false) {
  if (append && taskCursor === null) return;
  if (!append) {
    taskCursor = null;
    byId("more-tasks").hidden = true;
  }
  const current = epoch;
  const owner = project;
  const request2 = ++taskRequest;
  const data = await api(
    `/projects/${owner}/tasks` + (append && taskCursor ? `?after=${taskCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request2 !== taskRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== taskRequest) return;
  if (!append) byId("tasks").replaceChildren();
  for (const task of data.tasks) {
    button$2("tasks", `${task.kind} · ${task.state} · attempt ${task.attempt.attempt_no} · ${task.job_id.slice(-12)}`, () => loadEvents(task.job_id));
    if (task.kind.endsWith("-native") && task.attempt.state === "RECEIPTED")
      button$2("tasks", `导出交付包 · ${task.job_id.slice(-12)} · rights/质量待审`, () => exportBundle(task));
    if (["illustrator-native", "photoshop-native"].includes(task.kind) && task.attempt.state === "RECEIPTED")
      button$2("tasks", `修改对象 · ${task.job_id.slice(-12)}`, async () => {
        if (current !== epoch) return;
        patchSource = { owner, job: task.job_id, attempt: task.attempt.attempt_id };
        byId("patch-source").textContent = `来源 ${task.job_id} · ${task.attempt.attempt_id}。将在新副本修改，不覆盖原件。`;
      });
    if (task.kind.endsWith("-native") && ["PENDING", "RUNNING", "OUTCOME_UNKNOWN"].includes(task.attempt.state))
      button$2("tasks", `请求取消 · ${task.job_id.slice(-12)}`, () => cancelTask(task));
    if (task.kind.endsWith("-native") && task.attempt.state === "PENDING")
      button$2("tasks", `启动任务 · ${task.job_id.slice(-12)}`, () => startTask(task));
  }
  if (!append && !data.tasks.length) setListNotice("tasks", "尚无任务。导入图片后可查看真实记录。");
  taskCursor = data.next_cursor;
  byId("more-tasks").hidden = taskCursor === null;
}
async function startTask(task) {
  const current = epoch;
  const owner = project;
  const data = await api(
    `/projects/${owner}/tasks/${task.job_id}/run`,
    { attempt_id: task.attempt.attempt_id }
  ).catch((error) => {
    if (current !== epoch) return null;
    throw error;
  });
  if (!data || current !== epoch) return;
  await tasks();
  if (current !== epoch) return;
  setStatus(`工作进程：${data.worker}；不代表制作成功，请刷新查看宿主读回状态。`);
}
async function cancelTask(task) {
  const current = epoch;
  const owner = project;
  const data = await api(
    `/projects/${owner}/tasks/${task.job_id}/cancel`,
    { attempt_id: task.attempt.attempt_id }
  ).catch((error) => {
    if (current !== epoch) return null;
    throw error;
  });
  if (!data || current !== epoch) return;
  await tasks();
  if (current !== epoch) return;
  setStatus(`取消请求读回：${data.task.attempt.state}；请求受理不代表宿主已停止。`);
}
async function exportBundle(task) {
  const current = epoch;
  const owner = project;
  const access = token;
  setStatus("正在核对原生文件并打包；此操作不代表设计验收。");
  const data = await api(`/projects/${owner}/tasks/${task.job_id}/bundle`, {});
  if (current !== epoch) return;
  const expected = new RegExp(`^/api/projects/${owner}/bundles/bundle-native-[0-9a-f]{64}/versions/v-[0-9a-f]{32}/content$`);
  if (!expected.test(data.download_path)) throw new Error("INVALID_BUNDLE_ROUTE");
  const response = await fetch(data.download_path, { headers: { Authorization: "Bearer " + access }, cache: "no-store" });
  if (!response.ok) throw new Error("BUNDLE_DOWNLOAD_UNVERIFIED");
  const bytes = await response.arrayBuffer();
  const digest2 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
  if (digest2 !== data.bundle.sha256 || bytes.byteLength !== data.bundle.byte_size) throw new Error("BUNDLE_HASH_MISMATCH");
  if (current !== epoch) return;
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `design-lab-${task.job_id.slice(-12)}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3e4);
  setStatus("交付包下载 hash 已核对；字体、链接、rights 与质量仍需验收。");
}
async function preview(assetId) {
  const current = epoch;
  const request2 = ++previewRequest;
  const data = await api(`/projects/${project}/assets/${assetId}/content`).catch((error) => {
    if (current !== epoch || request2 !== previewRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== previewRequest) return;
  if (!["image/png", "image/jpeg"].includes(data.asset.media_type)) throw new Error("UNSUPPORTED_PREVIEW");
  byId("preview").src = `data:${data.asset.media_type};base64,${data.content_base64}`;
  byId("preview").hidden = false;
  byId("preview-empty").hidden = true;
  byId("asset-info").textContent = `${data.asset.width} × ${data.asset.height} · rights: ${data.asset.rights} · ${data.asset.sha256}`;
}
async function refresh() {
  if (!project) return;
  const current = epoch;
  const request2 = ++refreshRequest;
  setStatus("正在读取项目资产与任务…");
  const result = await Promise.all([api(`/projects/${project}/assets`), tasks(), nativeAssets(), recentPlans()]).catch((error) => {
    if (current !== epoch || request2 !== refreshRequest) return null;
    throw error;
  });
  if (!result || current !== epoch || request2 !== refreshRequest) return;
  const [data] = result;
  byId("assets").replaceChildren();
  for (const asset of data.assets)
    button$2("assets", `${asset.width} × ${asset.height} · ${asset.media_type} · ${asset.id.slice(-10)}`, () => preview(asset.id));
  populateReferencePicker(data.assets.map((asset) => asset.id));
  setStatus("已读取持久化状态。参考素材权利仍需审查。");
}
const RECENT_PLANS_LIMIT = 5;
async function recentPlans() {
  const info2 = byId("recent-plans-info");
  const list = byId("recent-plans");
  if (!project) {
    list.replaceChildren();
    info2.textContent = "未选项目，因此这一列没有读过任何方案。";
    return;
  }
  const current = epoch;
  const owner = project;
  const request2 = ++plansRequest;
  let data;
  try {
    data = await api(
      `/projects/${owner}/assistance-plans?limit=${RECENT_PLANS_LIMIT}`
    );
  } catch (error) {
    if (current !== epoch || request2 !== plansRequest) return;
    list.replaceChildren();
    info2.textContent = `最近方案没读到：${errMsg(error)}。这不代表这个项目没有方案。`;
    return;
  }
  if (current !== epoch || request2 !== plansRequest || owner !== project) return;
  if (!Array.isArray(data?.plans)) {
    list.replaceChildren();
    info2.textContent = "未读回：响应里没有 plans 数组，因此不能说这个项目没有方案。";
    return;
  }
  const rows = data.plans;
  if (!rows.length) {
    setListNotice("recent-plans", "还没有方案记录。设计辅助里可以立第一条。");
    info2.textContent = `这一页读到 ${data.returned} 条，这个项目共 ${data.total} 条。`;
    return;
  }
  list.replaceChildren(...rows.map((row) => {
    const li = document.createElement("li");
    li.className = "plan-line";
    const title = document.createElement("strong");
    title.textContent = row.objective;
    const meta = document.createElement("small");
    meta.textContent = `${row.created_at} · ${row.created_by}`;
    li.append(title, meta);
    return li;
  }));
  info2.textContent = `这一页读到 ${data.returned} 条，服务按写入时间倒序发回；这个项目共 ${data.total} 条` + (data.total > rows.length ? `，还有 ${data.total - rows.length} 条在这一页之外。` : "。");
}
function populateReferencePicker(assetIds) {
  const picker = byId("reference-picker");
  const selected = new Set(typeof document.querySelectorAll === "function" ? selectedReferences() : []);
  picker.replaceChildren();
  if (!assetIds.length) {
    const li = document.createElement("li");
    li.textContent = "尚未导入参考素材。先导入 PNG/JPEG，再回来为简报勾选。";
    picker.append(li);
    return;
  }
  for (const id2 of assetIds) {
    const li = document.createElement("li");
    const label2 = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.name = "reference-asset";
    box.value = id2;
    box.checked = selected.has(id2);
    label2.append(box, document.createTextNode(" " + id2));
    li.append(label2);
    picker.append(li);
  }
}
function selectedReferences() {
  return Array.from(document.querySelectorAll('input[name="reference-asset"]:checked')).map((el2) => el2.value);
}
async function verifyNative(asset) {
  const current = epoch;
  const owner = project;
  const request2 = ++verificationRequest;
  byId("native-info").textContent = "正在读取原生文件并校验 hash…";
  const data = await api(`/projects/${owner}/native-assets/${asset.id}/verify`).catch((error) => {
    if (current !== epoch || request2 !== verificationRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== verificationRequest) return;
  byId("native-info").textContent = `${data.asset.kind.toUpperCase()} · ${data.asset.version_id} · ${data.asset.verification} · ${data.asset.byte_size} bytes · ${data.asset.sha256} · rights: ${data.asset.rights}。此校验不代替宿主重开或人工质量验收。`;
}
async function nativeAssets(append = false) {
  if (append && nativeCursor === null) return;
  if (!append) {
    nativeCursor = null;
    byId("more-native").hidden = true;
  }
  const current = epoch;
  const owner = project;
  const request2 = ++nativeRequest;
  const data = await api(
    `/projects/${owner}/native-assets` + (append && nativeCursor ? `?after=${nativeCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request2 !== nativeRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request2 !== nativeRequest) return;
  if (!append) byId("native-assets").replaceChildren();
  for (const asset of data.assets)
    button$2("native-assets", `校验 ${asset.kind.toUpperCase()} · v${asset.version_no} · ${asset.version_id} · 数据库记录`, () => verifyNative(asset));
  if (!append && !data.assets.length) setListNotice("native-assets", "暂无已登记的 AI/PSD。");
  nativeCursor = data.next_cursor;
  byId("more-native").hidden = nativeCursor === null;
}
async function sendImport() {
  if (!pendingImport || busy) return;
  const job = pendingImport;
  busy = true;
  byId("import-button").disabled = true;
  byId("retry-import").hidden = true;
  setStatus("正在导入并验证图片。关闭页面不撤销服务端操作。");
  try {
    await api(`/projects/${job.project}/assets`, job.body);
    if (pendingImport === job) pendingImport = null;
    if (project === job.project) await refresh();
    setStatus("导入已保存；选择资产查看服务器读回。");
  } catch (error) {
    setStatus(`导入未确认：${errMsg(error)}。可使用同一幂等键重试；不会自动重复创建。`, true);
    byId("retry-import").hidden = pendingImport !== job;
  } finally {
    busy = false;
    byId("import-button").disabled = false;
  }
}
let deferredLegacyProjectRead = false;
function fixedToolsAtConnect() {
  const hash = typeof window !== "undefined" ? window.location?.hash : "";
  if (typeof hash !== "string" || hash.split("?")[0] !== "#/tools") return false;
  const params = new URLSearchParams(hash.split("?")[1]);
  return params.has("tool") || params.has("connection");
}
function hydrateLegacyProject(retryIfDeferred = false) {
  const generation = connectGeneration;
  const owner = project;
  void Promise.all([refresh(), loadDesignSystems(), refreshDesign()]).catch((error) => {
    if (generation !== connectGeneration || owner !== project || !connected) return;
    if (retryIfDeferred && error instanceof PageReadCancelledError) {
      deferredLegacyProjectRead = true;
      const hash = window.location.hash.split("?")[0];
      if (hash === "" || hash === "#/compatibility") resumeDeferredLegacyProject();
      return;
    }
    setStatus(`已连接，项目读回失败：${errMsg(error)}`, true);
  });
}
function resumeDeferredLegacyProject() {
  if (!deferredLegacyProjectRead || !connected || !token || !project) return;
  deferredLegacyProjectRead = false;
  hydrateLegacyProject(true);
}
async function connectLocalService(submittedToken = "") {
  const generation = ++connectGeneration;
  deferredLegacyProjectRead = false;
  if (!submittedToken) {
    setStatus("正在连接本机设计服务…");
    try {
      const response = await fetch("/api/local-session", { cache: "no-store", signal: AbortSignal.timeout(8e3) });
      if (!response.ok) throw new Error("本机服务未开启自动连接，请使用官方 workbench 启动入口。");
      const session = await response.json();
      if (generation !== connectGeneration) return;
      submittedToken = session.token || "";
    } catch (error) {
      if (generation !== connectGeneration) return;
      setStatus(errMsg(error), true);
      return;
    }
  }
  if (!/^[0-9a-f]{64}$/.test(submittedToken)) {
    token = "";
    connected = false;
    setStatus("访问令牌格式不正确。", true);
    return;
  }
  token = submittedToken;
  try {
    await projects();
    if (generation !== connectGeneration || token !== submittedToken) return;
    connected = true;
    byId("login").hidden = true;
    byId("workspace").hidden = false;
    byId("connection").textContent = "本机已连接";
    setStatus("选择或新建项目。");
    const fixed = fixedToolsAtConnect();
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function")
      window.dispatchEvent(new Event("hashchange"));
    if (project) {
      resetProject();
      if (fixed) deferredLegacyProjectRead = true;
      else hydrateLegacyProject();
    }
  } catch (error) {
    if (generation !== connectGeneration || token !== submittedToken) return;
    token = "";
    connected = false;
    setStatus(errMsg(error), true);
  }
}
byId("connect-form").onsubmit = async (event) => {
  event.preventDefault();
  const submittedToken = byId("token").value;
  byId("token").value = "";
  await connectLocalService(submittedToken);
};
byId("disconnect").onclick = () => {
  connectGeneration += 1;
  deferredLegacyProjectRead = false;
  token = "";
  connected = false;
  project = "";
  resetProject();
  byId("workspace").hidden = true;
  byId("login").hidden = false;
  byId("connection").textContent = "未连接";
  setStatus("已清除页面内存中的访问令牌。");
};
byId("project").onchange = () => {
  project = byId("project").value;
  rememberProject$1();
  resetProject();
  refresh().catch((e) => setStatus(errMsg(e), true));
  loadDesignSystems().catch((e) => setStatus(errMsg(e), true));
  refreshDesign().catch((e) => setStatus(errMsg(e), true));
};
byId("refresh").onclick = () => {
  void refresh().catch((e) => setStatus(errMsg(e), true));
  void loadDesignSystems().catch((e) => setStatus(errMsg(e), true));
  void refreshDesign().catch((e) => setStatus(errMsg(e), true));
};
byId("open-assistant").onclick = () => {
  if (typeof window === "undefined" || !window.location) return;
  window.location.hash = "#/assistant";
};
let creatingProject = false;
byId("create-form").onsubmit = async (event) => {
  event.preventDefault();
  if (creatingProject) return;
  creatingProject = true;
  const form = byId("create-form");
  const submit = typeof form.querySelector === "function" ? form.querySelector("button") : null;
  if (submit) submit.disabled = true;
  try {
    const data = await api("/projects", { name: byId("project-name").value });
    project = data.project.id;
    rememberProject$1();
    resetProject();
    await projects();
    byId("project-name").value = "";
    await refresh();
  } catch (error) {
    setStatus(errMsg(error), true);
  } finally {
    creatingProject = false;
    if (submit) submit.disabled = false;
  }
};
byId("import-form").onsubmit = async (event) => {
  event.preventDefault();
  if (busy) return;
  const input = byId("file");
  const file = input.files && input.files[0];
  const owner = project;
  if (!owner || !file) {
    setStatus("请先选择项目和图片。", true);
    return;
  }
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 32 * 1024 * 1024) {
    setStatus("仅支持不超过 32 MiB 的 PNG/JPEG。", true);
    return;
  }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (owner !== project) throw new Error("项目已切换，请重新导入");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    pendingImport = { project: owner, body: { content_base64: btoa(binary), idempotency_key: crypto.randomUUID() } };
    await sendImport();
  } catch (error) {
    setStatus(errMsg(error), true);
  }
};
byId("retry-import").onclick = () => {
  void sendImport();
};
byId("plan-form").onsubmit = async (event) => {
  event.preventDefault();
  if (planBusy) return;
  const current = epoch;
  const owner = project;
  try {
    if (!owner) throw new Error("请先选择项目");
    const raw = byId("plan-rir").value;
    const styles = byId("plan-styles").value;
    if (raw.length + styles.length > 39e5) throw new Error("对象计划过大");
    const body = {
      host: byId("plan-host").value,
      rir: JSON.parse(raw),
      text_styles: JSON.parse(styles)
    };
    const identity = JSON.stringify(body);
    if (!submittedPlan || submittedPlan.owner !== owner || submittedPlan.identity !== identity)
      submittedPlan = { owner, identity, key: crypto.randomUUID() };
    body.idempotency_key = submittedPlan.key;
    planBusy = true;
    byId("plan-submit").disabled = true;
    const data = await api(`/projects/${owner}/native-plans`, body);
    if (current !== epoch) return;
    await tasks();
    if (current !== epoch) return;
    setStatus(`对象计划已持久化：${data.task.attempt.state}。请从任务列表显式启动；未执行质量或权利验收。`);
  } catch (error) {
    if (current === epoch) setStatus(`计划提交未确认：${errMsg(error)}。内容不变时重试复用幂等键。`, true);
  } finally {
    planBusy = false;
    byId("plan-submit").disabled = false;
  }
};
byId("more-tasks").onclick = () => {
  void tasks(true).catch((e) => setStatus(errMsg(e), true));
};
byId("patch-form").onsubmit = async (event) => {
  event.preventDefault();
  if (patchBusy) return;
  const current = epoch;
  const owner = project;
  const source = patchSource;
  try {
    if (!source || source.owner !== owner) throw new Error("请先选择当前项目的 Illustrator 来源任务");
    const raw = byId("patch-json").value;
    if (raw.length > 9e5) throw new Error("局部修改过大");
    const body = { source_attempt_id: source.attempt, patch: JSON.parse(raw) };
    const identity = JSON.stringify({ source, body });
    if (!submittedPatch || submittedPatch.identity !== identity)
      submittedPatch = { identity, key: crypto.randomUUID() };
    body.idempotency_key = submittedPatch.key;
    patchBusy = true;
    byId("patch-submit").disabled = true;
    const data = await api(`/projects/${owner}/tasks/${source.job}/patch`, body);
    if (current !== epoch) return;
    await tasks();
    if (current !== epoch) return;
    setStatus(`局部修改已排队：${data.task.attempt.state} · 父版本 ${data.parent.version_id}。需显式启动，尚未执行或通过质量验收。`);
  } catch (error) {
    if (current === epoch) setStatus(`局部修改提交未确认：${errMsg(error)}。相同内容重试复用幂等键。`, true);
  } finally {
    patchBusy = false;
    byId("patch-submit").disabled = false;
  }
};
byId("more-events").onclick = () => {
  void loadEvents(eventJob, true).catch((e) => setStatus(errMsg(e), true));
};
byId("more-native").onclick = () => {
  void nativeAssets(true).catch((e) => setStatus(errMsg(e), true));
};
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === void 0) continue;
    if (key === "class") node.className = String(value);
    else if (key === "dataset") for (const [dk, dv] of Object.entries(value)) node.dataset[dk] = String(dv);
    else if (key.startsWith("on") || key === "type" || key === "value" || key === "placeholder")
      node[key] = value;
    else if (key === "style" && node.style) node.style.cssText = String(value);
    else node.setAttribute(key, String(value));
  }
  node.append(...children);
  return node;
}
function en(text2) {
  return el("span", { lang: "en" }, text2);
}
const SHAPE_MISSING = Symbol.for("design-lab/shape-missing");
const DISCONNECTED = Symbol.for("design-lab/disconnected");
function normaliseShape(live, template, prefix = "") {
  if (template === null || typeof template !== "object") return [];
  const missing = [];
  for (const [key, want] of Object.entries(template)) {
    const field2 = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(want)) {
      if (!Array.isArray(live[key])) {
        live[key] = [];
        missing.push(field2);
      }
    } else if (want !== null && typeof want === "object") {
      if (live[key] === null || typeof live[key] !== "object" || Array.isArray(live[key])) {
        live[key] = {};
        missing.push(field2);
      }
      missing.push(...normaliseShape(live[key], want, field2));
    }
  }
  return missing;
}
function shapeNoticeRows(...values) {
  const notes = values.map(shapeNotice).filter(Boolean);
  return notes.length ? [el("p", { class: "error" }, notes.join("；"))] : [];
}
function shapeNotice(value) {
  const missing = value?.[SHAPE_MISSING];
  return Array.isArray(missing) && missing.length ? `未读回：响应缺少 ${missing.join("、")}` : "";
}
function shapeFieldMissing(value, field2) {
  const missing = value?.[SHAPE_MISSING];
  return Array.isArray(missing) && missing.includes(field2);
}
function markDisconnected(payload) {
  const mark = (target) => {
    Object.defineProperty(target, DISCONNECTED, { value: true, enumerable: false });
  };
  mark(payload);
  for (const value of Object.values(payload)) {
    if (value !== null && typeof value === "object") mark(value);
  }
  return payload;
}
function disconnectedNotice(value) {
  return value?.[DISCONNECTED] === true ? "未读回" : "";
}
function emptyWording(value, noun, hint) {
  const offline = disconnectedNotice(value);
  return offline ? ["未读回", "连接服务后这里才有内容。"] : [noun, hint];
}
function emptyLi(value, noun, hint) {
  const [head, note] = emptyWording(value, noun, hint);
  return el("li", { class: "list-item" }, el("div", {}, el("strong", {}, head), el("small", {}, note)));
}
function emptyTd(value, noun, hint, colspan) {
  const [head, note] = emptyWording(value, noun, hint);
  return el("td", { colspan: String(colspan) }, `${head} ${note}`);
}
const STORAGE_KEY = "aiwork:appearance:v1";
const SCHEMA = "aiwork.appearance";
const MAX_THEMES = 5;
const MAX_SOURCE = 3 * 1024 * 1024;
const MAX_IMAGE = 220 * 1024;
const MAX_CONFIG = (MAX_THEMES + 1) * MAX_IMAGE + 16 * 1024;
const JPEG_URL = "data:image/jpeg;base64,";
const HEX = /^#[0-9a-f]{6}$/i;
const choices = {
  preset: { pearl: "珍珠白橙（默认）", graphite: "深石墨（专业审稿）", paper: "雾白" },
  background: { solid: "纯色", gradient: "渐变", image: "本地图片" },
  font: { "13": "13 px", "14": "14 px", "15": "15 px", "16": "16 px" },
  density: { compact: "紧凑", standard: "标准", comfortable: "舒展" },
  radius: { square: "方正", soft: "适中", round: "柔和" },
  shadow: { none: "无", subtle: "轻", medium: "中" },
  motion: { off: "关闭", subtle: "轻", standard: "标准" },
  review: { black: "近黑", charcoal: "深灰", gray: "中灰" }
};
const colors = {
  shell: "外壳底色",
  gradient: "渐变终点",
  nav: "顶栏",
  side: "侧栏",
  panel: "面板",
  workspace: "工作区",
  accent: "强调色"
};
const palettes = {
  // 2026-12-22 owner 视觉决策：默认改为中性珍珠白 + 活力橙；深石墨降级为可选的
  // 专业审稿预设。色值按实际叠色实算过（见 .project-local/phase1-20261222-refine/
  // contrast-check.mjs），语义文字在所有不透明底色上 >= 4.5:1。
  pearl: {
    shell: "#f9f6f1",
    gradient: "#fff1e8",
    nav: "#ffffff",
    side: "#fbf8f4",
    panel: "#ffffff",
    workspace: "#f8f5f0",
    accent: "#f47c32",
    inkTarget: "#b3490f",
    text: "#211f1c",
    muted: "#625b51",
    line: "#e9e1d7",
    success: "#1f6b4c",
    warning: "#8a5a00",
    danger: "#b3261e",
    info: "#1f5fa8"
  },
  graphite: {
    shell: "#151619",
    gradient: "#272a30",
    nav: "#151619",
    side: "#191b1f",
    panel: "#202227",
    workspace: "#101216",
    accent: "#eaa16f",
    inkTarget: "#f4a477",
    text: "#f1f2f4",
    muted: "#b6bbc5",
    line: "#3d4149",
    success: "#92d5b6",
    warning: "#edc47d",
    danger: "#ffadb4",
    info: "#a9c7ed"
  },
  paper: {
    shell: "#eeece8",
    gradient: "#dedbd6",
    nav: "#f7f6f4",
    side: "#eceae6",
    panel: "#fcfbf9",
    workspace: "#f2f0ed",
    accent: "#8b452a",
    inkTarget: "#8b452a",
    text: "#25272b",
    muted: "#52555d",
    line: "#cbc8c2",
    success: "#21624b",
    warning: "#785017",
    danger: "#933749",
    info: "#345981"
  }
};
function preset(p = "pearl") {
  const { shell, gradient, nav, side, panel, workspace, accent } = palettes[p];
  return {
    preset: p,
    shell,
    gradient,
    nav,
    side,
    panel,
    workspace,
    accent,
    background: "solid",
    font: "14",
    density: "standard",
    radius: "soft",
    shadow: "subtle",
    motion: "standard",
    review: "charcoal"
  };
}
function config(active = preset(), themes = []) {
  return { schema: SCHEMA, version: 1, active, themes };
}
function channels(hex2) {
  return [1, 3, 5].map((offset) => parseInt(hex2.slice(offset, offset + 2), 16));
}
function rgbHex(rgb) {
  return "#" + rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("");
}
function mix(from, to, ratio) {
  const end = channels(to);
  return rgbHex(channels(from).map((channel, i) => channel + (end[i] - channel) * ratio));
}
function luminance(color) {
  const [r, g, b] = (typeof color === "string" ? channels(color) : color).map((byte) => {
    const n = byte / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function minimum(color, grounds) {
  return Math.min(...grounds.map((ground) => contrast(color, ground)));
}
function repair(color, toward, grounds, target) {
  for (let percent = 0; percent < 100; percent += 2) {
    const adjusted = mix(color, toward, percent / 100);
    if (minimum(adjusted, grounds) >= target) return adjusted;
  }
  return toward;
}
function semantic(t) {
  const p = palettes[t.preset];
  const dark = t.preset === "graphite";
  const toward = dark ? "#ffffff" : "#000000";
  const input = mix(t.panel, toward, dark ? 0.045 : 0.03);
  const grounds = [t.nav, t.side, t.panel, t.workspace, input];
  for (const role of ["text", "muted", "success", "warning", "danger", "info"]) {
    if (minimum(p[role], grounds) < 4.5) {
      throw new Error("顶栏、侧栏、面板或工作区底色与语义文字未达到 4.5:1，请选择同色阶且对比更高的底色。");
    }
  }
  const accent = t.accent;
  const tinted = (ink) => {
    const mixed = channels(t.panel).map((value, i) => value * 0.9 + channels(ink)[i] * 0.1);
    return [mixed, rgbHex(mixed)];
  };
  const preferred = accent === p.accent ? p.inkTarget : accent;
  const repairOnTint = (target, backgrounds) => {
    for (let percent = 0; percent <= 100; percent += 2) {
      const candidate = mix(preferred, toward, percent / 100);
      if (minimum(candidate, backgrounds(candidate)) >= target) return candidate;
    }
    throw new Error("强调色无法达到可读对比度，请调整底色。");
  };
  const accentInk = repairOnTint(4.5, (candidate) => [...grounds, ...tinted(candidate)]);
  const onAccent = contrast(accent, "#000000") >= contrast(accent, "#ffffff") ? "#000000" : "#ffffff";
  const focusGrounds = [...grounds, ...tinted(accentInk)];
  const focus = repairOnTint(3, () => focusGrounds);
  const control = repair(p.line, toward, grounds, 3);
  const soft = mix(t.accent, t.panel, dark ? 0.82 : 0.88);
  return {
    ...p,
    input,
    accent,
    accentInk,
    onAccent,
    focus,
    control,
    soft,
    textRatio: Math.min(...[p.text, p.muted, p.success, p.warning, p.danger, p.info].map((c) => minimum(c, grounds))),
    accentRatio: Math.min(minimum(accentInk, [...grounds, ...tinted(accentInk)]), contrast(onAccent, accent)),
    focusRatio: minimum(focus, focusGrounds)
  };
}
function record$1(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("配置格式不正确。");
  return raw;
}
function choice(key, value) {
  if (typeof value !== "string" || !Object.hasOwn(choices[key], value)) throw new Error(`选项无效：${key}。`);
  return value;
}
function hex$1(raw, key) {
  if (typeof raw !== "string" || !HEX.test(raw)) throw new Error(`${colors[key]}不是有效颜色，需为 #RRGGBB。`);
  return raw.toLowerCase();
}
function themeName(raw) {
  if (typeof raw !== "string") throw new Error("请输入主题名称。");
  const name = raw.trim();
  if (!name || name.length > 32 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name)) {
    throw new Error("主题名称须为 1–32 字，且不能含控制字符。");
  }
  return name;
}
function readTheme(raw, imageFallback) {
  const value = record$1(raw);
  const t = {
    preset: choice("preset", value.preset),
    background: choice("background", value.background),
    font: choice("font", value.font),
    density: choice("density", value.density),
    radius: choice("radius", value.radius),
    shadow: choice("shadow", value.shadow),
    motion: choice("motion", value.motion),
    review: choice("review", value.review),
    shell: hex$1(value.shell, "shell"),
    gradient: hex$1(value.gradient, "gradient"),
    nav: hex$1(value.nav, "nav"),
    side: hex$1(value.side, "side"),
    panel: hex$1(value.panel, "panel"),
    workspace: hex$1(value.workspace, "workspace"),
    accent: hex$1(value.accent, "accent")
  };
  semantic(t);
  if (value.image !== void 0 || t.background === "image") {
    try {
      checkStoredImage(value.image);
      t.image = value.image;
    } catch (error) {
      if (!imageFallback) throw error;
      imageFallback();
      return withoutImage(t);
    }
  }
  return t;
}
function parseConfig(text2, imageFallback) {
  if (text2.length > MAX_CONFIG) throw new Error("配置文件过大。");
  const raw = record$1(JSON.parse(text2));
  if (raw.schema !== SCHEMA || raw.version !== 1) throw new Error("无法识别此外观配置版本（当前支持 v1）。");
  if (!Array.isArray(raw.themes) || raw.themes.length > MAX_THEMES) throw new Error(`配置最多含 ${MAX_THEMES} 个自定义主题。`);
  const themes = raw.themes.map((item) => {
    const row = record$1(item);
    return { name: themeName(row.name), theme: readTheme(row.theme, imageFallback) };
  });
  if (new Set(themes.map(({ name }) => name)).size !== themes.length) throw new Error("自定义主题重名。");
  return config(readTheme(raw.active, imageFallback), themes);
}
function withoutImage(t) {
  const { image: _image, ...rest } = t;
  return t.background === "image" ? { ...rest, background: "solid", shell: palettes[t.preset].shell } : rest;
}
function imageHeader(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 24 && data.getUint32(0) === 2303741511 && data.getUint32(4) === 218765834 && data.getUint32(8) === 13 && data.getUint32(12) === 1229472850) {
    return { mime: "image/png", width: data.getUint32(16), height: data.getUint32(20) };
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    for (let offset = 2; offset + 4 <= bytes.length; ) {
      if (bytes[offset++] !== 255) break;
      while (bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (offset + 2 > bytes.length || marker === 218 || marker === 217) break;
      const size = data.getUint16(offset);
      if (size < 2 || offset + size > bytes.length) break;
      if ([192, 193, 194].includes(marker) && size >= 8) {
        return { mime: "image/jpeg", width: data.getUint16(offset + 5), height: data.getUint16(offset + 3) };
      }
      offset += size;
    }
  }
  throw new Error("图片无效，仅支持可解码的 PNG 或 JPEG，不接受 SVG、远程地址或其他格式。");
}
function checkStoredImage(raw) {
  if (typeof raw !== "string" || raw.length > MAX_IMAGE || !raw.startsWith(JPEG_URL)) {
    throw new Error("外观配置缺少本地背景图，或图片格式 / 大小不符合限制。");
  }
  const base64 = raw.slice(JPEG_URL.length);
  if (!/^[a-z0-9+/]+={0,2}$/i.test(base64) || base64.length % 4 !== 0) throw new Error("本地背景图编码无效。");
  const { mime, width, height } = imageHeader(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
  if (mime !== "image/jpeg" || !width || !height || width > 1280 || height > 1280) {
    throw new Error("本地背景图须为最长边不超过 1280 px 的 JPEG。");
  }
}
function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("无法读取图片。"));
    reader.onerror = reader.onabort = () => reject(new Error("无法读取图片。"));
    reader.readAsDataURL(blob);
  });
}
async function decodeImage(src) {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("本地背景图解码失败。");
  }
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("本地背景图为空。");
  return image;
}
async function readLocalImage(file, backdrop) {
  if (!file.size || file.size > MAX_SOURCE) throw new Error("图片文件须在 3 MiB 内。");
  const bytes = await file.arrayBuffer();
  const { mime, width, height } = imageHeader(new Uint8Array(bytes));
  const bounded = (w, h) => w > 0 && h > 0 && Math.max(w, h) <= 4096 && w * h <= 12e6;
  if (!bounded(width, height)) throw new Error("图片须在 4096 px / 1200 万像素内。");
  const image = await decodeImage(await dataUrl(new Blob([bytes], { type: mime })));
  if (!bounded(image.naturalWidth, image.naturalHeight)) throw new Error("图片须在 4096 px / 1200 万像素内。");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法生成本地背景副本。");
  for (const [edge, quality] of [[1280, 0.8], [1024, 0.68], [768, 0.55]]) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", quality);
    if (result.startsWith(JPEG_URL) && result.length <= MAX_IMAGE) return result;
  }
  throw new Error("背景副本仍超过大小限制，请改用较小图片。");
}
let committed;
let warning = "";
let liveRevision = 0;
let previewOwner;
const verifiedImages = /* @__PURE__ */ new Set();
const decoding = /* @__PURE__ */ new Map();
function verifyImage(src) {
  if (verifiedImages.has(src)) return Promise.resolve();
  const prior = decoding.get(src);
  if (prior) return prior;
  const pending = decodeImage(src).then(() => {
    rememberImage(src);
  }).finally(() => {
    decoding.delete(src);
  });
  decoding.set(src, pending);
  return pending;
}
function rememberImage(image) {
  verifiedImages.add(image);
  if (verifiedImages.size > MAX_THEMES + 1) verifiedImages.delete(verifiedImages.values().next().value);
}
function paint(t) {
  const root = document.documentElement;
  if (!root?.style?.setProperty || !root.dataset) return;
  const s = semantic(t);
  const dark = t.preset === "graphite";
  const mode = t.background === "image" && !t.image ? "solid" : t.background;
  const tone = t.shadow === "medium" ? dark ? "0 8px 24px #0006" : "0 8px 24px #20242b29" : t.shadow === "subtle" ? dark ? "0 2px 10px #0005" : "0 2px 10px #20242b17" : "none";
  const gap = { compact: 8, standard: 12, comfortable: 16 }[t.density];
  const radius = { square: 2, soft: 7, round: 12 }[t.radius];
  const motion = { off: ["0ms", "0ms"], subtle: ["100ms", "130ms"], standard: ["120ms", "180ms"] }[t.motion];
  const decoration = mode === "gradient" ? `linear-gradient(135deg, ${t.shell}, ${t.gradient})` : mode === "image" ? `linear-gradient(${t.shell}b8, ${t.shell}b8), url("${t.image}")` : "none";
  Object.assign(root.dataset, {
    appearance: t.preset,
    appearanceBackground: mode,
    appearanceDensity: t.density,
    appearanceMotion: t.motion,
    appearanceReview: t.review
  });
  const variables = {
    shell: t.shell,
    decoration,
    nav: t.nav,
    side: t.side,
    panel: t.panel,
    workspace: t.workspace,
    input: s.input,
    "color-scheme": dark ? "dark" : "light",
    text: s.text,
    muted: s.muted,
    line: s.line,
    control: s.control,
    accent: s.accent,
    "accent-ink": s.accentInk,
    "accent-soft": s.soft,
    "on-accent": s.onAccent,
    focus: s.focus,
    success: s.success,
    warning: s.warning,
    danger: s.danger,
    info: s.info,
    "font-size": `${t.font}px`,
    gap: `${gap}px`,
    radius: `${radius}px`,
    shadow: tone,
    "motion-fast": motion[0],
    motion: motion[1],
    review: { black: "#080808", charcoal: "#202020", gray: "#6b6b6b" }[t.review]
  };
  for (const [key, value] of Object.entries(variables)) root.style.setProperty(`--aw-${key}`, value);
}
function apply(t, imageFailure, imageReady) {
  const revision = ++liveRevision;
  if (t.background !== "image" || !t.image || verifiedImages.has(t.image)) {
    paint(t);
    return;
  }
  const src = t.image;
  paint(withoutImage(t));
  void verifyImage(src).then(() => {
    if (revision === liveRevision) {
      paint(t);
      imageReady?.();
    }
  }, () => {
    if (revision === liveRevision) imageFailure();
  });
}
function savedConfig() {
  if (committed) return committed;
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw !== null && raw !== void 0) return committed = parseConfig(raw, () => {
      warning = "部分本地图片缺失或无效，已改用纯色。";
    });
    if (!globalThis.localStorage) warning = "本地存储不可用，当前使用默认外观。";
  } catch (error) {
    warning = error instanceof SyntaxError || !(error instanceof DOMException) ? "本地外观配置损坏或不受支持，已回到默认外观；保存新配置才会替换旧记录。" : "无法读取本地存储，当前使用默认外观。";
  }
  return committed = config();
}
function restoreAppearance() {
  if (typeof document === "undefined") return;
  const current = savedConfig();
  apply(current.active, () => {
    committed = config(withoutImage(current.active), current.themes);
    warning = "本地背景图无法解码，已改用中性纯色；原保存记录未被覆盖。";
    const notice = document.getElementById("appearance-storage-notice");
    if (notice) notice.textContent = warning;
  });
}
function optionSelect(key) {
  return el("select", { id: `appearance-${key}`, class: "input" }, ...Object.entries(choices[key]).map(
    ([value, label2]) => el("option", { value }, label2)
  ));
}
function label(text2, field2) {
  return el("label", { class: "appearance-field" }, el("span", {}, text2), field2);
}
function button$1(text2, handler, primary = false) {
  return el("button", { type: "button", class: primary ? "primary-btn" : "ghost-btn", onclick: handler }, text2);
}
function message(error) {
  return error instanceof Error ? error.message : "操作未完成。";
}
function renderAppearancePanel() {
  let draft = savedConfig();
  let work = 0;
  let pendingWork = -1;
  let observer;
  const notice = el("p", { class: "view-hint", id: "appearance-storage-notice", role: "status" }, warning);
  const feedback = el("p", { class: "view-hint appearance-status", role: "status" });
  const ratios = el("p", { class: "view-hint appearance-contrast" });
  const status = (text2, error = false) => {
    feedback.textContent = text2;
    feedback.classList.toggle("error", error);
  };
  const panel = el("section", { class: "panel appearance-panel", id: "settings-appearance", "aria-labelledby": "appearance-title" });
  panel.tabIndex = -1;
  const present = Object.fromEntries(Object.keys(choices).map((key) => [key, optionSelect(key)]));
  const presetChoice = present.preset;
  presetChoice.prepend(el("option", { value: "" }, "选择并载入预设"));
  const paintFields = Object.fromEntries(Object.keys(colors).map((key) => [
    key,
    el("input", { type: "color", id: `appearance-${key}` })
  ]));
  const names = el("select", { class: "input", id: "appearance-saved-themes" });
  const name = el("input", { type: "text", class: "input", id: "appearance-theme-name", maxlength: 32, placeholder: "例如：日间审稿" });
  const upload = el("input", { type: "file", id: "appearance-image", accept: "image/png,image/jpeg" });
  const importFile = el("input", { type: "file", id: "appearance-import", accept: ".json,application/json" });
  const sample = el("img", { alt: "本地外壳背景副本（可点击取色）", decoding: "async", class: "appearance-image-sample" });
  const gradientField = label(colors.gradient, paintFields.gradient);
  const copySample = button$1("取中心色作强调", () => sampleColor(0.5, 0.5));
  const imageControls = el(
    "div",
    { class: "appearance-image-controls" },
    label("选择本地背景图", upload),
    el("p", { class: "view-hint" }, "PNG / JPEG · 3 MiB 内 · 最长边 4096 px · 最多 1200 万像素；保存的是缩小后的本机副本。"),
    sample,
    el("div", { class: "kb-actions" }, copySample, button$1("清除背景图", () => update(withoutImage(draft.active), "已移除草稿中的背景图。")))
  );
  function syncFields() {
    const t = draft.active;
    for (const key of Object.keys(present)) present[key].value = key === "preset" ? "" : t[key];
    for (const key of Object.keys(paintFields)) paintFields[key].value = t[key];
    gradientField.hidden = t.background !== "gradient";
    imageControls.hidden = t.background !== "image";
    if (t.background === "image" && t.image && verifiedImages.has(t.image)) {
      if (sample.getAttribute("src") !== t.image) sample.src = t.image;
      sample.hidden = false;
      copySample.disabled = false;
    } else {
      sample.removeAttribute("src");
      sample.hidden = true;
      copySample.disabled = true;
    }
    const s = semantic(t);
    ratios.textContent = `底色实算最低对比度：语义文字 ${s.textRatio.toFixed(2)}:1 · 强调 ${s.accentRatio.toFixed(2)}:1 · 焦点 ${s.focusRatio.toFixed(2)}:1。` + (s.accent !== t.accent ? ` 已将强调色从 ${t.accent.toUpperCase()} 调整为 ${s.accent.toUpperCase()}。` : "");
  }
  function syncNames(selected = "") {
    names.replaceChildren(
      el("option", { value: "" }, `已存主题（${draft.themes.length}/${MAX_THEMES}）`),
      ...draft.themes.map((row) => el("option", { value: row.name }, row.name))
    );
    names.value = selected;
  }
  function stopWatching() {
    observer?.disconnect();
    observer = void 0;
    if (previewOwner === owner) previewOwner = void 0;
  }
  function cancel(text2 = "已取消未保存的更改。") {
    ++work;
    stopWatching();
    restoreAppearance();
    draft = savedConfig();
    name.value = "";
    notice.textContent = warning;
    syncFields();
    syncNames();
    status(text2);
  }
  const owner = { cancel: () => cancel() };
  function watch() {
    if (!panel.isConnected) return false;
    if (previewOwner !== owner) {
      previewOwner?.cancel();
      previewOwner = owner;
      observer = new MutationObserver(() => {
        if (!panel.isConnected) cancel();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    return true;
  }
  function preview2(text2) {
    if (!watch()) return;
    const current = draft.active;
    apply(current, () => {
      draft = config(withoutImage(current), draft.themes);
      syncFields();
      status("本地背景图无法解码，草稿已回到中性纯色。", true);
    }, () => {
      if (panel.isConnected && draft.active === current) syncFields();
    });
    syncFields();
    status(text2);
  }
  function update(next, text2 = "正在预览；保存后才会记住。") {
    ++work;
    try {
      semantic(next);
    } catch (error) {
      syncFields();
      status(message(error), true);
      return;
    }
    draft = config(next, draft.themes);
    preview2(text2);
  }
  for (const key of Object.keys(present)) {
    present[key].onchange = () => {
      if (key === "preset") {
        if (presetChoice.value) update(preset(choice(key, presetChoice.value)), "正在预览所选预设。");
      } else update({ ...draft.active, [key]: choice(key, present[key].value) });
    };
  }
  for (const key of Object.keys(paintFields)) {
    paintFields[key].oninput = () => {
      try {
        update({ ...draft.active, [key]: hex$1(paintFields[key].value, key) });
      } catch (error) {
        status(message(error), true);
      }
    };
  }
  names.onchange = () => {
    const row = draft.themes.find((item) => item.name === names.value);
    if (!row) return;
    name.value = "";
    update({ ...row.theme }, `正在预览「${row.name}」；输入新名称可另存。`);
  };
  function sampleColor(x, y) {
    if (!sample.naturalWidth || !sample.naturalHeight) {
      status("背景副本尚未载入。", true);
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      status("当前无法从背景副本取色。", true);
      return;
    }
    const px = Math.max(0, Math.min(sample.naturalWidth - 1, Math.floor(x * sample.naturalWidth)));
    const py = Math.max(0, Math.min(sample.naturalHeight - 1, Math.floor(y * sample.naturalHeight)));
    ctx.drawImage(sample, px, py, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    update({ ...draft.active, accent: rgbHex([r, g, b]) }, "已从本机背景副本取色，仅改变强调色草稿。");
  }
  sample.onclick = (event) => {
    const rect = sample.getBoundingClientRect();
    if (rect.width && rect.height) sampleColor((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  upload.onchange = () => {
    const file = upload.files?.[0];
    upload.value = "";
    if (!file || !watch()) return;
    const token2 = pendingWork = ++work;
    status("正在读取并缩小本地图片…");
    void readLocalImage(file, draft.active.shell).then((image) => {
      if (!panel.isConnected || token2 !== work) return;
      rememberImage(image);
      update({ ...draft.active, background: "image", image }, "正在预览本机背景副本。");
    }, (error) => {
      if (panel.isConnected && token2 === work) {
        pendingWork = -1;
        status(message(error), true);
      }
    });
  };
  importFile.onchange = () => {
    const file = importFile.files?.[0];
    importFile.value = "";
    if (!file || !watch()) return;
    ++work;
    if (file.size > MAX_CONFIG) {
      status("配置文件过大。", true);
      return;
    }
    const token2 = pendingWork = work;
    status("正在校验本地外观配置…");
    const read = async () => {
      let imported;
      try {
        imported = parseConfig(await file.text());
      } catch (error) {
        throw error instanceof SyntaxError ? new Error("JSON 无法解析。") : error;
      }
      const images = new Set([imported.active, ...imported.themes.map((row) => row.theme)].map((t) => t.image));
      for (const src of images) {
        if (token2 !== work || !panel.isConnected) break;
        if (src) await verifyImage(src);
      }
      return imported;
    };
    void read().then((imported) => {
      if (!panel.isConnected || token2 !== work) return;
      pendingWork = -1;
      draft = imported;
      syncNames();
      preview2("已导入草稿；保存将替换本机外观与自定义主题清单。");
    }, (error) => {
      if (panel.isConnected && token2 === work) {
        pendingWork = -1;
        status(`导入失败：${message(error)}`, true);
      }
    });
  };
  const save = () => {
    if (pendingWork === work) {
      status("正在读取本地文件，请完成后再保存。", true);
      return;
    }
    if (draft.active.background === "image" && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
      status("请选择可解码的本地图片，或改用纯色 / 渐变再保存。", true);
      return;
    }
    try {
      const json = JSON.stringify(draft);
      if (json.length > MAX_CONFIG) throw new Error("外观配置超过大小限制。");
      globalThis.localStorage.setItem(STORAGE_KEY, json);
    } catch (error) {
      status(error instanceof DOMException && error.name === "QuotaExceededError" ? "本地存储空间不足，未保存。可移除背景图或自定义主题后重试。" : "本地存储不可写，未保存。可以先导出当前草稿。", true);
      return;
    }
    ++work;
    committed = draft;
    stopWatching();
    warning = "";
    notice.textContent = "";
    status("外观已保存在此浏览器，不影响项目数据。");
  };
  const copy = () => {
    try {
      if (pendingWork === work) throw new Error("正在读取本地文件，请完成后再另存。");
      const title = themeName(name.value);
      if (draft.themes.some((row) => row.name === title)) throw new Error("主题名称已存在，请换一个名称。");
      if (draft.themes.length >= MAX_THEMES) throw new Error(`最多 ${MAX_THEMES} 个主题，请先移除不需要的主题。`);
      if (draft.active.background === "image" && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
        throw new Error("请先选择可解码的背景图，或改用纯色 / 渐变。");
      }
      ++work;
      draft = config(draft.active, [...draft.themes, { name: title, theme: { ...draft.active } }]);
      syncNames(title);
      name.value = "";
      preview2(`已复制为「${title}」；保存后保留。`);
    } catch (error) {
      status(message(error), true);
    }
  };
  const remove = () => {
    const selected = names.value;
    if (!selected) {
      status("请先选择要移除的自定义主题。", true);
      return;
    }
    ++work;
    draft = config(draft.active, draft.themes.filter((row) => row.name !== selected));
    syncNames();
    preview2(`已从草稿清单移除「${selected}」；保存后生效，当前预览不变。`);
  };
  const exportConfig = () => {
    try {
      if (pendingWork === work) throw new Error("正在读取本地文件，请完成后再导出。");
      if (draft.active.background === "image" && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
        throw new Error("请先选择可解码的背景图，或改用纯色 / 渐变。");
      }
      const content = JSON.stringify(draft, null, 2);
      if (content.length > MAX_CONFIG || new Blob([content]).size > MAX_CONFIG) throw new Error("配置文件过大。");
      const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
      const link = el("a", { href: url, download: "aiwork-appearance-v1.json" });
      panel.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
      }
      status("已请求下载 v1 外观草稿；若含背景图，副本也在 JSON 内，请妥善保管。");
    } catch (error) {
      status(`无法导出：${message(error)}`, true);
    }
  };
  panel.append(
    el("h3", { id: "appearance-title" }, "外观"),
    el("p", { class: "view-hint" }, "仅调整本机界面，不修改项目、固定版本或素材像素。离开此区时，未保存的预览会还原。"),
    notice,
    el(
      "div",
      { class: "kb-actions appearance-actions" },
      button$1("保存外观", save, true),
      button$1("取消预览", () => cancel()),
      button$1("恢复默认外观", () => update(preset(), "默认外观（珍珠白橙）正在预览；保存后生效，自定义主题不删除。"))
    ),
    el(
      "fieldset",
      { class: "appearance-group" },
      el("legend", {}, "主题与副本"),
      el("div", { class: "appearance-fields" }, label("载入内置预设", presetChoice), label("自定义主题", names), label("另存名称", name)),
      el("div", { class: "kb-actions" }, button$1("复制 / 另存主题", copy), button$1("移除所选主题", remove))
    ),
    el(
      "fieldset",
      { class: "appearance-group" },
      el("legend", {}, "外壳与审稿"),
      el(
        "div",
        { class: "appearance-fields" },
        label("外壳背景", present.background),
        label(colors.shell, paintFields.shell),
        gradientField,
        label(colors.accent, paintFields.accent),
        label("审稿中性基底", present.review)
      ),
      imageControls,
      el("details", {}, el("summary", {}, "导航和面板底色"), el(
        "div",
        { class: "appearance-fields" },
        ...["nav", "side", "panel", "workspace"].map((key) => label(colors[key], paintFields[key]))
      )),
      ratios
    ),
    el(
      "fieldset",
      { class: "appearance-group" },
      el("legend", {}, "阅读与层次"),
      el(
        "div",
        { class: "appearance-fields" },
        label("字号", present.font),
        label("密度", present.density),
        label("圆角", present.radius),
        label("阴影", present.shadow),
        label("动效", present.motion)
      )
    ),
    el(
      "details",
      { class: "appearance-portability" },
      el("summary", {}, "导入／导出外观配置"),
      el("p", { class: "view-hint" }, "JSON v1 包含当前草稿、所有自定义主题及其背景副本。不访问网络。导入先预览，只有保存才会覆盖。"),
      el("div", { class: "kb-actions" }, label("从本地 JSON 导入", importFile), button$1("导出 JSON", exportConfig))
    ),
    feedback
  );
  syncFields();
  syncNames();
  const initial = draft.active;
  if (initial.background === "image" && initial.image && !verifiedImages.has(initial.image)) {
    void verifyImage(initial.image).then(() => {
      if (draft.active === initial) syncFields();
    }, () => {
      if (draft.active === initial) {
        draft = config(withoutImage(initial), draft.themes);
        syncFields();
        notice.textContent = "本地背景图无法解码，已改用中性纯色。";
      }
    });
  }
  return panel;
}
const DEFAULT_CHAT_PANEL_WIDTH = 460;
const MIN_CHAT_PANEL_WIDTH = 345;
const FALLBACK_MAX_CHAT_PANEL_WIDTH = 720;
const MIN_WORKSPACE_PANEL_WIDTH = 400;
const SPLIT_RESIZE_HANDLE_WIDTH = 4;
const MIN_NORMAL_SPLIT_WIDTH = MIN_CHAT_PANEL_WIDTH + SPLIT_RESIZE_HANDLE_WIDTH + MIN_WORKSPACE_PANEL_WIDTH;
function workspacePanelMinWidthForSplit(splitWidth) {
  if (!Number.isFinite(splitWidth) || splitWidth <= 0) return MIN_WORKSPACE_PANEL_WIDTH;
  return splitWidth < MIN_NORMAL_SPLIT_WIDTH ? 0 : MIN_WORKSPACE_PANEL_WIDTH;
}
function maxChatPanelWidthForSplit(splitWidth) {
  if (!Number.isFinite(splitWidth) || splitWidth <= 0) return FALLBACK_MAX_CHAT_PANEL_WIDTH;
  const workspaceMinWidth = workspacePanelMinWidthForSplit(splitWidth);
  const viewportAwareMax = splitWidth - SPLIT_RESIZE_HANDLE_WIDTH - workspaceMinWidth;
  const equalSplitWidth = Math.floor((splitWidth - SPLIT_RESIZE_HANDLE_WIDTH) / 2);
  const responsiveMax = Math.max(FALLBACK_MAX_CHAT_PANEL_WIDTH, equalSplitWidth);
  return Math.max(0, Math.min(responsiveMax, Math.floor(viewportAwareMax)));
}
function clampChatPanelWidth(width, maxWidth = FALLBACK_MAX_CHAT_PANEL_WIDTH) {
  const effectiveMax = Math.max(0, Math.floor(maxWidth));
  const effectiveMin = Math.min(MIN_CHAT_PANEL_WIDTH, effectiveMax);
  return Math.min(effectiveMax, Math.max(effectiveMin, Math.round(width)));
}
function workspacePanelTrackForMinWidth(workspacePanelMinWidth) {
  return workspacePanelMinWidth === 0 ? "minmax(0, 1fr)" : `minmax(${workspacePanelMinWidth}px, 1fr)`;
}
function resolveProjectSplitLayout(splitWidth, saved) {
  const workspacePanelMinWidth = workspacePanelMinWidthForSplit(splitWidth);
  const chatPanelMaxWidth = maxChatPanelWidthForSplit(splitWidth);
  const preferredWidth = saved.width;
  return {
    chatPanelWidth: clampChatPanelWidth(preferredWidth, chatPanelMaxWidth),
    chatPanelMaxWidth,
    workspacePanelMinWidth,
    workspacePanelTrack: workspacePanelTrackForMinWidth(workspacePanelMinWidth)
  };
}
const K = Uint32Array.of(
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
);
const rotate = (word, n) => word >>> n | word << 32 - n;
class BoundedSha256 {
  h = Uint32Array.of(
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  );
  words = new Uint32Array(64);
  tail = new Uint8Array(64);
  length = 0;
  pending = 0;
  finished = false;
  update(chunk) {
    if (this.finished || !Number.isSafeInteger(this.length + chunk.length)) throw new Error("Digest state invalid");
    this.length += chunk.length;
    let cursor = 0;
    if (this.pending) {
      const take = Math.min(64 - this.pending, chunk.length);
      this.tail.set(chunk.subarray(0, take), this.pending);
      cursor = take;
      this.pending += take;
      if (this.pending === 64) {
        this.process(this.tail, 0);
        this.pending = 0;
      } else return;
    }
    for (; cursor + 64 <= chunk.length; cursor += 64) this.process(chunk, cursor);
    this.tail.set(chunk.subarray(cursor), 0);
    this.pending = chunk.length - cursor;
  }
  process(block, start) {
    const w = this.words;
    for (let i = 0; i < 16; i++) {
      const n = start + 4 * i;
      w[i] = block[n] << 24 | block[n + 1] << 16 | block[n + 2] << 8 | block[n + 3];
    }
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2];
      w[i] = w[i - 16] + (rotate(x, 7) ^ rotate(x, 18) ^ x >>> 3) + w[i - 7] + (rotate(y, 17) ^ rotate(y, 19) ^ y >>> 10);
    }
    const state = this.h;
    let a = state[0], b = state[1], c = state[2], d = state[3], e = state[4], f = state[5], g = state[6], h = state[7];
    for (let i = 0; i < 64; i++) {
      const t1 = h + (rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
      const t2 = (rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
      h = g;
      g = f;
      f = e;
      e = d + t1 | 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 | 0;
    }
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
    state[4] += e;
    state[5] += f;
    state[6] += g;
    state[7] += h;
  }
  hex() {
    if (this.finished) throw new Error("Digest already finalized");
    this.finished = true;
    this.tail.fill(0, this.pending);
    this.tail[this.pending] = 128;
    if (this.pending >= 56) {
      this.process(this.tail, 0);
      this.tail.fill(0);
    }
    new DataView(this.tail.buffer).setBigUint64(56, BigInt(this.length) * 8n);
    this.process(this.tail, 0);
    return Array.from(this.h, (x) => x.toString(16).padStart(8, "0")).join("");
  }
}
const BLOCK = 1024 * 1024;
const NATIVE_LARGE_LIMIT = 64 * BLOCK;
const hex = (value, length) => new RegExp("^[0-9a-f]{" + length + "}$").test(value);
async function request(path, options, signal) {
  if (!token || !path.startsWith("/v1/")) throw new Error("本地会话不可用，请连接后重试。");
  const headers = new Headers(options.headers);
  headers.set("Authorization", "Bearer " + token);
  const response = await fetch("/api" + path, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
    signal
  });
  if (!response.ok) {
    const reported = await response.json().catch(() => ({}));
    throw new Error(String(reported.error || "HTTP " + response.status));
  }
  return response;
}
async function stageLargeOriginal(path, file, format, binding, signal, stagePath, progress, baseResultId, dieline = false) {
  const hash = new BoundedSha256();
  for (let at = 0; at < file.size; at += BLOCK) {
    signal.throwIfAborted();
    hash.update(new Uint8Array(await file.slice(at, at + BLOCK).arrayBuffer()));
  }
  signal.throwIfAborted();
  const digest2 = "sha256:" + hash.hex();
  const root = path + (dieline ? "/dieline-upload-staging" : format === "pdf" ? "/print-upload-staging" : "/native-upload-staging");
  const stage = await api(root, {
    confirmed: true,
    file_format: format,
    binding_sha256: binding,
    byte_size: file.size,
    expected_sha256: digest2,
    ...baseResultId ? { amend_result_id: baseResultId } : {}
  });
  if (stage.state !== "STAGED_ONLY" || !hex(stage.upload_id, 32) || stage.block_bytes !== BLOCK || stage.expected_sha256 !== digest2 || stage.format !== format || stage.size !== file.size || stage.amend_result_id !== (baseResultId ?? null) || !Number.isSafeInteger(stage.next_offset) || stage.next_offset < 0 || stage.next_offset > file.size || stage.next_offset !== file.size && stage.next_offset % BLOCK !== 0)
    throw new Error("续传会话与当前选中的文件不匹配。");
  const upload = root + "/" + stage.upload_id;
  stagePath(upload);
  for (let at = stage.next_offset; at < file.size; at += BLOCK) {
    const end = Math.min(file.size, at + BLOCK);
    const block = {
      method: "PUT",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Upload-Offset": String(at)
      },
      body: file.slice(at, end)
    };
    let response;
    try {
      response = await request(upload, block, signal);
    } catch (error) {
      if (signal.aborted || !(error instanceof TypeError)) throw error;
      progress("本地连接暂时中断，正在重试同一分块；未登记。");
      response = await request(upload, block, signal);
    }
    const reply = await response.json();
    if (reply.upload_id !== stage.upload_id || reply.next_offset !== end || reply.state !== "STAGED_ONLY")
      throw new Error("暂存偏移无法确认。请重新选择同一文件，按真实进度续传。");
    progress("已暂存 " + Math.round(end / file.size * 100) + "%；尚未登记。");
  }
  signal.throwIfAborted();
  const receipt2 = await api(upload + "/seal", { confirmed: true });
  if (receipt2.state !== "REGISTERED_ARTIFACT_ONLY" || receipt2.artifact.transport !== "FIXED_BINARY_STREAM" || receipt2.artifact.sha256 !== digest2 || receipt2.artifact.byte_size !== file.size || receipt2.artifact.format !== format || receipt2.artifact.amend_result_id !== baseResultId || !(dieline ? /^dieline-return-[0-9a-f]{32}$/ : format === "pdf" ? /^print-return-[0-9a-f]{32}$/ : /^native-return-[0-9a-f]{32}$/).test(receipt2.artifact.id))
    throw new Error("封存回执与原件不匹配。");
  return receipt2.artifact;
}
async function cancelLargeOriginal(upload) {
  await request(upload, { method: "DELETE" }, AbortSignal.timeout(1e4));
}
async function downloadLargeOriginal(resultId, original, dieline = false) {
  if (!hex(resultId, 32) || !navigator.storage?.getDirectory || original.byte_size < (original.format === "pdf" ? 64 : 8 * BLOCK + 1) || original.byte_size > NATIVE_LARGE_LIMIT)
    throw new Error("当前环境不能流式保存这份原件。不会改为大内存下载。");
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("aiwork-fixed-downloads", { create: true });
  const ownDirectory = dir;
  if (ownDirectory.keys) {
    let scanned = 0;
    for await (const name of ownDirectory.keys()) {
      if (++scanned > 64) break;
      const match = /^(\d{13})-[0-9a-f-]{36}[.]part$/.exec(name);
      if (match && Date.now() - Number(match[1]) > 24 * 60 * 6e4)
        await dir.removeEntry(name).catch(() => {
        });
    }
  }
  const temp = Date.now() + "-" + crypto.randomUUID() + ".part";
  const handle = await dir.getFileHandle(temp, { create: true });
  let writer;
  let link;
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 12e4);
  try {
    const suffix = dieline ? "/dieline-content" : original.format === "pdf" ? "/print-export-content" : "/editable-original-content";
    const response = await request("/v1/results/" + resultId + suffix, { method: "GET" }, controller.signal);
    if (!response.body || response.headers.get("X-Content-SHA256") !== original.sha256 || response.headers.get("Content-Type") !== "application/octet-stream" || response.headers.get("Content-Length") !== String(original.byte_size))
      throw new Error("固定原件流响应与登记摘要或大小不符。");
    writer = await handle.createWritable();
    const reader = response.body.getReader();
    const hash = new BoundedSha256();
    let size = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > original.byte_size) throw new Error("原件字节超出登记大小。");
        hash.update(part.value);
        await writer.write(part.value);
      }
    } finally {
      reader.releaseLock();
    }
    if (size !== original.byte_size || "sha256:" + hash.hex() !== original.sha256)
      throw new Error("原件流未收到完整验证字节。");
    await writer.close();
    writer = void 0;
    link = URL.createObjectURL(await handle.getFile());
    const a = document.createElement("a");
    a.href = link;
    a.download = "historical-" + original.id + "." + original.format;
    document.body.append(a);
    a.click();
    a.remove();
  } finally {
    clearTimeout(deadline);
    controller.abort();
    if (writer) await writer.abort().catch(() => {
    });
    const cleanup = async () => {
      if (link) URL.revokeObjectURL(link);
      await dir.removeEntry(temp).catch(() => {
      });
    };
    if (link) setTimeout(() => {
      void cleanup();
    }, 6e4);
    else await cleanup();
  }
}
function localTime(t, side) {
  return Math.min(Math.max(t - side.offset, 0), side.duration);
}
const modeLabels = {
  guided: "引导",
  copilot: "协作",
  director: "主导",
  method: "方法",
  production: "生产"
};
const stageLabels = {
  draft: "草稿",
  research: "调研",
  direction: "方向",
  system: "系统",
  variant: "方案变体",
  critique: "评议",
  revision: "修订",
  approved: "已批准",
  render: "制作",
  preflight: "预检",
  packaged: "已打包",
  delivered: "已交付",
  archived: "已归档"
};
function isNativeFormat(value) {
  return value === "xcf" || value === "psd";
}
const field = (name, input) => el("label", { class: "handoff-field" }, name, input);
const textBox = (placeholder, max = 2e3) => el("textarea", { placeholder, maxlength: max, rows: 2 });
const needed = (value, message2) => {
  if (!value.trim()) throw new Error(message2);
  return value.trim();
};
const section = (label2, ...nodes) => el("section", { class: "handoff-card" }, el("h3", {}, label2), ...nodes);
const fold = (label2, ...nodes) => el("details", { class: "handoff-card" }, el("summary", {}, label2), ...nodes);
const option = (value, label2) => el("option", { value }, label2);
const pageLink = (project2, task = "", create = false) => "#/handoffs?" + new URLSearchParams({
  project: project2,
  ...task ? { task } : {},
  ...create ? { create: "1" } : {}
}).toString();
const resultLink = (project2, task, result) => pageLink(project2, task) + "&" + new URLSearchParams({ result }).toString();
const reviewLink = (project2, task, focus) => "#/handoffs?" + new URLSearchParams({ project: project2, task, review: "1", focus }).toString();
const recordLink = (project2, record2) => "#/handoffs?" + new URLSearchParams({ project: project2, record: record2 }).toString();
const taskKinds = { work: "工作", repair: "维护", improvement: "改进" };
const isWorkRecord = (task) => Object.hasOwn(taskKinds, task.kind);
const originLabel = (project2) => project2.data_origin === "test" ? "测试项目" : project2.data_origin === "demo" ? "演示项目" : "本机项目";
const terminalLabels = {
  COMPLETED: "已完成",
  CANCELLED: "已取消",
  ARCHIVED: "已归档"
};
const lifecycleLabels = {
  ...terminalLabels,
  DRAFT: "草稿",
  READY: "待开始",
  ACTIVE: "进行中"
};
const taskIsClosed = (task) => Object.hasOwn(terminalLabels, task.lifecycle);
function handoffProgress(task) {
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  const current = task.results.filter((result) => result.attempt_id === attempt?.attempt_id).at(-1);
  const change = current?.verifications.filter((row) => row.checks?.revision_requested).at(-1);
  const technical = current?.verifications.filter((row) => row.axis === "technical").at(-1);
  const finished = taskIsClosed(task);
  let nextStep = "查看当前尝试的记录。";
  if (finished) nextStep = "可查看历次交付。";
  else if (change) nextStep = "根据退回意见，生成下一轮任务包。";
  else if (current && technical?.outcome === "FAIL") nextStep = "查看核验失败原因，再决定复核或退回修改。";
  else if (technical?.outcome === "BLOCKED" && technical.checks?.editable_original_host_validation === "NOT_RUN")
    nextStep = "固定工程已收回。宿主打开尚未验证，不可当作已验收。";
  else if (current && technical?.outcome !== "PASS") nextStep = "运行当前返回版本的技术核验。";
  else if (current && task.acceptance.professional_required) nextStep = "登记评阅人的签字，或退回修改。";
  else if (!attempt || attempt.execution_state === "PREPARED") nextStep = "生成任务包，准备人工交接。";
  else if (attempt.execution_state === "WAITING_HANDOFF") nextStep = "下载任务包，交给执行者后确认交接。";
  else if (attempt.execution_state === "HANDOFF_DECLARED") nextStep = "收到原件后，导入文件并填写交付说明。";
  return { attempt, current, change, technical, finished, nextStep };
}
function resultCompletionReadback(task, result) {
  const current = handoffProgress(task).current;
  const status = el("p", { role: "status", "aria-live": "polite" });
  const reasons = el("div", {});
  const historical = !current || current.result_id !== result.result_id || result.attempt_id !== task.current_attempt_id;
  const evidenceTitle = historical ? "历史版本记录" : "当前完成依据";
  const panel = el(
    "section",
    { class: "handoff-current-evidence", "aria-label": evidenceTitle },
    el("h4", {}, evidenceTitle),
    status,
    reasons
  );
  if (historical) {
    panel.dataset.evidenceState = "historical";
    status.textContent = "这是历史版本。以下核验与签收只记录当时事实，不代表当前任务的完成依据。";
    return { panel, refresh: async () => {
    } };
  }
  const reload = el("button", { type: "button", class: "ghost-btn", onclick: () => void refresh2() }, "重新核对当前完成依据");
  panel.append(reload);
  let generation = 0;
  async function refresh2() {
    if (!panel.isConnected) return;
    const requested = ++generation;
    panel.dataset.evidenceState = "loading";
    status.textContent = "正在读回当前固定版本的完成依据…";
    reasons.replaceChildren();
    reload.disabled = true;
    try {
      const read = await api(
        "/v1/tasks/" + encodeURIComponent(task.task_id) + "/completion"
      );
      if (requested !== generation || !panel.isConnected) return;
      if (typeof read?.supported !== "boolean" || typeof read.historical_fact !== "boolean" || !Array.isArray(read.problems) || read.problems.some((problem) => typeof problem !== "string") || !read.chain || read.chain.task_id !== task.task_id || read.chain.result_id !== result.result_id || read.chain.attempt_id !== task.current_attempt_id || read.supported && read.problems.length) throw new Error("当前依据的任务或固定版本未核对。");
      panel.dataset.evidenceState = read.supported ? "current" : "insufficient";
      status.textContent = read.supported ? "当前完成依据已读回。以下核验记录仍保留各自历史。" : read.historical_fact ? "有历史通过记录，当前完成依据不足。" : "当前完成依据不足。";
      if (read.problems.length) reasons.replaceChildren(el("ul", {}, ...read.problems.map((problem) => {
        const code = problem.split(" ", 1)[0];
        const explanations = {
          RETURNED_ASSET_UNREADABLE: "本版本原件当前不可读取，请检查或恢复原始文件。",
          RETURNED_ASSET_BINDING_INVALID: "原件的固定版本身份无法核实，不能用其他版本替代。",
          RETURNED_ASSET_VERSION_MISMATCH: "原件版本或摘要与固定记录不一致。",
          DESIGN_PLAN_UNVERIFIABLE: "固定方案修订当前无法核实。",
          DESIGN_PLAN_SUPERSEDED: "当前方案已有新版，请明确处理旧版依据。"
        };
        return el("li", {}, ...explanations[code] ? [
          el("span", {}, explanations[code]),
          el("small", { class: "handoff-evidence-code", lang: "en" }, problem)
        ] : [el("span", {}, problem)]);
      })));
    } catch (error) {
      if (requested === generation && panel.isConnected) {
        panel.dataset.evidenceState = "unknown";
        status.textContent = "当前完成依据未读回；不能沿用历史通过记录。" + errMsg(error);
      }
    } finally {
      if (requested === generation && panel.isConnected) reload.disabled = false;
    }
  }
  return { panel, refresh: refresh2 };
}
async function fixedResultImage(result) {
  const asset = result.raw.returnedAsset;
  if (!asset) throw new Error("此返回版本没有登记栅格原件。");
  const read = await api("/v1/results/" + encodeURIComponent(result.result_id) + "?view=preview");
  if (read.asset.id !== asset.id || read.asset.sha256 !== asset.sha256 || read.asset.version_id !== asset.version_id)
    throw new Error("读回原件与所选返回版本不符。");
  if (!["image/jpeg", "image/png"].includes(read.asset.media_type)) throw new Error("固定原件不是 PNG 或 JPEG。");
  const content = Uint8Array.from(atob(read.content_base64), (b) => b.charCodeAt(0));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", content));
  const digest2 = "sha256:" + Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
  if (digest2 !== asset.sha256) throw new Error("固定原件的字节核验不符。");
  return "data:" + read.asset.media_type + ";base64," + read.content_base64;
}
let reviewReturn = null;
function moveReviewBody(parent, body, before = null) {
  const host = parent;
  if (host.moveBefore) host.moveBefore(body, before);
  else host.insertBefore(body, before);
}
function openReviewStage(title, body, opener, notice) {
  if (!body.isConnected || body.closest("dialog")) return;
  const scroll = { left: window.scrollX, top: window.scrollY };
  const openerTop = opener.getBoundingClientRect().top;
  const scrollHost = (() => {
    let node = body.parentElement;
    while (node && node !== document.body) {
      const style = getComputedStyle(node);
      if (/(auto|scroll|overlay)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
      node = node.parentElement;
    }
    return null;
  })();
  const hostScroll = scrollHost ? { top: scrollHost.scrollTop, left: scrollHost.scrollLeft } : null;
  const restoreScroll = () => {
    const root = document.documentElement;
    const previousAnchor = root.style.overflowAnchor;
    root.style.overflowAnchor = "none";
    if (opener.isConnected) {
      const delta = opener.getBoundingClientRect().top - openerTop;
      if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
      else window.scrollTo(scroll);
    } else {
      window.scrollTo(scroll);
    }
    if (scrollHost && hostScroll) {
      scrollHost.scrollTop = hostScroll.top;
      scrollHost.scrollLeft = hostScroll.left;
    }
    root.style.overflowAnchor = previousAnchor;
  };
  const anchor = el("div", { "aria-hidden": "true" });
  anchor.style.minHeight = body.getBoundingClientRect().height + "px";
  body.before(anchor);
  const originalHash = window.location.hash;
  const noticeAnchor = notice ? document.createComment("review-notice-return") : null;
  if (noticeAnchor) notice?.before(noticeAnchor);
  const leave = el("button", { type: "button", class: "ghost-btn" }, "退出专注评审");
  const stage = el("div", { class: "handoff-review-stage-content" }, ...notice ? [notice] : []);
  const dialog = el(
    "dialog",
    { class: "handoff-review-stage", "aria-label": title },
    el(
      "header",
      { class: "handoff-review-stage-header" },
      el("div", {}, el("small", { class: "eyebrow" }, "AIWORK / 专注评审"), el("h2", {}, title)),
      leave
    ),
    stage
  );
  if (body.dataset.reviewResult) reviewReturn = { taskHash: originalHash, result: body.dataset.reviewResult, scroll };
  anchor.parentElement?.append(dialog);
  moveReviewBody(stage, body);
  dialog.addEventListener("close", () => {
    const anchorWasConnected = anchor.isConnected;
    if (anchorWasConnected && anchor.parentElement) {
      moveReviewBody(anchor.parentElement, body, anchor);
      anchor.remove();
    }
    if (notice && noticeAnchor?.isConnected) noticeAnchor.replaceWith(notice);
    if (anchorWasConnected && reviewReturn?.taskHash === originalHash && reviewReturn?.result === body.dataset.reviewResult)
      reviewReturn = null;
    dialog.remove();
    if (opener.isConnected) {
      opener.focus({ preventScroll: true });
      restoreScroll();
      requestAnimationFrame(() => {
        if (opener.isConnected && !dialog.open && window.location.hash === originalHash) restoreScroll();
      });
    }
  }, { once: true });
  leave.onclick = () => dialog.close();
  dialog.showModal();
}
function resultComparison(project2, task) {
  const entries = task.results.map((row, i) => ({ row, label: "返回版本 v" + (i + 1) })).filter(({ row }) => Boolean(row.raw.returnedAsset));
  const select = (label2, position) => {
    const input = el("select", { "aria-label": label2 }, ...entries.map(({ row, label: label22 }) => option(row.result_id, label22 + (row.raw.filename ? " · " + row.raw.filename : ""))));
    input.value = entries[position].row.result_id;
    return input;
  };
  const left = select("左侧固定版本", entries.length - 2);
  const right = select("右侧固定版本", entries.length - 1);
  const output = el("div", { class: "handoff-compare-grid", "aria-label": "固定版本对照记录" });
  const status = el("p", { role: "status" }, "选择两版并读取登记原件。");
  const modeHint = el(
    "p",
    { class: "handoff-compare-hint", "aria-live": "polite" },
    "擦拭和透明叠加需要两版原件均核验成功，且解码像素尺寸相同。"
  );
  const wipe = option("wipe", "擦拭");
  const overlay = option("overlay", "透明叠加");
  const mode = el("select", {}, option("side", "左右并排"), wipe, overlay);
  const makeZoom = (label2) => el(
    "select",
    { "aria-label": label2 },
    ...[100, 125, 150, 200].map((n) => option(String(n), n + "%"))
  );
  const zoom = makeZoom("同步缩放");
  const zoomLeft = makeZoom("左版缩放");
  const zoomRight = makeZoom("右版缩放");
  const sync = el("input", { type: "checkbox" });
  sync.checked = true;
  const syncField = el("label", { class: "handoff-compare-sync" }, sync, "联动两侧的缩放");
  const zoomField = field("同步缩放", zoom);
  const leftZoomField = field("左版缩放", zoomLeft);
  const rightZoomField = field("右版缩放", zoomRight);
  const amount = el("input", { type: "range", min: "0", max: "100", step: "1", value: "50" });
  const amountLabel = el("span");
  const amountReadout = el("output", { class: "review-clock", "aria-hidden": "true" });
  const amountField = el(
    "label",
    { class: "handoff-field handoff-compare-amount" },
    el("span", {}, amountLabel, " · ", amountReadout),
    amount
  );
  const frame = el("div", { class: "handoff-compare-frame" });
  const canvas = el("div", { class: "handoff-compare-align" }, frame);
  const viewport = el("div", {
    class: "handoff-compare-viewport",
    tabindex: "0",
    role: "region",
    "aria-label": "固定原件重合预览，放大后可滚动"
  }, canvas);
  const stack = el("div", { class: "handoff-compare-stack", hidden: "" }, viewport);
  let panes = [];
  let canStack = false;
  let wipePosition = "50";
  let overlayOpacity = "50";
  let generation = 0;
  const updateAmount = () => {
    if (mode.value === "wipe") wipePosition = amount.value;
    if (mode.value === "overlay") overlayOpacity = amount.value;
    amountReadout.value = amount.value + "%";
    amount.setAttribute("aria-valuetext", amountReadout.value);
    frame.style.setProperty("--review-wipe", wipePosition + "%");
    frame.style.setProperty("--review-opacity", String(Number(overlayOpacity) / 100));
  };
  amount.oninput = updateAmount;
  const updateZoom = (resetScroll = false) => {
    const stacked = mode.value !== "side" && canStack;
    const linked = stacked || sync.checked;
    zoomField.hidden = !linked;
    leftZoomField.hidden = rightZoomField.hidden = linked;
    syncField.hidden = stacked;
    sync.disabled = !panes.some((pane) => pane.image);
    zoom.disabled = !linked || sync.disabled;
    zoomLeft.disabled = linked || !panes[0]?.image;
    zoomRight.disabled = linked || !panes[1]?.image;
    panes.forEach(({ preview: preview2 }, i) => {
      const value = linked ? zoom.value : i === 0 ? zoomLeft.value : zoomRight.value;
      preview2.style.setProperty("--review-zoom", String(Number(value) / 100));
      if (resetScroll) preview2.scrollTo(0, 0);
    });
    canvas.style.setProperty("--review-zoom", String(Number(zoom.value) / 100));
    if (resetScroll && viewport.isConnected) viewport.scrollTo(0, 0);
  };
  zoom.onchange = () => updateZoom(true);
  sync.onchange = () => updateZoom(true);
  zoomLeft.onchange = () => {
    updateZoom();
    panes[0]?.preview.scrollTo(0, 0);
  };
  zoomRight.onchange = () => {
    updateZoom();
    panes[1]?.preview.scrollTo(0, 0);
  };
  const updateMode = () => {
    if (!canStack) mode.value = "side";
    const stacked = mode.value !== "side";
    stack.hidden = amountField.hidden = !stacked;
    stack.dataset.mode = mode.value;
    wipe.disabled = overlay.disabled = !canStack;
    mode.disabled = !canStack;
    for (const { preview: preview2, image } of panes) {
      preview2.hidden = stacked;
      if (stacked && image) frame.append(image);
      else if (image && image.parentElement !== preview2) preview2.append(image);
    }
    if (stacked) {
      amountLabel.textContent = mode.value === "wipe" ? "擦拭：左版可见比例" : "透明叠加：右版不透明度";
      amount.value = mode.value === "wipe" ? wipePosition : overlayOpacity;
      updateAmount();
    }
    updateZoom(true);
  };
  mode.onchange = updateMode;
  const clear = () => {
    canStack = false;
    panes = [];
    frame.replaceChildren();
    output.replaceChildren();
    updateMode();
    modeHint.textContent = "擦拭和透明叠加需要两版原件均核验成功，且解码像素尺寸相同。";
  };
  clear();
  left.onchange = right.onchange = () => {
    ++generation;
    clear();
    status.textContent = "选择已更改。请重新读取所选两版。";
  };
  const compare = el("button", { type: "button", class: "handoff-action", onclick: async () => {
    const requested = ++generation;
    clear();
    const a = entries.find((x) => x.row.result_id === left.value);
    const b = entries.find((x) => x.row.result_id === right.value);
    if (!a || !b || a.row.result_id === b.row.result_id) {
      status.textContent = "请选择两个不同的已登记返回版本。";
      return;
    }
    status.textContent = "正在读取两版原件并逐一核对内容…";
    panes = [a, b].map(({ row, label: label2 }, index) => {
      const preview2 = el("div", {
        class: "handoff-compare-media",
        tabindex: "0",
        role: "region",
        "aria-label": label2 + " 原件预览（放大后可滚动）"
      }, "正在读取固定原件…");
      const download = el("a", { download: row.raw.filename || "原件", hidden: "" }, "保存本版原件");
      const checks = row.verifications.map((review) => review.checks?.revision_requested ? el("li", {}, "该版已退回", ...review.detail ? [" · " + review.detail] : []) : el(
        "li",
        {},
        review.axis === "technical" ? "技术核验 · " : "专业验收 · ",
        el("span", { lang: "en" }, review.outcome)
      ));
      const card = el(
        "article",
        { "aria-label": label2, dataset: { resultId: row.result_id } },
        el("h4", {}, label2),
        el(
          "p",
          { class: "handoff-compare-origin" },
          `${index === 0 ? "左版" : "右版"} · 登记栅格原件 · ${row.raw.filename || row.raw.returnedAsset.id}`
        ),
        preview2,
        el("p", {}, row.raw.summary),
        checks.length ? el("ul", {}, ...checks) : el("p", {}, "该版尚无核验记录。"),
        el("div", { class: "actions" }, el("a", { href: resultLink(project2.project_id, task.task_id, row.result_id) }, "查看该版记录"), download)
      );
      return { card, preview: preview2, download };
    });
    const pair = panes;
    output.append(...pair.map((pane) => pane.card));
    await Promise.all([a, b].map(async ({ row, label: label2 }, index) => {
      const pane = pair[index];
      try {
        const src = await fixedResultImage(row);
        if (generation !== requested || !output.isConnected) return;
        const image = el("img", { src, alt: label2 + " · " + row.raw.summary, class: "handoff-preview" });
        await image.decode();
        if (generation !== requested || !output.isConnected) return;
        if (!image.naturalWidth || !image.naturalHeight) throw new Error("无法读取本版图像的解码尺寸。");
        pane.image = image;
        pane.preview.replaceChildren(image);
        pane.download.href = src;
        pane.download.hidden = false;
      } catch (error) {
        if (generation !== requested || !output.isConnected) return;
        pane.preview.textContent = "本版原件未通过读回。未替换为其他版本。" + errMsg(error);
      }
    }));
    if (generation !== requested || !output.isConnected) return;
    const first = pair[0]?.image;
    const second = pair[1]?.image;
    const count = pair.filter((pane) => pane.image).length;
    const identical = count === 2 && a.row.raw.returnedAsset?.sha256 === b.row.raw.returnedAsset?.sha256;
    canStack = Boolean(first && second && first.naturalWidth === second.naturalWidth && first.naturalHeight === second.naturalHeight);
    if (first && second) {
      const size = (image) => image.naturalWidth + " × " + image.naturalHeight;
      modeHint.textContent = canStack ? `两版解码尺寸相同：${size(first)}。擦拭和叠加为目视对照，两个版本总是同倍率。` : `解码尺寸不同：左版 ${size(first)}，右版 ${size(second)}。仅可并排，不自动拉伸或配准。`;
      if (canStack) canvas.style.setProperty("--review-stack-ratio", String(first.naturalWidth / first.naturalHeight));
    } else {
      modeHint.textContent = "缺少核验成功并可解码的第二份原件；擦拭和透明叠加不可用。";
    }
    status.textContent = "已核对 " + count + "/2 份登记原件。" + (identical ? " 两版的登记图像字节相同。" : "") + " 对比只读，不改变验收或授权。";
    updateMode();
  } }, "并排读取固定版本");
  const body = el(
    "div",
    { class: "handoff-comparison-body" },
    el("p", {}, "只查看同一任务中已登记的外部成果，不继承其他版本的签收或退回意见。"),
    el("div", { class: "handoff-compare-controls" }, field("左侧版本", left), field("右侧版本", right), compare),
    el(
      "div",
      { class: "handoff-compare-view-tools" },
      field("对照方式", mode),
      syncField,
      zoomField,
      leftZoomField,
      rightZoomField,
      amountField
    ),
    status,
    modeHint,
    stack,
    output,
    el("p", { class: "handoff-compare-hint" }, "像素差异：暂不可用。当前无法验证同一色彩空间和像素对齐，不生成差异图。")
  );
  const focus = el("button", {
    type: "button",
    class: "ghost-btn",
    onclick: () => openReviewStage("固定版本并排评审", body, focus)
  }, "进入并排专注评审");
  return fold("对比两个返回版本", focus, body);
}
function videoTime(ms) {
  const minutes = Math.floor(ms / 6e4).toString().padStart(2, "0");
  const seconds = (ms % 6e4 / 1e3).toFixed(3).padStart(6, "0");
  return minutes + ":" + seconds;
}
function fixedReviewMarkers(result) {
  const markers = [];
  const reviews = Array.isArray(result.verifications) ? result.verifications.filter((row) => row?.checks?.video_range != null) : [];
  const counts = /* @__PURE__ */ new Map();
  for (const row of reviews) counts.set(row.verification_id, (counts.get(row.verification_id) ?? 0) + 1);
  const ref = result.raw.returnedVideo;
  const duration = ref?.duration_ms ?? 0;
  let rejected = 0;
  for (const row of reviews) {
    const range = row.checks.video_range;
    if (!ref || ref.role !== "returned_video" || ref.media_type !== "video/mp4" || !Number.isSafeInteger(duration) || duration <= 0 || !/^sha256:[0-9a-f]{64}$/.test(ref.sha256) || !/^[0-9a-f]{32}$/.test(result.result_id) || !/^[0-9a-f]{64}$/.test(result.content_sha256) || typeof row.verification_id !== "string" || !/^[0-9a-f]{32}$/.test(row.verification_id) || counts.get(row.verification_id) !== 1 || row.axis !== "professional" || row.outcome !== "PENDING" || row.checks.revision_requested !== true || row.result_id !== result.result_id || row.subject_fingerprint !== result.content_sha256 || range.sha256 !== ref.sha256 || !Number.isSafeInteger(range.start_ms) || !Number.isSafeInteger(range.end_ms) || range.start_ms < 0 || range.end_ms < range.start_ms || range.end_ms > duration) {
      rejected++;
      continue;
    }
    const left = range.start_ms / duration * 100;
    const right = range.end_ms / duration * 100;
    markers.push({ id: row.verification_id, start: range.start_ms, end: range.end_ms, left, width: right - left });
  }
  markers.sort((a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id));
  return { markers, rejected };
}
function reviewMarkerSeekable(player, marker) {
  if (player.hidden || !player.isConnected || player.readyState < 1 || !Number.isFinite(player.duration) || marker.end / 1e3 > player.duration) return false;
  for (let i = 0; i < player.seekable.length; i++) {
    if (Number.isFinite(player.seekable.start(i)) && Number.isFinite(player.seekable.end(i)) && marker.start / 1e3 >= player.seekable.start(i) && marker.end / 1e3 <= player.seekable.end(i)) return true;
  }
  return false;
}
const videoInspectorKey = "aiwork:video-inspector:v1";
let videoInspectorPreference;
const videoInspectorWidthKey = "aiwork:video-inspector-width:v1";
let videoInspectorWidthPreference;
function savedVideoInspectorWidth() {
  if (videoInspectorWidthPreference !== void 0) return videoInspectorWidthPreference ?? void 0;
  try {
    const saved = globalThis.localStorage?.getItem(videoInspectorWidthKey);
    const width = saved && /^\d+$/.test(saved) ? Number(saved) : Number.NaN;
    return Number.isSafeInteger(width) && width >= MIN_CHAT_PANEL_WIDTH ? width : void 0;
  } catch {
    return void 0;
  }
}
function videoInspectorCollapsed() {
  if (videoInspectorPreference !== void 0) return videoInspectorPreference;
  try {
    return globalThis.localStorage?.getItem(videoInspectorKey) === "collapsed";
  } catch {
    return false;
  }
}
function videoInspectorLayout(content, inspector, version) {
  inspector.id = "handoff-video-inspector-" + content.dataset.reviewResult;
  const toggle = el("button", { type: "button", class: "ghost-btn", "aria-controls": inspector.id });
  const slider = el("input", {
    type: "range",
    min: MIN_CHAT_PANEL_WIDTH,
    step: 1,
    "aria-label": "审片检查器宽度",
    "aria-controls": inspector.id
  });
  const widthLabel = el("span", {}, "检查器宽度");
  const reset = el("button", { type: "button", class: "ghost-btn" }, "恢复默认宽度");
  const widthControls = el("div", { class: "handoff-review-width" }, widthLabel, slider, reset);
  let lastMeasuredMax;
  const measure = () => {
    if (!content.isConnected || !content.closest(".handoff-review-stage,.handoff-focused-page")) {
      widthControls.hidden = true;
      return;
    }
    const style = getComputedStyle(content);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const w = content.clientWidth - (Number.parseFloat(style.paddingLeft) || 0) - (Number.parseFloat(style.paddingRight) || 0) - gap + SPLIT_RESIZE_HANDLE_WIDTH;
    const horizontal = Number.isFinite(w) && w >= MIN_CHAT_PANEL_WIDTH + SPLIT_RESIZE_HANDLE_WIDTH + MIN_WORKSPACE_PANEL_WIDTH && style.display === "grid";
    content.dataset.inspectorLayout = horizontal ? "split" : "stacked";
    widthControls.hidden = !horizontal || inspector.hidden;
    if (!horizontal) {
      content.style.removeProperty("--aiwork-review-inspector-width");
      lastMeasuredMax = void 0;
      return;
    }
    const saved = savedVideoInspectorWidth();
    const layout = resolveProjectSplitLayout(w, {
      width: saved ?? DEFAULT_CHAT_PANEL_WIDTH
    });
    lastMeasuredMax = layout.chatPanelMaxWidth;
    content.style.setProperty("--aiwork-review-inspector-width", layout.chatPanelWidth + "px");
    slider.max = String(layout.chatPanelMaxWidth);
    slider.value = String(layout.chatPanelWidth);
    slider.setAttribute("aria-valuetext", layout.chatPanelWidth + " 像素");
    slider.disabled = layout.chatPanelMaxWidth <= MIN_CHAT_PANEL_WIDTH;
    reset.disabled = saved === void 0;
  };
  widthControls.hidden = true;
  slider.oninput = () => {
    const width = Number(slider.value);
    if (lastMeasuredMax === void 0 || !Number.isSafeInteger(width) || width < MIN_CHAT_PANEL_WIDTH || width > lastMeasuredMax || inspector.hidden) return;
    videoInspectorWidthPreference = width;
    try {
      globalThis.localStorage?.setItem(videoInspectorWidthKey, String(width));
    } catch {
    }
    measure();
  };
  reset.onclick = () => {
    videoInspectorWidthPreference = null;
    try {
      globalThis.localStorage?.removeItem(videoInspectorWidthKey);
    } catch {
    }
    measure();
  };
  const apply2 = (collapsed = videoInspectorCollapsed()) => {
    if (collapsed && inspector.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    inspector.hidden = collapsed;
    content.dataset.inspector = collapsed ? "collapsed" : "expanded";
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.textContent = collapsed ? "展开审片检查器" : "收起审片检查器";
    widthControls.hidden = collapsed;
    measure();
  };
  toggle.onclick = () => {
    const collapsed = !inspector.hidden;
    videoInspectorPreference = collapsed;
    try {
      globalThis.localStorage?.setItem(videoInspectorKey, collapsed ? "collapsed" : "expanded");
    } catch {
    }
    apply2(collapsed);
  };
  content.prepend(el(
    "div",
    { class: "handoff-review-toolbar" },
    el("span", {}, "审片 · " + version),
    widthControls,
    toggle
  ));
  apply2();
  if (typeof requestAnimationFrame === "function" && typeof ResizeObserver === "function" && typeof MutationObserver === "function") {
    requestAnimationFrame(() => {
      if (!content.isConnected) return;
      const observer = new ResizeObserver(measure);
      const lifecycle = new MutationObserver(() => {
        if (!content.isConnected) {
          observer.disconnect();
          lifecycle.disconnect();
        } else if (Boolean(content.closest(".handoff-review-stage,.handoff-focused-page")) !== wasFocused) {
          wasFocused = !wasFocused;
          measure();
        }
      });
      let wasFocused = Boolean(content.closest(".handoff-review-stage,.handoff-focused-page"));
      lifecycle.observe(document.body, { childList: true, subtree: true });
      observer.observe(content);
      measure();
    });
  }
  return apply2;
}
function fixedVideoPlayer(result, action, comparison = false, versionLabel = "固定版本") {
  const ref = result.raw.returnedVideo;
  const player = el("video", {
    controls: "",
    preload: "metadata",
    tabindex: "0",
    class: "handoff-fixed-video",
    "aria-label": "固定版本视频"
  });
  player.hidden = true;
  const scrub = el("input", {
    type: "range",
    min: "0",
    max: String(ref.duration_ms),
    step: "1",
    value: "0",
    "aria-label": "本版播放位置",
    disabled: true
  });
  const clock = el("span", { class: "review-clock" }, "00:00.000 / " + videoTime(ref.duration_ms));
  const timeline = el("div", { class: "review-video-timeline", hidden: "" }, field("审片时间轴", scrub), clock);
  const showTime = () => {
    const ms = Math.min(ref.duration_ms, Math.max(0, Math.round(player.currentTime * 1e3)));
    if (!Number.isFinite(ms)) return;
    scrub.value = String(ms);
    scrub.setAttribute("aria-valuetext", videoTime(ms));
    clock.textContent = videoTime(ms) + " / " + videoTime(ref.duration_ms);
  };
  scrub.oninput = () => {
    if (!scrub.disabled && player.readyState >= 1) player.currentTime = Number(scrub.value) / 1e3;
  };
  let metadataReady = false;
  let readiness = () => {
  };
  const markerFacts = fixedReviewMarkers(result);
  const markerFeedback = el("p", { class: "review-marker-message", role: "status" }, "原件核验并可定位后，选择历史退回时码。");
  const markerButtons = markerFacts.markers.map((marker) => {
    const time = videoTime(marker.start) + (marker.end === marker.start ? " · 单点" : " – " + videoTime(marker.end));
    const fill = el("span", { class: "review-marker-fill", "aria-hidden": "true" });
    fill.style.setProperty("--review-marker-left", marker.left + "%");
    fill.style.setProperty("--review-marker-width", marker.width + "%");
    const button2 = el(
      "button",
      {
        type: "button",
        class: "ghost-btn review-marker",
        disabled: true,
        "data-review-marker": marker.id,
        "data-review-start-ms": String(marker.start),
        "data-review-end-ms": String(marker.end),
        "aria-label": "定位本版历史退回意见 " + time,
        onclick: () => {
          if (!url || !metadataReady || button2.disabled || !button2.isConnected || !reviewMarkerSeekable(player, marker)) return;
          try {
            player.pause();
            player.currentTime = marker.start / 1e3;
            markerFeedback.textContent = "已请求定位至 " + videoTime(marker.start) + "；以本机播放位置读回为准。";
          } catch {
            markerFeedback.textContent = "当前浏览器未接受该时码的定位请求。";
          }
        }
      },
      el("span", { class: "review-marker-time" }, time),
      el("span", { class: "review-marker-track", "aria-hidden": "true" }, fill)
    );
    return { marker, button: button2 };
  });
  const markerPanel = markerButtons.length || markerFacts.rejected ? el(
    "section",
    { class: "review-marker-panel", "aria-label": "本版历史退回时码" },
    el("h4", {}, versionLabel + " · 历史退回时码 · " + markerButtons.length),
    ...markerFacts.rejected ? [el("p", { class: "view-hint" }, "有 " + markerFacts.rejected + " 条时码未核对，未提供定位。")] : [],
    ...markerButtons.map((row) => row.button),
    ...markerButtons.length ? [markerFeedback] : []
  ) : null;
  const refreshMarkers = () => {
    for (const { marker, button: button2 } of markerButtons)
      button2.disabled = !url || !metadataReady || !reviewMarkerSeekable(player, marker);
  };
  player.onprogress = player.oncanplay = player.ondurationchange = refreshMarkers;
  player.onloadedmetadata = () => {
    if (!url) return;
    metadataReady = true;
    scrub.disabled = false;
    timeline.hidden = false;
    showTime();
    refreshMarkers();
    readiness();
  };
  player.ontimeupdate = player.onseeked = showTime;
  const status = el("p", { role: "status" }, "外部送审代理：" + ref.width + " × " + ref.height + " · " + videoTime(ref.duration_ms) + "。容器已探查，不等于专业签收。");
  const start = el("input", { type: "number", min: 0, max: ref.duration_ms / 1e3, step: ".001" });
  const end = el("input", { type: "number", min: 0, max: ref.duration_ms / 1e3, step: ".001" });
  const capture = (label2, field2) => el("button", {
    type: "button",
    class: "ghost-btn",
    onclick: () => {
      if (!player.hidden && player.readyState >= 1)
        field2.value = Math.min(player.currentTime, ref.duration_ms / 1e3).toFixed(3);
      else status.textContent = "请先读取、播放并定位到固定版本的时间点。";
    }
  }, label2);
  const rangeFields = el(
    "div",
    { class: "handoff-video-range" },
    el("p", {}, "时码可选；填同一点记录单点意见。单位：秒，使用本版来源。"),
    field("起点（秒）", start),
    capture("取当前为起点", start),
    field("终点（秒）", end),
    capture("取当前为终点", end)
  );
  let url;
  let observer;
  const frameStatus = el("small", { class: "handoff-video-frame-proof", "data-frame-state": "unavailable" }, "尚未读取固定视频");
  let frameGeneration = 0;
  let frameHandle;
  let lastFrameUpdate = -Infinity;
  const resetFrame = (state, message2) => {
    ++frameGeneration;
    if (frameHandle !== void 0 && typeof player.cancelVideoFrameCallback === "function")
      player.cancelVideoFrameCallback(frameHandle);
    frameHandle = void 0;
    lastFrameUpdate = -Infinity;
    delete frameStatus.dataset.frameMs;
    frameStatus.dataset.frameState = state;
    frameStatus.textContent = message2;
  };
  const refreshFrameEvidence = () => {
    if (!comparison) return;
    resetFrame("pending", "等待实际呈现帧");
    if (!url) {
      resetFrame("unavailable", "尚未读取固定视频");
      return;
    }
    if (typeof player.requestVideoFrameCallback !== "function" || typeof player.cancelVideoFrameCallback !== "function") {
      resetFrame("unsupported", "此浏览器不支持呈现帧回执");
      return;
    }
    const generation = frameGeneration, source = url;
    const next = () => {
      frameHandle = player.requestVideoFrameCallback((now, metadata) => {
        if (generation !== frameGeneration || source !== url) return;
        frameHandle = void 0;
        const ms = Math.round(metadata.mediaTime * 1e3);
        if (player.readyState >= 2 && Number.isSafeInteger(ms) && ms >= 0 && ms <= ref.duration_ms && (player.paused || now - lastFrameUpdate >= 250)) {
          frameStatus.dataset.frameState = "presented";
          frameStatus.dataset.frameMs = String(ms);
          frameStatus.textContent = "呈现帧回执：" + videoTime(ms);
          lastFrameUpdate = now;
        }
        next();
      });
    };
    next();
  };
  if (comparison) player.addEventListener("seeking", () => {
    if (frameStatus.dataset.frameState !== "pending") refreshFrameEvidence();
  });
  const cleanup = () => {
    if (comparison) resetFrame("unavailable", "尚未读取固定视频");
    observer?.disconnect();
    if (url) URL.revokeObjectURL(url);
    url = void 0;
    player.removeAttribute("src");
    player.hidden = true;
    timeline.hidden = true;
    scrub.disabled = true;
    metadataReady = false;
    refreshMarkers();
    markerFeedback.textContent = "原件核验并可定位后，选择历史退回时码。";
    readiness();
  };
  const disposePreview = () => {
    const hadSource = url !== void 0;
    player.pause();
    cleanup();
    if (hadSource) player.load();
  };
  const readVideo = action("读取此固定视频", async () => {
    if (comparison) disposePreview();
    else cleanup();
    status.textContent = "正在核验该版视频字节…";
    try {
      const read = await api(
        "/v1/results/" + encodeURIComponent(result.result_id) + "?view=returned-video"
      );
      if (read.result_id !== result.result_id || read.video.role !== "returned_video" || read.video.media_type !== "video/mp4" || read.video.sha256 !== ref.sha256 || read.video.byte_size !== ref.byte_size || read.video.duration_ms !== ref.duration_ms || read.content_base64.length > 4 * Math.ceil(8 * 1024 * 1024 / 3))
        throw new Error("读回与固定视频版本不符。");
      const bytes = Uint8Array.from(atob(read.content_base64), (b) => b.charCodeAt(0));
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest2 = "sha256:" + Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
      if (bytes.byteLength !== ref.byte_size || digest2 !== ref.sha256) throw new Error("固定视频字节核验不符。");
      if (!panel.isConnected) return;
      url = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
      player.onerror = () => {
        if (!url) return;
        cleanup();
        status.textContent = "本机无法播放该版。没有改用其他视频。";
      };
      player.src = url;
      player.hidden = false;
      refreshFrameEvidence();
      status.textContent = "已核对原始字节。本机播放仅作审稿，不代表交付或专业验收。";
      requestAnimationFrame(() => {
        if (player.isConnected && !player.hidden && document.activeElement === document.body)
          player.focus({ preventScroll: true });
      });
      observer = new MutationObserver(() => {
        if (!panel.isConnected) {
          if (comparison) disposePreview();
          else cleanup();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (error) {
      status.textContent = "该版视频未读回。没有改用其他视频。";
      throw error;
    }
  });
  const panel = comparison ? el(
    "div",
    { class: "handoff-video-panel handoff-video-comparison-player" },
    el("div", { class: "handoff-video-compare-viewport" }, player),
    el("div", { class: "handoff-video-controls" }, readVideo, status, frameStatus),
    el(
      "details",
      { class: "handoff-video-independent-track" },
      el("summary", {}, "独立时间轴", ...markerPanel ? [" · 历史时码"] : []),
      timeline,
      ...markerPanel ? [markerPanel] : []
    )
  ) : el(
    "div",
    { class: "handoff-video-panel" },
    player,
    timeline,
    ...markerPanel ? [markerPanel] : [],
    el("div", { class: "handoff-video-controls" }, readVideo, status)
  );
  return {
    panel,
    rangeFields,
    previewPlayer: player,
    disposePreview,
    refreshFrameEvidence,
    onPreviewReadiness: (callback) => {
      readiness = callback;
    },
    previewDuration: () => {
      const duration = Math.floor(player.duration * 1e3);
      if (!url || !metadataReady || player.hidden || player.readyState < 1 || !Number.isSafeInteger(duration) || duration <= 0 || !Number.isSafeInteger(ref.duration_ms) || ref.duration_ms <= 0) return void 0;
      if (!player.seekable.length || player.seekable.start(0) > 0) return void 0;
      const seekableEnd = Math.floor(player.seekable.end(0) * 1e3);
      if (!Number.isSafeInteger(seekableEnd) || seekableEnd <= 0) return void 0;
      return Math.min(duration, ref.duration_ms, seekableEnd);
    },
    selectedRange: () => {
      if (!start.value && !end.value) return;
      const a = Math.round(start.valueAsNumber * 1e3);
      const b = Math.round(end.valueAsNumber * 1e3);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < a || b > ref.duration_ms)
        throw new Error("请输入本版时长内有效的起止时间。");
      return { start_ms: a, end_ms: b, sha256: ref.sha256 };
    }
  };
}
function fixedVideoComparison(task, action) {
  const entries = task.results.map((row, i) => ({ row, label: "返回版本 v" + (i + 1) })).filter(({ row }) => Boolean(row.raw.returnedVideo));
  const choose = (name, position) => {
    const select = el("select", { "aria-label": name }, ...entries.map(({ row, label: label2 }) => option(row.result_id, label2)));
    select.value = entries[position].row.result_id;
    return select;
  };
  const left = choose("左侧固定视频", entries.length - 2);
  const right = choose("右侧固定视频", entries.length - 1);
  const status = el("p", { role: "status" }, "选择两版并打开，分别读取固定视频。");
  const output = el("div", { class: "handoff-video-compare-grid", "data-zoom": "100" });
  const zoom = el("select", { "aria-label": "双版预览缩放" }, ...[100, 125, 150, 200].map((n) => option(String(n), n + "%")));
  zoom.onchange = () => {
    if (!["100", "125", "150", "200"].includes(zoom.value)) return;
    output.dataset.zoom = zoom.value;
    output.style.setProperty("--review-video-zoom", String(Number(zoom.value) / 100));
  };
  const shared = el("input", {
    type: "range",
    min: "0",
    max: "0",
    step: "1",
    value: "0",
    "aria-label": "两版共同经过时间（毫秒）"
  });
  shared.disabled = true;
  const requested = el("output", { class: "review-clock" });
  const actual = el("p", { class: "handoff-compare-hint" });
  const readouts = el("div", { class: "handoff-video-controls" }, field("两版共同经过时间", shared), requested);
  let pair = [];
  let requestedMs = null;
  let seekFailure = false;
  const durations = () => {
    const values = pair.map((side) => side.previewDuration());
    return values.length === 2 && values.every((n) => n !== void 0) ? values : void 0;
  };
  const update = () => {
    const times = durations();
    shared.disabled = !times;
    if (!times) {
      requestedMs = null;
      requested.textContent = "未就绪";
      actual.textContent = "两版均须通过固定字节核验并读回可播放时长，才可共同定位。";
      return;
    }
    const commonMs = Math.min(...times);
    shared.max = String(commonMs);
    shared.value = String(Math.min(requestedMs ?? 0, commonMs));
    shared.setAttribute("aria-valuetext", videoTime(Number(shared.value)));
    requested.textContent = requestedMs === null ? "尚未共同定位" : videoTime(Number(shared.value)) + "（请求）";
    const observed = pair.map((side) => side.previewPlayer.currentTime);
    const timeline = "共同经过时间至 " + videoTime(commonMs) + "。";
    const values = observed.every(Number.isFinite) ? "左 " + videoTime(Math.round(observed[0] * 1e3)) + " / 右 " + videoTime(Math.round(observed[1] * 1e3)) : "当前时刻未读回";
    actual.textContent = timeline + values + "。" + (seekFailure ? " 至少一侧没有接受定位请求。" : "") + (pair.some((side) => side.previewPlayer.seeking) ? " 正在定位。" : pair.some((side) => !side.previewPlayer.paused) ? " 独立播放中。" : " 已暂停或独立定位。") + "共同定位仅对齐经过时间，不证明画面或帧同步。";
  };
  const clear = () => {
    const previous = pair;
    pair = [];
    for (const side of previous) side.disposePreview();
    requestedMs = null;
    seekFailure = false;
    output.replaceChildren();
    shared.value = "0";
    shared.max = "0";
    update();
  };
  left.onchange = right.onchange = () => {
    clear();
    status.textContent = "版本选择已更改。请打开并重新读取这一组固定视频。";
  };
  shared.oninput = () => {
    const times = durations();
    const ms = Number(shared.value);
    if (!times || shared.disabled || !Number.isSafeInteger(ms) || ms < 0 || ms > Math.min(...times)) {
      update();
      return;
    }
    requestedMs = ms;
    seekFailure = false;
    for (const [index, side] of pair.entries()) {
      const player = side.previewPlayer;
      try {
        player.pause();
        const t = localTime(ms / 1e3, { offset: 0, duration: times[index] / 1e3 });
        if (Math.abs(player.currentTime - t) > 5e-4) {
          side.refreshFrameEvidence();
          player.currentTime = t;
        }
      } catch {
        seekFailure = true;
      }
    }
    update();
  };
  const open = el("button", { type: "button", class: "ghost-btn", onclick: () => {
    clear();
    const a = entries.find((entry) => entry.row.result_id === left.value), b = entries.find((entry) => entry.row.result_id === right.value);
    if (!a || !b || a.row.result_id === b.row.result_id) {
      status.textContent = "请选择同一任务中的两个不同固定视频版本。";
      return;
    }
    const selected = [a, b];
    pair = selected.map(({ row, label: label2 }) => fixedVideoPlayer(row, action, true, label2));
    for (const [index, side] of pair.entries()) {
      const { row, label: label2 } = selected[index];
      side.previewPlayer.setAttribute("aria-label", label2 + " 固定视频");
      side.onPreviewReadiness(() => {
        if (pair.includes(side)) update();
      });
      for (const event of ["timeupdate", "seeking", "seeked", "play", "pause", "error", "emptied", "progress", "canplay", "loadeddata", "durationchange"])
        side.previewPlayer.addEventListener(event, () => {
          if (pair.includes(side)) update();
        });
      const ref = row.raw.returnedVideo;
      output.append(el(
        "section",
        { class: "handoff-video-compare-pane" },
        el(
          "header",
          { class: "handoff-video-compare-head" },
          el("h4", {}, label2),
          el("small", {}, (row.raw.filename || row.result_id) + " · " + ref.width + " × " + ref.height + " · " + videoTime(ref.duration_ms)),
          el("details", { class: "handoff-video-checksum" }, el("summary", {}, ref.sha256.slice(0, 19) + "…"), el("code", {}, ref.sha256))
        ),
        side.panel
      ));
    }
    status.textContent = "已选中两个固定成果；请分别读取。只读对照，不改变审批、授权或交付状态。";
    update();
  } }, "打开两版审片");
  const body = el(
    "div",
    { class: "handoff-comparison-body handoff-media-first" },
    el("div", { class: "handoff-compare-controls" }, field("左侧版本", left), field("右侧版本", right), open, field("预览缩放", zoom)),
    status,
    readouts,
    actual,
    output
  );
  const focus = el("button", {
    type: "button",
    class: "ghost-btn handoff-compare-focus",
    onclick: () => openReviewStage("固定视频并排审片", body, focus)
  }, "进入双版专注审片");
  update();
  return el(
    "details",
    { class: "handoff-card handoff-video-comparison-card" },
    el("summary", {}, "对比两个固定视频版本"),
    focus,
    body
  );
}
function queueTask(project2, task) {
  const next = el("small", { "aria-live": "polite" });
  const updated = typeof task.updated_at === "string" ? Date.parse(task.updated_at) : NaN;
  const showNext = el("button", {
    type: "button",
    class: "ghost-btn",
    "aria-label": `查看下一步 · ${task.title}`,
    onclick: async () => {
      showNext.disabled = true;
      next.textContent = "正在读取当前尝试…";
      try {
        const detail = await api(`/v1/tasks/${encodeURIComponent(task.task_id)}`);
        next.textContent = handoffProgress(detail).nextStep;
      } catch (error) {
        next.textContent = "下一步未读回。" + errMsg(error);
      } finally {
        showNext.disabled = false;
      }
    }
  }, "查看下一步");
  return el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("a", { href: pageLink(project2.project_id, task.task_id) }, task.title),
      Number.isFinite(updated) ? el(
        "small",
        {},
        "任务更新 · ",
        el("time", { datetime: task.updated_at }, new Date(updated).toLocaleString("zh-CN"))
      ) : "",
      next
    ),
    showNext
  );
}
let freshRequirement = null;
function bindFreshRequirement(projectId) {
  if (freshRequirement && freshRequirement.project === null)
    freshRequirement = { ...freshRequirement, project: projectId };
}
function freshRequirementText(projectId) {
  return freshRequirement?.project === projectId ? freshRequirement.text : "";
}
function freshDemandForm() {
  const requirement = textBox("例如：制作一张新品发布图，交回可编辑原件。");
  requirement.required = true;
  const error = el("p", { role: "alert" });
  const form = el(
    "form",
    { onsubmit: (event) => {
      event.preventDefault();
      const text2 = requirement.value.trim();
      if (!text2) {
        error.textContent = "请填写要完成的事。";
        requirement.focus();
        return;
      }
      freshRequirement = { text: text2, project: null };
      window.location.hash = "#/handoffs?create=1&fresh=1";
    } },
    field("任务需求", requirement),
    el(
      "div",
      { class: "v2-fresh-actions" },
      el("a", { href: "#/handoffs?workCreate=1", class: "ghost-btn" }, "新建维护任务"),
      el("button", { type: "submit", class: "primary-btn" }, "整理任务")
    ),
    error
  );
  return form;
}
function freshStart() {
  const form = freshDemandForm();
  const isV3 = typeof document !== "undefined" && document.documentElement?.getAttribute?.("data-palette") === "aiwork-v3";
  if (!isV3) return el(
    "section",
    { class: "v2-fresh-start" },
    el("small", {}, "本地工作空间"),
    el("h3", {}, "从一条需求开始"),
    el("p", {}, "整理清楚想完成的工作，再交给合适的专业软件或协作者。"),
    form
  );
  const entry = (href, title, note, icon) => el(
    "a",
    { class: "v3-home-entry", href },
    el("span", { class: "v3-home-entry-icon", "aria-hidden": "true" }, icon),
    el("span", { class: "v3-home-entry-title" }, title),
    el("small", {}, note),
    el("span", { class: "v3-home-entry-arrow", "aria-hidden": "true" }, "↗")
  );
  return el(
    "section",
    { class: "v2-fresh-start v3-home-start" },
    el(
      "header",
      { class: "v3-home-head" },
      el(
        "div",
        {},
        el("small", { class: "v3-home-kicker" }, "AIWORK · 本机工作台"),
        el("h3", { tabindex: "-1", "data-route-focus": "true" }, "从这里开始"),
        el("p", {}, "先浏览灵感、资料与专业工具，再决定需要交付什么。需求成形以后再整理任务。")
      ),
      el(
        "div",
        { class: "v3-home-tool-shortcut" },
        el("a", { href: "#/tools", class: "ghost-btn" }, "浏览专业软件与连接"),
        el("small", {}, "查看登记、连接和授权依据，不启动软件。")
      )
    ),
    el(
      "div",
      { class: "v3-home-entries" },
      entry("#/intake", "灵感", "登记想法与线索", "✦"),
      entry("#/knowledge", "资料与规范", "检索本机资料、方法与专家规则", "≡"),
      entry("#/knowledge?scope=prompt", "提示词资产", "浏览可复用提示词与固定修订", "⌘"),
      entry("#/brand-systems", "品牌与系统", "已登记的品牌系统与设计规范", "◇"),
      entry("#/projects", "项目", "本机项目与素材", "▤"),
      entry("#/result-canvas", "成果画布", "按项目索引外部产物与固定版本", "▦")
    ),
    el(
      "details",
      { class: "v3-home-demand" },
      el("summary", {}, "已有明确需求？整理任务"),
      form
    )
  );
}
function handoffQueue(legacyProjectsKnownEmpty = false, setFirstUse, homeSections = []) {
  freshRequirement = null;
  const queue = el("div", { "aria-live": "polite" });
  const records = el("div", { "aria-live": "polite" });
  const projectFilter = el("select", { "aria-label": "按项目筛选任务" }, option("", "全部项目"));
  const statusFilter = el(
    "select",
    { "aria-label": "按状态筛选任务" },
    option("", "全部状态"),
    option("DRAFT", "草稿"),
    option("READY", "待开始"),
    option("ACTIVE", "进行中"),
    option("closed", "已结束")
  );
  const focus = el("div", { "aria-live": "polite" });
  const load = el("button", { type: "button", class: "ghost-btn", onclick: refreshQueue }, "刷新跨项目待办");
  const queueContents = [
    el("div", { class: "v2-queue-filters" }, field("项目", projectFilter), field("状态", statusFilter), load),
    el("section", { class: "panel" }, el("h3", {}, "设计交接待办"), queue),
    el("section", { class: "panel" }, el("h3", {}, "工作与维护记录"), records)
  ];
  const regular = el(
    "div",
    { class: "v2-queue v3-home-flow" },
    focus,
    ...homeSections,
    ...typeof document !== "undefined" && document.documentElement?.getAttribute?.("data-palette") === "aiwork-v3" ? [el("details", { class: "v3-home-demand v3-new-demand" }, el("summary", {}, "从一条新需求开始"), freshDemandForm())] : [],
    ...homeSections.length > 1 ? [] : [el(
      "nav",
      { class: "v3-home-shortcuts", "aria-label": "工作台常用入口" },
      el("a", { class: "ghost-btn", href: "#/knowledge" }, "浏览灵感与提示词"),
      el("a", { class: "ghost-btn", href: "#/result-canvas" }, "查找项目成果")
    )],
    el(
      "details",
      { class: "v3-home-task-list" },
      el("summary", {}, "展开交接待办与维护记录"),
      ...queueContents
    )
  );
  const first = el("div", { hidden: "", class: "v2-start-route" }, freshStart());
  let previous;
  const matchesStatus = (task) => !statusFilter.value || (statusFilter.value === "closed" ? taskIsClosed(task) : statusFilter.value === task.lifecycle);
  const filterRows = () => {
    if (previous) renderRows(previous.unified, previous.tasks);
  };
  projectFilter.onchange = filterRows;
  statusFilter.onchange = filterRows;
  function renderRows(unified, tasks2) {
    const subset = unified.filter((project22) => !projectFilter.value || project22.project_id === projectFilter.value);
    const ledger = { tasks: tasks2.filter((task) => (!projectFilter.value || task.project_id === projectFilter.value) && matchesStatus(task)) };
    const registry = { unified: subset };
    const latest = [...ledger.tasks].filter((task) => !taskIsClosed(task) && subset.some((row) => row.project_id === task.project_id)).sort((left, right) => (right.updated_at ?? "").localeCompare(left.updated_at ?? ""))[0];
    const project2 = latest && subset.find((row) => row.project_id === latest.project_id);
    const compact = (value, length) => {
      const points = Array.from(value);
      return points.length > length ? points.slice(0, length).join("") + "…" : value;
    };
    focus.replaceChildren(...latest && project2 ? [el(
      "section",
      { class: "v3-home-resume", "aria-label": "最近任务" },
      el(
        "div",
        { class: "v3-home-resume-summary" },
        el(
          "div",
          { class: "v3-home-resume-meta" },
          el("h3", {}, "继续上次任务"),
          el("span", { class: "tag neutral" }, lifecycleLabels[latest.lifecycle] ?? latest.lifecycle)
        ),
        el("p", { class: "v3-home-resume-title" }, compact(latest.title, 80)),
        el("small", {}, compact(project2.display_name, 48))
      ),
      el(
        "div",
        { class: "v3-home-resume-actions" },
        el("a", { class: "primary-btn", href: latest.kind === "design" ? pageLink(project2.project_id, latest.task_id) : recordLink(project2.project_id, latest.task_id) }, "继续任务"),
        ...project2.source === "design" ? [el("a", { class: "ghost-btn", href: "#/result-canvas?" + new URLSearchParams({ project: project2.project_id }) }, "浏览本项目成果")] : []
      ),
      el(
        "details",
        { class: "v3-home-resume-details" },
        el("summary", {}, "展开完整任务名"),
        el("p", {}, latest.title),
        el("small", {}, "项目：" + project2.display_name)
      )
    )] : []);
    const designProjects = registry.unified.filter((project22) => project22.source === "design");
    const projectById = new Map(registry.unified.map((project22) => [project22.project_id, project22]));
    const workRows = ledger.tasks.filter(isWorkRecord).reverse();
    records.replaceChildren(workRows.length ? el("ul", { class: "list" }, ...workRows.map((task) => {
      const project22 = projectById.get(task.project_id);
      return el("li", { class: "list-item" }, el(
        "div",
        {},
        project22 ? el("a", { href: recordLink(project22.project_id, task.task_id) }, task.title) : el("strong", {}, task.title),
        el("small", {}, `${project22?.display_name ?? "项目未读回"} · ${taskKinds[task.kind]} · ${lifecycleLabels[task.lifecycle] ?? task.lifecycle}`)
      ));
    })) : el("p", {}, "当前没有工作、维护或改进任务记录。"));
    const byProject = /* @__PURE__ */ new Map();
    for (const task of ledger.tasks) {
      if (task.kind !== "design" || statusFilter.value !== "closed" && taskIsClosed(task)) continue;
      const rows = byProject.get(task.project_id) ?? [];
      rows.push(task);
      byProject.set(task.project_id, rows);
    }
    const orderedProjects = [...designProjects].sort((left, right) => Number(byProject.has(right.project_id)) - Number(byProject.has(left.project_id)));
    queue.replaceChildren(orderedProjects.length ? el("div", {}, ...orderedProjects.map((project22) => {
      const tasks22 = byProject.get(project22.project_id) ?? [];
      tasks22.sort((left, right) => (right.updated_at ?? "").localeCompare(left.updated_at ?? ""));
      return el(
        "section",
        {},
        el("h4", {}, el("a", { href: pageLink(project22.project_id) }, project22.display_name)),
        tasks22.length ? el("ul", { class: "list" }, ...tasks22.map((task) => queueTask(project22, task))) : el(
          "p",
          {},
          statusFilter.value ? "此项目没有符合条件的设计任务。 " : "此项目当前没有交接待办。 ",
          el("a", { href: pageLink(project22.project_id, "", true) }, "新建交接任务")
        )
      );
    })) : el("p", {}, "当前没有登记的设计项目。"));
  }
  async function refreshQueue() {
    load.disabled = true;
    previous = void 0;
    focus.replaceChildren();
    queue.replaceChildren(el("p", {}, "正在读取交接待办…"));
    records.replaceChildren(el("p", {}, "正在读取工作任务…"));
    try {
      const [registry, ledger] = await Promise.all([
        api("/v1/projects"),
        api("/v1/tasks")
      ]);
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks))
        throw new Error("服务返回的项目或任务列表不完整。");
      const before = projectFilter.value;
      projectFilter.replaceChildren(
        option("", "全部项目"),
        ...registry.unified.map((project2) => option(project2.project_id, project2.display_name))
      );
      if (registry.unified.some((project2) => project2.project_id === before)) projectFilter.value = before;
      previous = { unified: registry.unified, tasks: ledger.tasks };
      renderRows(registry.unified, ledger.tasks);
      const empty = legacyProjectsKnownEmpty && !registry.unified.length && !ledger.tasks.length;
      first.hidden = !empty;
      regular.hidden = empty;
      setFirstUse?.(empty);
    } catch (error) {
      queue.replaceChildren(el("p", {}, "交接待办未读回。" + errMsg(error)));
      records.replaceChildren(el("p", {}, "工作任务未读回。" + errMsg(error)));
    } finally {
      load.disabled = false;
    }
  }
  void refreshQueue();
  return el("div", {}, first, regular);
}
const observedAttemptStates = {
  PREPARED: "已准备，尚未交出",
  WAITING_HANDOFF: "等待人工交接",
  HANDOFF_DECLARED: "已声明交接，未核验外部运行",
  QUEUED: "账本记录排队",
  RUNNING: "账本记录运行中，未核验宿主",
  WAITING_INPUT: "等待输入",
  WAITING_PERMISSION: "等待授权",
  DISCONNECTED_UNKNOWN: "连接中断，结果未知",
  CANCEL_REQUESTED: "已请求取消，尚未确认",
  CANCELLED: "账本记录已取消",
  RESULT_RECEIVED: "已收回结果，不代表验收",
  FAILED: "账本记录失败"
};
function unifiedObservation(ongoingOnly) {
  const projects2 = el("select", { "aria-label": "观察项目", disabled: true }, option("", "全部项目"));
  const kindFilter = el("select", { "aria-label": "任务类型筛选", disabled: true }, option("", "全部类型"));
  const content = el("div", { class: "observation-queue" });
  const inspectorTitle = el("h4", { tabindex: "-1" }, "任务核对");
  const inspectorStatus = el("div", { role: "status" });
  const inspectorBody = el("div", {});
  const close = el("button", { type: "button", class: "ghost-btn", onclick: () => clearSelection(true) }, "清除选择");
  const inspector = el(
    "aside",
    { class: "observation-inspector", "aria-label": "任务核对", hidden: true },
    el("header", { class: "observation-inspector-head" }, inspectorTitle, close),
    inspectorStatus,
    inspectorBody
  );
  const reload = el("button", { type: "button", class: "ghost-btn", onclick: refresh2 }, "重新读取统一任务账本");
  const tally = el("small", { class: "observation-count", role: "status" }, "任务数量未核对");
  const displayKind = (kind) => kind === "design" ? "设计" : taskKinds[kind] ?? kind;
  const workspace = el("div", { class: "observation-workspace", "data-inspecting": "false" }, content, inspector);
  const panel = el(
    "section",
    { class: "panel observation-panel", "aria-label": "统一任务观察" },
    el("h3", {}, ongoingOnly ? "统一任务 · 未结束" : "统一任务 · 全部记录"),
    el("p", {}, "按项目查看任务。选中任务后，分别核对执行、授权与返回版本。此页不派发、不审批。"),
    el("div", { class: "observation-toolbar" }, field("观察项目", projects2), field("任务类型", kindFilter), reload, tally),
    workspace,
    el(
      "details",
      { class: "v3-governance-summary" },
      el("summary", {}, "费用与策略候选"),
      el("p", {}, "当前任务账本不提供实际费用或策略候选读回；未读回不等于零费用或没有候选，也不会改变权限。")
    )
  );
  const id2 = (value) => typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
  const decisionLabels = {
    PASS: "通过",
    FAIL: "未通过",
    BLOCKED: "阻塞",
    NOT_RUN: "未运行",
    PENDING: "待处理",
    RUNNING: "处理中"
  };
  const permission = {
    PENDING: "等待执行授权",
    ACTIVE: "当前授权有效",
    UNAVAILABLE: "当前授权不可用（可能已撤销、过期或不覆盖此包）",
    NOT_APPLICABLE: "当前任务包状态不适用"
  };
  let request2 = 0;
  let selection = 0;
  let active;
  projects2.onchange = () => {
    void refresh2();
  };
  function clearSelection(restore = false) {
    selection++;
    const trigger = active;
    active?.setAttribute("aria-pressed", "false");
    active = void 0;
    inspectorTitle.textContent = "任务核对";
    inspectorStatus.textContent = "选择一条任务，核对当前尝试和已收回的固定版本。";
    inspectorBody.replaceChildren();
    close.hidden = true;
    inspector.hidden = true;
    workspace.setAttribute("data-inspecting", "false");
    if (restore) trigger?.focus();
  }
  const fact = (label2, value, wide = false) => el("div", wide ? { class: "observation-fact-wide" } : {}, el("dt", {}, label2), el("dd", {}, value));
  const externalSummary = (value, task) => {
    const unavailable = "外部运行证据未读回；不能据此确认运行、费用或授权。";
    if (value === void 0 || value === null) return unavailable;
    if (typeof value !== "object" || Array.isArray(value)) return "外部观察未核对：读回格式无效。";
    const data = value;
    if (data.schema !== "aiwork.external-agent-observation/v1" || data.project_id !== task.project_id || data.task_id !== task.task_id || data.attempt_id !== task.current_attempt_id)
      return "外部观察未核对：任务或固定尝试身份不符。";
    if (data.state === "NOT_READ" && data.origin === null && Array.isArray(data.spans) && !data.spans.length)
      return unavailable;
    if (data.state !== "OBSERVED" && data.state !== "PARTIAL" || !task.current_attempt_id || typeof data.origin !== "string" || !["live", "test", "demo"].includes(data.origin) || !Array.isArray(data.spans) || data.spans.length > 500)
      return "外部观察未核对：读回格式无效。";
    const seen = /* @__PURE__ */ new Set();
    const operations = /* @__PURE__ */ new Set([
      "invoke_agent",
      "invoke_workflow",
      "execute_tool",
      "retrieval",
      "chat",
      "generate_content",
      "text_completion",
      "embeddings",
      "UNKNOWN"
    ]);
    const inference = /* @__PURE__ */ new Set(["chat", "generate_content", "text_completion", "embeddings"]);
    const counts = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 1e15;
    let calls = 0, input = 0, output = 0, inRead = true, outRead = true;
    for (const row of data.spans) {
      if (!row || typeof row !== "object" || Array.isArray(row) || typeof row.span_ref !== "string" || row.span_ref.length !== 64 || !/^[0-9a-f]{64}$/.test(row.span_ref) || seen.has(row.span_ref) || !operations.has(row.operation) || !(row.input_tokens === null || counts(row.input_tokens)) || !(row.output_tokens === null || counts(row.output_tokens)))
        return "外部观察未核对：事件身份重复或计量格式无效。";
      seen.add(row.span_ref);
      if (inference.has(row.operation)) {
        calls++;
        if (row.input_tokens === null) inRead = false;
        else input += row.input_tokens;
        if (row.output_tokens === null) outRead = false;
        else output += row.output_tokens;
      } else if (row.input_tokens !== null || row.output_tokens !== null) {
        return "外部观察未核对：汇总事件不能重复计量。";
      }
    }
    const source = data.origin === "live" ? "外部读回" : data.origin === "test" ? "测试读回" : "演示读回";
    const suffix = "；实际费用未读回，不代表已验收。";
    if (data.state === "PARTIAL") return source + " · 已读回 " + seen.size + " 条（部分事件，token 总量未读回）" + suffix;
    if (!calls) return source + " · 已读回 " + seen.size + " 条；此范围未记录推理调用" + suffix;
    const inText = inRead && Number.isSafeInteger(input) ? String(input) : "未读回";
    const outText = outRead && Number.isSafeInteger(output) ? String(output) : "未读回";
    return source + " · 已读回 " + seen.size + " 条；推理输入 " + inText + " / 输出 " + outText + " tokens" + suffix;
  };
  const reviewStatus = (review, fixed, missing) => {
    if (!review) return missing;
    if (!fixed || review.result_id !== fixed.result_id || typeof fixed.content_sha256 !== "string" || !fixed.content_sha256 || review.subject_fingerprint !== fixed.content_sha256)
      return "核验记录与当前固定成果不符；未确认判定。";
    if (review.checks?.revision_requested) return "已退回修改 · 账本记录";
    const recorded = (decisionLabels[review.outcome] ?? "未识别判定") + ` · ${review.outcome}`;
    if (review.outcome === "PASS") {
      if (review.current_validity !== "CURRENT")
        return "记录通过 · PASS · " + (review.current_validity || "有效性未读回") + "；未确认当前通过。";
      if (!Array.isArray(review.evidence_refs) || !review.evidence_refs.length)
        return "记录通过 · PASS，但证据引用未读回；未确认当前通过。";
      if (review.axis === "professional" && (review.identity_state !== "ATTESTED_AT_LOCAL_GATE" || !review.approval_ref))
        return "记录通过 · PASS，但本地人工签收未核对；未确认当前通过。";
    }
    return recorded + "（账本记录；当前完成支持未核对）";
  };
  async function inspect(row, project2, trigger) {
    clearSelection();
    const selected = ++selection;
    active = trigger;
    trigger.setAttribute("aria-pressed", "true");
    inspector.hidden = false;
    workspace.setAttribute("data-inspecting", "true");
    inspectorTitle.textContent = row.title;
    inspectorTitle.focus({ preventScroll: true });
    inspectorStatus.textContent = "正在核对所选任务…";
    close.hidden = false;
    try {
      const current = await api(`/v1/tasks/${encodeURIComponent(row.task_id)}`);
      if (selected !== selection) return;
      if (current.task_id !== row.task_id || current.project_id !== row.project_id || current.kind !== row.kind || current.lifecycle !== row.lifecycle || current.current_attempt_id !== row.current_attempt_id) {
        inspectorStatus.textContent = "任务或当前尝试已变化，请重新读取统一任务账本。";
        return;
      }
      if (!Array.isArray(current.attempts) || !Array.isArray(current.results))
        throw new Error("服务未返回完整的尝试或结果记录。");
      const matching = current.attempts.filter((attempt) => attempt.attempt_id === row.current_attempt_id);
      const exact = matching.at(0);
      if (row.current_attempt_id && (matching.length !== 1 || typeof exact?.execution_state !== "string"))
        throw new Error("缺少同一尝试的有效状态。");
      const exactResults = exact ? current.results.filter((result) => result.attempt_id === exact.attempt_id) : [];
      const fixed = exactResults.at(-1);
      if (fixed && (!id2(fixed.result_id) || !Array.isArray(fixed.verifications)))
        throw new Error("固定结果编号或核验记录不完整。");
      const technical = fixed?.verifications.filter((review) => review.axis === "technical").at(-1);
      const professional = fixed?.verifications.filter((review) => review.axis === "professional").at(-1);
      const auth = el("span", {}, exact?.pack_plan_id && isWorkRecord(row) ? "正在读回维护授权…" : row.kind === "design" ? "设计交接属于人工记录；此处未读回外部执行授权证据。" : "此处没有可核对的维护授权读回；不能推定获准执行。");
      const taskUrl = row.kind === "design" ? pageLink(row.project_id, row.task_id) : isWorkRecord(row) ? recordLink(row.project_id, row.task_id) : void 0;
      inspectorStatus.textContent = `${project2.display_name} · ${displayKind(row.kind)}`;
      inspectorBody.replaceChildren(
        el(
          "dl",
          { class: "observation-facts" },
          fact("任务账本", lifecycleLabels[row.lifecycle] ?? row.lifecycle),
          fact("当前尝试", exact ? `${observedAttemptStates[exact.execution_state] ?? "未识别的尝试状态"} · ${exact.execution_state}` : "账本未记录当前尝试"),
          fact("执行授权", auth),
          fact("固定回件", fixed ? "已读回固定结果，不代表通过验收" : "当前尝试未登记回件；不影响追踪任务"),
          fact("外部运行观察", externalSummary(current.external_observation, row), true),
          fact("技术核验", reviewStatus(technical, fixed, fixed ? "此版本尚无技术判定" : "无当前回件可核对")),
          fact("专业验收", reviewStatus(professional, fixed, fixed ? "此版本尚无专业裁决" : "无当前回件可核对"))
        ),
        el(
          "div",
          { class: "actions observation-inspector-actions" },
          ...taskUrl ? [el("a", { href: taskUrl, class: "primary-btn" }, "打开此任务")] : [],
          ...fixed && row.kind === "design" ? [el("a", { href: resultLink(row.project_id, row.task_id, fixed.result_id), class: "ghost-btn" }, "打开当前固定结果")] : []
        )
      );
      if (exact?.pack_plan_id && isWorkRecord(row)) {
        try {
          const pack = await api(`/v1/attempts/${encodeURIComponent(exact.attempt_id)}?view=manual-pack`);
          if (pack.pack_id !== exact.pack_plan_id) throw new Error("任务包编号不匹配。");
          if (selected === selection) auth.textContent = (pack.authorization_state && permission[pack.authorization_state] || "当前授权状态未读回") + ` · 任务包 ${pack.status}`;
        } catch (error) {
          if (selected === selection) auth.textContent = "授权未读回；不能据此确认可执行。" + errMsg(error);
        }
      }
    } catch (error) {
      if (selected === selection) inspectorStatus.textContent = "任务未读回。" + errMsg(error);
    }
  }
  async function refresh2() {
    const generation = ++request2;
    const selected = projects2.value;
    clearSelection();
    tally.textContent = "";
    kindFilter.disabled = true;
    kindFilter.onchange = null;
    reload.disabled = true;
    tally.textContent = "正在读取账本数量…";
    content.replaceChildren(el("p", {}, "正在读回统一任务账本…"));
    try {
      let renderRows = function() {
        clearSelection();
        const visible = displayed.filter((row) => !kindFilter.value || row.kind === kindFilter.value);
        tally.textContent = `此范围 · 显示 ${visible.length}/${displayed.length} 条账本记录`;
        content.replaceChildren(visible.length ? el("ul", { class: "list" }, ...visible.map((row) => {
          const project2 = byId2.get(row.project_id);
          const trigger = el(
            "button",
            {
              type: "button",
              class: "ghost-btn observation-task",
              "aria-pressed": "false",
              onclick: () => void inspect(row, project2, trigger)
            },
            el(
              "div",
              { class: "observation-task-identity" },
              el("strong", {}, row.title),
              el("span", { class: "observation-ledger-state" }, "账本 · " + (lifecycleLabels[row.lifecycle] ?? row.lifecycle))
            ),
            el("small", {}, `${project2.display_name} · ${displayKind(row.kind)}`),
            el("small", {}, row.current_attempt_id ? "可核对当前尝试" : "尚无当前尝试")
          );
          return el("li", {}, trigger);
        })) : el(
          "div",
          { class: "observation-empty" },
          el("strong", {}, displayed.length ? "没有符合所选类型的任务" : ongoingOnly ? "当前没有未结束任务" : "当前没有任务记录"),
          el("p", {}, displayed.length ? "已读回：当前类型没有匹配记录。" : ongoingOnly ? "已读回：此范围没有未结束任务。" : "已读回：此范围没有任务记录。"),
          el(
            "div",
            { class: "actions" },
            el("a", { class: "ghost-btn", href: "#/handoffs" }, "打开任务交接"),
            el("a", { class: "ghost-btn", href: "#/projects" }, "查看项目")
          )
        ));
      };
      const [registry, ledger] = await Promise.all([
        api("/v1/projects"),
        api("/v1/tasks" + (selected ? "?" + new URLSearchParams({ project_id: selected }).toString() : ""))
      ]);
      if (generation !== request2) return;
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks) || registry.unified.some((row) => !id2(row?.project_id) || typeof row.display_name !== "string"))
        throw new Error("项目或任务账本回复不完整。");
      const byId2 = new Map(registry.unified.map((row) => [row.project_id, row]));
      if (byId2.size !== registry.unified.length || selected && !byId2.has(selected))
        throw new Error("项目重复或已选项目未读回。");
      if (new Set(ledger.tasks.map((row) => row?.task_id)).size !== ledger.tasks.length || ledger.tasks.some((row) => !id2(row?.task_id) || !id2(row.project_id) || typeof row.title !== "string" || typeof row.kind !== "string" || typeof row.lifecycle !== "string" || row.current_attempt_id !== null && !id2(row.current_attempt_id) || !byId2.has(row.project_id) || Boolean(selected && row.project_id !== selected)))
        throw new Error("任务与项目读回不匹配，请重新读取。");
      projects2.replaceChildren(option("", "全部项目"), ...registry.unified.map((row) => option(row.project_id, row.display_name)));
      projects2.value = selected;
      projects2.disabled = false;
      const displayed = ledger.tasks.filter((row) => !ongoingOnly || !taskIsClosed(row)).slice().reverse();
      const selectedKind = kindFilter.value;
      const kinds = Array.from(new Set(displayed.map((row) => row.kind)));
      kindFilter.replaceChildren(option("", "全部类型"), ...kinds.map((kind) => option(kind, displayKind(kind))));
      kindFilter.value = kinds.includes(selectedKind) ? selectedKind : "";
      kindFilter.disabled = !kinds.length;
      kindFilter.onchange = renderRows;
      renderRows();
    } catch (error) {
      if (generation === request2) {
        tally.textContent = "任务数量未核对";
        content.replaceChildren(el("p", { class: "error" }, "统一任务账本未读回。" + errMsg(error)));
      }
    } finally {
      if (generation === request2) reload.disabled = false;
    }
  }
  void refresh2();
  return panel;
}
function downloadFile(blob, filename) {
  const href = URL.createObjectURL(blob);
  const link = el("a", { href, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 3e4);
}
async function downloadDesignTaskPack(task, attempt, pack) {
  const revision = pack.plan_revision;
  const pinned = await api(
    `/v1/design/plans/${encodeURIComponent(pack.plan_id)}/revisions/${revision}`
  );
  if (pinned.content_sha256 !== pack.plan_content_sha256) throw new Error("方案修订与交接包记录不符。");
  const lastReview = task.results.flatMap((r) => r.verifications).find((v) => v.verification_id === attempt.base_fingerprint);
  if (attempt.base_fingerprint && (!lastReview?.checks?.revision_requested || !lastReview.detail?.trim())) {
    throw new Error("未能从任务历史核对本轮退回意见，未导出任务包。请刷新后重试。");
  }
  const body = {
    title: task.title,
    plan_document: pinned.document,
    acceptance: task.acceptance,
    requested_changes: lastReview?.detail,
    target_version: "plan-r" + revision,
    pack_ref: pack,
    return_instructions: "请交回 PNG 或 JPEG 原件，并说明本次修改。"
  };
  downloadFile(
    new Blob([JSON.stringify(body, null, 2)], { type: "application/json" }),
    "AIWORKLAB-" + attempt.attempt_id + ".json"
  );
}
function workTaskForm(projects2, requested) {
  const available = projects2.filter((project2) => project2.source === "work");
  const prereq = el("p", { role: "status" }, available.length ? "" : "先登记一个已有的本机工作项目，再填写维护要求。设计项目不能代替工作项目。");
  const projectPick = el(
    "select",
    { "aria-label": "工作项目", required: true },
    option("", "请选择本机工作项目"),
    ...available.map((project2) => option(project2.project_id, project2.display_name))
  );
  if (requested && available.some((project2) => project2.project_id === requested)) projectPick.value = requested;
  const typePick = el("select", { "aria-label": "任务类型" }, option("repair", "维护修复"), option("work", "常规工作"));
  const title = el("input", { maxlength: 180, required: "true" });
  const materials = textBox("写下现象、复现条件或供执行者参考的材料");
  const delivery = textBox("说明如何核验交付或修复结果");
  delivery.required = true;
  const status = el("p", { role: "status", "aria-live": "polite" });
  const controls = el(
    "fieldset",
    { class: "handoff-card" },
    el("legend", {}, "任务要求"),
    field("工作项目", projectPick),
    field("任务类型", typePick),
    field("维护任务名称", title),
    field("维护验收要求", delivery),
    fold("补充复现与材料（可选）", field("复现与材料", materials)),
    el("button", { type: "submit", class: "handoff-action" }, "创建维护任务")
  );
  const form = el("form", { onsubmit: async (event) => {
    event.preventDefault();
    if (controls.disabled) return;
    controls.disabled = true;
    status.textContent = "正在创建任务…";
    try {
      const project2 = available.find((item) => item.project_id === projectPick.value);
      if (!project2) throw new Error("请先选择工作项目。");
      const task = await api("/v1/tasks", {
        project_id: project2.project_id,
        kind: typePick.value,
        title: needed(title.value, "请填写任务名称。"),
        input_refs: [{ kind: "work_project", project_id: project2.project_id }],
        acceptance: {
          delivery: needed(delivery.value, "请填写验收要求。"),
          materials: materials.value.trim(),
          professional_required: false,
          data_origin: project2.data_origin
        }
      });
      if (controls.isConnected) window.location.hash = recordLink(project2.project_id, task.task_id);
    } catch (error) {
      status.textContent = errMsg(error);
    } finally {
      controls.disabled = false;
    }
  } }, controls);
  form.hidden = !available.length;
  const projectName = el("input", { maxlength: 120 });
  const projectRoot = el("input", { placeholder: "本机已存在的项目目录" });
  const register = el("button", { type: "button", class: "handoff-action", onclick: async () => {
    if (controls.disabled) return;
    register.disabled = true;
    controls.disabled = true;
    status.textContent = "正在登记项目…";
    try {
      const project2 = await api("/v1/projects", {
        source: "work",
        name: needed(projectName.value, "请填写项目名称。"),
        root_path: needed(projectRoot.value, "请填写本机项目目录。")
      });
      if (project2.source !== "work" || !/^[0-9a-f]{32}$/.test(project2.project_id))
        throw new Error("未确认工作项目身份，请回到列表重新读回。");
      available.push(project2);
      projectPick.append(option(project2.project_id, project2.display_name));
      projectPick.value = project2.project_id;
      status.textContent = "工作项目已登记。";
      prereq.textContent = "";
      form.hidden = false;
      controls.disabled = false;
      newProject.open = false;
      projectPick.focus();
    } catch (error) {
      status.textContent = errMsg(error);
    } finally {
      controls.disabled = false;
      register.disabled = false;
    }
  } }, "登记工作项目");
  const newProject = fold("登记本机工作项目", field("工作项目名称", projectName), field("本机项目目录", projectRoot), register);
  newProject.open = !available.length;
  return el("div", { class: "handoff-page" }, el(
    "div",
    { class: "page-head" },
    el("h2", {}, "新建维护任务"),
    el("a", { href: "#/dashboard" }, "返回总览")
  ), prereq, newProject, form, status);
}
async function workHandoffControls(task) {
  if (task.kind !== "work" && task.kind !== "repair") return null;
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  const finished = taskIsClosed(task);
  const status = el("p", { role: "status", "aria-live": "polite" });
  const controls = el(
    "fieldset",
    { class: "handoff-card", "aria-label": "维护人工交接" },
    el("legend", {}, "维护人工交接"),
    status
  );
  const action = (label2, run, refresh2 = true) => el("button", {
    type: "button",
    class: "handoff-action",
    onclick: async () => {
      if (controls.disabled) return;
      controls.disabled = true;
      status.textContent = "正在处理…";
      try {
        await run();
        status.textContent = "";
        if (refresh2 && controls.isConnected) window.dispatchEvent(new Event("hashchange"));
      } catch (error) {
        status.textContent = errMsg(error);
      } finally {
        controls.disabled = false;
      }
    }
  }, label2);
  if (!finished && (!attempt || attempt.execution_state === "PREPARED")) {
    controls.append(action("生成维护任务包", async () => {
      const prepared = attempt ?? await api(
        `/v1/tasks/${task.task_id}/attempts`,
        { idempotency_key: "initial-work-handoff" }
      );
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, { manual: true });
    }));
    return controls;
  }
  if (!attempt?.pack_plan_id) return null;
  const endpoint = `/v1/attempts/${encodeURIComponent(attempt.attempt_id)}`;
  let pack;
  try {
    pack = await api(endpoint + "?view=manual-pack");
  } catch (error) {
    controls.append(el("p", {}, "维护任务包未读回。" + errMsg(error)));
    return controls;
  }
  controls.append(
    el("p", {}, `任务包状态 · ${pack.status}`),
    ...pack.readiness?.reasons?.length ? [el("ul", {}, ...pack.readiness.reasons.map((reason) => el("li", {}, reason)))] : [],
    action(!finished && attempt.execution_state === "WAITING_HANDOFF" && pack.authorization_state !== "ACTIVE" ? "下载维护任务包草稿（仅供审阅）" : "下载维护任务包", async () => {
      downloadFile(new Blob([pack.handoff_text], { type: "text/markdown" }), `AIWORKLAB-${pack.pack_id}.md`);
    }, false)
  );
  if (finished) return controls;
  const renewal = pack.status === "APPROVED" && pack.authorization_state === "UNAVAILABLE";
  if (attempt.execution_state === "WAITING_HANDOFF" && (pack.authorization_state === "PENDING" || renewal)) {
    const grant = el("input", { maxlength: 200 });
    if (renewal) controls.append(el("p", {}, "历史审批仍保留，但当前授权已不可用。请取得覆盖此任务包的新授权，再确认交出。"));
    controls.append(
      field(renewal ? "新的本机授权编号" : "已获授权编号", grant),
      action(renewal ? "重新登记维护授权" : "登记维护授权", async () => {
        await api(endpoint + "/approval", {
          authorization_ref: needed(grant.value, "请填写已有本机授权编号。"),
          expected_version: pack.version
        });
      })
    );
  } else if (attempt.execution_state === "WAITING_HANDOFF" && pack.authorization_state === "ACTIVE") {
    const version = el("input", { maxlength: 200 });
    controls.append(field("交付目标版本", version), action("确认已交出维护任务包", async () => {
      await api(endpoint + "/handoff-declarations", {
        claim: "copiedByUser",
        target_version: needed(version.value, "请填写与执行者约定的目标版本。"),
        channel: "manual-file",
        actor: attempt.data_origin === "live" ? "user" : "test-user",
        expected_version: pack.version
      });
    }), action("重新读取授权状态", async () => {
    }));
  } else if (attempt.execution_state === "WAITING_HANDOFF" && pack.status === "APPROVED") {
    controls.append(
      el("p", {}, "未能确认当前授权，暂不能确认交出。"),
      action("重新读取授权状态", async () => {
      })
    );
  } else if (attempt.execution_state === "HANDOFF_DECLARED") {
    const resultFile = el("input", { type: "file", accept: ".json,application/json" });
    controls.append(field("维护结果 JSON", resultFile), action("导入维护结果", async () => {
      const file = resultFile.files?.[0];
      if (!file) throw new Error("请选择维护结果 JSON。");
      if (file.size > 262144) throw new Error("维护结果超过服务的请求大小限制。");
      const result = JSON.parse(await file.text());
      if (!result || typeof result !== "object" || Array.isArray(result))
        throw new Error("维护结果必须为 JSON 对象。");
      await api(endpoint + "/results", { result, data_origin: attempt.data_origin });
    }));
  } else if (attempt.execution_state === "RESULT_RECEIVED") {
    const latest = task.results.filter((result) => result.attempt_id === attempt.attempt_id).at(-1);
    if (latest) controls.append(action("运行维护技术核验", async () => {
      await api(`/v1/results/${encodeURIComponent(latest.result_id)}/verifications`, { axis: "technical" });
    }));
  }
  return controls;
}
function nativeReturnForm(prefix, attempt, pack, action, amendment) {
  const file = el("input", { type: "file", accept: ".xcf,.psd" });
  const confirm = el("input", { type: "checkbox" });
  const link = el("input", { type: "checkbox", disabled: true });
  let registration;
  let staging;
  let running;
  file.addEventListener("change", () => {
    running?.abort();
    link.checked = false;
    link.disabled = true;
    registration = void 0;
  });
  const status = el("p", { role: "status" }, "只保全原件字节，不打开 Photoshop 或 GIMP，不生成预览或验收结果。");
  const panel = fold(
    amendment ? "补交本轮可编辑原件" : "单独保全可编辑原件",
    field(amendment ? "本轮 PSD 或 XCF 补件（最多 64 MiB）" : "本轮 PSD 或 XCF 文件（最多 64 MiB）", file),
    field("确认只登记到这轮，不提交验收", confirm),
    ...amendment ? [el("p", {}, "保留旧版及其核验记录。补交会生成同轮新版本，仍需单独核验。")] : [field("将已登记的原件附到本轮成果", link)],
    action("登记本轮原件", async () => {
      const selected = file.files?.[0];
      const format = selected?.name.split(".").at(-1)?.toLowerCase();
      if (!selected || !/\.(xcf|psd)$/i.test(selected.name) || !isNativeFormat(format) || !selected.size || selected.size > NATIVE_LARGE_LIMIT)
        throw new Error("请选择 64 MiB 内的 PSD（不含 PSB）或 XCF 文件。");
      if (!confirm.checked) throw new Error("请先确认只登记到这轮。");
      if (selected.size > 8 * 1024 * 1024) {
        if (running) throw new Error("已有大原件操作在进行。");
        const current2 = new AbortController();
        running = current2;
        status.textContent = "正在逐块计算文件摘要。";
        try {
          const asset2 = await stageLargeOriginal(
            prefix,
            selected,
            format,
            pack.binding_sha256,
            current2.signal,
            (path) => {
              staging = path;
            },
            (message2) => {
              status.textContent = message2;
            },
            amendment?.base.result_id
          );
          if (asset2.attempt_id !== attempt.attempt_id || file.files?.[0] !== selected)
            throw new Error("回执与当前选择不匹配。");
          registration = { id: asset2.id, sha256: asset2.sha256 };
          staging = void 0;
          link.disabled = false;
          status.textContent = amendment ? "大原件已按该版本登记。确认补交后才生成新版；旧版和验收记录不变。" : "大原件已核对摘要并登记。附到成果后，才能从固定版本取回；登记不是验收。";
        } catch (error) {
          status.textContent = "未确认登记。重新选择同一文件可按真实偏移续传；也可以取消暂存。";
          throw error;
        } finally {
          running = void 0;
        }
        return;
      }
      const bytes = new Uint8Array(await selected.arrayBuffer());
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest2 = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      const current = encodeURIComponent(attempt.attempt_id);
      const endpoint = prefix + "/attachments/editable-original";
      const reply = await api(
        endpoint,
        {
          confirmed: true,
          file_format: format,
          binding_sha256: pack.binding_sha256,
          expected_sha256: "sha256:" + digest2,
          content_base64: btoa(binary),
          ...amendment ? { amend_result_id: amendment.base.result_id } : {}
        }
      );
      const asset = reply.artifact;
      if (reply.state !== "REGISTERED_ARTIFACT_ONLY" || asset.attempt_id !== attempt.attempt_id || asset.format !== format || asset.sha256 !== "sha256:" + digest2 || asset.byte_size !== bytes.length)
        throw new Error("返回的登记回执与本轮原件不符。先核对，不要重新导入。");
      if (file.files?.[0] !== selected) throw new Error("本轮已经登记前一份文件，当前所选文件未登记。");
      registration = { id: asset.id, sha256: asset.sha256 };
      link.disabled = false;
      status.replaceChildren(
        el("span", {}, "本轮 " + format.toUpperCase() + " 字节已登记。是否附到成果由你选择，登记不是验收。"),
        action("按登记回执取回本轮原件", async () => {
          if (!endpoint.includes("/attempts/" + current + "/")) throw new Error("读取目标与当前轮不符。");
          const read = await api(
            endpoint + "?" + new URLSearchParams({ id: asset.id, sha256: asset.sha256 }).toString()
          );
          if (read.state !== "REGISTERED_ARTIFACT_ONLY" || read.asset.id !== asset.id || read.asset.format !== format || read.asset.sha256 !== asset.sha256 || read.asset.attempt_id !== asset.attempt_id)
            throw new Error("读回的原件不是本轮登记文件。");
          const contents = Uint8Array.from(atob(read.content_base64), (b) => b.charCodeAt(0));
          const verified = new Uint8Array(await crypto.subtle.digest("SHA-256", contents));
          if (contents.length !== bytes.length || !verified.every((b, i) => hash[i] === b))
            throw new Error("读回的原件内容与登记字节不符。");
          const url = URL.createObjectURL(new Blob([contents], { type: "application/octet-stream" }));
          const anchor = el("a", { href: url, download: "registered-" + asset.id + "." + format });
          document.body.append(anchor);
          anchor.click();
          anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1e3);
        })
      );
    }),
    status
  );
  panel.append(action("取消大原件暂存", async () => {
    running?.abort();
    if (!staging) {
      status.textContent = "没有已知的暂存会话。";
      return;
    }
    await cancelLargeOriginal(staging);
    staging = void 0;
    status.textContent = "未登记的大原件暂存已取消。";
  }));
  if (amendment) {
    const match = (row, ref) => row?.attempt_id === attempt.attempt_id && row.binding?.amends_result_id === amendment.base.result_id && row.raw.returnedEditableOriginal?.id === ref.id && row.raw.returnedEditableOriginal.sha256 === ref.sha256;
    let pending;
    const readBack = async () => {
      if (!pending) throw new Error("没有待核对的补件。");
      const data = await api("/v1/tasks/" + encodeURIComponent(amendment.taskId));
      if (data.task_id !== amendment.taskId || !Array.isArray(data.results)) throw new Error("成果未核对，不能重发。");
      const rows = data.results.filter((row) => row.attempt_id === attempt.attempt_id);
      if (rows.some((row) => match(row, pending))) {
        amendment.reload();
        return;
      }
      if (data.current_attempt_id !== attempt.attempt_id || rows.at(-1)?.result_id !== amendment.base.result_id || taskIsClosed(data) || rows.at(-1)?.verifications.some((row) => row.checks?.revision_requested)) {
        amendment.reload();
        return;
      }
      pending = void 0;
      status.textContent = "仍是原版本，没有读到这份补件。不会自动重发。确认后可再次提交。";
    };
    panel.append(action("确认补交，生成同轮新版本", async () => {
      if (pending) throw new Error("眼下仍有一笔待核对，请先核对补交结果。");
      if (!registration || !confirm.checked) throw new Error("请先确认并登记本轮原件。");
      pending = registration;
      try {
        const receipt2 = await api(
          prefix + "/results",
          { amend_result_id: amendment.base.result_id, editable_original_ref: pending }
        );
        if (!match(receipt2.result, pending)) throw new Error("补交回执与预期不符。");
        amendment.reload();
      } catch {
        status.textContent = "补交结果待核对，尚不能确认。请用「核对补交结果」，不要重新上传。";
      }
    }), action("核对补交结果", readBack));
  }
  return { panel, selected: () => link.checked ? registration : void 0 };
}
function printExportForm(prefix, attempt, pack, action, dieline = false) {
  const input = el("input", { type: "file", accept: ".pdf,application/pdf" });
  const confirm = el("input", { type: "checkbox" });
  const attach = el("input", { type: "checkbox", disabled: true });
  const status = el("p", { role: "status" }, dieline ? "保全独立刀线 PDF，不替代印刷 PDF 或预览；不打开文件、不验证可编辑性。" : "保全印刷交付 PDF，不替代 PNG/JPEG 预览、PSD/XCF 原件，也不做 PDF/X 验收。");
  let registered;
  let session;
  let active;
  input.addEventListener("change", () => {
    active?.abort();
    registered = void 0;
    attach.disabled = true;
    attach.checked = false;
  });
  const panel = fold(
    dieline ? "独立刀线 PDF" : "PDF 印刷交付档",
    field(dieline ? "刀线 PDF 原件（最多 64 MiB）" : "PDF 交付原件（最多 64 MiB）", input),
    field(dieline ? "确认只登记本轮刀线 PDF" : "确认只登记本轮印刷交付档", confirm),
    field(dieline ? "把已登记的刀线附到本轮成果" : "把已登记的 PDF 附到本轮成果", attach),
    action(dieline ? "登记独立刀线 PDF" : "登记 PDF 印刷交付档", async () => {
      const file = input.files?.[0];
      if (!file || !/\.pdf$/i.test(file.name) || file.size < 64 || file.size > NATIVE_LARGE_LIMIT || !confirm.checked)
        throw new Error("请选择 64 MiB 内的 PDF 并确认只登记本轮。");
      if (active) throw new Error("已有 PDF 暂存进行中。");
      const controller = new AbortController();
      active = controller;
      try {
        const record2 = await stageLargeOriginal(
          prefix,
          file,
          "pdf",
          pack.binding_sha256,
          controller.signal,
          (value) => {
            session = value;
          },
          (message2) => {
            status.textContent = message2;
          },
          void 0,
          dieline
        );
        if (record2.attempt_id !== attempt.attempt_id || input.files?.[0] !== file)
          throw new Error("PDF 回执与当前轮次或文件不符。");
        registered = { id: record2.id, sha256: record2.sha256 };
        attach.disabled = false;
        session = void 0;
        status.textContent = dieline ? "刀线 PDF 字节已核对并登记。勾选后才绑定此版；可编辑性未验证。" : "PDF 字节已核对并登记。勾选后才能随本轮成果交付；未做 PDF/X 验收。";
      } finally {
        active = void 0;
      }
    }),
    action(dieline ? "取消刀线暂存" : "取消 PDF 暂存", async () => {
      active?.abort();
      if (session) {
        await cancelLargeOriginal(session);
        session = void 0;
      }
      status.textContent = "没有待保留的 PDF 暂存。";
    }),
    status
  );
  return { panel, selected: () => attach.checked ? registered : void 0 };
}
async function importImage(project2, file) {
  if (!["image/jpeg", "image/png"].includes(file.type) || !file.size || file.size > 32 * 1024 * 1024)
    throw new Error("请选择 32 MiB 以内的 PNG 或 JPEG 原件。");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const key = Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const { asset } = await api(
    `/projects/${project2.root_path}/assets`,
    { idempotency_key: key, content_base64: btoa(binary) }
  );
  if (asset.sha256 !== "sha256:" + key) throw new Error("保存后的原件与所选文件摘要不一致。");
  return asset;
}
function handoffNavigator(panel, left, projectName, onLayout) {
  left.id = "handoff-project-navigation";
  const toggle = el("button", { type: "button", class: "ghost-btn handoff-nav-toggle", "aria-controls": left.id });
  const apply2 = (open) => {
    if (!open && left.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    left.hidden = !open;
    panel.classList.toggle("handoff-nav-collapsed", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "收起项目导航" : "展开项目导航";
    toggle.setAttribute("aria-label", toggle.textContent + " · " + projectName);
  };
  toggle.onclick = () => apply2(left.hidden);
  apply2(true);
  onLayout?.(apply2);
  return toggle;
}
function handoffStartLayout(panel, left, right, message2, freshText) {
  panel.classList.add("handoff-start");
  right.hidden = true;
  left.prepend(el("p", { class: "handoff-start-intro" }, message2));
  if (freshText) left.append(el("p", { class: "handoff-start-intro" }, "本次需求（尚未保存）：", freshText));
}
async function renderHandoffs(target) {
  const params = new URLSearchParams(window.location.hash.split("?")[1]);
  const exactResult = params.get("result");
  const focusedResult = params.get("focus");
  const reviewing = params.get("review") === "1";
  if (params.has("review") || params.has("focus")) {
    const keys = ["project", "task", "review", "focus"];
    if (!reviewing || keys.some((key) => params.getAll(key).length !== 1) || [...params.keys()].some((key) => !keys.includes(key)) || ["project", "task", "focus"].some((key) => !/^[0-9a-f]{32}$/.test(params.get(key) ?? ""))) {
      target.append(section(
        "无法打开专注评审",
        el("p", {}, "未收到唯一且完整的项目、任务与成果编号。没有切换到其他版本。"),
        el("a", { href: "#/handoffs" }, "打开任务交接")
      ));
      return;
    }
  }
  const { unified } = await api("/v1/projects");
  if (!Array.isArray(unified)) {
    target.append(el("h2", {}, "任务交接"), ...shapeNoticeRows({ [SHAPE_MISSING]: ["unified"] }));
    return;
  }
  if (exactResult !== null && (params.getAll("result").length !== 1 || params.getAll("project").length !== 1 || params.getAll("task").length !== 1 || !/^[0-9a-f]{32}$/.test(exactResult) || [...params.keys()].some((key) => !["project", "task", "result"].includes(key)))) {
    target.append(section(
      "无法打开固定成果",
      el("p", {}, "此链接缺少唯一的项目、任务或结果编号。"),
      el("a", { href: "#/handoffs" }, "打开任务交接")
    ));
    return;
  }
  if (params.get("workCreate") === "1") {
    target.append(workTaskForm(unified, params.get("project")));
    return;
  }
  const recordId = params.get("record");
  if (recordId !== null) {
    const matched = unified.filter((row) => row.project_id === params.get("project"));
    const project22 = params.getAll("project").length === 1 && matched.length === 1 ? matched[0] : void 0;
    const back = el("a", { href: "#/dashboard" }, "返回总览");
    if (!project22) {
      target.append(section("工作任务记录", el("p", {}, "未找到链接中的项目。"), back));
      return;
    }
    const task2 = await api(`/v1/tasks/${encodeURIComponent(recordId)}`);
    if (task2.project_id !== project22.project_id || !isWorkRecord(task2)) {
      target.append(section("工作任务记录", el("p", {}, "此任务不属于链接中的工作记录。"), back));
      return;
    }
    const support = await api(
      `/v1/tasks/${encodeURIComponent(task2.task_id)}/completion`
    );
    const state = support.supported ? "当前完成依据已读回" : support.historical_fact ? "有历史通过记录，当前完成依据不足" : "当前完成依据不足";
    const workControls = await workHandoffControls(task2);
    const { delivery, materials: materials2 } = task2.acceptance;
    const workBrief = delivery || materials2 ? section(
      "任务要求",
      ...materials2 ? [el("h4", {}, "复现与材料"), el("p", { style: "white-space: pre-wrap;" }, materials2)] : [],
      ...delivery ? [el("h4", {}, "验收要求"), el("p", { style: "white-space: pre-wrap;" }, delivery)] : [],
      el("button", { type: "button", class: "ghost-btn", onclick: () => {
        const body = `# ${task2.title}

## 复现与材料
${materials2 || "未填写"}

## 验收要求
${delivery || "未填写"}
`;
        downloadFile(new Blob([body], { type: "text/markdown" }), `AIWORKLAB-${task2.task_id}-brief.md`);
      } }, "下载任务说明")
    ) : null;
    const resultPanels = task2.results.map((result, index) => {
      const verificationRows = result.verifications.map((review) => el(
        "li",
        {},
        el("strong", {}, `${review.axis === "technical" ? "技术核验" : "专业验收"} · ${review.outcome}`),
        el("p", {}, review.detail),
        ...(review.evidence_refs ?? []).map((ref) => el("small", {}, ref))
      ));
      return section(
        `结果 ${index + 1}`,
        el("p", {}, result.raw.summary || "未提供结果说明。"),
        el("small", {}, result.content_sha256),
        verificationRows.length ? el("ul", {}, ...verificationRows) : el("p", {}, "暂无核验记录。")
      );
    });
    target.append(
      el("div", { class: "page-head" }, el(
        "div",
        {},
        el("h2", {}, task2.title),
        el("p", {}, `${project22.display_name} · ${taskKinds[task2.kind]} · ${lifecycleLabels[task2.lifecycle] ?? task2.lifecycle} · ${originLabel(project22)}`)
      ), back),
      section(
        "账本完成依据",
        el("p", {}, state),
        ...support.problems.length ? [el("ul", {}, ...support.problems.map((problem) => el("li", {}, problem)))] : []
      ),
      ...workBrief ? [workBrief] : [],
      ...workControls ? [workControls] : [],
      section("尝试记录", task2.attempts.length ? el("ul", { class: "list" }, ...task2.attempts.map((attempt2) => el("li", { class: "list-item" }, el(
        "div",
        {},
        el("strong", {}, attempt2.execution_state),
        el("small", {}, attempt2.attempt_id)
      ), attempt2.attempt_id === task2.current_attempt_id ? "当前尝试" : "历史尝试"))) : el("p", {}, "尚无尝试记录。")),
      ...resultPanels.length ? resultPanels : [section("结果", el("p", {}, "尚无结果记录。"))]
    );
    return;
  }
  const projects2 = unified.filter((row) => row.source === "design");
  const projectId = params.get("project");
  const designProject = params.get("designProject");
  const creating = params.get("create") === "1";
  const fresh = params.get("fresh") === "1";
  if (!fresh) freshRequirement = null;
  const explicit = projectId !== null || designProject !== null;
  const candidates = projectId !== null ? projects2.filter((row) => row.project_id === projectId) : designProject !== null ? projects2.filter((row) => row.root_path === designProject) : [];
  if (explicit && (params.getAll("project").length > 1 || params.getAll("designProject").length > 1 || projectId !== null && designProject !== null || candidates.length > 1)) {
    target.append(section(
      "项目身份未核对",
      el("p", {}, "链接身份或统一登记不唯一，未切换到其他项目。"),
      el("a", { href: "#/projects", class: "ghost-btn" }, "返回项目列表")
    ));
    return;
  }
  const project2 = explicit ? candidates[0] : fresh || creating ? void 0 : projects2[0];
  const notice = el("p", { role: "status", "aria-live": "polite", class: "handoff-notice" });
  const panel = el("fieldset", { class: "handoff-board", "aria-label": "任务交接" });
  const left = el("div", { class: "handoff-index" });
  const right = el("div", { class: "handoff-detail" });
  panel.append(left, right);
  let setNavigatorOpen;
  const navigator2 = project2 && !reviewing && exactResult === null ? handoffNavigator(panel, left, project2.display_name, (apply2) => {
    setNavigatorOpen = apply2;
  }) : null;
  const composeV3 = typeof document !== "undefined" && document.documentElement?.getAttribute?.("data-palette") === "aiwork-v3";
  const pageHeading = el("h2", { tabindex: "-1" }, reviewing ? "专注评审" : "任务交接");
  const mediaContext = el("small", { class: "handoff-media-route-context", hidden: "" });
  const page = el(
    "div",
    { class: reviewing ? "handoff-page handoff-focused-page" : "handoff-page" },
    el(
      "header",
      { class: "handoff-page-title" },
      pageHeading,
      mediaContext,
      ...navigator2 ? [navigator2] : []
    ),
    notice,
    panel
  );
  target.append(page);
  function refresh2(projectId2 = project2?.project_id ?? "", taskId = params.get("task") ?? "", create = false) {
    if (!panel.isConnected) return;
    const next = pageLink(projectId2, taskId, create) + (create && fresh ? "&fresh=1" : "");
    if (window.location.hash === next) window.dispatchEvent(new Event("hashchange"));
    else window.location.hash = next;
  }
  const action = (label2, run) => el("button", {
    type: "button",
    class: "handoff-action",
    onclick: async () => {
      if (panel.disabled) return;
      panel.disabled = true;
      notice.textContent = "正在处理…";
      try {
        await run();
        if (notice.textContent === "正在处理…") notice.textContent = "";
      } catch (error) {
        notice.textContent = errMsg(error);
        notice.scrollIntoView({ block: "nearest" });
      } finally {
        panel.disabled = false;
      }
    }
  }, label2);
  if (reviewing && focusedResult) {
    left.hidden = true;
    panel.classList.add("handoff-exact");
    const taskId = params.get("task");
    const taskHash = project2 ? pageLink(project2.project_id, taskId) : "#/handoffs";
    const returnHash = reviewReturn?.result === focusedResult && reviewReturn.taskHash.startsWith("#/handoffs?") && new URLSearchParams(reviewReturn.taskHash.split("?")[1]).get("project") === project2?.project_id && new URLSearchParams(reviewReturn.taskHash.split("?")[1]).get("task") === taskId ? reviewReturn.taskHash : taskHash;
    const back = el("a", { class: "ghost-btn", href: returnHash }, "返回任务交接");
    if (!project2) {
      right.append(section("未找到固定成果", el("p", {}, "链接中的项目不存在或不可访问。未切换到其他项目。"), back));
      return;
    }
    try {
      const task2 = await api("/v1/tasks/" + encodeURIComponent(taskId));
      const version = Array.isArray(task2.results) ? task2.results.find((row) => row.result_id === focusedResult) : void 0;
      if (task2.task_id !== taskId || task2.project_id !== project2.project_id || task2.kind !== "design" || !version) {
        right.append(section("未找到固定成果", el("p", {}, "该成果不属于链接中的任务，未改用最新版本。"), back));
        return;
      }
      right.append(el(
        "header",
        { class: "handoff-review-page-header" },
        el(
          "div",
          {},
          el("small", { class: "eyebrow" }, version.raw.returnedVideo ? "固定视频 / 审片" : "固定成果 / 评审"),
          el("h3", { tabindex: "-1", "data-route-focus": "true" }, task2.title),
          el("p", {}, "这个页面只显示指定成果。历史版本可读，但不能沿用其他版本的签收。")
        ),
        back
      ));
      if (task2.results.filter((row) => row.raw.returnedAsset).length >= 2) right.append(resultComparison(project2, task2));
      renderResultHistory(project2, task2, null, () => {
        if (window.location.hash === reviewLink(project2.project_id, taskId, focusedResult))
          window.dispatchEvent(new Event("hashchange"));
      }, focusedResult);
    } catch (error) {
      right.append(section("固定成果未读回", el("p", {}, "没有切换到其他版本。" + errMsg(error)), back));
    }
    return;
  }
  if (exactResult !== null) {
    left.hidden = true;
    panel.classList.add("handoff-exact");
    if (!project2) {
      right.append(section(
        "固定成果未找到",
        el("p", {}, "链接中的项目不存在或不可访问。未切换到其他项目。"),
        el("a", { href: "#/handoffs" }, "打开任务交接")
      ));
      return;
    }
    const taskId = params.get("task") ?? "";
    const back = el("a", { href: pageLink(project2.project_id, taskId) }, "返回此任务");
    if (!/^[0-9a-f]{32}$/.test(taskId)) {
      right.append(section("固定成果未找到", el("p", {}, "链接中的任务编号无效。"), back));
      return;
    }
    try {
      const task2 = await api("/v1/tasks/" + encodeURIComponent(taskId));
      const position = Array.isArray(task2.results) ? task2.results.findIndex((result) => result.result_id === exactResult) : -1;
      if (task2.task_id !== taskId || task2.project_id !== project2.project_id || task2.kind !== "design" || position === -1) {
        right.append(section("固定成果未找到", el("p", {}, "这个结果不属于链接中的任务，未改用最新版本。"), back));
        return;
      }
      const heading = el("h3", { tabindex: "-1", "data-route-focus": "true" }, "固定成果 · " + task2.title);
      right.append(el(
        "section",
        { class: "handoff-card" },
        heading,
        el("p", {}, `本页只读，显示返回版本 v${position + 1}。不会替换为最新版。`),
        back
      ));
      renderResultHistory(project2, task2, exactResult, () => {
      });
    } catch (error) {
      right.append(section("固定成果未读回", el("p", {}, "没有切换到其他版本。" + errMsg(error)), back));
    }
    return;
  }
  const name = el("input", { maxlength: 120, placeholder: "项目名称" });
  const createProject = action("创建项目", async () => {
    const created = await api("/v1/projects", { source: "design", name: needed(name.value, "请填写项目名称。") });
    if (fresh && created.source === "design" && /^[0-9a-f]{32}$/.test(created.project_id))
      bindFreshRequirement(created.project_id);
    refresh2(created.project_id, "", creating);
  });
  const projectBox = el(
    "select",
    { "aria-label": "选择设计项目", onchange: () => {
      if (!projects2.some((p) => p.project_id === projectBox.value)) return;
      if (fresh && creating) bindFreshRequirement(projectBox.value);
      refresh2(projectBox.value, "", creating);
    } },
    ...projects2.map((p) => option(p.project_id, p.display_name))
  );
  const createProjectFold = fold("新建设计项目", field("项目名称", name), createProject);
  left.append(section("设计项目", ...projects2.length ? [projectBox] : [], createProjectFold));
  if (!project2) {
    if (composeV3) pageHeading.setAttribute("data-route-focus", "true");
    if (projects2.length) projectBox.selectedIndex = -1;
    handoffStartLayout(
      panel,
      left,
      right,
      designProject !== null ? "未找到本项目的统一交接记录。" : projects2.length ? "请选择现有项目。" : "创建一个设计项目，开始第一次任务交接。",
      fresh && freshRequirement ? freshRequirement.text : void 0
    );
    if (creating || !projects2.length || fresh) createProjectFold.open = true;
    return;
  }
  projectBox.value = project2.project_id;
  const phaseView = el("div");
  const phaseEndpoint = `/v1/projects/${encodeURIComponent(project2.project_id)}/design-state`;
  const showPhase = ({ state, allowed_transitions, modes }) => {
    const stage = el(
      "select",
      {},
      option("", "仅保存模式或对象引用"),
      ...allowed_transitions.map((value) => option(value, stageLabels[value] ?? value))
    );
    const reason = textBox("记录阶段或对象的变更原因");
    const refs = textBox('对象引用 JSON，如 {"brief":"artifact://brief-v2"}');
    const currentMode = state?.user_mode ?? "director";
    const mode = el("select", {}, ...Object.keys(modes).map((value) => option(value, modeLabels[value] ?? value)));
    mode.value = currentMode;
    const approval2 = el("input", { placeholder: "本机阶段签字回执" });
    const instructions = el("code");
    const modeHint = el("p");
    const history = state && fold(
      "阶段历史与对象",
      el("ul", {}, ...state.history.map((row) => el(
        "li",
        {},
        `${stageLabels[row.from_stage] ?? row.from_stage} → ${stageLabels[row.to_stage] ?? row.to_stage} · ${row.reason}`
      ))),
      el("dl", {}, ...Object.entries(state.objects).flatMap(([key, ref]) => [el("dt", {}, key), el("dd", {}, ref)]))
    );
    if (history) history.open = modes[currentMode].disclosure === "high";
    const review = el(
      "div",
      {},
      el("p", {}, "用当前工作区的数据库与签字台账运行以下命令参数，签字后粘贴回执。"),
      instructions,
      field("阶段签字回执编号", approval2)
    );
    const syncReview = () => {
      const selected2 = modes[mode.value];
      review.hidden = ![...modes[currentMode].human_approval_points, ...selected2.human_approval_points].includes(stage.value);
      const signoff = selected2.human_approval_points.length ? "需要阶段签字：" + selected2.human_approval_points.map((value) => stageLabels[value] ?? value).join("、") : "该模式无额外阶段签字要求。";
      modeHint.textContent = signoff + (selected2.auto_quality_gate ? " 导入成果后自动核验。" : " 导入成果后手动核验。");
      instructions.textContent = `scripts/human_approval.py --store <数据库> --ledger <签字台账> --design-project-id ${project2.project_id} --target-stage ${stage.value}`;
      approval2.value = "";
    };
    mode.addEventListener("change", syncReview);
    stage.addEventListener("change", syncReview);
    syncReview();
    phaseView.replaceChildren(
      el("p", {}, state ? `当前阶段 · ${stageLabels[state.stage] ?? state.stage} · r${state.revision}` : "当前阶段 · 草稿（尚未保存）"),
      field("工作模式", mode),
      modeHint,
      field("下一阶段", stage),
      field("变更原因", reason),
      field("对象引用（可选）", refs),
      review,
      action("保存项目阶段", async () => {
        let objects;
        if (refs.value.trim()) {
          try {
            objects = JSON.parse(refs.value);
          } catch {
            throw new Error("对象引用必须是有效的 JSON。");
          }
        }
        if (!review.hidden && (mode.value !== currentMode || objects !== void 0))
          throw new Error("请先单独保存模式或对象引用，再为当前修订签字。");
        const update = await api(phaseEndpoint, {
          expected_revision: state?.revision ?? 0,
          reason: needed(reason.value, "请填写变更原因。"),
          ...stage.value ? { stage: stage.value } : {},
          ...mode.value !== currentMode ? { user_mode: mode.value } : {},
          ...!review.hidden ? { approval_ref: needed(approval2.value, "请填写阶段签字回执。") } : {},
          ...objects !== void 0 ? { object_refs: objects } : {}
        });
        showPhase(update);
        notice.textContent = "项目阶段已保存。";
      }),
      ...history ? [history] : []
    );
  };
  left.append(fold(
    "设计项目阶段",
    action("读取项目阶段", async () => showPhase(await api(phaseEndpoint))),
    phaseView
  ));
  const [listing, planList, types] = await Promise.all([
    api("/v1/tasks?project_id=" + encodeURIComponent(project2.project_id)),
    api(`/projects/${project2.root_path}/assistance-plans?limit=100`),
    api("/assistance-plan-output-types")
  ]);
  const missing = Object.entries({ tasks: listing.tasks, plans: planList.plans, output_types: types.output_types }).filter(([, rows]) => !Array.isArray(rows)).map(([key]) => key);
  if (missing.length) {
    right.append(...shapeNoticeRows({ [SHAPE_MISSING]: missing }));
    return;
  }
  const tasks2 = listing.tasks.filter((row) => row.kind === "design");
  const unfinished = tasks2.filter((row) => !taskIsClosed(row));
  const completed = tasks2.filter((row) => taskIsClosed(row));
  const selected = tasks2.find((row) => row.task_id === params.get("task")) ?? (creating || params.has("task") ? void 0 : unfinished.at(-1) ?? completed.at(-1));
  const list = el("nav", { "aria-label": "项目任务", class: "handoff-tasks" }, ...[...unfinished].reverse().concat([...completed].reverse()).map((task2) => {
    const title2 = el("span", { class: "handoff-task-title", id: "handoff-task-title-" + task2.task_id }, task2.title);
    const link = el(
      "a",
      {
        class: "handoff-task-link",
        href: pageLink(project2.project_id, task2.task_id),
        "aria-current": selected === task2 ? "page" : null
      },
      title2,
      el("small", { class: "handoff-task-state" }, taskIsClosed(task2) ? terminalLabels[task2.lifecycle] : "进行中")
    );
    const row = el("div", { class: "handoff-task-row" }, link);
    if (Array.from(task2.title).length > 16) {
      const expand = el("button", {
        class: "ghost-btn handoff-task-expand",
        type: "button",
        "aria-expanded": "false",
        "aria-controls": title2.id,
        "aria-describedby": title2.id,
        onclick: () => {
          const expanded = expand.getAttribute("aria-expanded") === "true";
          expand.setAttribute("aria-expanded", String(!expanded));
          expand.textContent = expanded ? "展开全名" : "收起全名";
        }
      }, "展开全名");
      row.append(expand);
    }
    return row;
  }));
  left.append(section("项目待办与历史", tasks2.length ? list : el("p", {}, "这个项目还没有交接任务。")));
  const plans = el(
    "select",
    { "aria-label": "交接方案" },
    ...planList.plans.map((p) => option(p.plan_id, p.objective))
  );
  const requestedPlan = params.get("plan");
  const requestedRevision = params.get("revision");
  let pin;
  if (requestedPlan !== null) {
    try {
      const detail = await api(
        `/projects/${project2.root_path}/assistance-plans/${encodeURIComponent(requestedPlan)}`
      );
      if (!detail.current) throw new Error("方案正文未读回。");
      if (!Array.from(plans.options).some((item) => item.value === requestedPlan))
        plans.append(option(requestedPlan, detail.current.objective));
      if (requestedRevision !== null) {
        const revision = Number(requestedRevision);
        if (!/^[1-9][0-9]*$/.test(requestedRevision) || !Number.isSafeInteger(revision))
          throw new Error("方案修订编号无效。");
        await api(`/v1/design/plans/${encodeURIComponent(requestedPlan)}/revisions/${revision}`);
        pin = { plan: requestedPlan, revision };
      }
      plans.value = requestedPlan;
    } catch (error) {
      plans.selectedIndex = -1;
      notice.textContent = "无法选择链接中的方案。请重新选择。" + errMsg(error);
    }
  }
  let nextOffset = planList.next_offset;
  const morePlans = action("加载更多方案", async () => {
    if (nextOffset === null) return;
    const page2 = await api(
      `/projects/${project2.root_path}/assistance-plans?limit=100&offset=${nextOffset}`
    );
    const listed = new Set(Array.from(plans.options, (item) => item.value));
    for (const row of page2.plans) if (!listed.has(row.plan_id)) plans.append(option(row.plan_id, row.objective));
    nextOffset = page2.next_offset;
    morePlans.hidden = nextOffset === null;
  });
  morePlans.hidden = nextOffset === null;
  const objective = textBox("希望完成什么");
  const freshText = fresh ? freshRequirementText(project2.project_id) : "";
  if (freshText) objective.value = freshText;
  const output = el("select", {}, ...types.output_types.map((t) => option(t.value, t.label)));
  const promptText = textBox("可以修改带入的提示词；不会改动库中条目。", 8e3);
  const promptFilter = el("input", { maxlength: 160, placeholder: "本机标题或正文关键词" });
  const promptList = el("select", { "aria-label": "选择提示词" }, option("", "先检索本机提示词"));
  const selectedPrompt = el("div", { "aria-live": "polite" });
  let promptReference;
  const promptSearch = action("检索本机提示词", async () => {
    const params2 = new URLSearchParams({ type: "PROMPT", limit: "50" });
    if (promptFilter.value.trim()) params2.set("q", promptFilter.value.trim());
    promptList.replaceChildren(option("", "正在查询…"));
    const result = await api(`/knowledge-entries/search?${params2.toString()}`);
    if (result.filters?.type !== "PROMPT" || !Array.isArray(result.entries) || result.entries.some((row) => row.entry_type !== "PROMPT"))
      throw new Error("服务未返回可信的提示词筛选。");
    promptList.replaceChildren(
      option("", result.entries.length ? "请选择一条提示词" : "未找到提示词"),
      ...result.entries.map((row) => option(row.knowledge_entry_id, row.title))
    );
    if (result.next_offset !== null) notice.textContent = "显示前 50 条，请缩小关键词范围。";
  });
  const approval = el("input", { type: "checkbox" });
  let preview2;
  const reviewPrompt = action("查看版本与许可", async () => {
    const id2 = needed(promptList.value, "请先选择一条提示词。");
    preview2 = void 0;
    approval.checked = false;
    selectedPrompt.replaceChildren();
    const data = await api(`/knowledge-entries/${encodeURIComponent(id2)}`);
    const entry = data.current;
    if (data.status !== "ACTIVE" || data.source_state?.value === "INVALID" || !entry || entry.entry_type !== "PROMPT" || entry.knowledge_entry_id !== id2)
      throw new Error("该条目已失效、被替代或无法读回，未带入正文。");
    const source = entry.source;
    selectedPrompt.append(
      el("p", {}, `${entry.title} · r${entry.revision}`),
      el("p", {}, `许可：${source.license} · 已记录用途：${source.allowedUsage} · 引用范围：${source.citationScope}`)
    );
    if (source.licenseStatus !== "reviewed" || [source.license, source.allowedUsage, source.citationScope].some((value) => !value || value === "UNKNOWN")) {
      selectedPrompt.append(el("p", {}, "许可未核或用途／引用范围不明，不能把正文加入交接内容。"));
      return;
    }
    preview2 = entry;
    selectedPrompt.append(field("我确认这次任务属于上面记录的用途与引用范围", approval));
  });
  const importPrompt = action("带入当前方案", async () => {
    if (!preview2 || preview2.knowledge_entry_id !== promptList.value || !approval.checked)
      throw new Error("请先核对这条提示词的版本、用途和许可，再明确确认。");
    if (promptText.value.trim()) throw new Error("已有正在编辑的正文。请先另存或清空，再带入，不会覆盖。");
    if (preview2.body.length > promptText.maxLength) throw new Error("正文超过方案可保存长度，不自动截断。");
    promptReference = preview2;
    promptText.value = preview2.body;
    notice.textContent = `已带入 r${preview2.revision} 的副本；请检查或编辑，再保存到本项目。`;
  });
  const clearPrompt = action("只移除提示词绑定", async () => {
    if (promptText.value.trim())
      throw new Error("仍有带入的正文；先另存或清空正文才可解除来源，避免无来源交接。");
    promptReference = void 0;
    preview2 = void 0;
    approval.checked = false;
    selectedPrompt.replaceChildren();
  });
  const promptReuse = fold(
    "从提示词库选用",
    field("检索提示词", promptFilter),
    promptSearch,
    field("选择提示词", promptList),
    reviewPrompt,
    selectedPrompt,
    importPrompt,
    clearPrompt,
    field("本轮提示词正文（可编辑）", promptText)
  );
  promptList.onchange = () => {
    preview2 = void 0;
    approval.checked = false;
    selectedPrompt.replaceChildren();
  };
  const planForm = fold(
    "新建方案",
    field("方案目标", objective),
    field("输出类型", output),
    promptReuse,
    action("保存方案", async () => {
      if (promptReference && !promptText.value.trim()) throw new Error("已选的提示词正文为空，请补上或移除绑定。");
      if (!promptReference && promptText.value.trim()) throw new Error("请先选择并确认提示词来源。");
      const saved = await api(
        `/projects/${project2.root_path}/assistance-plans`,
        {
          objective: needed(objective.value, "请填写方案目标。"),
          output_type: output.value,
          created_by: "user",
          neutral_creative: promptReference ? promptText.value.trim() : null,
          brand_constraints: [],
          role_constraints: [],
          lens: null,
          sound: null,
          references: promptReference ? [{
            kind: "KNOWLEDGE",
            id: promptReference.knowledge_entry_id,
            expected_revision: promptReference.revision,
            expected_sha256: promptReference.content_sha256
          }] : [],
          external_steps: [],
          known_gaps: [],
          limits: []
        }
      );
      plans.append(option(saved.plan.plan_id, objective.value.trim()));
      plans.value = saved.plan.plan_id;
      if (promptReference) pin = { plan: saved.plan.plan_id, revision: saved.revision };
      const promptSaved = Boolean(promptReference);
      promptReference = void 0;
      promptText.value = "";
      preview2 = void 0;
      approval.checked = false;
      selectedPrompt.replaceChildren();
      objective.value = "";
      planForm.open = false;
      notice.textContent = promptSaved ? "方案正文与提示词来源已保存，此次创建任务会固定该方案修订。" : "方案已保存，可创建任务。";
    })
  );
  const title = el("input", {
    maxlength: 180,
    placeholder: "例如：修改启动页视觉",
    "data-route-focus": creating && !composeV3 ? "true" : null
  });
  const criteria = textBox("收到成果时，你会检查什么");
  const materials = textBox("写下供执行者参考的材料、要求或说明");
  if (freshText) materials.value = freshText;
  const scoringPolicy = textBox("粘贴质量门政策 JSON", 16e3);
  const designCommands = textBox("粘贴命令数组 JSON", 16e3);
  let pickedContract;
  const contractNotice = el("div", { role: "status" }, "默认不绑定行业交付合同。只有主动确认时才锁定版本。");
  const contractOptIn = fold(
    "包装交付合同（可选）",
    contractNotice,
    action("查看正式包装合同", async () => {
      const read = await api("/domains");
      const contract = read.packagingHandoffContract;
      if (!contract || contract.state !== "AVAILABLE" || !contract.ref || !Array.isArray(contract.deliverables)) {
        pickedContract = void 0;
        contractNotice.textContent = "正式合同未能读回，当前任务不会绑定。";
        return;
      }
      const ref = contract.ref;
      contractNotice.replaceChildren(
        el("span", {}, "包装设计 " + ref.pack_version + " · 合同 " + ref.contract_version),
        el("ul", {}, ...contract.deliverables.filter((role) => role.required).map((role) => el("li", {}, role.name + "（" + role.format + "）"))),
        el("p", {}, "可核对 PSD、独立刀线及印刷 PDF 字节；ZIP 未接入，刀线可编辑性与 PDF/X 未验证。"),
        action("确认锁定此合同", async () => {
          pickedContract = ref;
          contractNotice.textContent = "已选择包装合同 " + ref.contract_version + "。创建任务后固定此版本。";
        }),
        action("不绑定合同", async () => {
          pickedContract = void 0;
          contractNotice.textContent = "当前任务不绑定行业合同。";
        })
      );
    })
  );
  const taskCompose = el(
    "div",
    { class: "handoff-task-compose" },
    field("交接方案", plans),
    el("p", {}, pin ? `链接中的方案将固定使用 r${pin.revision}；改选其他方案时，生成任务包使用该方案的最新修订。` : "生成任务包时绑定该方案的最新修订。"),
    morePlans,
    field("任务名称", title),
    field("交接材料", materials),
    field("验收要求", criteria),
    contractOptIn,
    fold(
      "能力命令（可选）",
      el("p", {}, "命令按能力名称声明。省略项目编号时，使用本项目。"),
      field("能力命令 JSON", designCommands)
    ),
    fold("评分政策（可选）", field("评分政策 JSON", scoringPolicy)),
    action("创建任务", async () => {
      const id2 = needed(plans.value, "请先创建或选择方案。");
      let policy;
      if (scoringPolicy.value.trim()) {
        try {
          policy = JSON.parse(scoringPolicy.value);
        } catch {
          throw new Error("评分政策必须是有效的 JSON。");
        }
      }
      let commands;
      if (designCommands.value.trim()) {
        let input;
        try {
          input = JSON.parse(designCommands.value);
        } catch {
          throw new Error("能力命令必须是有效的 JSON。");
        }
        if (!Array.isArray(input) || !input.length)
          throw new Error("请提供至少一条能力命令。");
        commands = input.map((command) => {
          if (command === null || typeof command !== "object" || Array.isArray(command))
            throw new Error("每条能力命令必须是 JSON 对象。");
          return { project_id: project2.root_path, ...command };
        });
      }
      const created = await api("/v1/tasks", {
        project_id: project2.project_id,
        kind: "design",
        title: needed(title.value, "请填写任务名称。"),
        input_refs: [{ kind: "design_plan_ref", design_project_id: project2.root_path, plan_id: id2 }],
        acceptance: {
          professional_required: true,
          returned_asset_required: true,
          materials: materials.value.trim(),
          ...commands ? { design_commands: commands } : {},
          ...policy !== void 0 ? { quality_scoring_policy: policy } : {},
          ...pickedContract ? { handoff_contract_ref: pickedContract } : {},
          ...pin?.plan === id2 ? { revision_policy: "IMMUTABLE_PIN", plan_revision: pin.revision } : {},
          delivery: needed(criteria.value, "请填写验收要求。"),
          data_origin: project2.data_origin
        }
      });
      if (fresh) freshRequirement = null;
      refresh2(project2.project_id, created.task_id);
    })
  );
  const newTask = fold("新建交接任务", el("div", { class: "handoff-compose-grid" }, planForm, taskCompose));
  newTask.open = creating || requestedPlan !== null || !tasks2.length;
  planForm.open = !planList.plans.length || Boolean(freshText && requestedPlan === null);
  if (freshText && requestedPlan === null) plans.selectedIndex = -1;
  if (!selected && composeV3) {
    panel.classList.add("handoff-compose");
    pageHeading.setAttribute("data-route-focus", "true");
    const context = freshText ? "本次需求已带入方案目标与交接材料；尚未创建交接任务。请按需保存方案，再填写验收要求。" : fresh && freshRequirement?.project && freshRequirement.project !== project2.project_id ? "本次需求已绑定另一项目，未自动复制到当前项目。返回原项目可继续编辑。" : "先选择已有方案或新建方案，再填写必要交接要求。创建任务前不会对外派发。";
    right.append(el(
      "section",
      { class: "handoff-compose-context" },
      el("h3", {}, project2.display_name + " · 开工"),
      el("p", {}, context)
    ), newTask);
    return;
  }
  left.append(newTask);
  if (!selected) {
    right.append(el("p", {}, "创建或选择任务后，可以导出交接包并接回原件。"));
    return;
  }
  const task = await api("/v1/tasks/" + selected.task_id);
  const mediaRoute = composeV3 && typeof window.matchMedia === "function" && window.matchMedia("(min-width:900px)").matches && !creating && params.get("task") === task.task_id && task.project_id === project2.project_id && Array.isArray(task.results) && task.results.some((row) => Boolean(row.raw?.returnedVideo || row.raw?.returnedAsset));
  if (mediaRoute) {
    page.classList.add("handoff-media-route");
    mediaContext.hidden = false;
    mediaContext.textContent = "任务交接 / " + project2.display_name + " · " + originLabel(project2);
    pageHeading.textContent = task.title;
    pageHeading.setAttribute("data-route-focus", "true");
    setNavigatorOpen?.(false);
  }
  const { attempt, change, finished, nextStep } = handoffProgress(task);
  const reload = () => refresh2(project2.project_id, task.task_id);
  const origin = originLabel(project2);
  const taskIntro = mediaRoute ? el(
    "details",
    { class: "handoff-card handoff-media-context-detail" },
    el("summary", {}, el("strong", {}, "下一步　"), nextStep),
    el("p", {}, el("strong", {}, "交付要求　"), task.acceptance.delivery || "未填写交付要求"),
    el("small", {}, (finished ? terminalLabels[task.lifecycle] : "人工交接") + " · " + origin)
  ) : section(
    task.title,
    el("p", {}, task.acceptance.delivery || "未填写交付要求"),
    el("small", {}, (finished ? terminalLabels[task.lifecycle] : "人工交接") + " · " + origin),
    el("p", {}, el("strong", {}, "下一步　"), nextStep)
  );
  const taskOverview = mediaRoute ? el("div", { class: "handoff-task-overview" }, taskIntro) : null;
  right.append(taskOverview ?? taskIntro);
  if (task.acceptance.handoff_contract_snapshot) {
    const ref = task.acceptance.handoff_contract_snapshot.ref;
    const roleLabels = {
      "source-editable": "可编辑源稿",
      "die-cut-template": "独立刀线模板",
      "export-print": "PDF 印刷交付档",
      "handoff-package": "ZIP 交付包"
    };
    const states = {
      MISSING: "未附本版",
      NOT_IMPLEMENTED: "目前未接入；此项必需",
      BYTES_VERIFIED: "固定字节已核对",
      BYTES_VERIFIED_PDF_X_NOT_RUN: "固定字节已核对；PDF/X 未验证",
      BYTES_VERIFIED_EDITABILITY_NOT_RUN: "刀线 PDF 字节已核对；可编辑性未验证",
      UNREADABLE: "已登记，但本版不可读",
      FORMAT_NOT_IN_CONTRACT: "已附原件不符合该合同所列格式"
    };
    const proof = el("div", { role: "status" }, "正在读回固定合同及缺件…");
    right.append(section("固定的包装交付合同", el("small", {}, ref.contract_id + " · " + ref.contract_version), proof));
    try {
      const support = await api(
        "/v1/tasks/" + task.task_id + "/completion"
      );
      const contract = support.handoff_contract;
      if (contract?.state !== "INCOMPLETE" || !Array.isArray(contract.roles)) {
        proof.textContent = "固定合同未能核实。不得视为完整交付。";
      } else {
        proof.replaceChildren(
          el("ul", {}, ...contract.roles.map((role) => el(
            "li",
            {},
            (roleLabels[role.name] ?? role.name) + "：" + (states[role.state] ?? "未核实")
          ))),
          el("p", {}, "PDF/X 与专业验收未运行；整份合同未完成。")
        );
      }
    } catch {
      proof.textContent = "固定合同状态未能读回，不代表通过。";
    }
  }
  const snapshot = task.acceptance.design_project_state;
  if (snapshot) right.append(section(
    "任务固定阶段",
    el("p", {}, `${stageLabels[snapshot.stage] ?? snapshot.stage} · r${snapshot.revision}`),
    ...snapshot.user_mode ? [el("small", {}, modeLabels[snapshot.user_mode] ?? snapshot.user_mode)] : []
  ));
  if (task.acceptance.design_commands?.length) {
    right.append(fold("任务能力命令", el("ul", {}, ...task.acceptance.design_commands.map((command) => el("li", {}, command.command_id, " · ", el("code", {}, command.capability), " · ", command.document)))));
  }
  if (!finished && (!attempt || attempt.execution_state === "PREPARED" || change)) {
    const nextCard = section(change ? "再次交接" : "准备交接", action(change ? "生成下一轮任务包" : "生成任务包", async () => {
      const prepared = attempt?.execution_state === "PREPARED" ? attempt : await api(
        `/v1/tasks/${task.task_id}/attempts`,
        {
          idempotency_key: change?.verification_id ?? "initial-handoff",
          base_fingerprint: change?.verification_id ?? ""
        }
      );
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, {});
      reload();
    }));
    if (mediaRoute) nextCard.classList.add("handoff-media-next-action");
    (taskOverview ?? right).append(nextCard);
  }
  const pack = attempt?.pack_ref;
  if (!finished && attempt && pack && (attempt.execution_state === "WAITING_HANDOFF" || attempt.execution_state === "HANDOFF_DECLARED")) {
    const prefix = "/v1/attempts/" + attempt.attempt_id;
    const revision = pack.plan_revision;
    const version = "plan-r" + revision;
    const exportPack = action("下载任务包", async () => {
      await downloadDesignTaskPack(task, attempt, pack);
      notice.textContent = "任务包已导出。";
    });
    if (attempt.execution_state === "WAITING_HANDOFF") {
      right.append(section("等待人工交接", exportPack, action("我已交给执行者", async () => {
        await api(prefix + "/handoff-declarations", {
          claim: "userDeclaredHandoff",
          actor: attempt.data_origin === "test" ? "test-user" : "user",
          channel: "manual-file",
          target_version: version
        });
        reload();
      })));
    } else {
      const file = el("input", { type: "file", accept: "image/png,image/jpeg,video/mp4,.mp4" });
      const summary = textBox("这次交回了什么");
      const native = nativeReturnForm(prefix, attempt, pack, action);
      const pdf = printExportForm(prefix, attempt, pack, action);
      const dieline = task.acceptance.handoff_contract_snapshot ? printExportForm(prefix, attempt, pack, action, true) : null;
      right.append(native.panel, pdf.panel);
      if (dieline) right.append(dieline.panel);
      right.append(section(
        "等待外部结果",
        exportPack,
        field("返回原件（PNG / JPEG，或不超过 8 MiB 的 MP4）", file),
        field("交付说明", summary),
        action("导入这一版", async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error("请选择返回的原件。");
          const description = needed(summary.value, "请填写交付说明。");
          const attachment = native.selected();
          const print = pdf.selected();
          const cutting = dieline?.selected();
          if (selectedFile.type === "video/mp4" || /[.]mp4$/i.test(selectedFile.name)) {
            if (attachment || print || cutting) throw new Error("本轮视频不能同时绑定原件或印刷交付档。");
            if (!selectedFile.size || selectedFile.size > 8 * 1024 * 1024)
              throw new Error("请选择不超过 8 MiB 的本机 MP4 代理。母版保留在外部软件。");
            const content = new Uint8Array(await selectedFile.arrayBuffer());
            let binary = "";
            for (let i = 0; i < content.length; i += 8192) binary += String.fromCharCode(...content.subarray(i, i + 8192));
            await api(prefix + "/video-result", {
              data_origin: attempt.data_origin,
              video: { media_type: "video/mp4", content_base64: btoa(binary) },
              result: {
                schemaVersion: "ai-work-lab/design-result/v1",
                resultId: "video-" + attempt.attempt_id,
                taskId: task.task_id,
                attemptId: attempt.attempt_id,
                designProjectId: pack.design_project_id,
                planId: pack.plan_id,
                planRevision: revision,
                targetVersion: version,
                filename: selectedFile.name,
                summary: description,
                evidenceRefs: []
              }
            });
            reload();
            return;
          }
          const asset = await importImage(project2, selectedFile);
          await api(prefix + "/results", {
            data_origin: attempt.data_origin,
            ...attachment ? { editable_original_ref: attachment } : {},
            ...print ? { print_export_ref: print } : {},
            ...cutting ? { dieline_ref: cutting } : {},
            result: {
              schemaVersion: "ai-work-lab/design-result/v1",
              resultId: "image-" + attempt.attempt_id,
              taskId: task.task_id,
              attemptId: attempt.attempt_id,
              designProjectId: pack.design_project_id,
              planId: pack.plan_id,
              planRevision: revision,
              targetVersion: version,
              filename: selectedFile.name,
              summary: description,
              returnedAsset: { id: asset.id, version_id: asset.version_id, sha256: asset.sha256 },
              evidenceRefs: [asset.sha256]
            }
          });
          reload();
        })
      ));
    }
  }
  if (task.results.filter((row) => row.raw.returnedAsset).length >= 2) right.append(resultComparison(project2, task));
  if (new Set(task.results.filter((row) => row.raw.returnedVideo).map((row) => row.result_id)).size >= 2)
    right.append(fixedVideoComparison(task, action));
  renderResultHistory(project2, task, null, reload);
  if (reviewReturn?.taskHash === window.location.hash) {
    const saved = reviewReturn;
    reviewReturn = null;
    requestAnimationFrame(() => {
      if (!panel.isConnected || saved.taskHash !== window.location.hash) return;
      Array.from(panel.querySelectorAll("button[data-review-open]")).find((button2) => button2.dataset.reviewOpen === saved.result)?.focus({ preventScroll: true });
      window.scrollTo(saved.scroll);
    });
  }
  function renderResultHistory(fixedProject, task2, fixedResult, reload2, focusedId = null) {
    const { attempt: reviewAttempt, current: current2, change: change2, technical: technical2, finished: finished2 } = handoffProgress(task2);
    const reviewPack = reviewAttempt?.pack_ref;
    for (const [index, result] of task2.results.entries()) {
      if (fixedResult !== null && result.result_id !== fixedResult || focusedId !== null && result.result_id !== focusedId) continue;
      const asset = result.raw.returnedAsset;
      const packagingFiles = !!(task2.acceptance.handoff_contract_snapshot || result.raw.returnedPrintExport || result.raw.returnedDieline);
      const version = "返回版本 v" + (index + 1);
      const video = result.raw.returnedVideo ? fixedVideoPlayer(result, action, false, version) : null;
      const heading = el("h3", {}, version);
      const content = el("div", {
        class: video ? "handoff-review-result handoff-video-review" : "handoff-review-result",
        dataset: { reviewResult: result.result_id, ...packagingFiles ? { packagingFiles: "true" } : {} }
      });
      const media = el("div", { class: "handoff-review-source" });
      const completion = resultCompletionReadback(task2, result);
      const history = el("div", { class: "handoff-review-inspector" }, completion.panel, el("p", {}, result.raw.summary));
      const box = el("section", { class: "handoff-card" }, heading);
      if (asset || video) content.append(media);
      content.append(history);
      const syncVideoLayout = video ? videoInspectorLayout(content, history, version) : null;
      if (fixedResult === null && focusedId === null) {
        const focus = el(
          "button",
          {
            type: "button",
            class: "ghost-btn",
            dataset: { reviewOpen: result.result_id },
            onclick: () => {
              syncVideoLayout?.();
              openReviewStage((video ? "审片" : "成果评审") + " · " + version, content, focus, notice);
            }
          },
          video ? "进入专注审片" : "进入专注评审"
        );
        box.append(el(
          "div",
          { class: "handoff-review-entry" },
          el("a", { href: resultLink(fixedProject.project_id, task2.task_id, result.result_id) }, "打开此固定版本"),
          ...asset || video ? [focus] : []
        ));
      }
      box.append(content);
      right.append(box);
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => void completion.refresh());
      else void completion.refresh();
      if (result.binding?.amends_result_id) {
        const oldIndex = task2.results.findIndex((row) => row.result_id === result.binding?.amends_result_id);
        history.append(el("p", {}, oldIndex >= 0 ? `同轮补件 · 基于返回版本 v${oldIndex + 1} · 旧版不变` : "同轮补件 · 未读回旧版"));
      }
      if (fixedResult === null && result === current2 && !finished2 && !change2 && reviewAttempt?.execution_state === "RESULT_RECEIVED" && reviewPack && !result.raw.returnedEditableOriginal && !result.raw.returnedVideo) {
        history.append(nativeReturnForm(
          "/v1/attempts/" + encodeURIComponent(reviewAttempt.attempt_id),
          reviewAttempt,
          reviewPack,
          action,
          { taskId: task2.task_id, base: result, reload: reload2 }
        ).panel);
      }
      const owner = task2.attempts.find((row) => row.attempt_id === result.attempt_id);
      const frozenPack = owner?.pack_ref;
      if (owner && frozenPack) {
        history.append(action("下载该轮交接包", async () => {
          await downloadDesignTaskPack(task2, owner, frozenPack);
          notice.textContent = "已导出该轮固定交接包。";
        }));
      } else {
        history.append(el("p", {}, "该轮交接包未读回。不会改用另一轮的记录。"));
      }
      const roleNotice = el("div", { role: "status" }, "尚未核对本版本的登记文件。");
      history.append(action("核对本轮文件", async () => {
        roleNotice.textContent = "正在核对本版本的文件…";
        try {
          const files = await api(
            `/v1/results/${result.result_id}?view=attachments`
          );
          if (files.result_id !== result.result_id) throw new Error("文件清单与当前轮次不符。");
          const stateText = (role, native = false) => {
            if (role?.state === "AVAILABLE") {
              if (!native) return "登记版本的栅格字节可读";
              if (role.host_validation === "NOT_RUN") return "登记原件字节可读，未用专业软件打开验证";
              return "登记原件字节可读，未确认专业软件验证状态";
            }
            if (role?.state === "UNREADABLE") return "登记过，但本版本文件当前不可读";
            if (role?.state === "NOT_REGISTERED") return "本版本未登记";
            return "未读回";
          };
          const exchange = files.roles.exchange?.state === "NOT_REGISTERED" ? "本版本未登记；交接说明中的文件名不是已登记文件" : files.roles.exchange?.state === "AVAILABLE" ? "登记版本的 PDF 字节可读；PDF/X 未验证" : stateText(files.roles.exchange);
          const cut = files.roles.dieline;
          const cutState = cut?.state === "AVAILABLE" ? "登记版本的 PDF 字节可读；可编辑性未验证" : cut ? stateText(cut) : "本版本未登记";
          roleNotice.replaceChildren(
            el(
              "ul",
              packagingFiles ? { class: "handoff-fixed-files" } : {},
              el("li", {}, "栅格预览：" + stateText(files.roles.preview)),
              el("li", {}, "可编辑原件：" + stateText(files.roles.editable_original, true)),
              el("li", {}, "印刷交付 PDF：" + exchange),
              ...packagingFiles ? [el("li", {}, "刀线 PDF：" + cutState)] : [],
              ...result.raw.returnedVideo ? [el("li", {}, "视频原件：" + (files.roles.returned_video?.state === "AVAILABLE" ? "固定字节可读" : "该版当前不可读"))] : []
            ),
            el("p", {}, "这里只核对本版本的登记文件，不判定交付要求是否齐全，不代表技术验收或专业签收。")
          );
        } catch (error) {
          roleNotice.textContent = "本版本文件状态未读回，请重试。";
          throw error;
        }
      }), roleNotice);
      const cutting = result.raw.returnedDieline;
      if (cutting) history.append(action("下载此版本刀线 PDF", async () => {
        const read = await api(
          "/v1/results/" + result.result_id + "?view=dieline"
        );
        if (read.role !== "dieline_template" || read.asset?.id !== cutting.id || read.asset.sha256 !== cutting.sha256 || read.asset.attempt_id !== result.attempt_id || read.asset.format !== "pdf" || read.content_state !== "REQUIRES_FIXED_RESULT_STREAM")
          throw new Error("刀线文件不是此版本带回的原件。");
        await downloadLargeOriginal(result.result_id, read.asset, true);
        notice.textContent = "固定刀线 PDF 已核对字节并发起下载；未验证可编辑性。";
      }));
      const print = result.raw.returnedPrintExport;
      if (print) history.append(action("下载此版本 PDF 印刷交付档", async () => {
        const read = await api(
          "/v1/results/" + result.result_id + "?view=exchange"
        );
        if (read.role !== "print_export" || read.asset?.id !== print.id || read.asset.sha256 !== print.sha256 || read.asset.attempt_id !== result.attempt_id || read.asset.format !== "pdf" || read.content_state !== "REQUIRES_FIXED_RESULT_STREAM")
          throw new Error("PDF 不是此版本的固定交付档。");
        await downloadLargeOriginal(result.result_id, read.asset);
        notice.textContent = "固定 PDF 已核对摘要并发起下载；未做 PDF/X 或专业印刷验收。";
      }));
      const linked = result.raw.returnedEditableOriginal;
      if (linked) history.append(action(packagingFiles ? "下载此版本可编辑原稿" : "取回该成果的固定原件", async () => {
        const read = await api(
          `/v1/results/${result.result_id}?view=editable-original`
        );
        if (read.role !== "editable_original" || read.asset.id !== linked.id || read.asset.sha256 !== linked.sha256 || read.asset.attempt_id !== result.attempt_id) throw new Error("读回的工程不是该轮绑定原件。");
        if (!isNativeFormat(read.asset.format)) throw new Error("固定原件格式无法确认。");
        if (read.content_state === "REQUIRES_FIXED_RESULT_STREAM" && read.asset.transport === "FIXED_BINARY_STREAM") {
          await downloadLargeOriginal(result.result_id, read.asset);
          notice.textContent = "已核对固定原件完整字节并发起下载。未通过宿主打开验证，不代表可编辑或已验收。";
          return;
        }
        if (typeof read.content_base64 !== "string") throw new Error("固定原件内容未读回。");
        const content2 = Uint8Array.from(atob(read.content_base64), (b) => b.charCodeAt(0));
        const val = new Uint8Array(await crypto.subtle.digest("SHA-256", content2));
        const sha = "sha256:" + Array.from(val, (b) => b.toString(16).padStart(2, "0")).join("");
        if (sha !== linked.sha256) throw new Error("固定工程的字节核验不符。");
        const url = URL.createObjectURL(new Blob([content2], { type: "application/octet-stream" }));
        const a = el("a", { href: url, download: "historical-" + linked.id + "." + read.asset.format });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
        notice.textContent = "已取回固定原件。未通过宿主打开验证，不代表可编辑或已验收。";
      }));
      if (asset) {
        const preview22 = el("div");
        media.append(action((packagingFiles ? "查看本版栅格预览 · " : "查看原件 · ") + (result.raw.filename || asset.id), async () => {
          preview22.replaceChildren();
          const src = await fixedResultImage(result);
          preview22.replaceChildren(
            el("img", { src, alt: result.raw.summary, class: "handoff-preview" }),
            el(
              "a",
              { href: src, download: result.raw.filename || (packagingFiles ? "栅格预览" : "原件") },
              packagingFiles ? "下载本版栅格预览" : "保存原件"
            )
          );
        }), preview22);
      }
      if (video) media.append(video.panel);
      for (const review of result.verifications) {
        const label2 = review.checks?.revision_requested ? "已退回修改" : (review.axis === "technical" ? review.checks?.automatic_technical ? "自动技术核验" : "技术核验" : "专业验收") + " · 历史记录 " + review.outcome;
        history.append(el(
          "p",
          { class: "handoff-review" },
          el("strong", {}, label2),
          review.checks?.quality_scoring ? ` · 评分 ${review.checks.quality_scoring.score} 分` : "",
          "　" + (review.detail || ""),
          ...review.checks?.video_range ? [el("small", {}, " · " + videoTime(review.checks.video_range.start_ms) + " – " + videoTime(review.checks.video_range.end_ms))] : []
        ));
      }
      if (fixedResult !== null || result !== current2 || finished2 || change2) continue;
      const path = "/v1/results/" + result.result_id + "/verifications";
      const reloadReview = () => {
        if (content.closest("dialog[open]")) window.location.hash = reviewLink(fixedProject.project_id, task2.task_id, result.result_id);
        else reload2();
      };
      history.append(action("运行技术核验", async () => {
        await api(path, { axis: "technical" });
        reloadReview();
      }));
      const reason = textBox("需要改哪里，下一版怎样才算合格");
      history.append(fold(
        "退回此版本",
        field("修改意见", reason),
        ...video ? [video.rangeFields] : [],
        action("保存退回意见", async () => {
          const range = video?.selectedRange();
          await api(path, {
            axis: "professional",
            professional_verdict: "REQUEST_CHANGES",
            statement: needed(reason.value, "请填写修改意见。"),
            ...range ? { video_range: range } : {}
          });
          reloadReview();
        })
      ));
      if (task2.acceptance.professional_required && technical2?.outcome === "PASS") {
        const approval2 = el("input", { placeholder: "本机签字回执编号" });
        const policy = task2.acceptance.quality_scoring_policy;
        const scoreFields = [];
        if (policy) {
          const scores = policy.dimensions.map((dimension) => ({
            dimension,
            input: el("input", { type: "number", min: 0, max: 100, step: "any" })
          }));
          const note = textBox("写下实际评阅结论");
          const blockers = textBox("每行一条，若没有可留空");
          const statement = el("textarea", { readonly: true, rows: 3 });
          scoreFields.push(
            el("p", {}, `政策 ${policy.gate_id} · 总分至少 ${policy.minimum_total}`),
            ...scores.map(({ dimension, input }) => field(
              `${dimension.title}（权重 ${dimension.weight}，最低 ${policy.minimum_dimensions[dimension.id] ?? 0}）`,
              input
            )),
            field("评阅结论", note),
            field("硬阻断", blockers),
            field("签字说明", statement),
            action("生成并选中签字说明", async () => {
              statement.value = "";
              if (scores.some(({ input }) => !input.value || !input.validity.valid))
                throw new Error("请为每项填写 0 到 100 的分数。");
              statement.value = JSON.stringify({
                note: needed(note.value, "请填写评阅结论。"),
                scores: Object.fromEntries(scores.map(({ dimension, input }) => [dimension.id, input.valueAsNumber])),
                blockers: blockers.value.split("\n").map((value) => value.trim()).filter(Boolean)
              });
              notice.textContent = "请复制签字说明，粘贴到本机签字命令的说明提示中。";
              requestAnimationFrame(() => {
                statement.focus();
                statement.select();
              });
            })
          );
        }
        history.append(fold(
          "登记专业验收",
          el("p", {}, "请在本机运行 scripts/human_approval.py，为此版本签字。"),
          el("code", {}, result.result_id),
          ...scoreFields,
          field("签字回执编号", approval2),
          action("登记通过", async () => {
            await api(path, { axis: "professional", professional_verdict: "PASS", approval_ref: needed(approval2.value, "请填写回执编号。") });
            reloadReview();
          })
        ));
      }
    }
  }
}
const canvasPlacementLimit = 60;
const canvasCoordinate = (n) => Math.min(1e4, Math.max(-1e4, Math.round(n)));
const canvasDigest = (v) => typeof v === "string" && /^(?:sha256:)?[0-9a-f]{64}$/.test(v);
const ident = (v) => typeof v === "string" && /^[0-9a-f]{32}$/.test(v);
const rec = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const integer = (v, min, max) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const pos = (v) => integer(v.x, -1e4, 1e4) && integer(v.y, -1e4, 1e4);
const route$1 = (project2) => "/v1/projects/" + project2 + "/result-canvas";
const layoutKey = (layout) => JSON.stringify([
  layout.camera ? [layout.camera.x, layout.camera.y, layout.camera.zoom_bp] : null,
  layout.placements.map((t) => [t.result_id, t.content_sha256, t.x, t.y])
]);
function receipt(v, project2) {
  if (!rec(v) || v.schema_version !== "aiwork/result-canvas-layout/v1" || v.project_id !== project2 || !integer(v.revision, 0, Number.MAX_SAFE_INTEGER) || !rec(v.layout) || !Array.isArray(v.layout.placements) || !Array.isArray(v.unavailable_placements) || v.layout.placements.length > canvasPlacementLimit) throw new Error("画布回执不完整或项目不匹配。");
  const viewpoint = v.layout.camera;
  if (viewpoint !== null && (!rec(viewpoint) || !pos(viewpoint) || !integer(viewpoint.zoom_bp, 200, 2e4)))
    throw new Error("画布视角不可读。");
  const ids = /* @__PURE__ */ new Set();
  for (const p of v.layout.placements) {
    if (!rec(p) || !ident(p.result_id) || !canvasDigest(p.content_sha256) || !pos(p) || ids.has(p.result_id))
      throw new Error("画布固定成果位置不可读。");
    ids.add(p.result_id);
  }
  const unavailable = /* @__PURE__ */ new Set();
  for (const row of v.unavailable_placements) {
    if (!rec(row) || !ident(row.result_id) || !ids.has(row.result_id) || unavailable.has(row.result_id) || !["CANVAS_RESULT_VERSION_MISMATCH", "CANVAS_RESULT_OUT_OF_PROJECT"].includes(String(row.reason)))
      throw new Error("画布固定成果状态不可读。");
    unavailable.add(row.result_id);
  }
  return v;
}
async function readCanvasPresentation(project2, signal) {
  return receipt(await api(route$1(project2), void 0, { signal }), project2);
}
async function writeCanvasPresentation(project2, expected_revision, layout) {
  return receipt(await api(route$1(project2), { expected_revision, layout }), project2);
}
var __assign = function() {
  __assign = Object.assign || function __assign2(t) {
    for (var s, i = 1, n = arguments.length; i < n; i++) {
      s = arguments[i];
      for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
    }
    return t;
  };
  return __assign.apply(this, arguments);
};
typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message2) {
  var e = new Error(message2);
  return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};
if (typeof window !== "undefined") {
  if (window.NodeList && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (typeof window.CustomEvent !== "function") {
    window.CustomEvent = function CustomEvent2(event, params) {
      params = params || { bubbles: false, cancelable: false, detail: null };
      var evt = document.createEvent("CustomEvent");
      evt.initCustomEvent(event, params.bubbles, params.cancelable, params.detail);
      return evt;
    };
  }
}
var isIE = typeof document !== "undefined" && !!document.documentMode;
var divStyle;
function createStyle() {
  if (divStyle) {
    return divStyle;
  }
  return divStyle = document.createElement("div").style;
}
var prefixes = ["webkit", "moz", "ms"];
var prefixCache = {};
function getPrefixedName(name) {
  if (prefixCache[name]) {
    return prefixCache[name];
  }
  var divStyle2 = createStyle();
  if (name in divStyle2) {
    return prefixCache[name] = name;
  }
  var capName = name[0].toUpperCase() + name.slice(1);
  var i = prefixes.length;
  while (i--) {
    var prefixedName = "".concat(prefixes[i]).concat(capName);
    if (prefixedName in divStyle2) {
      return prefixCache[name] = prefixedName;
    }
  }
}
function getCSSNum(name, style) {
  return parseFloat(style[getPrefixedName(name)]) || 0;
}
function getBoxStyle(elem, name, style) {
  if (style === void 0) {
    style = window.getComputedStyle(elem);
  }
  var suffix = name === "border" ? "Width" : "";
  return {
    left: getCSSNum("".concat(name, "Left").concat(suffix), style),
    right: getCSSNum("".concat(name, "Right").concat(suffix), style),
    top: getCSSNum("".concat(name, "Top").concat(suffix), style),
    bottom: getCSSNum("".concat(name, "Bottom").concat(suffix), style)
  };
}
function setStyle(elem, name, value) {
  elem.style[getPrefixedName(name)] = value;
}
function setTransition(elem, options) {
  var transform = getPrefixedName("transform");
  setStyle(elem, "transition", "".concat(transform, " ").concat(options.duration, "ms ").concat(options.easing));
}
function setTransform(elem, _a, _options) {
  var x = _a.x, y = _a.y, scale = _a.scale, isSVG = _a.isSVG;
  setStyle(elem, "transform", "scale(".concat(scale, ") translate(").concat(x, "px, ").concat(y, "px)"));
  if (isSVG && isIE) {
    var matrixValue = window.getComputedStyle(elem).getPropertyValue("transform");
    elem.setAttribute("transform", matrixValue);
  }
}
function getDimensions(elem) {
  var parent = elem.parentNode;
  var style = window.getComputedStyle(elem);
  var parentStyle = window.getComputedStyle(parent);
  var rectElem = elem.getBoundingClientRect();
  var rectParent = parent.getBoundingClientRect();
  return {
    elem: {
      style,
      width: rectElem.width,
      height: rectElem.height,
      top: rectElem.top,
      bottom: rectElem.bottom,
      left: rectElem.left,
      right: rectElem.right,
      margin: getBoxStyle(elem, "margin", style),
      border: getBoxStyle(elem, "border", style)
    },
    parent: {
      style: parentStyle,
      width: rectParent.width,
      height: rectParent.height,
      top: rectParent.top,
      bottom: rectParent.bottom,
      left: rectParent.left,
      right: rectParent.right,
      padding: getBoxStyle(parent, "padding", parentStyle),
      border: getBoxStyle(parent, "border", parentStyle)
    }
  };
}
var events = {
  down: "mousedown",
  move: "mousemove",
  up: "mouseup mouseleave"
};
if (typeof window !== "undefined") {
  if (typeof window.PointerEvent === "function") {
    events = {
      down: "pointerdown",
      move: "pointermove",
      up: "pointerup pointerleave pointercancel"
    };
  } else if (typeof window.TouchEvent === "function") {
    events = {
      down: "touchstart",
      move: "touchmove",
      up: "touchend touchcancel"
    };
  }
}
function onPointer(event, elem, handler, eventOpts) {
  events[event].split(" ").forEach(function(name) {
    elem.addEventListener(name, handler, eventOpts);
  });
}
function destroyPointer(event, elem, handler) {
  events[event].split(" ").forEach(function(name) {
    elem.removeEventListener(name, handler);
  });
}
function findEventIndex(pointers, event) {
  var i = pointers.length;
  while (i--) {
    if (pointers[i].pointerId === event.pointerId) {
      return i;
    }
  }
  return -1;
}
function addPointer(pointers, event) {
  var i;
  if (event.touches) {
    i = 0;
    for (var _i = 0, _a = event.touches; _i < _a.length; _i++) {
      var touch = _a[_i];
      touch.pointerId = i++;
      addPointer(pointers, touch);
    }
    return;
  }
  i = findEventIndex(pointers, event);
  if (i > -1) {
    pointers.splice(i, 1);
  }
  pointers.push(event);
}
function removePointer(pointers, event) {
  if (event.touches) {
    while (pointers.length) {
      pointers.pop();
    }
    return;
  }
  var i = findEventIndex(pointers, event);
  if (i > -1) {
    pointers.splice(i, 1);
  }
}
function getMiddle(pointers) {
  pointers = pointers.slice(0);
  var event1 = pointers.pop();
  var event2;
  while (event2 = pointers.pop()) {
    event1 = {
      clientX: (event2.clientX - event1.clientX) / 2 + event1.clientX,
      clientY: (event2.clientY - event1.clientY) / 2 + event1.clientY
    };
  }
  return event1;
}
function getDistance(pointers) {
  if (pointers.length < 2) {
    return 0;
  }
  var event1 = pointers[0];
  var event2 = pointers[1];
  return Math.sqrt(Math.pow(Math.abs(event2.clientX - event1.clientX), 2) + Math.pow(Math.abs(event2.clientY - event1.clientY), 2));
}
function isAttached(node) {
  var currentNode = node;
  while (currentNode && currentNode.parentNode) {
    if (currentNode.parentNode === document)
      return true;
    currentNode = currentNode.parentNode instanceof ShadowRoot ? currentNode.parentNode.host : currentNode.parentNode;
  }
  return false;
}
function getClass(elem) {
  return (elem.getAttribute("class") || "").trim();
}
function hasClass(elem, className) {
  return elem.nodeType === 1 && " ".concat(getClass(elem), " ").indexOf(" ".concat(className, " ")) > -1;
}
function isExcluded(elem, options) {
  for (var cur = elem; cur != null; cur = cur.parentNode) {
    if (hasClass(cur, options.excludeClass) || options.exclude.indexOf(cur) > -1) {
      return true;
    }
  }
  return false;
}
var rsvg = /^http:[\w\.\/]+svg$/;
function isSVGElement(elem) {
  return rsvg.test(elem.namespaceURI) && elem.nodeName.toLowerCase() !== "svg";
}
function shallowClone(obj) {
  var clone = {};
  for (var key in obj) {
    if (obj.hasOwnProperty(key)) {
      clone[key] = obj[key];
    }
  }
  return clone;
}
var defaultOptions = {
  animate: false,
  canvas: false,
  cursor: "move",
  disablePan: false,
  disableZoom: false,
  disableXAxis: false,
  disableYAxis: false,
  duration: 200,
  easing: "ease-in-out",
  exclude: [],
  excludeClass: "panzoom-exclude",
  handleStartEvent: function(e) {
    e.preventDefault();
    e.stopPropagation();
  },
  maxScale: 4,
  minScale: 0.125,
  overflow: "hidden",
  panOnlyWhenZoomed: false,
  pinchAndPan: false,
  relative: false,
  setTransform,
  startX: 0,
  startY: 0,
  startScale: 1,
  step: 0.3,
  touchAction: "none"
};
function Panzoom(elem, options) {
  if (!elem) {
    throw new Error("Panzoom requires an element as an argument");
  }
  if (elem.nodeType !== 1) {
    throw new Error("Panzoom requires an element with a nodeType of 1");
  }
  if (!isAttached(elem)) {
    throw new Error("Panzoom should be called on elements that have been attached to the DOM");
  }
  options = __assign(__assign({}, defaultOptions), options);
  var isSVG = isSVGElement(elem);
  var parent = elem.parentNode;
  parent.style.overflow = options.overflow;
  parent.style.userSelect = "none";
  parent.style.touchAction = options.touchAction;
  (options.canvas ? parent : elem).style.cursor = options.cursor;
  elem.style.userSelect = "none";
  elem.style.touchAction = options.touchAction;
  setStyle(elem, "transformOrigin", typeof options.origin === "string" ? options.origin : isSVG ? "0 0" : "50% 50%");
  function resetStyle() {
    parent.style.overflow = "";
    parent.style.userSelect = "";
    parent.style.touchAction = "";
    parent.style.cursor = "";
    elem.style.cursor = "";
    elem.style.userSelect = "";
    elem.style.touchAction = "";
    setStyle(elem, "transformOrigin", "");
  }
  function setOptions(opts) {
    if (opts === void 0) {
      opts = {};
    }
    for (var key in opts) {
      if (opts.hasOwnProperty(key)) {
        options[key] = opts[key];
      }
    }
    if (opts.hasOwnProperty("cursor") || opts.hasOwnProperty("canvas")) {
      parent.style.cursor = elem.style.cursor = "";
      (options.canvas ? parent : elem).style.cursor = options.cursor;
    }
    if (opts.hasOwnProperty("overflow")) {
      parent.style.overflow = opts.overflow;
    }
    if (opts.hasOwnProperty("touchAction")) {
      parent.style.touchAction = opts.touchAction;
      elem.style.touchAction = opts.touchAction;
    }
  }
  var x = 0;
  var y = 0;
  var scale = 1;
  var isPanning = false;
  zoom(options.startScale, { animate: false, force: true });
  setTimeout(function() {
    pan(options.startX, options.startY, { animate: false, force: true });
  });
  function trigger(eventName, detail, opts) {
    if (opts.silent) {
      return;
    }
    var event = new CustomEvent(eventName, { detail });
    elem.dispatchEvent(event);
  }
  function setTransformWithEvent(eventName, opts, originalEvent) {
    var value = { x, y, scale, isSVG, originalEvent };
    requestAnimationFrame(function() {
      if (typeof opts.animate === "boolean") {
        if (opts.animate) {
          setTransition(elem, opts);
        } else {
          setStyle(elem, "transition", "none");
        }
      }
      opts.setTransform(elem, value, opts);
      trigger(eventName, value, opts);
      trigger("panzoomchange", value, opts);
    });
    return value;
  }
  function constrainXY(toX, toY, toScale, panOptions) {
    var opts = __assign(__assign({}, options), panOptions);
    var result = { x, y, opts };
    if (!opts.force && (opts.disablePan || opts.panOnlyWhenZoomed && scale === opts.startScale)) {
      return result;
    }
    toX = parseFloat(toX);
    toY = parseFloat(toY);
    if (!opts.disableXAxis) {
      result.x = (opts.relative ? x : 0) + toX;
    }
    if (!opts.disableYAxis) {
      result.y = (opts.relative ? y : 0) + toY;
    }
    if (opts.contain) {
      var dims = getDimensions(elem);
      var realWidth = dims.elem.width / scale;
      var realHeight = dims.elem.height / scale;
      var scaledWidth = realWidth * toScale;
      var scaledHeight = realHeight * toScale;
      var diffHorizontal = (scaledWidth - realWidth) / 2;
      var diffVertical = (scaledHeight - realHeight) / 2;
      if (opts.contain === "inside") {
        var minX = (-dims.elem.margin.left - dims.parent.padding.left + diffHorizontal) / toScale;
        var maxX = (dims.parent.width - scaledWidth - dims.parent.padding.left - dims.elem.margin.left - dims.parent.border.left - dims.parent.border.right + diffHorizontal) / toScale;
        result.x = Math.max(Math.min(result.x, maxX), minX);
        var minY = (-dims.elem.margin.top - dims.parent.padding.top + diffVertical) / toScale;
        var maxY = (dims.parent.height - scaledHeight - dims.parent.padding.top - dims.elem.margin.top - dims.parent.border.top - dims.parent.border.bottom + diffVertical) / toScale;
        result.y = Math.max(Math.min(result.y, maxY), minY);
      } else if (opts.contain === "outside") {
        var minX = (-(scaledWidth - dims.parent.width) - dims.parent.padding.left - dims.parent.border.left - dims.parent.border.right + diffHorizontal) / toScale;
        var maxX = (diffHorizontal - dims.parent.padding.left) / toScale;
        result.x = Math.max(Math.min(result.x, maxX), minX);
        var minY = (-(scaledHeight - dims.parent.height) - dims.parent.padding.top - dims.parent.border.top - dims.parent.border.bottom + diffVertical) / toScale;
        var maxY = (diffVertical - dims.parent.padding.top) / toScale;
        result.y = Math.max(Math.min(result.y, maxY), minY);
      }
    }
    if (opts.roundPixels) {
      result.x = Math.round(result.x);
      result.y = Math.round(result.y);
    }
    return result;
  }
  function constrainScale(toScale, zoomOptions) {
    var opts = __assign(__assign({}, options), zoomOptions);
    var result = { scale, opts };
    if (!opts.force && opts.disableZoom) {
      return result;
    }
    var minScale = options.minScale;
    var maxScale = options.maxScale;
    if (opts.contain) {
      var dims = getDimensions(elem);
      var elemWidth = dims.elem.width / scale;
      var elemHeight = dims.elem.height / scale;
      if (elemWidth > 1 && elemHeight > 1) {
        var parentWidth = dims.parent.width - dims.parent.border.left - dims.parent.border.right;
        var parentHeight = dims.parent.height - dims.parent.border.top - dims.parent.border.bottom;
        var elemScaledWidth = parentWidth / elemWidth;
        var elemScaledHeight = parentHeight / elemHeight;
        if (options.contain === "inside") {
          maxScale = Math.min(maxScale, elemScaledWidth, elemScaledHeight);
        } else if (options.contain === "outside") {
          minScale = Math.max(minScale, elemScaledWidth, elemScaledHeight);
        }
      }
    }
    result.scale = Math.min(Math.max(toScale, minScale), maxScale);
    return result;
  }
  function pan(toX, toY, panOptions, originalEvent) {
    var result = constrainXY(toX, toY, scale, panOptions);
    if (x !== result.x || y !== result.y) {
      x = result.x;
      y = result.y;
      return setTransformWithEvent("panzoompan", result.opts, originalEvent);
    }
    return { x, y, scale, isSVG, originalEvent };
  }
  function zoom(toScale, zoomOptions, originalEvent) {
    var result = constrainScale(toScale, zoomOptions);
    var opts = result.opts;
    if (!opts.force && opts.disableZoom) {
      return;
    }
    toScale = result.scale;
    var toX = x;
    var toY = y;
    if (opts.focal) {
      var focal = opts.focal;
      toX = (focal.x / toScale - focal.x / scale + x * toScale) / toScale;
      toY = (focal.y / toScale - focal.y / scale + y * toScale) / toScale;
    }
    var panResult = constrainXY(toX, toY, toScale, { relative: false, force: true });
    x = panResult.x;
    y = panResult.y;
    scale = toScale;
    return setTransformWithEvent("panzoomzoom", opts, originalEvent);
  }
  function zoomInOut(isIn, zoomOptions) {
    var opts = __assign(__assign(__assign({}, options), { animate: true }), zoomOptions);
    return zoom(scale * Math.exp((isIn ? 1 : -1) * opts.step), opts);
  }
  function zoomIn(zoomOptions) {
    return zoomInOut(true, zoomOptions);
  }
  function zoomOut(zoomOptions) {
    return zoomInOut(false, zoomOptions);
  }
  function zoomToPoint(toScale, point, zoomOptions, originalEvent) {
    var dims = getDimensions(elem);
    var effectiveArea = {
      width: dims.parent.width - dims.parent.padding.left - dims.parent.padding.right - dims.parent.border.left - dims.parent.border.right,
      height: dims.parent.height - dims.parent.padding.top - dims.parent.padding.bottom - dims.parent.border.top - dims.parent.border.bottom
    };
    var clientX = point.clientX - dims.parent.left - dims.parent.padding.left - dims.parent.border.left - dims.elem.margin.left;
    var clientY = point.clientY - dims.parent.top - dims.parent.padding.top - dims.parent.border.top - dims.elem.margin.top;
    if (!isSVG) {
      clientX -= dims.elem.width / scale / 2;
      clientY -= dims.elem.height / scale / 2;
    }
    var focal = {
      x: clientX / effectiveArea.width * (effectiveArea.width * toScale),
      y: clientY / effectiveArea.height * (effectiveArea.height * toScale)
    };
    return zoom(toScale, __assign(__assign({}, zoomOptions), { animate: false, focal }), originalEvent);
  }
  function zoomWithWheel(event, zoomOptions) {
    event.preventDefault();
    var opts = __assign(__assign(__assign({}, options), zoomOptions), { animate: false });
    var delta = event.deltaY === 0 && event.deltaX ? event.deltaX : event.deltaY;
    var wheel = delta < 0 ? 1 : -1;
    var toScale = constrainScale(scale * Math.exp(wheel * opts.step / 3), opts).scale;
    return zoomToPoint(toScale, event, opts, event);
  }
  function reset(resetOptions) {
    var opts = __assign(__assign(__assign({}, options), { animate: true, force: true }), resetOptions);
    scale = constrainScale(opts.startScale, opts).scale;
    var panResult = constrainXY(opts.startX, opts.startY, scale, opts);
    x = panResult.x;
    y = panResult.y;
    return setTransformWithEvent("panzoomreset", opts);
  }
  var origX;
  var origY;
  var startClientX;
  var startClientY;
  var startScale;
  var startDistance;
  var pointers = [];
  function handleDown(event) {
    if (isExcluded(event.target, options)) {
      return;
    }
    addPointer(pointers, event);
    isPanning = true;
    options.handleStartEvent(event);
    origX = x;
    origY = y;
    trigger("panzoomstart", { x, y, scale, isSVG, originalEvent: event }, options);
    var point = getMiddle(pointers);
    startClientX = point.clientX;
    startClientY = point.clientY;
    startScale = scale;
    startDistance = getDistance(pointers);
  }
  function handleMove(event) {
    if (!isPanning || origX === void 0 || origY === void 0 || startClientX === void 0 || startClientY === void 0) {
      return;
    }
    addPointer(pointers, event);
    var current = getMiddle(pointers);
    var hasMultiple = pointers.length > 1;
    var toScale = scale;
    if (hasMultiple) {
      if (startDistance === 0) {
        startDistance = getDistance(pointers);
      }
      var diff = getDistance(pointers) - startDistance;
      toScale = constrainScale(diff * options.step / 80 + startScale).scale;
      zoomToPoint(toScale, current, { animate: false }, event);
    }
    if (!hasMultiple || options.pinchAndPan) {
      pan(origX + (current.clientX - startClientX) / toScale, origY + (current.clientY - startClientY) / toScale, {
        animate: false
      }, event);
    }
  }
  function handleUp(event) {
    if (pointers.length === 1) {
      trigger("panzoomend", { x, y, scale, isSVG, originalEvent: event }, options);
    }
    removePointer(pointers, event);
    if (!isPanning) {
      return;
    }
    isPanning = false;
    origX = origY = startClientX = startClientY = void 0;
  }
  var bound = false;
  function bind() {
    if (bound) {
      return;
    }
    bound = true;
    onPointer("down", options.canvas ? parent : elem, handleDown);
    onPointer("move", document, handleMove, { passive: true });
    onPointer("up", document, handleUp, { passive: true });
  }
  function destroy() {
    bound = false;
    destroyPointer("down", options.canvas ? parent : elem, handleDown);
    destroyPointer("move", document, handleMove);
    destroyPointer("up", document, handleUp);
  }
  if (!options.noBind) {
    bind();
  }
  return {
    bind,
    destroy,
    eventNames: events,
    getPan: function() {
      return { x, y };
    },
    getScale: function() {
      return scale;
    },
    getOptions: function() {
      return shallowClone(options);
    },
    handleDown,
    handleMove,
    handleUp,
    pan,
    reset,
    resetStyle,
    setOptions,
    setStyle: function(name, value) {
      return setStyle(elem, name, value);
    },
    zoom,
    zoomIn,
    zoomOut,
    zoomToPoint,
    zoomWithWheel
  };
}
Panzoom.defaultOptions = defaultOptions;
const route = "#/result-canvas";
const id = (value) => typeof value === "string" && /^[0-9a-f]{32}$/.test(value) && value.length === 32;
const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value) => typeof value === "string" ? value.trim() : "";
const digest = (value) => typeof value === "string" && value.length === 71 && /^sha256:[0-9a-f]{64}$/.test(value);
function validVideoRef(value) {
  const bounded = (n, min, max) => typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max;
  return record(value) && value.role === "returned_video" && value.media_type === "video/mp4" && digest(value.sha256) && bounded(value.byte_size, 16, 8 * 1024 * 1024) && bounded(value.duration_ms, 1, 15 * 60 * 1e3) && bounded(value.width, 1, 3840) && bounded(value.height, 1, 2160) && value.codec === "h264" && value.inspection === "CONTAINER_PROBED";
}
class CanvasReadError extends Error {
  constructor(state, message2) {
    super(message2);
    this.state = state;
  }
}
function resultCanvasHash(project2) {
  return route + "?project=" + encodeURIComponent(project2);
}
const handoffHash = (project2, result) => "#/handoffs?" + new URLSearchParams({
  project: project2,
  ...result ? { task: result.task, result: result.id } : {}
});
const button = (label2, run, attrs = {}) => el("button", { type: "button", class: "ghost-btn", onclick: run, ...attrs }, label2);
function validProject(value) {
  return record(value) && id(value.project_id) && typeof value.display_name === "string" && (value.source === "design" || value.source === "work");
}
async function readProjects() {
  const value = await api("/v1/projects");
  if (!record(value) || !Array.isArray(value.unified) || !value.unified.every(validProject))
    throw new CanvasReadError("failed", "项目列表响应不完整。");
  if (new Set(value.unified.map((project2) => project2.project_id)).size !== value.unified.length)
    throw new CanvasReadError("refused", "项目编号不唯一，无法确认项目身份。");
  return value.unified;
}
async function resolveUnifiedDesignProject(legacyId) {
  if (!id(legacyId)) throw new CanvasReadError("refused", "旧项目编号无效。");
  const projects2 = await readProjects();
  const design = projects2.filter((p) => p.source === "design");
  if (design.some((p) => !id(p.root_path))) throw new CanvasReadError("failed", "设计项目映射不完整。");
  const matches = design.filter((p) => p.root_path === legacyId);
  if (matches.length !== 1) throw new CanvasReadError("refused", matches.length ? "此项目有重复映射，未打开目标。" : "未找到此项目的统一登记，未切换到其他项目。");
  return matches[0].project_id;
}
function imageRef(value) {
  if (!record(value) || typeof value.id !== "string" || !/^img-[0-9a-f]{64}$/.test(value.id) || value.id.length !== 68 || typeof value.version_id !== "string" || !value.version_id.startsWith("v-") || !id(value.version_id.slice(2)) || !digest(value.sha256)) return null;
  return { id: value.id, version_id: value.version_id, sha256: value.sha256 };
}
async function readResults(project2) {
  const listing = await api("/v1/tasks?" + new URLSearchParams({ project_id: project2 }));
  if (!record(listing) || !Array.isArray(listing.tasks)) throw new CanvasReadError("failed", "项目任务列表响应不完整。");
  const taskIds = /* @__PURE__ */ new Set();
  const designTasks = [];
  for (const value of listing.tasks) {
    if (!record(value) || !id(value.task_id) || !id(value.project_id) || typeof value.kind !== "string")
      throw new CanvasReadError("failed", "任务列表缺少有效的项目或任务编号。");
    if (value.project_id !== project2 || taskIds.has(value.task_id))
      throw new CanvasReadError("refused", "任务列表包含跨项目或重复的记录。");
    taskIds.add(value.task_id);
    if (value.kind === "design") designTasks.push(value.task_id);
  }
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  designTasks.reverse();
  for (let start = 0; start < designTasks.length; start += 4) {
    const batch = designTasks.slice(start, start + 4);
    const details = await Promise.all(batch.map((task) => api("/v1/tasks/" + task)));
    for (const [index, task] of details.entries()) {
      const taskId = batch[index];
      if (!record(task) || !id(task.task_id) || !id(task.project_id) || typeof task.title !== "string" || !Array.isArray(task.attempts) || !Array.isArray(task.results))
        throw new CanvasReadError("failed", "任务详情响应不完整。");
      if (task.task_id !== taskId || task.project_id !== project2 || task.kind !== "design")
        throw new CanvasReadError("refused", "任务详情与请求的项目或任务不符。");
      const attempts = /* @__PURE__ */ new Set();
      for (const attempt of task.attempts) {
        if (!record(attempt) || !id(attempt.attempt_id) || attempt.task_id !== taskId || attempts.has(attempt.attempt_id))
          throw new CanvasReadError("refused", "执行尝试与所属任务不符。");
        attempts.add(attempt.attempt_id);
      }
      for (let i = task.results.length - 1; i >= 0; i--) {
        const row = task.results[i];
        if (!record(row) || !id(row.result_id) || !id(row.attempt_id) || !record(row.raw))
          throw new CanvasReadError("failed", "任务成果记录响应不完整。");
        if (row.task_id !== taskId || !attempts.has(row.attempt_id) || seen.has(row.result_id))
          throw new CanvasReadError("refused", "成果的任务、执行尝试或固定编号不符。");
        seen.add(row.result_id);
        const image = imageRef(row.raw.returnedAsset);
        const videoRef = validVideoRef(row.raw.returnedVideo) ? row.raw.returnedVideo : null;
        const video = videoRef !== null;
        if (image && video) throw new CanvasReadError("refused", "同一固定成果含有冲突的图片与视频原件引用。");
        const title = task.title;
        results.push({
          id: row.result_id,
          task: taskId,
          title,
          version: i + 1,
          contentHash: canvasDigest(row.content_sha256) ? row.content_sha256 : null,
          label: text(row.raw.filename) || title,
          summary: text(row.raw.summary),
          image,
          video,
          videoRef,
          missing: "returnedAsset" in row.raw || "returnedVideo" in row.raw ? "登记的媒体引用不完整。" : row.raw.returnedEditableOriginal ? "此版只登记了工程原件，未登记图片或视频预览。" : "此版未登记图片或视频原件。"
        });
      }
    }
  }
  return results;
}
async function readImage(result, expected, alt, signal) {
  const value = await api("/v1/results/" + result + "?view=preview", void 0, { signal });
  if (!record(value) || !record(value.asset) || typeof value.content_base64 !== "string")
    throw new Error("原件响应不完整。");
  const { asset } = value;
  if (asset.id !== expected.id || asset.version_id !== expected.version_id || asset.sha256 !== expected.sha256)
    throw new Error("原件身份与固定版本不符。");
  const mime = asset.media_type;
  if (mime !== "image/png" && mime !== "image/jpeg") throw new Error("原件类型不是 PNG 或 JPEG。");
  const bytes = Uint8Array.from(atob(value.content_base64), (byte) => byte.charCodeAt(0));
  if (!bytes.length || bytes.length !== asset.byte_size) throw new Error("原件字节数不符。");
  const header = mime === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
  if (!header.every((byte, index) => bytes[index] === byte)) throw new Error("原件字节与登记类型不符。");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if ("sha256:" + Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("") !== expected.sha256)
    throw new Error("原件字节摘要不符。");
  const image = el("img", { src: `data:${mime};base64,${value.content_base64}`, alt, draggable: "false" });
  await image.decode();
  return image;
}
async function readVideoStill(result, expected, alt, signal) {
  const value = await api("/v1/results/" + result + "?view=returned-video", void 0, { signal });
  if (!record(value) || value.result_id !== result || !validVideoRef(value.video) || typeof value.content_base64 !== "string" || value.content_base64.length > 4 * Math.ceil(8 * 1024 * 1024 / 3)) throw new Error("固定视频响应不完整或身份不符。");
  const actual = value.video;
  if (actual.sha256 !== expected.sha256 || actual.byte_size !== expected.byte_size || actual.duration_ms !== expected.duration_ms || actual.width !== expected.width || actual.height !== expected.height) throw new Error("视频原件身份与固定版本不符。");
  const bytes = Uint8Array.from(atob(value.content_base64), (byte) => byte.charCodeAt(0));
  if (bytes.length !== expected.byte_size) throw new Error("视频原件字节数不符。");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if ("sha256:" + Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("") !== expected.sha256) throw new Error("视频原件字节摘要不符。");
  if (signal.aborted) throw new Error("此版预览读取已取消。");
  const player = el("video", { preload: "auto" });
  player.muted = true;
  const url = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
  try {
    await new Promise((resolve, reject) => {
      let timer;
      const dispose = () => {
        clearTimeout(timer);
        player.removeEventListener("loadeddata", loaded);
        player.removeEventListener("error", failed);
        signal.removeEventListener("abort", aborted);
      };
      const loaded = () => {
        dispose();
        resolve();
      };
      const failed = () => {
        dispose();
        reject(new Error("浏览器无法解码该版原件。"));
      };
      const aborted = () => {
        dispose();
        reject(new Error("此版预览读取已取消。"));
      };
      timer = setTimeout(failed, 1e4);
      player.addEventListener("loadeddata", loaded, { once: true });
      player.addEventListener("error", failed, { once: true });
      signal.addEventListener("abort", aborted, { once: true });
      if (signal.aborted) {
        aborted();
        return;
      }
      player.src = url;
      if (player.readyState >= 2) loaded();
    });
    if (signal.aborted || player.readyState < 2 || !Number.isFinite(player.duration) || player.duration <= 0 || player.videoWidth !== expected.width || player.videoHeight !== expected.height) throw new Error("未能核对该版的可解码画面。");
    const sample = Math.min(1.25, player.duration / 2);
    if (sample > 0) await new Promise((resolve, reject) => {
      let timer;
      const cleanup = () => {
        clearTimeout(timer);
        player.removeEventListener("seeked", ready);
        player.removeEventListener("error", failed);
        signal.removeEventListener("abort", failed);
      };
      const ready = () => {
        cleanup();
        if (!signal.aborted && player.readyState >= 2 && Math.abs(player.currentTime - sample) < 0.125) resolve();
        else reject(new Error("指定静帧未读回。"));
      };
      const failed = () => {
        cleanup();
        reject(new Error("指定静帧解码失败。"));
      };
      timer = setTimeout(failed, 1e4);
      player.addEventListener("seeked", ready, { once: true });
      player.addEventListener("error", failed, { once: true });
      signal.addEventListener("abort", failed, { once: true });
      if (signal.aborted) {
        failed();
        return;
      }
      try {
        player.currentTime = sample;
      } catch {
        failed();
      }
    });
    if (signal.aborted || player.seeking || player.readyState < 2) throw new Error("指定静帧未读回。");
    const scale = Math.min(1, 480 / Math.max(expected.width, expected.height));
    const canvas = el("canvas", { role: "img", "aria-label": alt + " · " + player.currentTime.toFixed(3) + " 秒定位", dataset: { snapshotSeconds: player.currentTime.toFixed(3) }, width: Math.max(1, Math.round(expected.width * scale)), height: Math.max(1, Math.round(expected.height * scale)) });
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("浏览器无法创建固定静帧预览。");
    ctx.drawImage(player, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    player.pause();
    player.removeAttribute("src");
    player.load();
    URL.revokeObjectURL(url);
  }
}
const missingPreview = /* @__PURE__ */ new Set(["RESULT_NOT_FOUND", "RESULT_PREVIEW_ABSENT", "RETURNED_ASSET_UNREADABLE", "VIDEO_RETURN_NOT_REGISTERED", "VIDEO_RETURN_UNREADABLE"]);
function resultCard(project2, result, select, enqueue, signal) {
  const name = `${result.title} · 返回版本 v${result.version}`;
  const label2 = `${result.label} · v${result.version}`;
  const toggle = button(label2, select, {
    class: "result-canvas-select",
    "aria-pressed": "false",
    "aria-label": result.label === result.title ? `选择 ${label2}` : `选择 ${label2} · ${result.title}`
  });
  const kind = result.image ? "图片" : result.video ? "视频" : "缺少可预览原件";
  const media = el("div", { class: "result-canvas-media", dataset: { state: result.image || result.videoRef ? "unread" : "missing", ...result.image || result.videoRef ? { previewSlot: "" } : {} } });
  const status = el("p", { role: "status" }, result.image ? "尚未读取此版图片。" : result.video ? "视频待核验；可读取固定静帧或进入审片。" : result.missing);
  const link = el(
    "a",
    { href: handoffHash(project2, result), "aria-label": `${result.video ? "审片" : "固定成果记录"} · ${name}` },
    result.video ? "进入固定版本审片" : "查看固定成果记录"
  );
  const card = el(
    "article",
    { class: "result-canvas-card", "aria-label": name, dataset: { resultId: result.id } },
    toggle,
    media,
    el("small", {}, `${result.title} · ${kind}`),
    link,
    ...result.summary ? [el("details", { class: "result-canvas-summary" }, el("summary", {}, "交付说明"), el("p", {}, result.summary))] : []
  );
  media.append(status);
  let visible = true;
  let release = () => {
  };
  if (result.image || result.videoRef) {
    const imageRef2 = result.image, videoRef = result.videoRef;
    const kindName = imageRef2 ? "图片" : "视频静帧";
    const preview2 = button("读取本版" + kindName, () => {
      if (preview2.getAttribute("aria-disabled") === "true") return;
      preview2.setAttribute("aria-disabled", "true");
      media.dataset.state = "loading";
      status.textContent = "正在读取并核对此版原件…";
      enqueue(async () => {
        try {
          const image = imageRef2 ? await readImage(result.id, imageRef2, `${name}的固定图片`, signal) : await readVideoStill(result.id, videoRef, `${name}已核验视频的解码静帧`, signal);
          if (!media.isConnected || signal.aborted) return;
          media.dataset.previewSlot = "";
          media.prepend(image);
          media.dataset.state = "ready";
          status.textContent = imageRef2 ? "已核对图片原件。" : "已核验固定视频；" + image.dataset.snapshotSeconds + " 秒定位预览，非专业验收。";
          setPreviewLabel("本版" + kindName + "已读取");
          release();
        } catch (error) {
          if (!media.isConnected || signal.aborted) return;
          const missing = missingPreview.has(errMsg(error));
          media.dataset.state = missing ? "missing" : "failed";
          status.textContent = (missing ? "此版登记的媒体原件缺失或不可读。" : "此版媒体读取或核验失败。") + " 未显示替代文件。";
          setPreviewLabel("重试读取本版" + kindName);
          preview2.removeAttribute("aria-disabled");
        }
      });
    }, { "data-canvas-action": imageRef2 ? "read-image" : "read-video-still" });
    const setPreviewLabel = (value) => {
      preview2.textContent = value;
      preview2.setAttribute("aria-label", `${value} · ${name}`);
    };
    release = () => {
      if (visible || media.dataset.state !== "ready" || card.contains(document.activeElement)) return;
      const image = media.querySelector("img");
      image?.removeAttribute("src");
      image?.remove();
      const canvas = media.querySelector("canvas");
      if (canvas) {
        canvas.width = canvas.height = 0;
        canvas.remove();
      }
      media.dataset.state = "released";
      status.textContent = "已释放视野外的预览；可重新读取并核对。";
      setPreviewLabel("重新读取本版" + kindName);
      preview2.removeAttribute("aria-disabled");
    };
    card.addEventListener("focusout", () => queueMicrotask(release));
    setPreviewLabel("读取本版" + kindName);
    media.append(preview2);
  }
  return { card, toggle, setVisible: (value) => {
    visible = value;
    release();
  } };
}
function createResultGroups(rows) {
  const root = el("div", { class: "result-canvas-groups", "aria-label": "按所属任务查看固定成果" });
  const groups = /* @__PURE__ */ new Map();
  for (const row of rows) {
    let g = groups.get(row.task);
    if (!g) {
      const count = el("span", { class: "result-canvas-group-count" });
      const grid = el("div", { class: "result-canvas-grid" });
      const section2 = el(
        "section",
        { class: "result-canvas-group", dataset: { taskId: row.task }, "aria-label": row.title || "未命名任务" },
        el("header", { class: "result-canvas-group-head" }, el("h3", {}, row.title || "未命名任务"), count),
        grid
      );
      g = { section: section2, grid, count, total: 0 };
      groups.set(row.task, g);
      root.append(section2);
    }
    g.total++;
  }
  return { root, place(cards, selected, aligned, alignmentActive, destination) {
    const remaining = /* @__PURE__ */ new Map();
    for (const row of rows) {
      const card = cards.get(row.id);
      const g = groups.get(row.task);
      const floating = destination?.(row, card);
      if (alignmentActive && selected.has(row.id)) aligned.append(card);
      else if (floating) floating.append(card);
      else {
        g.grid.append(card);
        remaining.set(row.task, (remaining.get(row.task) ?? 0) + 1);
      }
    }
    for (const [task, g] of groups) {
      const visible = remaining.get(task) ?? 0;
      g.section.hidden = visible === 0;
      g.count.textContent = visible === g.total ? `${g.total} 个固定版本` : `${visible}/${g.total} 个固定版本 · 其余在${alignmentActive ? "对齐区" : "固定摆放区"}`;
      g.section.style.setProperty("--rc-group-cols", String(Math.min(3, Math.max(1, visible))));
    }
  } };
}
const localCanvasDrafts = /* @__PURE__ */ new Map();
function resultBoard(project2, rows, initial) {
  const selected = /* @__PURE__ */ new Set();
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const pending = [];
  let reading = 0;
  const readNext = () => {
    while (!signal.aborted && reading < 2 && pending.length) {
      reading++;
      void pending.shift()().finally(() => {
        reading--;
        readNext();
      });
    }
  };
  const enqueue = (read) => {
    pending.push(read);
    readNext();
  };
  const selection = el("span", { role: "status" }, "未选择成果");
  const scale = el("output", { "aria-label": "画布缩放比例", "aria-live": "off" }, "100%");
  const actionState = el("p", { class: "result-canvas-action-state", role: "status" });
  const aligned = el("div", { class: "result-canvas-grid" });
  const alignment = el(
    "section",
    { class: "result-canvas-alignment", hidden: "", "aria-label": "本次临时对齐区" },
    el("h3", {}, "本次临时对齐"),
    aligned
  );
  const groups = createResultGroups(rows);
  const placed = el("div", { class: "result-canvas-placed", "aria-label": "固定摆放的成果" });
  const scene = el("div", { class: "result-canvas-scene" }, alignment, groups.root, placed);
  const box = el("div", { class: "result-canvas-box", hidden: "", "aria-hidden": "true" });
  const viewport = el("div", {
    class: "result-canvas-view",
    tabindex: 0,
    role: "region",
    "aria-label": "项目成果画布视口",
    "aria-describedby": "result-canvas-help",
    dataset: { mode: "pan" }
  }, scene, box);
  const refreshTools = () => {
    selection.textContent = selected.size ? `已选择 ${selected.size} 件` : "未选择成果";
    align.disabled = selected.size < 2;
    refreshPresentationTools();
  };
  const tiles = rows.map((row) => resultCard(project2, row, () => {
    if (!selected.delete(row.id)) selected.add(row.id);
    byId2.get(row.id)?.toggle.setAttribute("aria-pressed", String(selected.has(row.id)));
    refreshTools();
  }, enqueue, signal));
  const cards = new Map(rows.map((r, i) => [r.id, tiles[i].card]));
  const byId2 = new Map(rows.map((row, i) => [row.id, tiles[i]]));
  const byCard = new Map(tiles.map((tile) => [tile.card, tile]));
  const arrange = (alignSelection) => {
    const active = document.activeElement;
    groups.place(cards, selected, aligned, alignSelection, (row, card) => {
      const point = positions.get(row.id);
      const floating = !alignSelection && Boolean(point && row.contentHash && point.content_sha256 === row.contentHash && !unavailable.has(row.id));
      card.classList.toggle("result-canvas-card-placed", floating);
      card.style.left = floating && point ? point.x + "px" : "";
      card.style.top = floating && point ? point.y + "px" : "";
      return floating ? placed : null;
    });
    alignment.hidden = !alignSelection;
    if (active instanceof HTMLElement && scene.contains(active)) active.focus({ preventScroll: true });
    mapDirty = true;
    scheduleMap();
  };
  const minScale = 0.02, maxScale = 2;
  let camera;
  let painted = { x: 0, y: 0, scale: 1 };
  let mapDirty = true, mapFrame = 0;
  let extent = { left: 0, top: 0, width: 1, height: 1 };
  const svg = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const mapArt = svg("svg"), mapItems = svg("path"), mapWindow = svg("rect");
  mapArt.setAttribute("preserveAspectRatio", "none");
  mapArt.setAttribute("aria-hidden", "true");
  mapItems.setAttribute("class", "result-canvas-map-items");
  mapWindow.setAttribute("class", "result-canvas-map-window");
  mapArt.append(mapItems, mapWindow);
  const map = button("缩略导航", () => {
  }, {
    class: "ghost-btn result-canvas-map",
    "data-canvas-action": "minimap",
    "aria-label": "缩略导航",
    "aria-describedby": "result-canvas-help"
  });
  map.append(mapArt);
  function scheduleMap() {
    if (!camera || signal.aborted || mapFrame) return;
    mapFrame = requestAnimationFrame(() => {
      mapFrame = 0;
      if (!viewport.isConnected) return;
      const { x, y, scale: z } = painted;
      if (mapDirty) {
        const s = surfaceBounds();
        extent = { left: s.left, top: s.top, width: s.right - s.left, height: s.bottom - s.top };
        mapArt.setAttribute("viewBox", `${extent.left} ${extent.top} ${extent.width} ${extent.height}`);
        const origin = scene.getBoundingClientRect();
        mapItems.setAttribute("d", tiles.map(({ card }) => {
          const r = card.getBoundingClientRect();
          return `M${(r.left - origin.left) / z},${(r.top - origin.top) / z}h${r.width / z}v${r.height / z}h${-r.width / z}Z`;
        }).join(""));
        mapDirty = false;
      }
      mapWindow.setAttribute("x", String(-x));
      mapWindow.setAttribute("y", String(-y));
      mapWindow.setAttribute("width", String(viewport.clientWidth / z));
      mapWindow.setAttribute("height", String(viewport.clientHeight / z));
    });
  }
  const panTo = (x, y, z = camera?.getScale() ?? 1) => {
    if (!camera) return;
    const pad = Math.min(48, scene.offsetWidth * z / 2, scene.offsetHeight * z / 2);
    const surface = surfaceBounds();
    const bound = (p, min, max, space) => Math.max((pad - max * z) / z, Math.min((space - pad) / z - min, p));
    camera.pan(
      bound(x, surface.left, surface.right, viewport.clientWidth),
      bound(y, surface.top, surface.bottom, viewport.clientHeight)
    );
  };
  const zoomAt = (value, px = viewport.clientWidth / 2, py = viewport.clientHeight / 2) => {
    if (!camera) return;
    const z = Math.max(minScale, Math.min(maxScale, value));
    const previous = camera.getScale();
    const { x, y } = camera.getPan();
    if (z === previous) return;
    camera.zoom(z);
    panTo(x + px / z - px / previous, y + py / z - py / previous, z);
    updateScale();
  };
  const zoomStep = (step) => zoomAt(Math.round((camera?.getScale() ?? 1) * 100 + step) / 100);
  const updateScale = () => {
    const current = camera?.getScale() ?? 1;
    scale.value = `${Math.round(current * 100)}%`;
    smaller.setAttribute("aria-disabled", String(current <= minScale));
    larger.setAttribute("aria-disabled", String(current >= maxScale));
  };
  const homeView = () => {
    camera?.reset({ animate: false });
    updateScale();
  };
  const fitView = () => {
    if (!camera || !viewport.clientWidth || !viewport.clientHeight) return;
    const s = surfaceBounds();
    const w = s.right - s.left, h = s.bottom - s.top;
    const best = Math.min(1, (viewport.clientWidth - 16) / w, (viewport.clientHeight - 16) / h);
    const z = Math.max(minScale, best);
    camera.zoom(z);
    panTo((viewport.clientWidth / z - w) / 2 - s.left, (viewport.clientHeight / z - h) / 2 - s.top, z);
    updateScale();
    actionState.textContent = best < minScale ? "已缩至最小比例；其余成果可用缩略导航定位。" : "已缩放至适合视口。";
  };
  const align = button("临时对齐所选", () => {
    arrange(true);
    homeView();
    actionState.textContent = `已将 ${selected.size} 件成果移到顶部对齐区，仅本次页面有效。`;
  }, { "data-canvas-action": "align" });
  const smaller = button("缩小", () => zoomStep(-10), { "data-canvas-action": "zoom-out" });
  const larger = button("放大", () => zoomStep(10), { "data-canvas-action": "zoom-in" });
  const home = button("回到原点", () => {
    homeView();
    actionState.textContent = "已回到原点（100%），保留选择和排列。";
  }, { "data-canvas-action": "home" });
  const fit = button("适合视口", fitView, { "data-canvas-action": "fit" });
  const setBoxMode = (enabled) => {
    viewport.dataset.mode = enabled ? "box" : "pan";
    boxMode.setAttribute("aria-pressed", String(enabled));
  };
  const boxMode = button(
    "框选",
    () => setBoxMode(viewport.dataset.mode !== "box"),
    { "aria-pressed": "false", "data-canvas-action": "box-select" }
  );
  const reset = button("复位画布", () => {
    selected.clear();
    for (const tile of tiles) tile.toggle.setAttribute("aria-pressed", "false");
    arrange(false);
    homeView();
    refreshTools();
    setBoxMode(false);
    actionState.textContent = "已恢复初始排列与 100% 缩放，并清除选择。";
  }, { "data-canvas-action": "reset" });
  const nudge = (dx, dy) => {
    if (!camera) return;
    const z = camera.getScale(), { x, y } = camera.getPan();
    panTo(x + dx / z, y + dy / z, z);
  };
  const localPoint = (event) => {
    const r = viewport.getBoundingClientRect();
    return { x: event.clientX - r.left - viewport.clientLeft, y: event.clientY - r.top - viewport.clientTop };
  };
  let drag;
  let dragFrame = 0;
  const clamp = (n, max) => Math.min(max, Math.max(0, n));
  const boxBounds = (gesture) => {
    const endX = clamp(gesture.currentX, viewport.clientWidth), endY = clamp(gesture.currentY, viewport.clientHeight);
    return {
      left: Math.min(gesture.x, endX),
      right: Math.max(gesture.x, endX),
      top: Math.min(gesture.y, endY),
      bottom: Math.max(gesture.y, endY)
    };
  };
  const paintDrag = () => {
    dragFrame = 0;
    if (!drag?.moved || !camera) return;
    const { x, y, currentX, currentY } = drag;
    if (drag.box) {
      const r = boxBounds(drag);
      box.hidden = false;
      box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.right - r.left}px;height:${r.bottom - r.top}px`;
    } else {
      const z = camera.getScale();
      panTo(drag.viewX + (currentX - x) / z, drag.viewY + (currentY - y) / z, z);
    }
  };
  const stopDrag = (selectBox) => {
    const gesture = drag;
    if (!gesture) return;
    cancelAnimationFrame(dragFrame);
    if (selectBox && !gesture.box) paintDrag();
    dragFrame = 0;
    drag = void 0;
    if (viewport.hasPointerCapture(gesture.id)) viewport.releasePointerCapture(gesture.id);
    delete viewport.dataset.dragging;
    box.hidden = true;
    if (!selectBox || !gesture.box || !gesture.moved) return;
    const r = boxBounds(gesture), origin = viewport.getBoundingClientRect();
    const left = origin.left + viewport.clientLeft, top = origin.top + viewport.clientTop;
    selected.clear();
    rows.forEach(({ id: id2 }, i) => {
      const tile = tiles[i], b = tile.card.getBoundingClientRect();
      const intersects = b.right > left + r.left && b.left < left + r.right && b.bottom > top + r.top && b.top < top + r.bottom;
      if (intersects) selected.add(id2);
      tile.toggle.setAttribute("aria-pressed", String(intersects));
    });
    refreshTools();
  };
  viewport.addEventListener("pointerdown", (event) => {
    if (!camera || drag || event.pointerType !== "mouse" || event.button !== 0 || !(event.target instanceof Element) || event.target.closest("button,a,input,select,textarea,summary,[contenteditable]")) return;
    const { x, y } = localPoint(event);
    const view = camera.getPan();
    drag = {
      id: event.pointerId,
      x,
      y,
      currentX: x,
      currentY: y,
      viewX: view.x,
      viewY: view.y,
      box: event.shiftKey || viewport.dataset.mode === "box",
      moved: false
    };
    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  }, { signal });
  viewport.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const { x, y } = localPoint(event);
    drag.currentX = x;
    drag.currentY = y;
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return;
    drag.moved = true;
    viewport.dataset.dragging = "true";
    if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag);
  }, { signal });
  viewport.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId) return;
    const p = localPoint(event);
    drag.currentX = p.x;
    drag.currentY = p.y;
    stopDrag(true);
  }, { signal });
  for (const type of ["pointercancel", "lostpointercapture"]) viewport.addEventListener(type, () => stopDrag(false), { signal });
  viewport.addEventListener("wheel", (event) => {
    if (!event.ctrlKey || !camera) return;
    event.preventDefault();
    if (drag) return;
    const { x, y } = localPoint(event);
    const dy = event.deltaY || event.deltaX;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 200 : 1;
    zoomAt(camera.getScale() * Math.exp(-Math.max(-160, Math.min(160, dy * unit)) / 580), x, y);
  }, { passive: false, signal });
  const keyPan = (event, step) => {
    switch (event.key) {
      case "ArrowLeft":
        nudge(step, 0);
        break;
      case "ArrowRight":
        nudge(-step, 0);
        break;
      case "ArrowUp":
        nudge(0, step);
        break;
      case "ArrowDown":
        nudge(0, -step);
        break;
      default:
        return false;
    }
    return true;
  };
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (drag || viewport.dataset.mode === "box")) {
      stopDrag(false);
      setBoxMode(false);
      event.preventDefault();
      return;
    }
    if (event.target !== viewport || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!keyPan(event, event.shiftKey ? 192 : 56)) {
      switch (event.key) {
        case "+":
        case "=":
          zoomStep(10);
          break;
        case "-":
          zoomStep(-10);
          break;
        case "0":
        case "Home":
          homeView();
          break;
        default:
          return;
      }
    }
    event.preventDefault();
  }, { signal });
  viewport.addEventListener("focusin", (event) => {
    if (!camera || !(event.target instanceof HTMLElement) || !scene.contains(event.target)) return;
    const control = event.target.getBoundingClientRect(), bounds = viewport.getBoundingClientRect();
    const margin = 10;
    const shift = (start, end, lo, hi) => {
      if (start < lo || end - start > hi - lo) return lo - start;
      return end > hi ? hi - end : 0;
    };
    const dx = shift(control.left, control.right, bounds.left + margin, bounds.right - margin);
    const dy = shift(control.top, control.bottom, bounds.top + margin, bounds.bottom - margin);
    if (dx || dy) {
      const { x, y, scale: z } = painted;
      camera.pan(x + dx / z, y + dy / z);
    }
  }, { signal });
  map.onclick = (event) => {
    if (!camera) return;
    if (event.detail === 0) {
      fitView();
      return;
    }
    const r = mapArt.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const z = camera.getScale();
    const x = extent.left + clamp((event.clientX - r.left) / r.width, 1) * extent.width;
    const y = extent.top + clamp((event.clientY - r.top) / r.height, 1) * extent.height;
    panTo(viewport.clientWidth / (2 * z) - x, viewport.clientHeight / (2 * z) - y);
  };
  map.addEventListener("keydown", (event) => {
    if (keyPan(event, 160)) event.preventDefault();
  }, { signal });
  const presentationStatus = el("span", { role: "status", class: "result-canvas-layout-state" });
  const staleSummary = el("p", { hidden: "", class: "result-canvas-layout-stale" });
  const positions = /* @__PURE__ */ new Map();
  const byResult = new Map(rows.map((row) => [row.id, row]));
  let loaded = typeof initial === "string" ? null : initial;
  let unavailable = /* @__PURE__ */ new Set();
  let pendingLayout = false, conflict = false;
  let baseline = "";
  function surfaceBounds() {
    let left = 0, top = 0, right = Math.max(1, scene.offsetWidth), bottom = Math.max(1, scene.offsetHeight);
    for (const point of positions.values()) {
      const card = byId2.get(point.result_id)?.card;
      if (!card?.classList.contains("result-canvas-card-placed")) continue;
      left = Math.min(left, point.x);
      top = Math.min(top, point.y);
      right = Math.max(right, point.x + card.offsetWidth + 16);
      bottom = Math.max(bottom, point.y + card.offsetHeight + 16);
    }
    return { left, top, right, bottom };
  }
  function oneSelected() {
    return selected.size === 1 ? byResult.get(selected.values().next().value) : void 0;
  }
  function markStatus(message2) {
    presentationStatus.textContent = message2;
  }
  function paintUnavailable() {
    staleSummary.hidden = !unavailable.size;
    staleSummary.textContent = unavailable.size ? `${unavailable.size} 个固定位置的原版已不可用；未替换为新版。` : "";
    dropMissing.hidden = !unavailable.size;
  }
  function setPlacements(receipt2, draft) {
    positions.clear();
    unavailable = new Set(receipt2?.unavailable_placements.map((item) => item.result_id) ?? []);
    for (const point of draft?.placements ?? receipt2?.layout.placements ?? []) {
      positions.set(point.result_id, { ...point });
      if (byResult.get(point.result_id)?.contentHash !== point.content_sha256) unavailable.add(point.result_id);
    }
    paintUnavailable();
  }
  function applyCamera(value) {
    if (!camera) return;
    if (!value) {
      homeView();
      return;
    }
    const zoom = value.zoom_bp / 1e4;
    camera.zoom(zoom);
    panTo(value.x, value.y, zoom);
    updateScale();
  }
  function snapshot() {
    const view = camera?.getPan() ?? { x: 0, y: 0 };
    return {
      camera: {
        x: canvasCoordinate(view.x),
        y: canvasCoordinate(view.y),
        zoom_bp: Math.round((camera?.getScale() ?? 1) * 1e4)
      },
      placements: Array.from(positions.values()).map((point) => ({ ...point }))
    };
  }
  function savedStatus(receipt2) {
    return receipt2.revision ? "已恢复固定布局 · 修订 " + receipt2.revision : "尚未保存固定布局。";
  }
  const movePosition = (dx, dy) => {
    const row = oneSelected();
    if (!row?.contentHash) return;
    const old = positions.get(row.id);
    if (!old && positions.size >= canvasPlacementLimit) {
      markStatus("固定位置已达 60 件；先移除一个位置。");
      return;
    }
    const bounds = byId2.get(row.id).card.getBoundingClientRect();
    const origin = scene.getBoundingClientRect();
    const x = old?.x ?? (bounds.left - origin.left) / painted.scale;
    const y = old?.y ?? (bounds.top - origin.top) / painted.scale;
    positions.set(row.id, {
      result_id: row.id,
      content_sha256: row.contentHash,
      x: canvasCoordinate(x + dx),
      y: canvasCoordinate(y + dy)
    });
    unavailable.delete(row.id);
    arrange(false);
    paintUnavailable();
    refreshPresentationTools();
    markStatus("固定位置已改，尚未保存。");
  };
  const goLeft = button("左移", () => movePosition(-32, 0), { "aria-label": "固定位置左移" });
  const goRight = button("右移", () => movePosition(32, 0), { "aria-label": "固定位置右移" });
  const goUp = button("上移", () => movePosition(0, -32), { "aria-label": "固定位置上移" });
  const goDown = button("下移", () => movePosition(0, 32), { "aria-label": "固定位置下移" });
  const pin = button("固定当前卡位置", () => movePosition(0, 0));
  const unpin = button("取消固定位置", () => {
    const row = oneSelected();
    if (!row) return;
    positions.delete(row.id);
    unavailable.delete(row.id);
    arrange(false);
    paintUnavailable();
    refreshPresentationTools();
    markStatus("已移除此固定位置，尚未保存。");
  });
  const dropMissing = button("移除不可用位置", () => {
    for (const id2 of unavailable) positions.delete(id2);
    unavailable.clear();
    arrange(false);
    paintUnavailable();
    refreshPresentationTools();
    markStatus("已移除不可用的固定位置，尚未保存。");
  }, { hidden: "" });
  const savePresentation = button("保存画布布局", () => {
    void saveBoard();
  });
  const loadPresentation = button("重新读取已保存布局", () => {
    void reloadBoard();
  });
  function refreshPresentationTools() {
    const row = oneSelected();
    for (const control of [pin, goLeft, goRight, goUp, goDown]) control.disabled = !row?.contentHash || pendingLayout;
    unpin.disabled = !row || !positions.has(row.id) || pendingLayout;
    reapplyDraft.hidden = !loaded || !remembered || remembered.base === loaded.revision;
    dropMissing.disabled = pendingLayout;
    savePresentation.disabled = !loaded || pendingLayout || conflict || unavailable.size > 0;
    loadPresentation.disabled = pendingLayout;
  }
  function startStored(receipt2, draft) {
    loaded = receipt2;
    conflict = false;
    setPlacements(receipt2);
    arrange(false);
    applyCamera(receipt2.layout.camera);
    baseline = layoutKey(snapshot());
    if (draft) {
      setPlacements(receipt2, draft);
      arrange(false);
      applyCamera(draft.camera);
      markStatus("已找回本窗口未保存草稿；服务器未被写入。");
    } else {
      markStatus(savedStatus(receipt2));
    }
    refreshPresentationTools();
  }
  async function reloadBoard() {
    if (pendingLayout) return;
    if (baseline && layoutKey(snapshot()) !== baseline && !window.confirm("重新读取会舍弃当前未保存的摆放与视角，继续吗？")) return;
    pendingLayout = true;
    refreshPresentationTools();
    try {
      const receipt2 = await readCanvasPresentation(project2, signal);
      if (!signal.aborted) {
        localCanvasDrafts.delete(project2);
        startStored(receipt2);
      }
    } catch (error) {
      if (!signal.aborted) markStatus("布局未读回：" + errMsg(error));
    } finally {
      pendingLayout = false;
      refreshPresentationTools();
    }
  }
  async function saveBoard() {
    if (!loaded || pendingLayout || conflict || unavailable.size) return;
    const expected = loaded.revision;
    const proposed = snapshot();
    const key = layoutKey(proposed);
    pendingLayout = true;
    markStatus("正在保存当前视角与固定成果位置…");
    refreshPresentationTools();
    function finish(receipt2) {
      if (layoutKey(receipt2.layout) !== key || receipt2.revision < expected || receipt2.unavailable_placements.length)
        throw new Error("保存回执内容与本次布局不符。");
      loaded = receipt2;
      baseline = key;
      if (!signal.aborted && layoutKey(snapshot()) === key) {
        localCanvasDrafts.delete(project2);
        markStatus("布局已保存 · 修订 " + receipt2.revision);
      } else if (!signal.aborted) {
        markStatus("本次布局已保存；其后还有未保存的更改。");
      } else if (layoutKey(localCanvasDrafts.get(project2)?.layout ?? proposed) === key) {
        localCanvasDrafts.delete(project2);
      }
    }
    try {
      finish(await writeCanvasPresentation(project2, expected, proposed));
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof WriteOutcomeUnknownError) {
        conflict = true;
        try {
          finish(await readCanvasPresentation(project2, signal));
          conflict = false;
        } catch {
          markStatus("保存结果待核对，草稿仍在。请先重新读取，不会自动重发。");
        }
      } else {
        const message2 = errMsg(error);
        conflict = message2.includes("CANVAS_REVISION_CONFLICT") || message2.includes("回执内容");
        markStatus(conflict ? "布局可能已变化，当前草稿未被覆盖。请先重新读取。" : "未收到成功保存回执：" + message2);
      }
    } finally {
      pendingLayout = false;
      refreshPresentationTools();
    }
  }
  const remembered = localCanvasDrafts.get(project2);
  const startingDraft = remembered && loaded && remembered.base === loaded.revision ? remembered.layout : void 0;
  const reapplyDraft = button("重新应用本窗口草稿", () => {
    if (!loaded || !remembered) return;
    const draft = remembered.layout;
    if (!window.confirm("把旧草稿应用到当前画布？不会自动保存。")) return;
    startStored(loaded, draft);
  }, { hidden: "" });
  const controls = el(
    "details",
    { class: "result-canvas-layout-controls" },
    el("summary", {}, "固定摆放与保存"),
    el(
      "div",
      { class: "result-canvas-layout-actions" },
      el("div", { role: "group", "aria-label": "所选成果的位置" }, pin, goLeft, goRight, goUp, goDown, unpin),
      el("div", { role: "group", "aria-label": "保存与恢复布局" }, savePresentation, loadPresentation, reapplyDraft, dropMissing)
    ),
    presentationStatus,
    staleSummary
  );
  setPlacements(loaded, startingDraft);
  if (loaded) markStatus(savedStatus(loaded));
  else markStatus("布局未读回，仍可浏览固定成果：" + initial);
  arrange(false);
  refreshTools();
  updateScale();
  window.addEventListener("beforeunload", (event) => {
    if (!baseline || layoutKey(snapshot()) === baseline) return;
    event.preventDefault();
    event.returnValue = "";
  }, { signal });
  const workspace = el(
    "div",
    { class: "result-canvas-workspace" },
    el(
      "div",
      {
        class: "result-canvas-tools",
        role: "group",
        "aria-label": "画布视图操作"
      },
      selection,
      el("div", { class: "rc-tools-cluster", role: "group", "aria-label": "缩放" }, smaller, scale, larger),
      el("div", { class: "rc-tools-cluster", role: "group", "aria-label": "视口定位" }, home, fit),
      el("div", { class: "rc-tools-cluster", role: "group", "aria-label": "选择与视图排列" }, boxMode, align, reset)
    ),
    actionState,
    controls,
    el("div", { class: "result-canvas-stage" }, viewport, map),
    el("div", { class: "result-canvas-foot" }, el(
      "p",
      { id: "result-canvas-help", class: "result-canvas-help" },
      "拖动浏览 · Ctrl + 滚轮缩放 · Shift + 拖动框选。视口聚焦后可用方向键移动、+/− 缩放、Home 回原点；缩略图可点按或用方向键定位。"
    ))
  );
  requestAnimationFrame(() => {
    if (!workspace.isConnected) return;
    camera = Panzoom(scene, {
      origin: "0 0",
      noBind: true,
      overflow: "clip",
      cursor: "inherit",
      touchAction: "pan-y",
      minScale,
      maxScale,
      animate: false,
      silent: true,
      setTransform: (node, frame) => {
        if (signal.aborted || !workspace.isConnected || !camera) return;
        const { x, y, scale: z } = frame;
        node.style.transform = `scale(${z}) translate(${x}px, ${y}px)`;
        painted = { x, y, scale: z };
        const step = 24 * Math.max(z, 0.5);
        viewport.style.setProperty("--rc-grid-step", `${step}px`);
        viewport.style.setProperty("--rc-grid-x", `${x * z % step}px`);
        viewport.style.setProperty("--rc-grid-y", `${y * z % step}px`);
        scheduleMap();
      }
    });
    if (loaded) startStored(loaded, startingDraft);
    else baseline = layoutKey(snapshot());
    const sizes = new ResizeObserver(() => {
      mapDirty = true;
      scheduleMap();
    });
    sizes.observe(scene);
    sizes.observe(viewport);
    for (const tile of tiles) sizes.observe(tile.card);
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) byCard.get(entry.target)?.setVisible(entry.isIntersecting);
    }, { root: viewport, rootMargin: "160px" });
    for (const [i, tile] of tiles.entries()) if (rows[i].image || rows[i].videoRef) visibility.observe(tile.card);
    const removed = new MutationObserver(() => {
      if (workspace.isConnected) return;
      stopDrag(false);
      if (loaded && baseline && layoutKey(snapshot()) !== baseline) {
        if (localCanvasDrafts.size >= 10) localCanvasDrafts.delete(localCanvasDrafts.keys().next().value);
        localCanvasDrafts.set(project2, { base: loaded.revision, layout: snapshot() });
      }
      lifecycle.abort();
      pending.length = 0;
      cancelAnimationFrame(mapFrame);
      sizes.disconnect();
      visibility.disconnect();
      removed.disconnect();
      camera?.destroy();
      camera?.resetStyle();
      camera = void 0;
    });
    for (let parent = workspace.parentElement; parent; parent = parent.parentElement)
      removed.observe(parent, { childList: true });
    scheduleMap();
  });
  return workspace;
}
async function renderResultCanvas(target, hash) {
  const heading = el("h2", { tabindex: "-1", "data-route-focus": "true" }, "项目成果画布");
  const status = el("p", { role: "status", class: "view-hint" });
  const page = el(
    "section",
    { class: "result-canvas" },
    el("div", { class: "page-head creative-canvas-head" }, el(
      "div",
      {},
      el("small", { class: "creative-canvas-kicker" }, "创意制作 / 外部成果"),
      heading,
      el("p", {}, "成果保留原版本；临时对齐不会写入，固定摆放和视角需要明确保存。")
    )),
    status
  );
  target.append(page);
  const state = (key, message2) => {
    page.dataset.state = key;
    status.textContent = message2;
  };
  const choose = () => el("a", { href: route }, "返回设计项目列表");
  const projectId = hash.slice(route.length + "?project=".length);
  if (hash !== route && (!id(projectId) || hash !== resultCanvasHash(projectId))) {
    state("invalid", "项目画布地址无效，未打开任何项目。");
    page.append(choose());
    return;
  }
  state("loading", "正在读取已登记项目…");
  try {
    const projects2 = await readProjects();
    if (hash === route) {
      const design = projects2.filter((project22) => project22.source === "design");
      state(design.length ? "choose-project" : "no-project", design.length ? "请选择一个设计项目。" : "尚无已登记的设计项目。");
      if (design.length) {
        const list = el("ul", { class: "list" });
        for (const project22 of design) list.append(el("li", {}, el(
          "a",
          { href: resultCanvasHash(project22.project_id) },
          project22.display_name || project22.project_id
        )));
        page.append(list);
      }
      page.append(el("a", { href: "#/handoffs" }, "打开任务交接"));
      return;
    }
    const project2 = projects2.find((row) => row.project_id === projectId);
    if (!project2) {
      state("no-project", "链接中的项目不存在或不可访问，未切换到其他项目。");
      page.append(choose());
      return;
    }
    if (project2.source !== "design") throw new CanvasReadError("refused", "链接指向非设计项目。");
    heading.textContent += ` · ${project2.display_name || projectId}`;
    state("loading", "正在读取本项目的任务与固定成果…");
    page.append(el(
      "nav",
      { class: "result-canvas-tools creative-canvas-links", "aria-label": "成果画布导航" },
      choose(),
      el("a", { href: handoffHash(projectId) }, "返回本项目交接")
    ));
    const rows = await readResults(projectId);
    const source = project2.data_origin === "test" ? "测试项目 · " : project2.data_origin === "demo" ? "演示项目 · " : "";
    state(rows.length ? "ready" : "empty", source + (rows.length ? `已读回 ${rows.length} 件固定成果。` : "本项目尚无已返回的设计成果。"));
    const layout = await readCanvasPresentation(projectId).catch((error) => {
      if (error instanceof PageReadCancelledError) throw error;
      return errMsg(error);
    });
    if (rows.length || typeof layout !== "string" && layout.revision > 0) page.append(resultBoard(projectId, rows, layout));
    else if (typeof layout === "string") page.append(el("p", { role: "status" }, "画布布局未读回：" + layout));
  } catch (error) {
    if (error instanceof PageReadCancelledError) return;
    const message2 = errMsg(error);
    const refusal = error instanceof CanvasReadError && error.state === "refused";
    if (message2 === "PROJECT_NOT_FOUND") state("no-project", "本项目已不可访问，未切换到其他项目。");
    else state(refusal ? "refused" : "failed", (refusal ? "已拒绝载入：" : "成果画布读取失败：") + message2);
    if (!page.querySelector("nav")) page.append(choose());
  }
}
const PROJECT_DETAIL_RE = /^#\/projects\/([^/?#]+)$/;
const PROJECT_ID_RE = /^[0-9a-f]{32}$/;
function projectDetailId(hash) {
  const m = PROJECT_DETAIL_RE.exec(hash);
  if (!m || !m[1]) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  return PROJECT_ID_RE.test(decoded) ? decoded : null;
}
function projectDetailHash(id2) {
  return "#/projects/" + encodeURIComponent(id2);
}
const MATERIAL_DETAIL_RE = /^#\/projects\/([0-9a-f]{32})\/materials\/(img-[0-9a-f]{64})\/(v-[0-9a-f]{32})\/([0-9a-f]{64})$/;
function isProjectMaterialPath(hash) {
  return /^#\/projects\/[^/?#]+\/materials(?:\/|$)/.test(hash);
}
function projectMaterialAddress(hash) {
  const match = MATERIAL_DETAIL_RE.exec(hash);
  return match ? { project: match[1], asset: match[2], version: match[3], sha: match[4] } : null;
}
function projectMaterialHash(project2, asset, version, sha) {
  const hash = `#/projects/${project2}/materials/${asset}/${version}/${sha.replace(/^sha256:/, "")}`;
  return projectMaterialAddress(hash) ? hash : null;
}
const CAPABILITY_DETAIL_RE = /^#\/capabilities\/([^/?#]+)$/;
const DETAIL_ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
function capabilityDetailId(hash) {
  const m = CAPABILITY_DETAIL_RE.exec(hash);
  if (!m || !m[1]) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  return DETAIL_ID_RE.test(decoded) ? decoded : null;
}
function capabilityDetailHash(id2) {
  return "#/capabilities/" + encodeURIComponent(id2);
}
const DOMAIN_DETAIL_RE = /^#\/domains\/([^/?#]+)$/;
function domainDetailId(hash) {
  const m = DOMAIN_DETAIL_RE.exec(hash);
  if (!m || !m[1]) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  return DETAIL_ID_RE.test(decoded) ? decoded : null;
}
function domainDetailHash(packId) {
  return packId ? "#/domains/" + encodeURIComponent(packId) : null;
}
const HASH_SPLIT_RE = /^([^?]*)(?:\?(.*))?$/g;
function hashPath(hash) {
  const m = HASH_SPLIT_RE.exec(hash);
  HASH_SPLIT_RE.lastIndex = 0;
  return m ? m[1] : hash;
}
function hashCondition(hash, name) {
  const m = HASH_SPLIT_RE.exec(hash);
  HASH_SPLIT_RE.lastIndex = 0;
  const query = m && m[2];
  if (!query) return null;
  for (const pair of query.split("&")) {
    const eq = pair.indexOf("=");
    if (eq <= 0 || pair.slice(0, eq) !== name) continue;
    try {
      const value = decodeURIComponent(pair.slice(eq + 1));
      return value || null;
    } catch {
      return null;
    }
  }
  return null;
}
function capabilityHashForDomain(slug) {
  return slug ? "#/capabilities?domain=" + encodeURIComponent(slug) : "#/capabilities";
}
function declaredDomains(row) {
  const values = row?.axes?.domains;
  return Array.isArray(values) ? values.filter((value) => typeof value === "string") : [];
}
function domainsUnclassified(row) {
  const axes = row?.unclassifiedAxes;
  return Array.isArray(axes) && axes.includes("domains");
}
function devMode() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (typeof document.querySelectorAll === "function" && document.querySelectorAll('script[src*="@vite/client"]').length > 0) return true;
  try {
    const qs = window.location.search;
    if (typeof qs === "string" && qs.includes("dev=1")) return true;
  } catch {
  }
  return false;
}
function apiOrEmpty(path, empty) {
  if (!token && devMode()) return Promise.resolve(markDisconnected(empty));
  return api(path).then((live) => {
    const missing = normaliseShape(live, empty);
    if (missing.length) Object.defineProperty(live, SHAPE_MISSING, { value: missing, enumerable: false });
    return live;
  });
}
const OFFLINE = {
  health: { status: "UNKNOWN", version: "—", scope: "dev-offline" },
  projects: { projects: [] },
  designSystems: { design_systems: [] },
  tokenDocuments: { token_documents: [] },
  capabilities: {
    schemaVersion: "design-lab/capability-library/v1",
    meaning: "未连接本机设计服务",
    unmeasuredMeans: "null = 未判定，不是 0",
    counts: {
      total: 0,
      byKind: {},
      byLicense: {},
      byRevisionState: {},
      qualificationVerdicts: 0,
      qualifiedTrue: 0,
      qualifiedFalse: 0,
      qualificationNotAdjudicated: 0
    },
    sources: {},
    capabilities: []
  },
  // The domain readback's honest empty: the counts are zero because nothing was read,
  // and rootState / checker.state say WHY instead of leaving a blank the page would
  // have to guess at. `validationVocabulary` is the service's own declaration of its
  // closed verdict set, so it is NOT filled in here: inventing it offline would put
  // words on the screen that no readback produced. The tally rows are built from
  // `counts.byValidation`, which is empty for exactly this reason.
  domains: {
    schemaVersion: "design-lab/domain-pack-readback/v1",
    meaning: "未连接本机设计服务",
    unmeasuredMeans: "null = 未声明 / 未判定，不是 0",
    root: "design-lab/domain-packs",
    rootState: "NOT_READ",
    validationVocabulary: [],
    checker: {
      path: "design-lab/scripts/verify_domain_pack_v2.py",
      state: "NOT_READ",
      note: "未连接本机设计服务"
    },
    sources: {},
    counts: { packs: 0, byValidation: {} },
    packs: []
  },
  // 自动化连接器登记的诚实空载荷：两个来源都"未读回"，不是"没有连接器"。计数全部为 0 且
  // evidence_ceiling 留空，因为离线时任何等级说法都不是从读回来的。
  automationConnectors: {
    meaning: "未连接本机设计服务",
    unprobedMeans: "未读回，因此不说明任何连接器的状态",
    registry_state: "NOT_READ",
    pack_state: "NOT_READ",
    counts: {
      connectors: 0,
      handshaked_in_pack_evidence: 0,
      tools_listed_total_in_pack_evidence: 0,
      native_tool_calls_executed: 0,
      probed_by_design_lab: 0,
      enabled: 0,
      project_adapters: 0
    },
    connectors: [],
    pack: {
      zip_bytes: null,
      zip_sha256: null,
      declared_connections: null,
      verification: null
    },
    not_activated: [],
    inert_instruction_blobs: null,
    evidence_ceiling: "",
    claims_not_made: []
  },
  tasks: { tasks: [], next_cursor: null },
  // DL-UI-U06: every section is NOT_READ, never ABSENT. "This service never recorded a native
  // attempt" is a claim about the database's table list, and a page that never reached the
  // database has no basis for it -- the same distinction the read-back itself keeps, carried
  // one layer further so an offline screen cannot borrow the service's honesty.
  nativeRuntime: {
    schemaVersion: "design-lab/native-runtime-readback/v1",
    project_id: "",
    host_guard: { table: "NOT_READ", rows: null },
    quiescence: { table: "NOT_READ", rows: null },
    reconciliation: { table: "NOT_READ", rows: null },
    recovery_protocol: { table: "NOT_READ", rows: null },
    executions: { table: "NOT_READ", rows: null },
    counts: {
      hosts_held: null,
      attempts_quiescent_receipted: null,
      reconciliations_open: null,
      executions_receipted: null,
      executions_with_result: null
    },
    budget: null,
    budget_reason: "未读回：没有问到预算，因此既不能说有，也不能说没有",
    proves_production_ready: false,
    is_host_action_performed: false,
    does_not_say: []
  },
  // DL-UI-U09. The zero counts here are "nothing was asked", not "the project has no
  // candidates": the offline marker on this payload says so, and the panel prints the
  // disconnected notice beside the counts. `does_not_say` is empty because the service
  // never spoke; inventing its boundary sentences would be the page testifying.
  knowledge: {
    schemaVersion: "design-lab/assurance-knowledge-candidate-readback/v1",
    project_id: "",
    candidates: [],
    candidate_count: 0,
    unreadable_count: 0,
    pending_review_count: 0,
    approved_count: 0,
    rejected_count: 0,
    revoked_count: 0,
    export_ready_count: 0,
    conflicts: [],
    revocation_receipts: [],
    head_sha: null,
    outbound: {
      transport: "NOT_CONNECTED",
      destination: "ArcheAxis",
      sent_count: 0,
      last_attempt_at: null,
      note: "未连接本机设计服务：sent_count 的 0 表示没有问到，不是一次失败的发送。"
    },
    does_not_say: []
  },
  bundles: { bundles: [] },
  // DL-KB-03: 知识库检索答案的诚实空载荷。两个列表都空是因为什么都没问到；台账数字为 0
  // 同样表示"没有问到"，由未连接标记说明。`entryTypes` / `licenseStates` 留空而不是手抄一份
  // 词表：离线页不显示类型选项，而不是编一套标签。`does_not_say` 也留空——服务没说话，
  // 页面不替它声明边界。
  knowledgeLibrary: {
    schemaVersion: "design-lab/knowledge-library/v1",
    query: null,
    filters: { type: null, domain: null, task: null, target: null },
    entryTypes: [],
    licenseStates: [],
    strategy: "BROWSE",
    matched_terms: [],
    total: 0,
    offset: 0,
    limit: 50,
    returned: 0,
    next_offset: null,
    entries: [],
    explanation: null,
    index: { rows: 0, indexed: 0, rebuilt_at: null },
    does_not_say: []
  },
  // DL-KB-08：输出类型词表的诚实空载荷。离线时不手抄六项标签——选择框显示"未读回"，
  // 也不把一个服务可能拒绝的词画成可选项。方案清单同理：空列表表示没有问到，不是"没有方案"。
  assistanceOutputTypes: {
    schemaVersion: "design-lab/assistance-plan-output-types/v1",
    output_types: []
  },
  assistancePlans: {
    schemaVersion: "design-lab/assistance-plan-list/v1",
    total: 0,
    offset: 0,
    limit: 20,
    returned: 0,
    next_offset: null,
    plans: []
  },
  // DL-KB-10：目标档案的两条只读接缝的诚实空载荷。词表留空而不是手抄一份 13 个字段名或
  // 7 条轴——离线时这一屏不显示选择维度，而不是把服务可能拒绝的词画成可选项。清单同理：
  // profiles 为空表示没问到，两个直方图为空表示一个状态都没数过；measured_fields 留成 0 是
  // 页面替服务说"实测过 0 项"，所以它写 0，由未连接标记说明这个 0 是"没问到"不是"数过"。
  targetProfileAxes: {
    schemaVersion: "design-lab/target-profile-axes/v1",
    capability_fields: [],
    axes: [],
    provenance_kinds: [],
    field_states: [],
    support_states: [],
    entry_kinds: [],
    validate_dimensions: [],
    verdicts: [],
    software: [],
    task_modes: [],
    measured_fields: 0,
    measured_note: "",
    executable: false
  },
  targetProfiles: {
    schemaVersion: "design-lab/target-profile-list/v1",
    total: 0,
    offset: 0,
    limit: 100,
    profiles: [],
    support_histogram: {},
    provenance_histogram: {},
    executable: false
  },
  // 提示词反推需要一条真实存在的图像资产，所以资产清单也走同一只读接缝：没有读到
  // assets 时说未读回，而不是"这个项目没有素材"。
  assets: { assets: [] },
  // 方案参考选择器读的三份项目内清单。空在这里只表示"没读到"，不表示"这个工作区没有
  // brief / 方向 / 提示词结果"——那句只有服务能回答，由 shapeNotice 写出来的缺字段说明负责。
  briefs: { briefs: [], next_cursor: null },
  directions: { directions: [], next_cursor: null },
  promptResults: { results: [] },
  designLayer: {
    design_layer: {
      briefs: [],
      directions: [],
      chosen_direction: null,
      bindings: [],
      active_binding: null,
      design_systems: []
    }
  },
  // 模型目录的诚实空载荷：两份清单都空、计数为零（零在这里表示"没有问到"，由上面的
  // 未连接标记说明），selection 的两个词位留空而不写服务端的值——离线时把
  // NOT_CONNECTED 或 USER_CHOSEN_NOT_LOCKED 画在屏上，就是页面在替服务说话。
  models: {
    schemaVersion: "design-lab/model-catalog/v1",
    observed_at: null,
    sources: {},
    hardware: {},
    policy: {},
    counts: {
      models: 0,
      endpoints: 0,
      qualified_local: 0,
      default_enabled_true: 0,
      weights_recorded: 0,
      weights_unstated: 0,
      weights_registered_none: 0,
      placement: {}
    },
    models: [],
    endpoints: [],
    join: { key: null, reason: "" },
    selection: { mode: "", rules: [], transport: "", executed: false },
    claims_not_made: []
  },
  environment: {
    schemaVersion: "v1",
    status: "OFFLINE",
    project_root: "—",
    project_local_root: ".project-local",
    sources: {},
    roots: {},
    shared_inputs: {},
    agent_profile: { status: "DISABLED", writable: false },
    write_trace: "NONE",
    migration: "NONE"
  }
};
const ROUTE_VIEWS = [
  // ---- 总览：现在在发生什么 ----
  { hash: "#/dashboard", view: "dashboard", label: "总览", entry: "总览" },
  // 04#L2：WORK 侧「总览/当前工作」。与 dashboard 分开是因为两者读的不是一件事：
  // dashboard 是设计侧的项目/设计系统台账，这一屏是统一内核的执行投影（in_flight 行、
  // 客户端活动、用量估价），页面只读、不写。
  { hash: "#/current-work", view: "current-work", label: "当前工作", entry: "总览" },
  { hash: "#/projects", view: "projects", label: "项目", entry: "总览" },
  // ---- 工具：用什么做 ----
  { hash: "#/capabilities", view: "capabilities", label: "能力目录", entry: "工具" },
  { hash: "#/domains", view: "design-domains", label: "设计领域", entry: "工具" },
  { hash: "#/brand-systems", view: "brand-systems", label: "品牌系统", entry: "工具" },
  { hash: "#/tools", view: "creative-tools", label: "创作工具", entry: "工具" },
  // 模型候选的唯一可读回来源是 GET /api/capabilities 里 kind='model' 的那批记录（其
  // sources.radar 指向 domains/design/design_lab/resources/repo/design-lab/readiness/model-radar.json）。这里不加任何模型名或族名：
  // 手抄一份雷达就是这个仓库反复gate掉的第二台账。
  { hash: "#/models", view: "model-selection", label: "模型选择", entry: "工具" },
  // DL-KB-10 屏幕三：目标组合选择面板。它读的是 DL-KB-09 刚上线的五个 /api/target-profile*
  // 路由。放在「模型选择」旁边而不是合并进去，是因为 08 line 9 那句「方案助手模型是另一种
  // 配置，不混进同一菜单」——两个菜单各管一件事：一处配助手模型，一处选外部制作目标。
  { hash: "#/target-profiles", view: "target-profiles", label: "目标组合", entry: "工具" },
  // owner 2026-10-28「取消冻结的自动化任务」「前端也同步上去自动化的菜单导航等」。次级入口，
  // 不加进画板钉住的那三个日常项；屏上只有读回，没有任何启动动作。
  { hash: "#/automation", view: "automation-connectors", label: "自动化连接器", entry: "工具" },
  // ---- 任务：做出来的东西在哪 ----
  // 04#L11：任务/执行记录。只读，不改写状态；取消/重试仍在任务交接页发起。
  { hash: "#/executions", view: "executions", label: "执行记录", entry: "任务" },
  { hash: "#/handoffs", view: "handoffs", label: "任务交接", entry: "任务" },
  // 我的方案：从项目到交付与证据，找回工作也在这里。
  { hash: "#/plan", view: "plan", label: "目标生成包", entry: "任务" },
  { hash: "#/records", view: "records", label: "制作记录与待继续", entry: "任务" },
  { hash: "#/deliverables", view: "deliverables", label: "交付中心", entry: "任务" },
  { hash: "#/preflight", view: "preflight-qa", label: "预检 / QA", entry: "任务" },
  // ---- 知识：怎么想、依据是什么 ----
  // 设计辅助：拿到一个目标、看清它、找到参考与方法。
  { hash: "", view: "workbench", label: "工作台", entry: "知识" },
  // DL-KB-08：日常入口本身。初始屏只露需求、参考附件与输出类型；结果是服务里的一条方案记录，
  // 四态（已保存／方案已提供／用户选用／外部未验证）由读回计算，页面不替服务下结论。
  { hash: "#/assistant", view: "assistant", label: "设计辅助", entry: "知识" },
  { hash: "#/intake", view: "intake", label: "输入与目标", entry: "知识" },
  { hash: "#/analysis", view: "analysis", label: "分析与方案", entry: "知识" },
  { hash: "#/prompts", view: "prompt-intelligence", label: "提示词工程", entry: "知识" },
  { hash: "#/research", view: "research", label: "研究洞察", entry: "知识" },
  // 知识与提示词库：搜索是这一屏的主视觉，条目在服务里真实写入、修订与读回。
  { hash: "#/knowledge", view: "knowledge", label: "知识与提示词库", entry: "知识" },
  { hash: "#/evidence", view: "evidence", label: "证据系统", entry: "知识" },
  // ---- 设置与诊断：只收模型服务、目标工具档案、导入更新、备份与诊断。 ----
  { hash: "#/settings", view: "settings", label: "系统设置", entry: "设置" },
  { hash: "#/collaboration", view: "collaboration", label: "团队协作", entry: "设置" },
  { hash: "#/states", view: "ui-states", label: "界面状态", entry: "设置" },
  { hash: "#/components", view: "ui-components", label: "组件规范", entry: "设置" }
];
const NAV_DAILY_VIEWS = ["dashboard", "projects", "handoffs", "assistant", "knowledge", "settings"];
function viewLabel(view) {
  if (view === "unknown-route") return "找不到此页";
  if (view === "result-canvas") return "项目成果画布";
  return ROUTE_VIEWS.find((route2) => route2.view === view)?.label ?? view;
}
const DETAIL_NAV_OWNER = {
  "project-detail": "projects",
  "project-material": "projects",
  "result-canvas": "projects",
  "capability-detail": "capabilities",
  "domain-detail": "design-domains"
};
const V3_HISTORICAL_RAIL_OWNER = {
  "design-domains": "capabilities",
  "domain-detail": "capabilities",
  "model-selection": "creative-tools",
  "target-profiles": "creative-tools",
  "assistant": "intake",
  "analysis": "intake",
  "plan": "handoffs",
  "deliverables": "result-canvas",
  "preflight-qa": "result-canvas",
  "research": "knowledge",
  "collaboration": "current-work",
  "ui-states": "settings",
  "ui-components": "settings"
};
const V3_DETAIL_LABEL = {
  "project-detail": "项目详情",
  "project-material": "项目资料",
  "capability-detail": "能力详情",
  "domain-detail": "设计领域详情"
};
function syncV3RouteLocation(view, selectedArea, rail, breadcrumb) {
  const typed = view;
  const candidate = view === "unknown-route" || view === "workbench" ? null : view === "result-canvas" ? view : V3_HISTORICAL_RAIL_OWNER[typed] ?? DETAIL_NAV_OWNER[typed] ?? view;
  let owner;
  for (const item of rail) {
    item.hidden = item.dataset.v3RailArea !== "common" && item.dataset.v3RailArea !== selectedArea;
    if (!item.hidden && candidate !== null && item.dataset.v3Route === candidate) {
      owner = item;
      item.setAttribute("aria-current", candidate === view ? "page" : "location");
    } else item.removeAttribute("aria-current");
  }
  breadcrumb.hidden = view === "workbench" || owner?.dataset.v3Route === view;
  breadcrumb.replaceChildren();
  if (breadcrumb.hidden) return;
  const label2 = V3_DETAIL_LABEL[typed] ?? viewLabel(view);
  const href = owner?.getAttribute("href");
  const ownerView = owner?.dataset.v3Route;
  if (href && ownerView) breadcrumb.append(
    el("a", { href }, viewLabel(ownerView)),
    el("span", { "aria-hidden": "true" }, "/")
  );
  breadcrumb.append(el("span", { "aria-current": "page" }, label2));
}
function searchGroupRows(path, data) {
  switch (path) {
    case "/capabilities":
      return (data?.capabilities ?? []).map((c) => ({
        name: c.id,
        kind: `${c.kind}${c.license ? ` · ${c.license}` : ""}`,
        go: capabilityDetailHash(c.id)
      }));
    case "/projects":
      return (data?.projects ?? []).map((p) => ({
        name: p.name,
        kind: `项目 ${p.id.slice(0, 8)}`,
        go: projectDetailHash(p.id)
      }));
    case "/domains":
      return (data?.packs ?? []).map((k) => ({
        name: k.displayName ?? k.directory,
        kind: `领域 ${k.domain ?? "未声明"} · ${k.packId ?? k.directory}`,
        go: domainDetailHash(k.packId) ?? "#/domains"
      }));
    case "/design-systems":
      return (data?.design_systems ?? []).map((s) => ({
        name: s.name,
        kind: `设计系统${s.version ? ` v${s.version}` : ""}`,
        go: "#/brand-systems"
      }));
    default:
      return [];
  }
}
const VIEW_NOT_OPEN = {
  // 'research' left this table on 2026-10-08: GET/POST /api/projects/{id}/research is dispatched
  // by src/design_lab/http_service.py and renderResearch reads it back. A slot that has a route
  // may not keep a "no route" notice -- design-lab/scripts/verify_capability_self_description.py
  // now refuses the pair.
  "collaboration": "团队协作页未开放：本地单机服务尚无协作路由（本地单用户模型）。"
};
const CAPABILITY_REGISTRY = [
  {
    capabilityId: "research-insights",
    domain: "研究洞察",
    source: "IA 槽位 #/research",
    owner: "DESIGN-LAB design core",
    route: "GET /api/projects/{id}/research",
    slot: "research",
    contractRef: "packages/contracts/schemas-design/research-finding.schema.json · domains/design/design_lab/resources/state/design-lab-state-research-v1.sql · domains/design/design_lab/assurance/research_store.py · domains/design/design_lab/research_review.py",
    implementationState: "IMPLEMENTED",
    permission: "brief/reference 已持久化（/api/projects/{id}/assets 已有）",
    reason: "读回路由已落地：本项目已持久化的研究结论、来源覆盖与置信度分布由该路由给出，空读回说成空读回而不是 0 条判定。仍未闭合的是结论本身的验收——一条研究结论不证明设计质量，也不是知识导出，页面与服务端都不给完成词。",
    nextAction: "按 E2+ 用真实 brief 走一遍「采集→落库→读回→取代」，并把结论送入既有的 Direction/Quality 门；UI 读回无需再改。"
  },
  {
    capabilityId: "design-domain-model",
    domain: "设计领域",
    source: "IA 槽位 #/domains",
    owner: "DESIGN-LAB Domain Pack",
    route: "GET /api/domains",
    contractRef: "packages/contracts/schemas-design/domain-pack.schema.json · design-lab/domain-packs/DOMAIN_PACK_SPEC_V2.md · design-lab/scripts/verify_domain_pack_v2.py · src/design_lab/domain_packs.py",
    implementationState: "IMPLEMENTED",
    permission: "域包目录与 manifest 为仓内已提交记录（E1 结构级）；本视图只读回，不安装、不生成、不判定设计质量",
    reason: "读回路由已落地：页面列出 design-lab/domain-packs 下真实存在的目录，并逐包给出仓内校验器自己的判定与原因。仍未闭合的是能力验收本身——仍有目录声明 workflow/domain-pack/v1 而被 Spec V2 校验器拒绝，具体数量与目录名由路由给出，不在 UI 侧写死。",
    nextAction: "把仍处 v1 的域包补齐到 Spec V2 十要素，并按 E2+ 做宿主与设计质量验收；UI 读回无需再改。"
  },
  {
    capabilityId: "host-adapter-live",
    domain: "创作工具（宿主实时状态）",
    source: "IA 槽位 #/tools",
    owner: "Host/Tool Adapter 层",
    route: "GET /api/projects/{id}/tasks（已有）+ 宿主探测路由（缺）",
    contractRef: "src/design_lab/native_assets.py Bundles；宿主 adapter 合同",
    implementationState: "BLOCKED",
    permission: "宿主（Illustrator/Photoshop 等）需以官方插件/CLI/MCP 形态接入；UI 只读回，不触发实操",
    reason: "后端尚无宿主在线探测路由；任务台账可读回，但宿主是否在线/可执行只能 UNKNOWN。",
    nextAction: "在 adapter 层增加宿主探测读回路由（官方接入后），UI 替换 UNKNOWN 占位。"
  },
  {
    capabilityId: "mcp-diagnostics",
    domain: "MCP 诊断",
    source: "任务包 2026-09-30（新增）",
    owner: "MCP 工具层",
    route: "GET /api/mcp/…（缺）",
    contractRef: "无现有 MCP 后端路由",
    implementationState: "BLOCKED",
    permission: "需本机 MCP 运行时 + 服务路由",
    reason: "当前后端不暴露 MCP 状态；不安装、不假报可用。",
    nextAction: "后端提供 MCP 读回路由后 UI 接入；在此之前 UI 只标注 BLOCKED。"
  },
  {
    capabilityId: "collaboration",
    domain: "团队协作",
    source: "IA 槽位 #/collaboration",
    owner: "（超出当前范围）",
    route: "无（单用户模型）",
    contractRef: "AGENTS.md：本地单用户服务，无协作路由",
    implementationState: "PLANNED",
    permission: "需要多用户/权限模型先立项",
    reason: "本地单用户模型；协作是后续独立立项，不做假入口。",
    nextAction: "立项协作模型后再评估路由与页面。"
  }
];
function capabilityCard(c) {
  return el(
    "div",
    { class: "panel capability-card", dataset: { capability: c.capabilityId } },
    el(
      "div",
      {},
      el("h3", {}, c.domain),
      el(
        "div",
        { class: "status-stack" },
        // style.css establishes `.tag.neutral` for exactly this: a non-verdict must not
        // borrow the weight of a verdict. PLANNED says "no answer yet", so it gets the
        // outline pill the dashboard blueprint cards already use -- and IMPLEMENTED,
        // which this call site would otherwise have painted the same `info` blue, is a
        // real verdict and gets the affirmative one.
        el(
          "span",
          { class: "tag " + (c.implementationState === "BLOCKED" ? "warn" : c.implementationState === "IMPLEMENTED" ? "ok" : "neutral") },
          en(c.implementationState)
        )
      )
    ),
    el("p", { class: "muted" }, c.reason),
    el(
      "details",
      { class: "advanced" },
      el("summary", {}, "接入明细"),
      el(
        "div",
        { class: "advanced-body" },
        el("p", { class: "view-hint" }, `状态来源：${c.source}`),
        el("p", { class: "view-hint" }, `所需条件：${c.permission}`),
        el("p", { class: "view-hint" }, `工程落点：${c.route}（${c.contractRef}）`),
        el("p", { class: "view-hint" }, `下一动作：${c.nextAction}`)
      )
    )
  );
}
function buildVersionRing(versions) {
  if (versions.length <= 1) return null;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "version-ring");
  svg.setAttribute("viewBox", "0 0 120 120");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `方向版本环：${versions.length} 个版本`);
  const cx = 60, cy = 60, r = 46;
  const orbit = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  orbit.setAttribute("class", "version-ring-orbit");
  orbit.setAttribute("cx", String(cx));
  orbit.setAttribute("cy", String(cy));
  orbit.setAttribute("r", String(r));
  orbit.setAttribute("fill", "none");
  svg.append(orbit);
  versions.forEach((v, i) => {
    const n = Math.max(versions.length, 1);
    const angle = i / n * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    const node = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    node.setAttribute("class", "version-ring-node" + (v.chosen ? " is-chosen" : ""));
    node.setAttribute("cx", x.toFixed(2));
    node.setAttribute("cy", y.toFixed(2));
    node.setAttribute("r", v.chosen ? "6" : "4");
    const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
    title.textContent = `v${v.version}` + (v.chosen ? "（选定）" : "") + (v.superseded_by ? " · 已被取代" : "");
    node.append(title);
    svg.append(node);
  });
  return svg;
}
function sharedInputRows(response, limit = 4) {
  const entries = Object.entries(response.shared_inputs).slice(0, limit);
  if (!entries.length) return [emptyLi(response, "尚无外置输入", "服务未返回 shared_inputs")];
  return entries.map(([name, input]) => el(
    "li",
    { class: "list-item" },
    el("div", {}, el("strong", {}, name), el("small", {}, input.path)),
    el("span", {
      class: input.status === "MISSING" ? "tag bad" : input.status === "DECLARED_NOT_PROBED" ? "tag warn" : "tag ok"
    }, en(input.status))
  ));
}
function kpiCard(value, label2, note, trend) {
  const unread = !token && value === "0";
  const shown = unread ? "—" : value;
  const isText = !/^\d[\d,]*(?:\.\d+)?$/.test(shown);
  const children = [
    el("strong", { dataset: { count: shown }, class: isText ? "is-text" : null }, shown),
    el("small", {}, label2)
  ];
  const trendText = unread ? "未读回" : note;
  if (trendText) children.push(el("div", { class: "trend" }, trendText));
  return el("div", { class: "panel kpi" }, ...children);
}
function animateKpiCount(el2) {
  const raw = el2.dataset.count;
  if (raw === void 0) return;
  if (!/^\d+(\.\d+)?$/.test(raw)) return;
  const target = parseFloat(raw);
  if (Number.isNaN(target)) return;
  if (typeof performance === "undefined" || typeof requestAnimationFrame !== "function") return;
  if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const suffix = el2.dataset.suffix ?? "";
  const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
  const duration = 850;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el2.textContent = (target * eased).toFixed(decimals) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function stateMachineStepper() {
  const stages = ["brief", "research", "designing", "review", "qa", "approved", "delivered", "archived"];
  const ol = el("ol", { class: "state-machine", "aria-label": "设计域状态机（契约可视化，不代表项目进度）" });
  for (const stage of stages) ol.append(el("li", { class: "state-machine-step", dataset: { state: stage } }, en(stage)));
  return ol;
}
const FAILED_STATES = /* @__PURE__ */ new Set(["FAILED", "TIMED_OUT", "CANCELLED"]);
const HUMAN_STATES = /* @__PURE__ */ new Set(["OUTCOME_UNKNOWN", "CANCEL_REQUESTED", "RECONCILING"]);
const IN_FLIGHT_STATES = /* @__PURE__ */ new Set(["PENDING", "RUNNING"]);
function taskTriage(state) {
  if (FAILED_STATES.has(state)) return "failed";
  if (HUMAN_STATES.has(state)) return "needs_human";
  if (IN_FLIGHT_STATES.has(state)) return "in_flight";
  if (state === "RECEIPTED") return "done";
  return "unknown";
}
const RECENT_KEY = "design-lab.recent-projects";
const RECENT_MAX = 8;
function recentProjectIds() {
  try {
    const raw = globalThis.localStorage?.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string").slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}
function rememberProject(id2) {
  if (!id2) return;
  try {
    const next = [id2, ...recentProjectIds().filter((v) => v !== id2)].slice(0, RECENT_MAX);
    globalThis.localStorage?.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
  }
}
const PLAN_FILTER_KEY = "design-lab.assistant-plan-filters";
function readPlanFilters() {
  const fallback = { text: "", outputType: "all", state: "all" };
  try {
    const raw = globalThis.localStorage?.getItem(PLAN_FILTER_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    const row = parsed;
    return {
      text: typeof row.text === "string" ? row.text.slice(0, 200) : "",
      outputType: typeof row.output_type === "string" ? row.output_type.slice(0, 40) : "all",
      state: typeof row.state === "string" ? row.state.slice(0, 20) : "all"
    };
  } catch {
    return fallback;
  }
}
function writePlanFilters(seed) {
  try {
    globalThis.localStorage?.setItem(PLAN_FILTER_KEY, JSON.stringify(
      { text: seed.text, output_type: seed.outputType, state: seed.state }
    ));
  } catch {
  }
}
async function renderDashboard(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回服务状态…"));
  const [health, projects2, systems, environment] = await Promise.all([
    apiOrEmpty("/health", OFFLINE.health),
    apiOrEmpty("/projects", OFFLINE.projects),
    apiOrEmpty("/design-systems", OFFLINE.designSystems),
    apiOrEmpty("/environment", OFFLINE.environment)
  ]);
  const probeIds = projects2.projects.slice(0, 6).map((p) => p.id);
  const probes = await Promise.all(probeIds.map(async (pid) => {
    const taskResult = { res: null, err: null };
    const bundleResult = { res: null, err: null };
    try {
      taskResult.res = await api(`/projects/${pid}/tasks`);
    } catch (e) {
      taskResult.err = e;
    }
    try {
      bundleResult.res = await api(`/projects/${pid}/bundles`);
    } catch (e) {
      bundleResult.err = e;
    }
    return { pid, taskResult, bundleResult };
  }));
  const readable = probes.filter((p) => p.taskResult.res !== null).length;
  const triageRows = probes.flatMap((p) => (p.taskResult.res?.tasks ?? []).map((t) => {
    const byAttempt = taskTriage(t.attempt.state);
    return {
      project: projects2.projects.find((x) => x.id === p.pid)?.name ?? p.pid,
      kind: t.kind,
      state: t.state,
      attempt: t.attempt.state,
      bucket: byAttempt !== "unknown" ? byAttempt : taskTriage(t.state),
      pid: p.pid
    };
  }));
  const bundlesReadable = probes.filter((p) => p.bundleResult.res !== null).length;
  const activeProductionRows = triageRows.filter((r) => r.bucket === "in_flight");
  const allBundles = probes.flatMap(
    (p) => (p.bundleResult.res?.bundles ?? []).map((b) => ({
      ...b,
      project: projects2.projects.find((x) => x.id === p.pid)?.name ?? p.pid,
      pid: p.pid
    }))
  );
  const bundleHeading = !probes.length ? "交付包（台账无项目可读）" : bundlesReadable === probes.length ? `交付包（${allBundles.length}）` : `交付包（未读回 ${probes.length - bundlesReadable}/${probes.length} 项目）`;
  const sysCount = systems.design_systems.length;
  const projCount = projects2.projects.length;
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "我的工作台"),
      el("p", {}, "从项目待办进入任务交接、核验和评阅。")
    ),
    el(
      "div",
      { class: "page-actions" },
      el("a", { href: "#/handoffs?create=1", class: "primary-btn" }, "新建设计任务"),
      el("a", { href: "#/handoffs?workCreate=1", class: "ghost-btn" }, "新建维护任务")
    )
  );
  const grid = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(projCount), "项目", "服务端项目台账读回，非统计猜测"),
    kpiCard(String(sysCount), "设计系统", "资源登记的设计系统总数 · 服务端目录读回"),
    kpiCard(health.status, "服务状态", `版本 ${health.version} · 作用域 ${health.scope}`),
    kpiCard(health.version, "服务版本", "服务自检读回")
  );
  for (const v of grid.querySelectorAll("strong[data-count]")) {
    const text2 = v.textContent;
    if (text2 !== null && /^\d+$/.test(text2)) v.dataset.count = text2;
  }
  const systemsList = el(
    "ul",
    { class: "items-chips", "data-view-item": "brand" },
    ...systems.design_systems.map((system) => el(
      "li",
      {},
      `${system.name} · ${system.title} · v${system.version} · 证据 ${system.evidence_level}`
    ))
  );
  const recent = [...projects2.projects].sort((a, b) => {
    const rank = recentProjectIds();
    const ra = rank.indexOf(a.id);
    const rb = rank.indexOf(b.id);
    return (ra < 0 ? Number.MAX_SAFE_INTEGER : ra) - (rb < 0 ? Number.MAX_SAFE_INTEGER : rb);
  }).slice(0, 6);
  const recentIds = recentProjectIds();
  const recentPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, "最近项目"),
    el(
      "ul",
      { class: "list" },
      ...recent.length ? recent.map((p) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, p.name),
          el("small", {}, p.id)
        ),
        el("span", { class: "tag info" }, recentIds.includes(p.id) ? "最近打开" : "已登记")
      )) : [emptyLi(projects2, "尚无项目", "在工作台新建项目后读回此处")]
    ),
    el("p", { class: "view-hint" }, recentIds.length ? "按本机最近打开的项目排序（仅保存项目 id 于本机，不上传）。" : "本机尚未记录打开过的项目，暂按服务返回顺序显示。")
  );
  const researchCard = CAPABILITY_REGISTRY.find((c) => c.capabilityId === "research-insights");
  const deliveryCard = CAPABILITY_REGISTRY.find((c) => c.capabilityId === "design-domain-model");
  const modulePanels = el(
    "div",
    { class: "three-col spaced-top" },
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "Research"),
      el("div", { class: "muted" }, "研究洞察模块：真实读回待接入，未接入前显式 UNKNOWN。")
    ),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "Brand"),
      el("div", { class: "muted" }, `品牌系统：目录登记 ${sysCount} 个设计系统（服务端目录读回，全局目录而非本项目状态）。`)
    ),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "Delivery"),
      el("div", { class: "muted" }, "交付中心：按任务读回，未打包不宣称交付完成。")
    )
  );
  const blueprintCards = el(
    "div",
    { class: "three-col spaced-top" },
    ...researchCard ? [capabilityCard(researchCard)] : [],
    ...deliveryCard ? [capabilityCard(deliveryCard)] : [],
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "协作"),
      el(
        "div",
        { class: "status-stack" },
        el("span", { class: "tag neutral" }, en("PLANNED")),
        el("small", {}, "本地单用户模型，无协作路由")
      ),
      el("p", { class: "view-hint" }, "协作是后续独立立项；不建假入口，标签保持 feature-gated。")
    )
  );
  const triagePanel = (bucket, title, emptyText) => {
    const rows = triageRows.filter((r) => r.bucket === bucket);
    const body = readable === 0 ? el("ul", { class: "list" }, el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "未读回"),
        el("small", {}, "服务不可达或未连接；此处不显示 0，避免把「没读到」说成「没有」。")
      )
    )) : el(
      "ul",
      { class: "list" },
      ...rows.length ? rows.map((r) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `${r.project} · ${r.kind}`),
          el("small", {}, `attempt.state=${r.attempt} · job.state=${r.state}`)
        ),
        el("span", { class: bucket === "failed" ? "tag bad" : "tag warn" }, r.attempt)
      )) : [el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, emptyText),
          el("small", {}, `已读回 ${readable}/${probeIds.length} 个项目的任务`)
        )
      )]
    );
    return el("div", { class: "panel" }, el("h3", {}, readable === 0 ? title : `${title}（${rows.length}）`), body);
  };
  const continueId = recentProjectIds()[0];
  const continueProj = continueId ? projects2.projects.find((p) => p.id === continueId) : void 0;
  const continuePanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, "继续项目"),
    el("ul", { class: "list" }, continueProj ? el(
      "li",
      { class: "list-item" },
      el("div", {}, el("strong", {}, continueProj.name), el("small", {}, `本机最近打开 · ${continueProj.id}`)),
      el(
        "div",
        { class: "actions" },
        el("button", {
          type: "button",
          class: "primary-btn",
          id: "pd-continue",
          onclick: () => {
            window.location.hash = `#/projects/${encodeURIComponent(continueProj.id)}`;
          }
        }, "继续")
      )
    ) : el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "尚无「继续项目」"),
        el("small", {}, "在本机打开过某个项目后，这里会显示最近打开的那一个。")
      )
    ))
  );
  const activityView = el("div", { "aria-live": "polite" });
  const activityLabels = {
    LIVE: "有活动",
    ACTUAL_ZERO: "已确认无活动",
    STALE: "观察已过期",
    UNKNOWN: "证据不足",
    UNAUTHORIZED: "未获准观察"
  };
  const loadActivity = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
    loadActivity.disabled = true;
    activityView.replaceChildren(el("p", {}, "正在读取客户端活动…"));
    try {
      const data = await api("/work/observer/projection");
      const activity = data.client_activity;
      if (activity?.scope !== "canonical_execution_observations" || !Array.isArray(activity.clients))
        throw new Error("客户端活动证据不可用。");
      activityView.replaceChildren(activity.clients.length ? el(
        "ul",
        { class: "list" },
        ...activity.clients.map((row) => el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, row.client_id),
            el("small", {}, row.project_id || "未关联项目")
          ),
          el(
            "div",
            {},
            activityLabels[row.state] ?? "证据不足",
            (row.state === "LIVE" || row.state === "ACTUAL_ZERO") && Number.isSafeInteger(row.active_observed_executions) ? ` · ${row.active_observed_executions} 个活动执行` : ""
          )
        ))
      ) : el("p", {}, "当前没有客户端执行观察记录。"));
    } catch (error) {
      activityView.replaceChildren(el("p", {}, "客户端活动未读回。" + errMsg(error)));
    } finally {
      loadActivity.disabled = false;
    }
  } }, "读取客户端活动");
  const observerActivity = el(
    "section",
    { class: "panel" },
    el("h3", {}, "客户端活动"),
    el("p", {}, "仅统计已观察的执行。"),
    loadActivity,
    activityView
  );
  const observerPricing = usagePricingPanel();
  const dashboardReference = el(
    "details",
    { class: "v2-dashboard-reference" },
    el("summary", {}, "工作区状态、治理与传统入口")
  );
  const legacyKnownEmpty = !projects2.projects.length && !shapeFieldMissing(projects2, "projects") && health.status !== OFFLINE.health.status;
  const needsHuman = triageRows.filter((row) => row.bucket === "needs_human");
  const digestItem = (label2, value, href) => el(
    "li",
    { class: "v3-home-summary-item" },
    el("div", {}, el("strong", {}, label2), el("small", {}, value)),
    el("a", { href, class: "ghost-btn" }, "查看")
  );
  const homeNow = el(
    "section",
    { class: "v3-home-now", "aria-label": "工作台近况" },
    el(
      "div",
      { class: "v3-home-now-head" },
      el("h3", {}, "最近在做什么"),
      el("p", { class: "view-hint" }, "本机工作近况；选一项查看明细。")
    ),
    el(
      "ul",
      { class: "v3-home-summary" },
      digestItem("待审（需人工处理）", readable === 0 ? "未读回" : `${needsHuman.length} 项`, "#/current-work"),
      digestItem("进行中作业", readable === 0 ? "未读回" : `${activeProductionRows.length} 项`, "#/current-work"),
      digestItem("最近交付成果", readable === 0 ? "未读回" : allBundles.length ? `${allBundles.length} 个交付包` : "尚无交付包", "#/deliverables"),
      digestItem("可继续的项目", continueProj ? continueProj.name : "尚无可继续的项目", "#/projects")
    )
  );
  dashboardReference.append(
    observerActivity,
    observerPricing,
    grid,
    recentPanel,
    modulePanels,
    // Pack 01_RESEARCH_AND_PRODUCT §101: the home page should offer 「继续项目」. It is
    // derived from the SAME local recency record the 最近项目 panel uses (project ids only,
    // kept on this machine, never uploaded), and it is honest when there is nothing to
    // continue rather than pointing at an arbitrary project.
    continuePanel,
    el(
      "div",
      { class: "two-col spaced-top" },
      triagePanel("needs_human", "待审（需人工处理）", "无待审任务"),
      triagePanel("failed", "失败", "无失败任务")
    ),
    ...shapeNoticeRows(environment, health, projects2, systems)
  ), el(
    "div",
    { class: "two-col spaced-top" },
    el(
      "div",
      { class: "panel" },
      el("h3", {}, `活跃生产（${activeProductionRows.length}）`),
      el(
        "ul",
        { class: "list" },
        ...activeProductionRows.length ? activeProductionRows.map((r) => el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, `${r.project} · ${r.kind}`),
            el("small", {}, `job.state=${r.state} · attempt=${r.attempt}`)
          ),
          // PENDING has not started (job_store requires PENDING -> RUNNING
          // before adapter dispatch), so the pill carries the real state
          // instead of claiming 运行中 for both.
          el("span", { class: "tag warn" }, r.attempt)
        )) : [el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, readable === 0 ? "未读回" : "无运行中任务"),
            el("small", {}, readable === 0 ? "服务不可达或未连接；此处不显示 0，避免把「没读到」说成「没有」。" : "运行中任务为 PENDING / RUNNING 状态（服务侧作业状态词表）。")
          )
        )]
      ),
      el(
        "div",
        { class: "panel" },
        el("h3", {}, bundleHeading),
        el(
          "ul",
          { class: "list" },
          ...allBundles.length ? allBundles.slice(0, 8).map((b) => el(
            "li",
            { class: "list-item" },
            el(
              "div",
              {},
              el("strong", {}, `${b.project} · 交付包 v${b.version_no}`),
              el("small", {}, `${b.id} · ${b.byte_size} 字节 · ${b.rights}`)
            ),
            el(
              "span",
              { class: b.rights === "NOT_REVIEWED" ? "tag warn" : "tag info" },
              b.rights === "NOT_REVIEWED" ? "权利未审查" : b.rights
            )
          )) : [emptyLi(projects2, "尚无交付包", "任务完成并打包后，交付会在此读回。")]
        )
      )
    ),
    el(
      "div",
      { class: "panel spaced-top" },
      el("h3", {}, "Host / Capability 状态"),
      el(
        "div",
        { class: "three-col" },
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "宿主读回"),
          el(
            "ul",
            { class: "list" },
            ...TOOL_ADAPTERS.map((a) => el(
              "li",
              { class: "list-item" },
              el(
                "div",
                {},
                el("strong", {}, a.name),
                el("small", {}, a.path)
              ),
              el("span", { class: "tag neutral" }, en("UNKNOWN"))
            ))
          ),
          el("p", { class: "view-hint" }, "宿主在线状态尚未有服务路由；此处 UNKNOWN，不假报可用。")
        ),
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "共享输入"),
          el("ul", { class: "list" }, ...sharedInputRows(environment)),
          el("p", { class: "view-hint" }, "服务端环境读回；写权限与状态由服务裁定。")
        ),
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "未来能力"),
          el(
            "ul",
            { class: "list" },
            ...CAPABILITY_REGISTRY.slice(0, 4).map((c) => el(
              "li",
              { class: "list-item" },
              el(
                "div",
                {},
                el("strong", {}, c.domain),
                el("small", {}, c.contractRef)
              ),
              el(
                "span",
                { class: c.implementationState === "BLOCKED" ? "tag warn" : "tag info" },
                c.implementationState
              )
            ))
          )
        )
      ),
      el(
        "div",
        { class: "panel quick-launch spaced-top" },
        el("h3", {}, "Quick Launch"),
        el(
          "ul",
          { class: "list" },
          el(
            "li",
            { class: "list-item" },
            el("div", {}, el("strong", {}, "新建项目"), el("small", {}, "进入工作台创建项目")),
            el(
              "div",
              { class: "actions" },
              el("button", {
                type: "button",
                class: "ghost-btn",
                onclick: () => {
                  window.location.hash = "";
                }
              }, "工作台")
            )
          ),
          el(
            "li",
            { class: "list-item" },
            el("div", {}, el("strong", {}, "项目列表"), el("small", {}, "全部项目一览")),
            el(
              "div",
              { class: "actions" },
              el("button", {
                type: "button",
                class: "ghost-btn",
                onclick: () => {
                  window.location.hash = "#/projects";
                }
              }, "项目")
            )
          ),
          el(
            "li",
            { class: "list-item" },
            el("div", {}, el("strong", {}, "创作工具"), el("small", {}, "宿主任务读回")),
            el(
              "div",
              { class: "actions" },
              el("button", {
                type: "button",
                class: "ghost-btn",
                onclick: () => {
                  window.location.hash = "#/tools";
                }
              }, "创作工具")
            )
          ),
          el(
            "li",
            { class: "list-item" },
            el("div", {}, el("strong", {}, "预检 / QA"), el("small", {}, "任务资源预检")),
            el(
              "div",
              { class: "actions" },
              el("button", {
                type: "button",
                class: "ghost-btn",
                onclick: () => {
                  window.location.hash = "#/preflight";
                }
              }, "预检")
            )
          )
        )
      )
    ),
    el(
      "p",
      { class: "view-hint" },
      `待审 / 失败按各项目任务的实际执行轮次状态判定（服务侧词表：TERMINAL={RECEIPTED, FAILED, TIMED_OUT, CANCELLED}）。OUTCOME_UNKNOWN 是「结果未知」，计入待审而不计入失败。本轮最多读回 ${probeIds.length} 个项目的任务。`
    ),
    el("p", { class: "eyebrow" }, "设计系统登记"),
    systemsList,
    el("p", { class: "eyebrow" }, "设计域状态机（UI 参考稿 B10/B07 · 非服务状态，未读回）"),
    blueprintCards,
    stateMachineStepper()
  );
  const entryProjects = document.documentElement?.getAttribute?.("data-palette") === "aiwork-v3" && !disconnectedNotice(projects2) && !shapeFieldMissing(projects2, "projects") && recent.length ? el(
    "section",
    {
      class: "v3-project-overview",
      "aria-labelledby": "v3-overview-projects"
    },
    el(
      "div",
      { class: "v3-overview-heading" },
      el(
        "div",
        {},
        el("p", { class: "eyebrow" }, "创意制作 / 项目工作台"),
        el("h3", { id: "v3-overview-projects" }, "选一个项目开始"),
        el("p", { class: "view-hint" }, recentIds.length ? "优先展示本机最近打开的项目。" : "按本机服务返回顺序展示。")
      ),
      el("a", { href: "#/projects", class: "ghost-btn" }, "全部项目")
    ),
    el("ul", { class: "v3-overview-projects" }, ...recent.slice(0, 4).map((project2) => el("li", {}, el(
      "a",
      { href: projectDetailHash(project2.id), class: "v3-project-entry" },
      el("span", { class: "v3-project-symbol", "aria-hidden": "true" }, "▤"),
      el("strong", {}, project2.name),
      el("small", {}, recentIds.includes(project2.id) ? "最近打开" : "已登记"),
      el("span", { class: "v3-project-arrow", "aria-hidden": "true" }, "↗")
    )))),
    el(
      "div",
      { class: "v3-project-followups" },
      el("a", { href: "#/result-canvas" }, "浏览固定成果"),
      el("a", { href: "#/knowledge" }, "查看参考与提示词")
    )
  ) : null;
  const taskHome = handoffQueue(legacyKnownEmpty, (firstUse) => {
    pageHead.hidden = firstUse;
    dashboardReference.hidden = firstUse;
  }, [homeNow, ...entryProjects ? [entryProjects] : []]);
  target.replaceChildren(pageHead, taskHome, dashboardReference);
  target.querySelectorAll("strong[data-count]").forEach((k) => animateKpiCount(k));
}
const EMPTY_PROJECTION = {
  client_activity: { scope: "", clients: [] },
  usage_pricing: { scope: "", models: [] }
};
async function readProjectTasks(projectId) {
  const tasks2 = await apiOrEmpty(
    `/projects/${projectId}/tasks`,
    { tasks: [], next_cursor: null }
  );
  return { res: tasks2, notice: shapeNotice(tasks2) };
}
async function renderCurrentWork(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回当前工作…"));
  const [health, projects2, projection] = await Promise.all([
    apiOrEmpty("/health", OFFLINE.health),
    apiOrEmpty("/projects", OFFLINE.projects),
    apiOrEmpty("/work/observer/projection", EMPTY_PROJECTION)
  ]);
  const probes = await Promise.all(projects2.projects.slice(0, 8).map(async (p) => ({
    pid: p.id,
    ...await readProjectTasks(p.id)
  })));
  const taskNotices = probes.map((p) => p.notice).filter(Boolean);
  const tasksMissing = probes.filter((p) => shapeFieldMissing(p.res, "tasks")).length;
  const openRows = probes.flatMap((p) => (p.res.tasks ?? []).filter((task) => taskTriage(task.attempt.state) === "in_flight").map((task) => ({ pid: p.pid, task })));
  const clientsMissing = shapeFieldMissing(projection, "client_activity");
  const pricingMissing = shapeFieldMissing(projection, "usage_pricing");
  const clients = projection.client_activity.clients;
  const models = projection.usage_pricing.models;
  const liveClients = clients.filter((c) => c.state === "LIVE").length;
  const pricedModels = models.filter((m) => m.price_status === "ESTIMATED" && m.estimated_cost && m.currency);
  const projectName = (pid) => projects2.projects.find((p) => p.id === pid)?.name ?? pid;
  const openHeading = !probes.length ? "进行中的任务（台账无项目可读）" : tasksMissing === 0 ? `进行中的任务（${openRows.length}）` : `进行中的任务（未读回 ${tasksMissing}/${probes.length} 项目）`;
  target.replaceChildren(
    ...shapeNoticeRows(health, projects2, projection),
    ...taskNotices.length ? [el("p", { class: "error" }, taskNotices.join("；"))] : [],
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", { tabindex: "-1", "data-route-focus": "true" }, "当前工作"),
        el("p", {}, "核对当前任务、执行授权和固定回件。项目、执行与用量来自只读记录。"),
        el("p", { class: "view-hint" }, "可在维护任务内查看并登记已有执行授权；暂无统一审批中心。执行授权不代表稿件通过。")
      ),
      el(
        "div",
        { class: "page-actions" },
        el("a", { href: "#/handoffs?create=1", class: "primary-btn" }, "新建设计任务"),
        el("a", { href: "#/handoffs?workCreate=1", class: "ghost-btn" }, "新建维护任务")
      )
    ),
    unifiedObservation(true),
    el(
      "details",
      { class: "v3-governance-summary" },
      el("summary", {}, "读取项目与运行摘要"),
      el(
        "div",
        { class: "kpi-grid" },
        kpiCard(String(projects2.projects.length), "传统设计项目", "服务端传统设计项目台账读回"),
        kpiCard(
          tasksMissing ? "未读回" : String(openRows.length),
          "传统设计进行中",
          tasksMissing ? "有项目任务未读回，不给数字" : "仅传统设计任务，按 attempt 状态归类"
        ),
        kpiCard(
          clientsMissing ? "未读回" : `${liveClients} / ${clients.length}`,
          "客户端活动",
          clientsMissing ? "投影缺少 client_activity" : "LIVE / 全部观察记录"
        ),
        kpiCard(
          pricingMissing ? "未读回" : String(pricedModels.length),
          "有估价依据的模型",
          pricingMissing ? "投影缺少 usage_pricing" : "price_status=ESTIMATED 且带币种的条目"
        )
      )
    ),
    el(
      "details",
      { class: "observation-secondary" },
      el("summary", {}, "传统设计记录、观察与用量"),
      el(
        "section",
        { class: "panel" },
        el("h3", {}, "传统设计记录 · " + openHeading),
        ...projects2.projects.length > probes.length ? [el("p", {}, `仅读取前 ${probes.length}/${projects2.projects.length} 个传统设计项目。`)] : [],
        openRows.length ? el("ul", { class: "list" }, ...openRows.map((row) => el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, projectName(row.pid)),
            el("small", {}, `${row.task.kind} · ${row.task.state} · attempt ${row.task.attempt.state}`)
          ),
          el(
            "div",
            { class: "actions" },
            el("a", { href: "#/handoffs", class: "ghost-btn" }, "打开统一交接入口")
          )
        ))) : el("p", {}, tasksMissing ? "有项目的任务未读回，这里不把「没读到」写成「没有」。" : "服务端没有处于 in_flight 的任务。")
      ),
      el(
        "section",
        { class: "panel" },
        el("h3", {}, "观察与用量"),
        el("p", {}, clientsMissing ? "客户端活动未读回：投影缺少 client_activity。" : `客户端观察记录 ${clients.length} 条，其中 LIVE ${liveClients} 条。`),
        el("p", {}, pricingMissing ? "用量估价未读回：投影缺少 usage_pricing。" : `有样本的模型 ${models.length} 个，其中有估价依据 ${pricedModels.length} 个。`),
        el(
          "p",
          { class: "eyebrow" },
          `服务状态 ${health.status} · 版本 ${health.version} · 作用域 ${health.scope}`
        )
      )
    )
  );
}
function usagePricingPanel() {
  const pricingView = el("div", { "aria-live": "polite" });
  const priceLabels = {
    UNKNOWN: "无报价",
    INVALID: "报价无效",
    STALE: "报价已过期",
    NOT_METERED: "订阅计费",
    USAGE_COVERAGE_INCOMPLETE: "用量覆盖不完整",
    CACHE_TARIFF_UNSUPPORTED: "有缓存用量，缺少适用计价规则"
  };
  const tokenLabels = {
    input_tokens: "输入",
    output_tokens: "输出",
    cache_read_tokens: "缓存读取",
    cache_write_tokens: "缓存写入"
  };
  const loadPricing = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
    loadPricing.disabled = true;
    pricingView.replaceChildren(el("p", {}, "正在读取用量估价…"));
    try {
      const data = await api("/work/observer/projection");
      const pricing = data.usage_pricing;
      if (pricing?.scope !== "canonical_usage_samples" || !Array.isArray(pricing.models))
        throw new Error("估价证据不可用。");
      pricingView.replaceChildren(pricing.models.length ? el(
        "ul",
        { class: "list" },
        ...pricing.models.map((row) => {
          const amount = row.price_status === "ESTIMATED" && typeof row.estimated_cost === "string" && row.currency ? `${row.estimated_cost} ${row.currency}` : priceLabels[row.price_status] ?? "无可用估价";
          return el(
            "li",
            { class: "list-item" },
            el(
              "div",
              {},
              el("strong", {}, `${row.provider} / ${row.model}`),
              el("small", {}, row.project_id),
              ...Object.entries(tokenLabels).map(([key, label2]) => {
                const reading = row.measured_tokens?.[key];
                const value = reading?.total != null && Number.isFinite(reading.total) ? `${reading.total.toLocaleString("zh-CN")} token（${reading.measured_samples} / ${row.sample_count} 条样本）` : "无实测数据";
                return el("small", {}, `${label2} · ${value}`);
              }),
              el("small", {}, row.latency_ms?.total == null ? "延迟 · 无实测数据" : `累计延迟 · ${row.latency_ms.total} ms（${row.latency_ms.measured_samples} / ${row.sample_count} 条样本）`)
            ),
            el(
              "div",
              {},
              el("strong", {}, amount),
              el("small", {}, `${row.priced_sample_count} / ${row.sample_count} 条样本有估价依据`),
              row.price_source ? el("small", {}, `报价来源 ${row.price_source}`) : "",
              row.price_valid_until ? el("small", {}, `有效至 ${row.price_valid_until}`) : ""
            )
          );
        })
      ) : el("p", {}, "当前没有用量样本。"));
    } catch (error) {
      pricingView.replaceChildren(el("p", {}, "用量估价未读回。" + errMsg(error)));
    } finally {
      loadPricing.disabled = false;
    }
  } }, "读取用量估价");
  return el(
    "section",
    { class: "panel" },
    el("h3", {}, "用量估价"),
    el("p", {}, "实测用量和本机报价估算分开；无可用估价不是零费用。本页不读取实际账单。"),
    loadPricing,
    pricingView
  );
}
async function renderExecutions(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回执行记录…"));
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const probes = await Promise.all(projects2.projects.slice(0, 8).map(async (project2) => ({
    project: project2,
    ...await readProjectTasks(project2.id)
  })));
  const missing = probes.filter((p) => shapeFieldMissing(p.res, "tasks")).length;
  const rows = probes.flatMap((p) => (p.res.tasks ?? []).map((task) => ({ project: p.project, task })));
  const heading = !probes.length ? "执行记录（台账无项目可读）" : missing === 0 ? `执行记录（${rows.length}）` : `执行记录（未读回 ${missing}/${probes.length} 项目）`;
  target.replaceChildren(
    ...shapeNoticeRows(projects2, ...probes.map((p) => p.res)),
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", {}, "执行记录"),
        el("p", {}, "查看执行尝试与服务回执，不在这里发起写操作。")
      )
    ),
    relatedViews("执行记录相关入口", [["#/records", "制作记录与失败原因"], ["#/evidence", "项目证据"], ["#/handoffs?workCreate=1", "新建维护任务"]]),
    unifiedObservation(false),
    el("details", { class: "workspace-disclosure" }, el("summary", {}, "用量估价与样本"), usagePricingPanel()),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "传统设计记录 · " + heading),
      ...projects2.projects.length > probes.length ? [el("p", {}, `仅读取前 ${probes.length}/${projects2.projects.length} 个传统设计项目。`)] : [],
      rows.length ? el("ol", { class: "list" }, ...rows.map((row, index) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `${String(index + 1).padStart(2, "0")} · ${row.project.name}`),
          el(
            "small",
            {},
            `${row.task.kind} · 任务 ${row.task.state} · 第 ${row.task.attempt.attempt_no} 次 attempt ${row.task.attempt.state}`
          ),
          el(
            "small",
            {},
            `attempt ${row.task.attempt.attempt_id.slice(0, 12)} · 取消请求 ${row.task.cancel.requested ? "是" : "否"} · 宿主已确认 ${row.task.cancel.acknowledged ? "是" : "否"}`
          )
        ),
        el(
          "div",
          { class: "actions" },
          el("a", { href: "#/handoffs", class: "ghost-btn" }, "打开统一交接入口")
        )
      ))) : el("p", {}, missing ? "有项目的任务未读回，这里不把「没读到」写成「没有执行」。" : "服务端没有返回任何任务。")
    ),
    el(
      "p",
      { class: "eyebrow" },
      "本屏只读回，不提供重试、取消或重派；这些写动作在任务交接页按既有约束发起。"
    )
  );
}
function relatedViews(label2, entries) {
  return el(
    "nav",
    { class: "page-actions", "aria-label": label2 },
    ...entries.map(([href, title]) => el("a", { href, class: "ghost-btn" }, title))
  );
}
const BRAND_MODULES = ["Logo", "Color", "Typography", "Icon", "Graphic Language", "Templates", "Applications", "Assets"];
async function renderBrandSystems(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回设计系统…"));
  const systems = await apiOrEmpty("/design-systems", OFFLINE.designSystems);
  const filter = el("input", {
    type: "search",
    class: "input",
    id: "brand-system-filter",
    placeholder: "按名称或版本筛选"
  });
  const status = el("p", { role: "status", class: "muted" });
  const list = el("ul", { class: "list" });
  const unread = shapeNotice(systems) || disconnectedNotice(systems);
  function updateList() {
    const term = filter.value.trim().toLowerCase();
    const matches = systems.design_systems.filter((system) => `${system.name} ${system.title} ${system.version} v${system.version}`.toLowerCase().includes(term));
    status.textContent = unread ? "设计系统登记未读回" : `显示 ${matches.length} / ${systems.design_systems.length} 条`;
    list.replaceChildren(...matches.length ? matches.map((system) => el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, `${system.name} · ${system.title}`),
        el("small", {}, `证据级 ${system.evidence_level}`)
      ),
      el("span", { class: "tag info" }, `版本 ${system.version}`)
    )) : [unread || !term ? emptyLi(systems, "尚无登记设计系统", "通过项目中的设计层查看和绑定可用版本。") : el("li", { class: "list-item" }, "没有符合筛选条件的版本。")]);
  }
  filter.oninput = updateList;
  updateList();
  target.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el("div", {}, el("h2", {}, "品牌系统"), el("p", {}, "浏览登记版本；绑定在具体项目的设计层完成。")),
      relatedViews("品牌资源相关入口", [["#/projects", "打开项目与设计层"], ["#/knowledge?scope=prompt", "提示词库"]])
    ),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "设计系统登记"),
      el("label", {}, "筛选版本", filter),
      status,
      list
    ),
    el(
      "details",
      { class: "advanced" },
      el("summary", {}, "VI 模块与专家资源的接入范围"),
      el(
        "div",
        { class: "advanced-body" },
        el("p", {}, el("span", { class: "tag neutral" }, "仅分类参考"), " ", BRAND_MODULES.join(" · ")),
        el("p", {}, "目前没有独立的 VI 模块资产版本或跨项目专家档案接口；设计系统登记不表示相关资产获授权。")
      )
    ),
    ...shapeNoticeRows(systems)
  );
}
const JURY_CRITERIA = [
  { criterion_id: "brief-fit", weight: 0.25 },
  { criterion_id: "composition", weight: 0.25 },
  { criterion_id: "typography", weight: 0.2 },
  { criterion_id: "brand-system", weight: 0.15 },
  { criterion_id: "production", weight: 0.15 }
];
function juryCriteriaWith(assessments) {
  return JURY_CRITERIA.map((axis, index) => ({
    criterion_id: axis.criterion_id,
    weight: axis.weight,
    note: assessments[index]?.note ?? "",
    score: assessments[index]?.score ?? 0
  }));
}
const JURY_UNREADABLE = {
  schemaVersion: "design-lab/jury-readback/v1",
  records: [],
  verdict_count: 0,
  proposal_count: 0,
  current_verdicts: {},
  reviewable_versions: [],
  human_acceptance: "UNKNOWN"
};
function acceptanceFraction(data) {
  const accepted = data.accepted_versions;
  const total = data.reviewable_active_versions;
  if (typeof accepted !== "number" || typeof total !== "number") return "未读回";
  return `${accepted}/${total}`;
}
async function renderJuryReview(host) {
  host.replaceChildren(el("p", { class: "view-loading" }, "正在读回评审记录…"));
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const projectShape = shapeNotice(projects2);
  if (projectShape) {
    host.replaceChildren(el(
      "p",
      { class: "error" },
      `评审项目清单未读回：${projectShape}`
    ));
    return;
  }
  if (!projects2.projects.length) {
    host.replaceChildren(el(
      "p",
      { class: "view-hint" },
      "本机尚无项目：评审记录按项目保存，这里不能替某个项目宣称已验收。"
    ));
    return;
  }
  const picker = el("select", { class: "input", id: "jury-project" });
  for (const p of projects2.projects) picker.append(new Option(p.name, p.id));
  let generation = 0;
  const body = el("div", { class: "jury-body" });
  const load = async () => {
    const id2 = picker.value || projects2.projects[0].id;
    const selected = ++generation;
    const current = () => selected === generation && picker.value === id2;
    body.replaceChildren(el("p", { class: "view-loading", role: "status" }, "正在读回当前评审项目…"));
    try {
      const data = await apiOrEmpty(`/projects/${id2}/jury`, JURY_UNREADABLE);
      if (!current()) return;
      const shape = shapeNotice(data);
      body.replaceChildren(juryReadbackPanel(id2, data, async () => {
        if (current()) await load();
      }, shape));
    } catch (error) {
      if (!current()) return;
      body.replaceChildren(el("p", { class: "error", role: "alert" }, "当前项目评审未读回：" + errMsg(error)));
    }
  };
  picker.onchange = () => {
    void load();
  };
  host.replaceChildren(el("label", { class: "muted" }, "评审项目", picker), body);
  await load();
}
function juryReadbackPanel(projectId, data, reload, unread) {
  if (unread) {
    return el("div", {}, el(
      "p",
      { class: "error" },
      `评审读回不完整：${unread}。缺失字段不会被当作空集合或已验收。`
    ));
  }
  if (data.error) {
    return el(
      "p",
      { class: "error" },
      `评审未读回：${data.error}。未读回不等于无裁决，也不等于已验收。`
    );
  }
  const verdicts = Object.entries(data.current_verdicts ?? {});
  const list = el("ul", { class: "list" }, ...verdicts.length ? verdicts.map(([subject, record2]) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, String(record2["verdict"] ?? "未记录判定")),
      el("div", { class: "value-mono" }, subject),
      el("div", { class: "muted" }, String((record2["juror"] ?? {}).attestation ?? "无评审依据"))
    )
  )) : [emptyLi(
    data,
    "尚无人签署的裁决",
    "Agent 建议不计入验收，人工签署是唯一改变此处的途径。"
  )]);
  const summary = el(
    "p",
    { class: "view-hint" },
    `已签署 ${data.verdict_count ?? 0} · Agent 建议 ${data.proposal_count ?? 0} · 人工验收 ` + (data.human_acceptance === "ACCEPTED" ? "已接受" : "未接受") + `（当前版本 ${acceptanceFraction(data)}）`
  );
  return el(
    "div",
    {},
    summary,
    list,
    juryVerdictForm(projectId, data.reviewable_versions ?? [], reload)
  );
}
const ACCEPTANCE_TAGS = { ACCEPTED: "ok", NOT_ACCEPTED: "warn" };
function evidenceJuryColumn(data) {
  const heading = el("h3", {}, "人工评审裁决 · Human Jury");
  const unread = shapeNotice(data) || disconnectedNotice(data);
  if (unread) {
    return el(
      "div",
      { class: "panel" },
      heading,
      el(
        "p",
        { class: "error" },
        `${unread}；裁决未读回。未读回不等于无裁决，也不等于已验收。`
      )
    );
  }
  const verdicts = Object.entries(data.current_verdicts ?? {});
  const list = el("ul", { class: "list" }, ...verdicts.length ? verdicts.map(([subject, record2]) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, String(record2["verdict"] ?? "未记录判定")),
      // subject_ref and the artifact digest are long identifiers: their own row in
      // .value-mono, never inside the nowrap .tag pill.
      el("div", { class: "value-mono" }, subject),
      el("div", { class: "muted" }, String((record2["juror"] ?? {}).attestation ?? "无评审依据"))
    ),
    record2["kind"] ? el("span", { class: "tag info" }, en(String(record2["kind"]))) : ""
  )) : [emptyLi(
    data,
    "尚无人签署的裁决",
    "裁决需在预检 / QA 页由人签署后在此读回；Agent 建议不计入验收。"
  )]);
  const acceptance = typeof data.human_acceptance === "string" ? data.human_acceptance : "";
  const verdictCount = typeof data.verdict_count === "number" ? String(data.verdict_count) : "未读回";
  const proposalCount = typeof data.proposal_count === "number" ? String(data.proposal_count) : "未读回";
  return el(
    "div",
    { class: "panel" },
    heading,
    el(
      "p",
      { class: "view-hint" },
      `已签署 ${verdictCount} · Agent 建议 ${proposalCount} · 当前版本已接受 ${acceptanceFraction(data)}`
    ),
    el(
      "p",
      {},
      acceptance ? el(
        "span",
        { class: "tag " + (ACCEPTANCE_TAGS[acceptance] ?? "neutral") },
        en(acceptance)
      ) : el("span", { class: "tag neutral" }, "人工验收状态未读回"),
      el(
        "span",
        { class: "muted" },
        " · 人工验收是按项目当前版本算的，一条裁决不会替整个项目出证。"
      )
    ),
    list,
    el(
      "p",
      { class: "view-hint" },
      "本页只读回裁决，不签署、不改写：签署是 Human Gate，在预检 / QA 页执行。"
    )
  );
}
function juryVerdictForm(projectId, versions, reload) {
  const versionSelect = el("select", { class: "input", id: "jury-version" });
  versionSelect.append(new Option("选择被评审的版本", ""));
  for (const v of versions) {
    versionSelect.append(new Option(
      `${v.subject_ref} · ${v.artifact_sha256.slice(0, 12)}…`,
      v.subject_ref
    ));
  }
  const juror = el("input", {
    class: "input",
    id: "jury-juror",
    type: "text",
    placeholder: "评审人 id",
    autocomplete: "off"
  });
  const attestation = el("textarea", {
    class: "input",
    id: "jury-attestation",
    placeholder: "你在什么条件下看了这份产物（放大比例、屏幕、与参考的对比）"
  });
  const approve = el("input", {
    type: "radio",
    name: "jury-verdict",
    id: "jury-approve",
    value: "APPROVE"
  });
  const reject = el("input", {
    type: "radio",
    name: "jury-verdict",
    id: "jury-reject",
    value: "REJECT"
  });
  const evidence = el("textarea", {
    class: "input",
    id: "jury-evidence",
    placeholder: "拒绝时必填，一行一条依据"
  });
  const scores = JURY_CRITERIA.map((axis) => el("input", {
    class: "input",
    type: "number",
    id: `jury-score-${axis.criterion_id}`,
    min: "0",
    max: "5",
    step: "0.1",
    "aria-label": `${axis.criterion_id} 评分`
  }));
  const notes = JURY_CRITERIA.map((axis) => el("input", {
    class: "input",
    type: "text",
    id: `jury-note-${axis.criterion_id}`,
    placeholder: `${axis.criterion_id} 的评审说明`
  }));
  const outcome = el("p", { class: "view-hint", id: "jury-outcome" }, "");
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "jury-submit" },
    "签署裁决"
  );
  submit.onclick = () => {
    void (async () => {
      const chosen = versionSelect.value;
      const digest2 = versions.find((v) => v.subject_ref === chosen)?.artifact_sha256 ?? "";
      const verdict = approve.checked ? "APPROVE" : reject.checked ? "REJECT" : "";
      if (!chosen || !digest2) {
        outcome.textContent = "未签署：必须先选择被评审的版本，裁决不能指向凭记忆写出的摘要。";
        return;
      }
      if (!verdict) {
        outcome.textContent = "未签署：不接受任何默认判定。";
        return;
      }
      const invalid = scores.findIndex((node) => node.value === "" || Number(node.value) < 0 || Number(node.value) > 5);
      if (invalid >= 0) {
        outcome.textContent = `未签署：${JURY_CRITERIA[invalid].criterion_id} 分值缺失或超出 0-5。`;
        return;
      }
      if (verdict === "REJECT" && !evidence.value.trim()) {
        outcome.textContent = "未签署：拒绝必须写明依据，否则无法复核或申诉。";
        return;
      }
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/jury/verdict`, {
          schemaVersion: "design-lab/assurance-jury-record/v2",
          kind: "JURY_VERDICT",
          jury_record_id: "jury-" + Math.random().toString(16).slice(2, 34),
          subject_ref: chosen,
          artifact_sha256: digest2,
          juror: {
            juror_id: juror.value.trim(),
            kind: "HUMAN",
            members: [],
            attestation: attestation.value.trim()
          },
          criteria: juryCriteriaWith(scores.map((node, index) => ({
            score: Number(node.value),
            note: notes[index].value.trim()
          }))),
          verdict,
          decided_at: (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z"),
          supersedes: null,
          evidence_refs: evidence.value.split("\n").map((line) => line.trim()).filter(Boolean)
        });
        await reload();
        outcome.textContent = "已签署；下方列表为服务端读回。";
      } catch (error) {
        outcome.textContent = `未签署：${errMsg(error)}`;
      } finally {
        submit.disabled = false;
      }
    })();
  };
  return el(
    "details",
    { class: "advanced" },
    el("summary", {}, "签署人工裁决（写入项目状态，之后不可修改）"),
    el(
      "div",
      { class: "advanced-body" },
      versions.length ? el("p", { class: "view-hint" }, "版本与其摘要由服务端读回，不由人手写。") : el(
        "p",
        { class: "view-hint" },
        "该项目当前没有 ACTIVE 版本可评审；生产发布后此处才会出现候选。"
      ),
      el("label", {}, "被评审版本", versionSelect),
      el("label", {}, "评审人", juror),
      el("label", {}, "评审依据", attestation),
      el(
        "div",
        {},
        approve,
        el("label", { for: "jury-approve" }, "接受"),
        " ",
        reject,
        el("label", { for: "jury-reject" }, "拒绝")
      ),
      el("label", {}, "拒绝依据（拒绝时必填）", evidence),
      ...JURY_CRITERIA.flatMap((axis, index) => [
        el("label", {}, `${axis.criterion_id} · 分值 0-5（权重 ${axis.weight}）`, scores[index]),
        el("label", {}, `${axis.criterion_id} · 说明`, notes[index])
      ]),
      submit,
      outcome
    )
  );
}
const RIGHTS_UNREADABLE = {
  schemaVersion: "design-lab/rights-readback/v1",
  decisions: [],
  current_decisions: {},
  unapproved_scopes: [],
  ever_filed_scopes: [],
  scope_conflicts: [],
  name_checked_only: [],
  does_not_prove: []
};
const RIGHTS_CLEARANCE_TAGS = { CLEARED: "ok", NOT_REVIEWED: "warn" };
const RIGHTS_DECISION_TAGS = {
  DENIED: "bad",
  BLOCKED_BY_LICENSE: "bad",
  PENDING_REVIEW: "warn"
};
const RIGHTS_DECISION_SCHEMA_VERSION = "design-lab/rights-decision/v1";
function rightsCount(value) {
  return typeof value === "number" ? String(value) : "未读回";
}
function clearanceFraction(data) {
  if (typeof data.approved_scope_count !== "number" || typeof data.filed_scope_count !== "number")
    return "未读回";
  return `${data.approved_scope_count}/${data.filed_scope_count}`;
}
function unapprovedScopeSet(data) {
  return Array.isArray(data.unapproved_scopes) ? new Set(data.unapproved_scopes.map((row) => String(row?.use_scope ?? ""))) : null;
}
function rightsDecisionTagClass(scope, record2, unapproved) {
  if (unapproved === null) return "neutral";
  if (!unapproved.has(scope)) return "ok";
  return RIGHTS_DECISION_TAGS[String(record2?.decision ?? "")] ?? "warn";
}
function clearanceExplanation(data, clearance) {
  if (!clearance) return " · 服务端没有给出清算词，本页不替它补一个；未读回不等于未清算。";
  const filed = data.filed_scope_count;
  const outstanding = data.unapproved_scopes;
  if (typeof filed !== "number" || !Array.isArray(outstanding))
    return " · 分母未读回，所以这一行只转述清算词本身，不推断它站在多少个范围上。";
  if (filed === 0)
    return " · 该项目没有任何使用范围被提交过：这道门没有被问过，不是有人在等答复。 PENDING_REVIEW 只能由人提交产生，服务与页面都不会替没人问过的范围生成它。";
  if (outstanding.length)
    return ` · 已提交但未计入清算的范围：${outstanding.map((row) => `${row.use_scope}（${row.decision}）`).join("、")}。 这一行说的是"读起来未清算"，不是"正在等待审查"。`;
  return ' · 已提交的范围全部处于批准状态；清算只覆盖这些范围，见下方"本读回不证明"。';
}
function rightsScopeRows(data, emptyHint) {
  const scopes = Object.entries(data.current_decisions ?? {});
  const unapproved = unapprovedScopeSet(data);
  return el("ul", { class: "list" }, ...scopes.length ? scopes.map(([scope, record2]) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, scope),
      // A decision id and a license reference are long identifiers: their own
      // .value-mono row, never inside the nowrap .tag pill (UI-AUDIT-20261006).
      el(
        "div",
        { class: "value-mono" },
        `决定 ${String(record2?.decision_id ?? "未读回")}` + (record2?.license_ref ? ` · 许可 ${String(record2.license_ref)}` : "")
      ),
      el(
        "div",
        { class: "muted" },
        `决定人 ${String(record2?.decided_by ?? "未读回")}` + (record2?.decided_at ? ` · ${String(record2.decided_at)}` : " · 决定时间未读回") + (record2?.territory ? ` · 地域 ${String(record2.territory)}` : "")
      ),
      record2?.note ? el("div", { class: "view-hint" }, String(record2.note)) : ""
    ),
    el("span", {
      class: "tag " + rightsDecisionTagClass(scope, record2, unapproved)
    }, record2?.decision ? en(String(record2.decision)) : "决定词未读回")
  )) : [emptyLi(data, "尚无人签署的权利决定", emptyHint)]);
}
function rightsFacts(data) {
  const clearance = typeof data.rights_clearance === "string" ? data.rights_clearance : "";
  const states = data.decision_states && typeof data.decision_states === "object" ? Object.entries(data.decision_states) : [];
  const everCount = Array.isArray(data.ever_filed_scopes) ? data.ever_filed_scopes.length : null;
  const standingCount = Object.keys(data.current_decisions ?? {}).length;
  const nodes = [
    el(
      "p",
      { class: "view-hint" },
      `当前批准 ${clearanceFraction(data)} · 决定总数 ${rightsCount(data.decision_count)} · 曾提交过的范围 ${everCount === null ? "未读回" : String(everCount)} 个`
    ),
    el(
      "p",
      {},
      el(
        "span",
        { class: "tag " + (RIGHTS_CLEARANCE_TAGS[clearance] ?? "neutral") },
        clearance ? en(clearance) : "权利清算状态未读回"
      ),
      el("span", { class: "muted" }, clearanceExplanation(data, clearance))
    )
  ];
  if (everCount !== null && everCount > standingCount) {
    nodes.push(el(
      "p",
      { class: "view-hint" },
      `${everCount - standingCount} 个范围已不再出现在现行集合中（被后来的决定取代），清算只按现行集合计算。`
    ));
  }
  nodes.push(el(
    "p",
    { class: "muted" },
    states.length ? `现行决定按状态：${states.map(([word, count]) => `${word} ${count}`).join(" · ")}` : "状态计数未读回：响应没有给出 decision_states，本页不自行清点。"
  ));
  if (data.scope_conflicts.length) {
    nodes.push(el(
      "p",
      { class: "error" },
      `范围冲突 ${data.scope_conflicts.length} 项：` + data.scope_conflicts.map((row) => `${row.use_scope}（${(row.decision_ids ?? []).join("、")}）`).join("；") + '。同一范围带着多条未被取代的现行决定，这些范围的"当前权利立场"是不确定的；服务端取最新一条只是为了给出读回，不是替人裁决。'
    ));
  }
  if (data.name_checked_only.length) {
    nodes.push(el(
      "p",
      { class: "view-hint" },
      `仅按名字核查的范围 ${data.name_checked_only.length} 个：${data.name_checked_only.join("、")}。合同关闭属性，HTTP 提交带不进声明的 actor kind，所以这些行只证明署名不自称自动化，不证明是一只手敲的字。`
    ));
  }
  nodes.push(el(
    "div",
    { class: "rights-does-not-prove" },
    el(
      "p",
      { class: "muted" },
      `本读回不证明（由服务端自己列出，${data.does_not_prove.length} 条）：`
    ),
    ...data.does_not_prove.length ? data.does_not_prove.map((line) => el("p", { class: "view-hint" }, String(line))) : [el(
      "p",
      { class: "error" },
      "未读回：响应没有给出 does_not_prove，本页不替服务端省略它自己声明的限制。"
    )]
  ));
  return nodes;
}
const QUALIFICATION_EVIDENCE_LIMIT = 12;
async function runQualificationEvidence(host) {
  host.replaceChildren(el("p", { class: "view-loading" }, "正在读取本工作区的能力探测记录…"));
  try {
    const data = await apiOrEmpty("/v1/qualification-evidence", {});
    const unread = shapeNotice(data);
    const records = data.records;
    if (data.error || unread || !Array.isArray(records) || data.count !== records.length || typeof data.candidate_version !== "string") {
      host.replaceChildren(el(
        "p",
        { class: "error" },
        "能力探测记录未读回：" + (data.error || unread || "响应缺少一致的记录、计数或候选版本。")
      ));
      return;
    }
    const shown = records.slice(-QUALIFICATION_EVIDENCE_LIMIT).reverse();
    host.replaceChildren(
      el("p", {}, `共 ${records.length} 条记录 · 当前候选 ${data.candidate_version.slice(0, 12)}`),
      ...shown.map((record2) => el(
        "p",
        {},
        `${record2.capability_id} · ${record2.operation} · `,
        el("span", { lang: "en" }, String(record2.outcome)),
        ` · ${record2.data_origin} · ${record2.observed_at} · `,
        record2.matches_running_candidate === true ? "对应当前候选" : "候选版本不匹配"
      )),
      ...records.length > shown.length ? [el(
        "p",
        { class: "view-hint" },
        `其余 ${records.length - shown.length} 条未逐条列出。`
      )] : [],
      el("p", { class: "view-hint" }, "这里展示探测记录；当前资格仍由能力目录结合有效期、数据来源和授权判定。")
    );
  } catch (error) {
    const envelope = error.serviceEnvelope;
    const code = typeof envelope?.["error"] === "string" ? envelope["error"] : errMsg(error);
    host.replaceChildren(el("p", { class: "error" }, `能力探测记录未读回：${String(code)}。`));
  }
}
function qualificationEvidencePanel() {
  const output = el(
    "div",
    { class: "evidence-projection-outcome", id: "qualification-evidence-outcome" },
    el("p", { class: "view-hint" }, "尚未读取能力探测记录。")
  );
  const button2 = el(
    "button",
    { type: "button", class: "ghost-btn", id: "qualification-evidence-run" },
    "读取能力探测记录"
  );
  button2.onclick = () => {
    void runQualificationEvidence(output);
  };
  return el(
    "div",
    { class: "panel" },
    el("h3", {}, "AIWORKLAB 能力探测记录"),
    button2,
    output,
    el("p", { class: "view-hint" }, "来源 GET /api/v1/qualification-evidence。")
  );
}
function evidenceRightsColumn(data, unread) {
  const heading = el("h3", {}, "权利决定读回 · Human RIGHTS");
  if (unread) {
    return el(
      "div",
      { class: "panel" },
      heading,
      el(
        "p",
        { class: "error" },
        `${unread}；权利决定未读回。未读回不等于没有决定，也不等于已清算。`
      )
    );
  }
  if (data.error) {
    return el(
      "div",
      { class: "panel" },
      heading,
      el(
        "p",
        { class: "error" },
        `权利未读回：${String(data.error)}。未读回不等于没有决定，也不等于已清算。`
      )
    );
  }
  return el(
    "div",
    { class: "panel" },
    heading,
    ...rightsFacts(data),
    rightsScopeRows(data, "权利决定需在预检 / QA 页由人提交后在此读回；没有被提交过的范围不会出现在这里，也不会带任何默认状态。"),
    el(
      "p",
      { class: "view-hint" },
      "本页只读回决定与清算，不提交、不改写：提交是 Human Gate，在预检 / QA 页执行。权利门不代替质量、制作与发布门。"
    )
  );
}
function rightsReadbackPanel(projectId, data, reload, unread, outcome) {
  if (unread) {
    return el("div", {}, el(
      "p",
      { class: "error" },
      `权利读回不完整：${unread}。缺失字段不会被当作空集合或已清算。`
    ));
  }
  if (data.error) {
    return el(
      "p",
      { class: "error" },
      `权利未读回：${String(data.error)}。未读回不等于无决定，也不等于已清算。`
    );
  }
  return el(
    "div",
    {},
    ...rightsFacts(data),
    rightsScopeRows(data, "在下方提交一条决定后在此读回；未被提交过的范围没有默认状态。"),
    rightsDecisionForm(projectId, data, reload, outcome)
  );
}
const rightsIntents = /* @__PURE__ */ new Map();
let rightsIntentSession = "";
let rightsIntentView;
function rightsRecordMatches(row, payload) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const record2 = row;
  return Object.entries(payload).every(([key, value]) => value === null ? record2[key] == null : record2[key] === value);
}
function rightsDecisionForm(projectId, data, reload, outcome) {
  const vocabulary = Array.isArray(data.decision_vocabulary) ? data.decision_vocabulary : [];
  const scope = el("input", {
    class: "input",
    id: "rights-use-scope",
    type: "text",
    placeholder: "使用范围，例如 font-brandon-grotesk / client-photo-01",
    autocomplete: "off"
  });
  const signer = el("input", {
    class: "input",
    id: "rights-decided-by",
    type: "text",
    placeholder: "决定人（人的名字；自称 agent / model / system 的署名会被服务端拒绝）",
    autocomplete: "off"
  });
  const territory = el("input", {
    class: "input",
    id: "rights-territory",
    type: "text",
    placeholder: "可选：地域，例如 worldwide / cn-only"
  });
  const licenseRef = el("input", {
    class: "input",
    id: "rights-license-ref",
    type: "text",
    placeholder: "可选：许可文本的引用，例如 LICENSE-FILE:OFL.txt"
  });
  const note = el("textarea", {
    class: "input",
    id: "rights-note",
    placeholder: "可选：依据哪份文本、在什么范围内作出的判断"
  });
  const decisionInputs = vocabulary.map((word) => el("input", {
    type: "radio",
    name: "rights-decision",
    id: `rights-decision-${word}`,
    value: word
  }));
  const supersedes = el("select", { class: "input", id: "rights-supersedes" });
  const supersedeScopes = /* @__PURE__ */ new Map();
  supersedes.append(new Option("不替代：这是一条新的决定", ""));
  for (const [useScope, record2] of Object.entries(data.current_decisions ?? {})) {
    const previous = typeof record2?.decision_id === "string" ? record2.decision_id : "";
    if (!previous) continue;
    supersedeScopes.set(previous, useScope);
    supersedes.append(new Option(`${useScope} · ${previous}`, previous));
  }
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "rights-submit" },
    "提交权利决定"
  );
  if (!vocabulary.length) submit.disabled = true;
  if (rightsIntentSession !== token) {
    rightsIntents.clear();
    rightsIntentView = void 0;
    rightsIntentSession = token;
  }
  const session = token;
  const controls = [scope, signer, territory, licenseRef, note, supersedes, ...decisionInputs];
  const pending = () => rightsIntentSession === session && token === session ? rightsIntents.get(projectId) : void 0;
  const unresolved = (intent) => intent && ["submitting", "checking", "unknown", "retry-ready"].includes(intent.state);
  const update = () => {
    const intent = pending();
    const locked = unresolved(intent);
    for (const control of controls) control.disabled = Boolean(locked);
    submit.disabled = !vocabulary.length || intent?.state === "submitting" || intent?.state === "checking";
    submit.textContent = intent?.state === "unknown" ? "核对上一条提交" : intent?.state === "retry-ready" ? "按原编号重试" : "提交权利决定";
  };
  const intentLabel = (intent) => String(intent.payload.use_scope) + " · " + String(intent.payload.decision) + " · " + String(intent.payload.decision_id);
  const refresh2 = () => {
    const intent = pending();
    if (intent?.lastNotice) outcome.textContent = intent.lastNotice;
    else if (unresolved(intent)) outcome.textContent = "有待核对的原提交：" + intentLabel(intent) + "。新决定暂不可提交。";
    update();
  };
  rightsIntentView = { projectId, session, refresh: refresh2 };
  const sync = (intent) => {
    if (pending() !== intent) return;
    intent.lastNotice = outcome.textContent || "";
    update();
    const view = rightsIntentView;
    if (view?.projectId === projectId && view.session === session && view.refresh !== refresh2) view.refresh();
  };
  refresh2();
  const check = async (intent) => {
    intent.state = "checking";
    outcome.textContent = "正在核对原提交：" + intentLabel(intent) + "…";
    sync(intent);
    try {
      const read = await api(`/projects/${projectId}/rights`);
      if (read.project_id !== projectId || !Array.isArray(read.decisions) || read.decision_count !== read.decisions.length || read.error)
        throw new Error("权利决定台账缺少对应项目或完整记录。");
      const matches = read.decisions.filter((row) => row.decision_id === intent.payload.decision_id);
      if (matches.length === 1 && rightsRecordMatches(matches[0], intent.payload)) {
        intent.state = "recorded";
        const refreshed = await reload();
        outcome.textContent = "原决定编号及内容已读回；未重复提交。" + (intent.previousId ? " 替代关系需按项目记录另行核对。" : "") + (refreshed ? "" : " 当前面板刷新未完成。");
      } else if (!matches.length) {
        intent.state = "retry-ready";
        outcome.textContent = "台账暂未读到原编号（仍可能迟到）；仅可显式按原编号、原内容重试：" + intentLabel(intent) + "。不会创建新决定。";
      } else {
        intent.state = "unknown";
        outcome.textContent = "原编号与提交内容不符或不唯一；继续核对，不能重试或另签。";
      }
    } catch (error) {
      if (intent.state === "checking") intent.state = "unknown";
      outcome.textContent = "原提交仍待核对，未重发：" + errMsg(error);
    } finally {
      sync(intent);
    }
  };
  const post = async (intent) => {
    intent.state = "submitting";
    outcome.textContent = "提交中…";
    sync(intent);
    try {
      const reply = await api(`/projects/${projectId}/rights` + (intent.previousId ? `?supersedes=${encodeURIComponent(intent.previousId)}` : ""), intent.payload);
      if (!rightsRecordMatches(reply, intent.payload)) {
        intent.state = "unknown";
        intent.wasUnknown = true;
        outcome.textContent = "提交答复未确认原编号与内容；结果待核对，不是失败。";
        return;
      }
      intent.state = "recorded";
      const readback = await reload();
      outcome.textContent = readback ? "已提交一条权利决定；上方读回来自服务端，不是本页记住的输入。" : "服务端已返回提交回执；当前项目权利状态尚未读回，不能据此宣称已清算。";
    } catch (error) {
      const failure = error;
      const envelope = failure.serviceEnvelope;
      const code = typeof envelope?.error === "string" ? envelope.error : errMsg(error);
      const detail = typeof envelope?.detail === "string" ? envelope.detail : "";
      if (intent.state === "recorded") {
        outcome.textContent = "原提交已收到回执；当前面板刷新失败：" + code;
      } else if (!intent.wasUnknown && typeof failure.httpStatus === "number" && failure.httpStatus >= 400 && failure.httpStatus < 500 && failure.httpStatus !== 408 && typeof envelope?.error === "string") {
        intent.state = "refused";
        outcome.textContent = `未提交：${code}${detail ? ` —— ${detail}` : ""}。服务端没有写入任何决定；上方读回仍是提交之前的状态，不是这次的结论。`;
      } else {
        intent.state = "unknown";
        intent.wasUnknown = true;
        outcome.textContent = `提交结果待核对（不是失败）：${code}${detail ? ` —— ${detail}` : ""}。 原编号 ` + String(intent.payload.decision_id) + "；先核对，不自动重发。";
      }
    } finally {
      sync(intent);
    }
  };
  submit.onclick = () => {
    if (submit.disabled) return;
    void (async () => {
      const existing = pending();
      if (existing?.state === "unknown") {
        await check(existing);
        return;
      }
      if (existing?.state === "retry-ready") {
        await post(existing);
        return;
      }
      if (existing?.state === "submitting" || existing?.state === "checking") return;
      const useScope = scope.value.trim();
      const chosen = decisionInputs.find((node) => node.checked);
      const actor = signer.value.trim();
      if (!vocabulary.length) {
        outcome.textContent = "未提交：决定词表未读回（响应没有给出 decision_vocabulary），页面不替合同发明一个状态词。";
        return;
      }
      if (!useScope) {
        outcome.textContent = "未提交：必须先写明使用范围；一条决定要落在一个范围上，否则读回时没人知道它管什么。";
        return;
      }
      if (!chosen) {
        outcome.textContent = "未提交：没有选中任何决定词；权利门不接受页面替你猜的默认状态。";
        return;
      }
      if (!actor) {
        outcome.textContent = "未提交：决定人必须写明。权利门不由发起请求的人默认签署，服务端也会按名字拒绝自称自动化的署名。";
        return;
      }
      const previousId = supersedes.value;
      const previousScope = supersedeScopes.get(previousId) ?? "";
      if (previousId && previousScope && previousScope !== useScope) {
        outcome.textContent = `未提交：${previousId} 决定的是 ${previousScope}，与 ${useScope} 不是同一个使用范围；替代只能落在同一范围上，本页不发送注定被拒的请求。`;
        return;
      }
      const body = {
        schemaVersion: RIGHTS_DECISION_SCHEMA_VERSION,
        use_scope: useScope,
        decision: chosen.value,
        decided_by: actor,
        territory: territory.value.trim() || null,
        license_ref: licenseRef.value.trim() || null,
        note: note.value.trim() || null
      };
      const fingerprint = JSON.stringify([previousId, body]);
      if (existing?.fingerprint === fingerprint && existing.state === "recorded") {
        outcome.textContent = "该决定已收到回执或读回，未重复提交：" + intentLabel(existing) + "。";
        return;
      }
      const intent = existing?.fingerprint === fingerprint ? existing : {
        fingerprint,
        previousId,
        payload: {
          decision_id: "rights-" + Math.random().toString(16).slice(2, 34),
          ...body,
          decided_at: (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z")
        },
        state: "refused"
      };
      rightsIntents.set(projectId, intent);
      await post(intent);
    })();
  };
  return el(
    "details",
    { class: "advanced" },
    el("summary", {}, "提交权利决定（写入项目状态，之后不可修改，只能由新决定取代）"),
    el(
      "div",
      { class: "advanced-body" },
      el(
        "p",
        { class: "view-hint" },
        vocabulary.length ? `可用决定词由服务端合同给出：${vocabulary.join(" / ")}。` : "决定词表未读回：响应没有给出 decision_vocabulary，本表单不可提交。"
      ),
      el(
        "p",
        { class: "view-hint" },
        "一条决定只覆盖一个使用范围；PENDING_REVIEW 只有人选它才会出现，页面与服务端都不会替没人问过的范围生成它。一次点击提交一条。"
      ),
      el("label", {}, "使用范围", scope),
      el("div", {}, ...vocabulary.flatMap((word, index) => [
        decisionInputs[index],
        el("label", { for: `rights-decision-${word}` }, en(word))
      ])),
      el("label", {}, "决定人", signer),
      el("label", {}, "地域（可选）", territory),
      el("label", {}, "许可引用（可选）", licenseRef),
      el("label", {}, "说明（可选）", note),
      el("label", {}, "取代哪条现行决定（只列读回中出现过的）", supersedes),
      submit
    )
  );
}
async function renderRightsReview(host) {
  host.replaceChildren(el("p", { class: "view-loading" }, "正在读回权利决定…"));
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const projectShape = shapeNotice(projects2);
  if (projectShape) {
    host.replaceChildren(el(
      "p",
      { class: "error" },
      `权利项目清单未读回：${projectShape}`
    ));
    return;
  }
  if (!projects2.projects.length) {
    const offline = disconnectedNotice(projects2);
    host.replaceChildren(el(
      "p",
      { class: offline ? "error" : "view-hint" },
      offline ? "项目台账未读回，因此不能断言无项目，也不能替某个项目提交权利决定。" : "本机尚无项目：权利决定按项目保存，这里不能替不存在的项目宣称已清算。"
    ));
    return;
  }
  const picker = el("select", { class: "input", id: "rights-project" });
  for (const p of projects2.projects) picker.append(new Option(p.name, p.id));
  let outcome = el("p", { class: "view-hint", id: "rights-review-outcome" }, "");
  const outcomeHost = el("div", {}, outcome);
  const body = el("div", { class: "rights-body" });
  let generation = 0;
  const load = async () => {
    const id2 = picker.value || projects2.projects[0].id;
    const selected = ++generation;
    const current = () => selected === generation && (picker.value || projects2.projects[0].id) === id2;
    const selectedOutcome = outcome;
    body.replaceChildren(el("p", { class: "view-loading", role: "status" }, "正在读回当前项目的权利决定…"));
    try {
      const data = await apiOrEmpty(`/projects/${id2}/rights`, RIGHTS_UNREADABLE);
      if (!current()) return false;
      const shape = shapeNotice(data) || disconnectedNotice(data);
      if (!shape && !data.error && data.project_id !== id2) {
        body.replaceChildren(el("p", { class: "error", role: "alert" }, "权利读回项目与当前选择不符，未显示决定或提交表单。"));
        return false;
      }
      body.replaceChildren(rightsReadbackPanel(id2, data, async () => current() ? load() : false, shape, selectedOutcome));
      return !shape && !data.error;
    } catch (error) {
      if (current()) body.replaceChildren(el("p", { class: "error", role: "alert" }, "当前项目权利决定未读回：" + errMsg(error)));
      return false;
    }
  };
  picker.onchange = () => {
    outcome = el("p", { class: "view-hint", id: "rights-review-outcome" }, "");
    outcomeHost.replaceChildren(outcome);
    void load();
  };
  host.replaceChildren(el("label", { class: "muted" }, "权利项目", picker), outcomeHost, body);
  await load();
}
const RESEARCH_UNREADABLE = {
  schemaVersion: "design-lab/research-readback/v1",
  findings: [],
  current_findings: {},
  confidence_counts: {},
  does_not_prove: [],
  actor_kinds: {},
  unattributed_findings: []
};
function researchNumber(data, key) {
  const value = data[key];
  return typeof value === "number" ? String(value) : "未读回";
}
function researchFacts(data) {
  const verdict = data.research_verdict;
  const tagClass = verdict === null || verdict === void 0 ? "warn" : "info";
  const tags = Object.entries(data.confidence_counts ?? {});
  return el(
    "div",
    { class: "panel research-facts" },
    el("h3", {}, "研究结论读回"),
    el(
      "p",
      { class: "view-hint" },
      `共 ${researchNumber(data, "finding_count")} 条 · 现行 ${researchNumber(data, "current_finding_count")} 条 · 已被取代 ${researchNumber(data, "superseded_finding_count")} 条 · 有来源 ${researchNumber(data, "sourced_finding_count")} 条 · 无来源 ${researchNumber(data, "unsourced_finding_count")} 条 · 来源引用合计 ${researchNumber(data, "source_ref_total")} 个`
    ),
    el(
      "p",
      { class: "muted" },
      `来源字段名取自响应（${data.source_ref_field ?? "未读回"}），置信度计数来自服务端逐词表给出（含 0），标注数 ${researchNumber(data, "stated_confidence_count")}；未署名 ${researchNumber(data, "unattributed_findings")} 条。`
    ),
    tags.length ? el("div", {}, ...tags.flatMap(([word, count]) => [
      el(
        "span",
        { class: "tag " + (count ? "info" : "neutral") },
        en(word)
      ),
      el("span", { class: "muted" }, String(count))
    ])) : el("p", { class: "view-hint" }, "置信度计数未读回：响应没有给出 confidence_counts，本页不代替服务发明分类。"),
    el(
      "span",
      { class: "tag " + tagClass },
      verdict === null || verdict === void 0 ? "无完成判定词" : en(String(verdict))
    ),
    el(
      "p",
      { class: "view-hint" },
      data.research_verdict_note ?? "判定说明未读回：响应没有给出 research_verdict_note。"
    ),
    el(
      "p",
      { class: "muted" },
      `本面不证明设计质量（proves_design_quality=${String(data.proves_design_quality ?? "未读回")}），也不是知识导出（is_knowledge_export=${String(data.is_knowledge_export ?? "未读回")}）。`
    ),
    ...data.undeclared_disclaimer ? [el("p", { class: "view-hint" }, `未声明免责：${data.undeclared_disclaimer}`)] : [],
    el(
      "ul",
      { class: "list" },
      ...(data.does_not_prove ?? []).map((line) => el(
        "li",
        { class: "list-item" },
        el("span", {}, en(line))
      ))
    ),
    ...data.does_not_prove?.length ? [] : [el(
      "p",
      { class: "view-hint" },
      "本读回未给出 does_not_prove，因此无法说明这些数字不覆盖什么。"
    )]
  );
}
function researchFindingRows(data) {
  const current = data.current_findings ?? {};
  const findings = data.findings ?? [];
  if (!findings.length) {
    return el(
      "ul",
      { class: "list" },
      emptyLi(
        data,
        "本项目尚无已持久化的研究结论",
        "记录一条带来源的结论后在此读回；未读回不等于本项目没有结论。"
      )
    );
  }
  return el(
    "ul",
    { class: "list" },
    ...findings.map((record2) => {
      const id2 = typeof record2.finding_id === "string" ? record2.finding_id : "未读回";
      const superseded = !Object.prototype.hasOwnProperty.call(current, id2);
      const sources = Array.isArray(record2.sourceRefs) ? record2.sourceRefs : [];
      return el(
        "li",
        { class: "list-item" },
        el("span", {}, record2.claim ?? "结论正文未读回"),
        el("span", { class: "value-mono" }, id2),
        el(
          "span",
          { class: "tag " + (superseded ? "neutral" : "info") },
          superseded ? "已被取代" : "现行"
        ),
        el(
          "span",
          { class: "tag " + (record2.confidence ? "info" : "warn") },
          record2.confidence ? en(record2.confidence) : "未标注置信度"
        ),
        el(
          "span",
          { class: "muted" },
          sources.length ? `来源 ${sources.join(" · ")}` : "来源未读回"
        )
      );
    })
  );
}
function researchDecisionForm(projectId, data, reload, outcome) {
  const vocabulary = Array.isArray(data.confidence_vocabulary) ? data.confidence_vocabulary : [];
  const claim = el("textarea", {
    class: "input",
    id: "research-claim",
    maxlength: "4000",
    "aria-label": "研究结论正文"
  });
  const sources = el("input", {
    class: "input",
    id: "research-sources",
    maxlength: "2000",
    placeholder: "interview-07, bench-figma-2026-05",
    "aria-label": "支撑这条结论的来源引用，用逗号或空格分隔，至少一个"
  });
  const confidence = el("select", { class: "input", id: "research-confidence" });
  confidence.append(new Option("不标注（响应里就不会有这个字段）", ""));
  for (const word of vocabulary) confidence.append(new Option(word, word));
  const notRule = el("input", { type: "checkbox", id: "research-not-design-rule" });
  const supersedes = el("select", { class: "input", id: "research-supersedes" });
  supersedes.append(new Option("不替代：这是一条新的结论", ""));
  for (const id2 of Object.keys(data.current_findings ?? {})) {
    supersedes.append(new Option(id2, id2));
  }
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "research-submit" },
    "记录一条研究结论"
  );
  let findingId = "";
  let lastFingerprint = "";
  submit.onclick = () => {
    void (async () => {
      const text2 = claim.value.trim();
      const refs = sources.value.split(/[,\n\s]+/).map((part) => part.trim()).filter(Boolean);
      if (!text2) {
        outcome.textContent = "未提交：结论正文为空。页面不发送一条没有主张的记录。";
        return;
      }
      if (!refs.length) {
        outcome.textContent = "未提交：没有任何来源引用。一条没有来源的结论是猜测，服务端会拒绝（RESEARCH_SOURCE_REQUIRED），本页不替你补一个来源。";
        return;
      }
      const body = {
        claim: text2,
        sourceRefs: refs
      };
      if (confidence.value) body.confidence = confidence.value;
      if (notRule.checked) body.notDesignRule = true;
      const fingerprint = JSON.stringify(body);
      if (fingerprint !== lastFingerprint) {
        findingId = "rf-" + Math.random().toString(16).slice(2, 34);
        lastFingerprint = fingerprint;
      }
      const previous = supersedes.value;
      const payload = { ...body, finding_id: findingId };
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/research` + (previous ? `?supersedes=${encodeURIComponent(previous)}` : ""), payload);
        await reload();
        outcome.textContent = "已记录一条研究结论；上方读回来自服务端，不是本页记住的输入。这条结论不等于设计质量判定，也不等于知识导出。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何结论。";
      } finally {
        submit.disabled = false;
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel research-form" },
    el("h3", {}, "记录一条研究结论"),
    el(
      "p",
      { class: "view-hint" },
      "一条结论必须带至少一个来源引用；置信度只有你选了才会出现在记录里，页面不默认一个。这里写入的是工作输入，不是 Human Gate 裁决，也不会提升任何验收轴。"
    ),
    el("label", {}, "结论正文", claim),
    el("label", {}, "来源引用（至少一个）", sources),
    el("label", {}, "置信度（可选）", confidence),
    el("label", {}, "标注这不是一条设计规则（可选）", notRule),
    el("label", {}, "取代哪条现行结论（只列读回中出现过的）", supersedes),
    submit
  );
}
async function renderResearch(host) {
  host.replaceChildren(el("p", { class: "view-loading" }, "正在读回研究结论…"));
  const head = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "研究洞察"),
      el("p", {}, "按项目读回已持久化的研究结论与其来源覆盖；写入是工作输入，不是验收判定。")
    )
  );
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const projectShape = shapeNotice(projects2);
  if (projectShape) {
    host.replaceChildren(head, el("p", { class: "error" }, `研究项目清单未读回：${projectShape}`));
    return;
  }
  if (!projects2.projects.length) {
    const offline = disconnectedNotice(projects2);
    host.replaceChildren(head, el(
      "p",
      { class: offline ? "error" : "view-hint" },
      offline ? "项目台账未读回，因此不能断言无项目，也不能替某个项目记录结论。" : "本机尚无项目：研究结论按项目保存，这里不能替不存在的项目建立结论。"
    ));
    return;
  }
  const picker = el("select", { class: "input", id: "research-project" });
  for (const p of projects2.projects) picker.append(new Option(p.name, p.id));
  const outcome = el("p", { class: "view-hint", id: "research-review-outcome" }, "");
  const body = el("div", { class: "research-body" });
  const load = async () => {
    const id2 = picker.value || projects2.projects[0].id;
    const data = await apiOrEmpty(
      `/projects/${id2}/research`,
      RESEARCH_UNREADABLE
    );
    const shape = shapeNotice(data);
    body.replaceChildren(
      shape ? el("p", { class: "error" }, `研究读回形状异常：${shape}`) : researchFacts(data),
      researchFindingRows(data),
      researchDecisionForm(id2, data, load, outcome)
    );
  };
  picker.onchange = () => {
    void load().catch((error) => setStatus(errMsg(error), true));
  };
  host.replaceChildren(
    head,
    el("label", { class: "muted" }, "研究项目", picker),
    outcome,
    body
  );
  await load();
}
async function renderResearchView(target) {
  const findings = el("div", { id: "research-findings" });
  const library = el("div", { id: "capability-library" });
  target.replaceChildren(findings, library);
  await renderResearch(findings);
  await renderCapabilityLibrary(library);
}
async function renderPreflight(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在准备预检…"));
  const known = "DL-TP-20260914-DEEPSEEK-AUTHORITY-R1::DLDS-H020";
  const input = el("input", {
    id: "preflight-task-input",
    class: "input preflight-input",
    // The example used to live in the placeholder, where a placeholder cannot wrap:
    // at 1280 the field clipped it after the comma, so the format was visible and the
    // only concrete example was not. It moved into the result panel's first message.
    placeholder: "<TASKPACK>::<TASK_KEY>",
    maxlength: "200",
    "aria-label": "任务资源预检 ID，格式为任务包 ID::任务键"
  });
  const runBtn = el("button", { type: "button", class: "primary-btn", id: "preflight-run" }, "运行预检");
  const result = el(
    "div",
    { class: "panel preflight-result" },
    // Constructed empty, this rendered as a large blank bordered box, which reads as
    // a broken panel rather than as a result area waiting for a run.
    el(
      "p",
      { class: "view-hint" },
      "尚未运行预检。填写任务全 ID（形如 " + known + "），点「运行预检」后在此读回判定与资源清单。"
    )
  );
  const kpiGrid = el(
    "div",
    { class: "kpi-grid" },
    kpiCard("—", "登记资源", "运行预检后读回"),
    kpiCard("—", "阻塞资源", "运行预检后读回"),
    kpiCard("—", "判定", "READY / BLOCKED"),
    kpiCard("—", "机器范围", "运行预检后读回")
  );
  const setKpi = (index, value) => {
    const strong = kpiGrid.querySelectorAll(".kpi strong")[index];
    if (strong) strong.textContent = value;
  };
  const resetKpis = () => {
    for (let i = 0; i < 4; i += 1) setKpi(i, "—");
  };
  const runPreflight = async () => {
    const taskId = input.value.trim();
    if (!taskId) {
      resetKpis();
      result.replaceChildren(el("p", { class: "view-hint" }, "请先填写要预检的任务全 ID（<TASKPACK>::<TASK_KEY>）。"));
      return;
    }
    resetKpis();
    result.replaceChildren(el("p", { class: "view-loading" }, `正在读回 ${taskId} 的资源判定…`));
    try {
      const data = await api(`/task-preflight?task=${encodeURIComponent(taskId)}`);
      const blocked = data.blocked_resources.length;
      const noData = data.resources.length === 0;
      setKpi(0, String(data.resources.length));
      setKpi(1, String(blocked));
      setKpi(2, noData ? "—" : data.verdict);
      setKpi(3, data.machine_scope);
      result.replaceChildren(
        el(
          "span",
          { class: "tag " + (blocked ? "bad" : noData ? "warn" : "ok") },
          noData ? "无可判定资源" : data.verdict
        ),
        el(
          "span",
          { class: "muted" },
          `登记 ${data.registry_state} · 机器 ${data.machine_scope} · 权限 ${data.permissions.meaning}`
        ),
        noData ? el("p", { class: "view-hint" }, `该任务未解析到任何资源（登记状态 ${data.registry_state}）；没有可比对的资源，不给出 READY 判定。`) : blocked ? el("p", { class: "view-hint" }, `阻塞资源 ${blocked} 项：${data.blocked_resources.join(" · ")}。此预检只读回，不安装、不裁许可、不遍历外部根。`) : el("p", { class: "view-hint" }, "无阻塞资源。此为只读预检判定，不等同质量或 rights 验收。"),
        el(
          "div",
          {
            class: "table-wrap",
            tabindex: "0",
            role: "region",
            "aria-label": "预检资源表（可横向滚动）"
          },
          el(
            "table",
            { class: "table" },
            el("thead", {}, el("tr", {}, el("th", {}, "资源"), el("th", {}, "状态"), el("th", {}, "说明"))),
            el("tbody", {}, ...data.resources.map((row) => el(
              "tr",
              {},
              el("td", {}, row.ref),
              el("td", {}, el("span", { class: "tag info" }, row.state)),
              el("td", {}, row.meaning)
            )))
          )
        )
      );
    } catch (error) {
      resetKpis();
      result.replaceChildren(el("p", { class: "error" }, `预检未确认：${errMsg(error)}。服务端拒绝时未写入任何判定。`));
    }
  };
  runBtn.onclick = () => {
    void runPreflight().catch((error) => setStatus(errMsg(error), true));
  };
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "预检 / QA"),
      el("p", {}, "与 CLI doctor 同一读回源：只探测与报告，从不安装、从不接受许可、从不遍历外部根。")
    ),
    el(
      "div",
      { class: "page-actions" },
      runBtn
    )
  );
  const juryHost = el("div", { id: "jury-review" });
  const rightsHost = el("div", { id: "rights-review" });
  target.replaceChildren(
    pageHead,
    kpiGrid,
    el(
      "div",
      { class: "toolbar" },
      el("label", { class: "muted" }, "任务全 ID", input)
    ),
    result,
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "设计评审 · Human Jury"),
      el(
        "p",
        { class: "view-hint" },
        "与上方资源预检是两件事：这里读回的是人工签署的裁决，绑定到具体版本摘要。"
      ),
      juryHost
    ),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "权利决定 · Human RIGHTS"),
      el(
        "p",
        { class: "view-hint" },
        "与上方资源预检、人工评审都是不同的门：这里读回并提交的是一条使用范围上的许可立场。提交是 Human Gate，只在本页由人执行；证据系统只读回。"
      ),
      rightsHost
    )
  );
  await renderJuryReview(juryHost);
  await renderRightsReview(rightsHost);
}
function valueRow(label2, value, long, tagClass = "info") {
  return long ? el(
    "li",
    { class: "list-item value-row" },
    el("span", {}, label2),
    el("span", { class: "value-mono" }, value)
  ) : el(
    "li",
    { class: "list-item" },
    el("span", {}, label2),
    el("span", { class: "tag " + tagClass }, value)
  );
}
function axisValueText(value) {
  if (value === null || value === void 0) return "该记录无此字段";
  if (Array.isArray(value)) return value.length ? value.join("、") : "未分类";
  if (typeof value === "object") {
    const entries = Object.entries(value);
    return entries.length ? entries.map(([k, v]) => `${k}：${String(v)}`).join(" · ") : "未分类";
  }
  return String(value);
}
function capabilityDetail(c) {
  const axes = Object.entries(c.axes ?? {});
  return el(
    "details",
    { class: "capability-detail" },
    el("summary", {}, "能力详情 · 七轴、资格依据与许可前置"),
    el(
      "ul",
      { class: "list" },
      ...axes.map(([axis, value]) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, en(axis)),
          el("small", {}, axisValueText(value))
        )
      )),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "资格判定"),
          el("small", {}, c.qualified === null ? c.qualificationReason ?? "未判定" : `已判定为 ${String(c.qualified)}；证据 ${(c.qualificationEvidence ?? []).join("、") || "未列出"}`)
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "许可与权利"),
          el("small", {}, `${c.license ?? "无许可记录"}${c.licenseUrl ? ` · ${c.licenseUrl}` : ""}${c.rightsNotes ? ` · ${c.rightsNotes}` : ""}；许可分布不等于使用权，未审的素材不得进入正式交付。`)
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "证据级"),
          el("small", {}, c.evidenceLevel ? `${en(c.evidenceLevel)} · 证据级只说明观察强度，不等于设计质量或宿主可运行` : "未记录证据级")
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "反例与不适用"),
          el("small", {}, '仓内尚无按能力记录的失败样本或反例；没有记录就说没有记录，不把空白读成"没有已知问题"。')
        )
      )
    ),
    el("button", { type: "button", class: "primary-btn", disabled: "" }, "使用此能力"),
    el(
      "p",
      { class: "view-hint" },
      "此按钮当前禁用：把能力落成目标生成包属于 DL-UI-U05 / DL-FINAL-T10，接通之前它不该看起来可用。"
    )
  );
}
async function renderCapabilityLibrary(target, opts = {}) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回能力目录…"));
  const data = await apiOrEmpty("/capabilities", OFFLINE.capabilities);
  const rows = data.capabilities;
  const filter = el("input", {
    class: "input capability-filter",
    type: "search",
    id: "capability-filter",
    placeholder: "按 ID / 许可 / 域 / 处置 / 修订状态过滤",
    "aria-label": "能力目录过滤"
  });
  const shown = el("span", { class: "muted", id: "capability-shown" }, "");
  const body = el("tbody", {});
  const FACETS = [
    { field: "license", label: "许可" },
    { field: "disposition", label: "处置" },
    { field: "presence", label: "存在状态" },
    { field: "evidenceLevel", label: "证据级" }
  ];
  const ANY = "__any__";
  const NONE = "__none__";
  const facetPicks = FACETS.map((facet) => {
    const values = Array.from(new Set(rows.map((c) => c[facet.field]))).sort((a, b) => (a ?? "￿").localeCompare(b ?? "￿"));
    const select = el(
      "select",
      { class: "input", "aria-label": `按${facet.label}过滤` },
      el("option", { value: ANY }, `全部${facet.label}（${values.length} 个取值）`),
      ...values.map((v) => el("option", { value: v ?? NONE }, v ?? "无记录"))
    );
    return { field: facet.field, label: facet.label, select };
  });
  const axisFilled = (c, axis) => {
    const v = c.axes?.[axis];
    return Array.isArray(v) ? v.length > 0 : v !== void 0 && v !== null;
  };
  const TYPE_TAB_NOTE = '这一类与相邻两类都按 artifactTypes 轴分组，而本批读回里该轴没有任何取值，所以三类目前给的是同一个空集——不是三种各自量出来的"没有"。等人工分类补上取值后，各 tab 的归属由该轴自己的值决定，这里不替它猜词表。（三类的谓词是同一个，所以三个数字必然相等；这不是三种各自的读数。）';
  const ASSET_TABS = [
    { label: "全部资产", basis: "本批读回的全部记录", members: () => true, note: "" },
    {
      label: "可调用能力",
      basis: "qualified",
      // `qualified` is a verdict, and its domain is true / false / null ("未判定"). `!== null`
      // counted a record the service had explicitly judged NOT callable, so the one tab whose
      // whole purpose is "what can I actually call" listed the refusals beside the passes.
      // Only the affirmative value belongs here; `false` and `null` are two different refusals
      // and neither of them is availability.
      members: (c) => c.qualified === true,
      note: "这一类按资格判定字段计数，不按 kind：kind 说的是记录类型，可调用性说的是资格。只有 qualified === true 才算可调用；false（已判不合格）与 null（未判定）都不在这一类里，两者也不互相冒充。"
    },
    {
      label: "规范与方法",
      basis: "artifactTypes",
      members: (c) => axisFilled(c, "artifactTypes"),
      note: TYPE_TAB_NOTE
    },
    {
      label: "案例与参考",
      basis: "artifactTypes",
      members: (c) => axisFilled(c, "artifactTypes"),
      note: TYPE_TAB_NOTE
    },
    {
      label: "模板与配方",
      basis: "artifactTypes",
      members: (c) => axisFilled(c, "artifactTypes"),
      note: TYPE_TAB_NOTE
    }
  ];
  let tabPick = 0;
  const tabsBox = el("div", {
    class: "asset-tabs",
    role: "tablist",
    "aria-label": "资产类型"
  });
  const unreadReadback = () => Boolean(disconnectedNotice(data)) || shapeFieldMissing(data, "capabilities");
  const axisPopulated = (axis) => rows.some((c) => axisFilled(c, axis));
  const tabBadge = (t, n) => {
    if (unreadReadback()) return "未读回";
    if (t.basis === "artifactTypes" && !axisPopulated(t.basis)) return "未分类";
    return String(n);
  };
  const active = el("div", {
    class: "capability-active",
    id: "capability-active",
    "aria-label": "已选检索条件"
  });
  const chip = (label2, value, remove) => el(
    "span",
    { class: "capability-chip" },
    el("span", { class: "capability-chip-text" }, `${label2}：${value}`),
    el("button", {
      type: "button",
      class: "capability-chip-x",
      "aria-label": `移除条件 ${label2} ${value}`,
      title: `移除 ${label2}：${value}`,
      onclick: () => {
        remove();
        render();
      }
    }, "×")
  );
  const clearSearchOnly = () => {
    filter.value = "";
    for (const f of facetPicks) f.select.value = ANY;
  };
  const domainCondition = hashCondition(window.location.hash, "domain");
  const domainHit = (c) => domainCondition !== null && declaredDomains(c).includes(domainCondition);
  const renderActive = () => {
    const picked = [];
    const needleNow = (filter.value || "").trim();
    if (needleNow) {
      picked.push(chip("关键词", needleNow, () => {
        filter.value = "";
      }));
    }
    for (const f of facetPicks) {
      const v = f.select.value;
      if (v === ANY || v === "") continue;
      picked.push(chip(f.label, v === NONE ? "无记录" : v, () => {
        f.select.value = ANY;
      }));
    }
    if (domainCondition !== null) {
      picked.push(chip(
        "声明领域",
        domainCondition,
        () => {
          window.location.hash = capabilityHashForDomain(null);
        }
      ));
    }
    if (!picked.length) {
      active.replaceChildren(el(
        "span",
        { class: "muted" },
        "没有检索条件：下面显示的是这一批读回的全部记录。"
      ));
      return;
    }
    const matched = rows.filter(domainHit).length;
    const unclassified = rows.filter(domainsUnclassified).length;
    const domainNote = domainCondition === null ? [] : [
      el(
        "span",
        { class: "muted", id: "capability-domain-note" },
        `按声明领域过滤：本批读回 ${rows.length} 条里 ${matched} 条在 axes.domains 声明了 “${domainCondition}”，${rows.length - matched} 条没有（其中 ${unclassified} 条自己记着 domains 轴未分类；未分类不等于不属于）。`
      )
    ];
    active.replaceChildren(
      el("span", { class: "muted" }, `已选 ${picked.length} 项条件`),
      ...picked,
      el("button", {
        type: "button",
        class: "secondary",
        id: "capability-clear",
        onclick: () => {
          clearSearchOnly();
          render();
        }
      }, "清除检索条件"),
      ...domainNote
    );
  };
  const render = () => {
    const needle = (filter.value || "").trim().toLowerCase();
    const faceted = rows.filter((c) => (needle ? [
      c.id,
      c.license,
      c.domain,
      c.disposition,
      c.presence,
      c.revisionState,
      c.sourceType,
      c.evidenceLevel,
      c.upstreamOwner
    ].join(" ").toLowerCase().includes(needle) : true) && (domainCondition === null || domainHit(c)) && facetPicks.every((f) => {
      const want = f.select.value;
      if (want === ANY || want === "") return true;
      if (want === NONE) return c[f.field] === null || c[f.field] === void 0;
      return c[f.field] === want;
    }));
    const tab = ASSET_TABS[tabPick];
    const keep = faceted.filter(tab.members);
    tabsBox.replaceChildren(...ASSET_TABS.map((t, i) => el(
      "button",
      {
        type: "button",
        role: "tab",
        id: `asset-tab-${i}`,
        class: "asset-tab" + (i === tabPick ? " on" : ""),
        "aria-selected": i === tabPick ? "true" : "false",
        onclick: () => {
          tabPick = i;
          render();
        }
      },
      el("span", {}, t.label),
      el("small", {}, tabBadge(t, faceted.filter(t.members).length))
    )));
    const byId2 = /* @__PURE__ */ new Map();
    for (const c of keep) if (!byId2.has(c.id)) byId2.set(c.id, c);
    const unique = Array.from(byId2.values());
    const duplicates = keep.length - unique.length;
    body.replaceChildren(...unique.map((c) => el(
      "tr",
      {},
      el(
        "td",
        {},
        el("strong", {}, c.id),
        el("div", { class: "muted" }, `${c.kind} · ${c.sourceType ?? "未分类"}`),
        // The withdrawal instruction is part of the record, not an afterthought: the
        // plan asks for upgrade/withdraw with source references, and this is the
        // recorded path for exactly this candidate.
        c.removalPath ? el(
          "details",
          { class: "capability-withdraw" },
          el("summary", {}, "撤回路径"),
          el("p", { class: "mono" }, c.removalPath)
        ) : "",
        // DL-UI-U03: 详情随记录一起读回，不另开一页去猜。
        capabilityDetail(c),
        // R2 §5: 完整详情要有自己的地址，才谈得上"被重新找到"。行内展开是速览，
        // 这个按钮把地址换成本条记录的稳定 ID。
        el(
          "button",
          {
            type: "button",
            class: "secondary capability-open",
            "aria-label": `查看 ${c.id} 的完整详情`,
            onclick: () => {
              window.location.hash = capabilityDetailHash(c.id);
            }
          },
          "查看详情"
        )
      ),
      el("td", {}, c.license ?? "（无记录）"),
      el("td", {}, c.disposition ?? "—"),
      el("td", {}, c.presence ?? "—"),
      el("td", {}, el("span", {
        // A revision recovered by exact repository-path join is the only green here;
        // unresolved and not-verified are warnings, never blanks.
        class: "tag " + (c.revisionState === "VERIFIED" ? "ok" : "warn")
      }, en(c.revisionState)), c.revision ? el("div", { class: "mono" }, c.revision) : ""),
      el("td", {}, c.qualified === null ? el("span", { class: "tag neutral" }, "未判定") : el("span", { class: "tag info" }, String(c.qualified))),
      el("td", {}, c.evidenceLevel ? el(
        "span",
        { class: "tag " + (c.evidenceLevel === "E0" ? "warn" : "info") },
        en(c.evidenceLevel)
      ) : el("span", { class: "tag neutral" }, "未记录")),
      // Popularity is shown with its observation stamp and an explicit not-a-score
      // marker, per the taxonomy policy `popularityIsNotQuality`.
      el("td", {}, c.popularity ? el(
        "span",
        { class: "muted" },
        `★ ${c.popularity.stargazerCount ?? "—"} · fork ${c.popularity.forkCount ?? "—"} · ${c.popularity.observedAt?.slice(0, 10) ?? "未记时间"} · 非质量分`
      ) : el("span", { class: "muted" }, "未观测"))
    )));
    if (!unique.length) {
      const headline = unreadReadback() ? `${tab.label}：未读回` : `${tab.label}：本批读回里这一类没有命中记录`;
      const why = unreadReadback() ? "这一批没有读回能力记录（未连接，或响应没有给出 capabilities），所以这里既不是 0 条，也不是这一类没有资产。" : faceted.length === 0 ? `当前关键词与筛选组合下没有候选记录，所以这里说的是检索条件，不是这一类资产的有无。` : `${tab.label} 按 ${tab.basis} 计数；在其余条件剩下的 ${faceted.length} 条候选里，这个字段没有给出任何命中的记录。`;
      body.append(el(
        "tr",
        { class: "asset-empty" },
        el(
          "td",
          { colspan: String(TABLE_COLUMNS.length) },
          el("strong", {}, headline),
          el("p", { class: "view-hint" }, why),
          tab.note ? el("p", { class: "view-hint" }, tab.note) : ""
        )
      ));
    }
    shown.textContent = `显示 ${unique.length} / ${rows.length} 条` + (duplicates ? `（本组合下按 ID 去掉 ${duplicates} 条重复）` : "（按 ID 去重）");
    renderActive();
  };
  filter.oninput = () => {
    render();
  };
  for (const facet of facetPicks) facet.select.onchange = () => {
    render();
  };
  const TABLE_COLUMNS = [
    "能力",
    "许可",
    "处置",
    "存在状态",
    "修订",
    "资格判定",
    "证据级",
    "热度（非质量分）"
  ];
  const researchCard = CAPABILITY_REGISTRY.find((c) => c.capabilityId === "research-insights");
  const readiness = data.evidenceReadiness;
  const evidencePanel = readiness && Array.isArray(readiness.capabilities) ? el(
    "section",
    { class: "panel" },
    el("h3", {}, "设计能力有效证据"),
    el("p", { class: "view-hint" }, readiness.state === "NO_FUSION_BINDINGS" ? "当前检出尚未登记能力与复验证据的绑定。" : `证据读取状态 · ${readiness.state}`),
    el("ul", { class: "list" }, ...readiness.capabilities.map((row) => el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, row.title),
        el("small", {}, `历史 ${row.recordedLevel ?? "无记录"} · 当前 ${row.effectiveLevel} · 要求 ${row.requiredLevel}`)
      ),
      el("small", {}, row.requiresRequalification ? "需重新验证" : row.meetsFloor ? "达到证据要求" : "证据等级不足")
    )))
  ) : null;
  target.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", {}, "能力目录"),
        // The payload carries `unmeasuredMeans` for machines; the reader gets the same
        // rule in the page's own language, with the English state words left untranslated.
        // 状态词的含义各有归属：未判定 / NOT_VERIFIED / UNRESOLVED 由状态面那一屏解释，
        // 页头不再复述一遍判定规则；这里只说「空白不是 0」这一条读者最容易误读的事。
        el("p", {}, "来源锁、修订账与模型雷达的读回。空白不等于 0，未经验收的项标为未判定。")
      ),
      el("div", { class: "page-actions" }, shown)
    ),
    relatedViews("能力地图相关入口", [["#/domains", "按领域浏览"], ["#/tools", "工具与连接状态"], ["#/settings", "设置与本机诊断"]]),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, `能力记录（${data.counts.total}）`),
      el(
        "p",
        { class: "view-hint" },
        `许可分布 ${Object.entries(data.counts.byLicense).map(([k, v]) => `${k} ${v}`).join(" · ")}；修订 ${Object.entries(data.counts.byRevisionState).map(([k, v]) => `${k} ${v}`).join(" · ")}；资格判定 ${data.counts.qualificationVerdicts}（合格 ${data.counts.qualifiedTrue} / 不合格 ${data.counts.qualifiedFalse} / 未裁定 ${data.counts.qualificationNotAdjudicated}）。本视图不安装、不取证、不代签许可。`
      ),
      tabsBox,
      el(
        "div",
        { class: "project-picker capability-facets" },
        el("label", { class: "capability-filter" }, "关键词", filter),
        ...facetPicks.map((f) => el(
          "label",
          { class: "capability-filter" },
          f.label,
          f.select
        ))
      ),
      active,
      el(
        "div",
        {
          class: "table-wrap",
          tabindex: "0",
          role: "region",
          "aria-label": "能力目录表（可横向滚动）"
        },
        el(
          "table",
          { class: "table" },
          el("thead", {}, el(
            "tr",
            {},
            ...TABLE_COLUMNS.map((h) => el("th", {}, h))
          )),
          body
        )
      )
    ),
    ...evidencePanel ? [evidencePanel] : [],
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "分类轴现状"),
      el(
        "p",
        { class: "view-hint" },
        `已连接候选分类 ${data.classification?.joined ?? 0} / ${data.counts.total} 条。` + (data.classification?.unclassifiedAxes?.length ? `以下轴在候选分类账中全部为空，界面不代填：${data.classification.unclassifiedAxes.join("、")}。` : "所有已声明分类轴均有值。") + ` ${data.classification?.note ?? ""}`
      ),
      el(
        "p",
        { class: "view-hint" },
        "热度取自 GitHub 观测并带观测时间；策略明确 popularityIsNotQuality，因此它不参与排序或判定。"
      )
    ),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "研究结论"),
      el("p", { class: "view-hint" }, "研究结论已改为读本项目的持久化路由，在本页上方读回；这里保留登记表卡片本身，不再声称缺少路由。"),
      researchCard ? capabilityCard(researchCard) : el("p", { class: "view-hint" }, "（登记表无此项）")
    ),
    capabilityDrawer(rows, opts.openId ?? null),
    ...shapeNoticeRows(data)
  );
  render();
  if (opts.openId && typeof document !== "undefined" && typeof document.getElementById === "function") {
    const panel = document.getElementById("capability-drawer");
    if (panel && typeof panel.focus === "function") panel.focus();
  }
}
function capabilityDrawer(rows, openId) {
  if (!openId) return el("div", { class: "cap-drawer-slot", hidden: "" });
  const found = rows.find((c) => c.id === openId) ?? null;
  if (!found) {
    return el(
      "section",
      {
        class: "cap-drawer",
        id: "capability-drawer",
        tabindex: "-1",
        "aria-labelledby": "cap-drawer-title"
      },
      el("h3", { id: "cap-drawer-title" }, "详情地址指向的记录不在本批读回里"),
      stateBlock({
        kind: "unknown",
        title: "未找到该记录",
        weight: "neutral",
        producer: `#/capabilities/${openId} 不在本批 GET /api/capabilities 的 ${rows.length} 条读回里；地址本身合法，但记录身份以读回为准。`,
        next: "返回能力目录重选一条；不要按 ID 猜测这条能力的资格、许可或证据级。"
      }),
      el(
        "div",
        { class: "uif-row" },
        el("button", {
          type: "button",
          class: "secondary",
          onclick: () => {
            window.location.hash = "#/capabilities";
          }
        }, "返回能力目录")
      )
    );
  }
  const row = (label2, value) => el(
    "div",
    { class: "cap-drawer-row" },
    el("span", { class: "muted" }, label2),
    typeof value === "string" ? el("span", {}, value) : value
  );
  const panel = el(
    "section",
    {
      class: "cap-drawer",
      id: "capability-drawer",
      tabindex: "-1",
      "aria-labelledby": "cap-drawer-title"
    },
    el(
      "div",
      { class: "cap-drawer-head" },
      el("h3", { id: "cap-drawer-title" }, found.id),
      el("button", {
        type: "button",
        class: "secondary",
        id: "capability-drawer-close",
        onclick: () => {
          window.location.hash = "#/capabilities";
        }
      }, "返回能力目录")
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      `稳定 ID ${found.id} · 类型 ${found.kind} · 来源 ${found.sourceType ?? "未分类"}。这一面板与列表行读的是同一份记录，不是第二份台账；地址可以贴给别人，但对方看到的仍是那一批读回的内容。`
    ),
    row("领域", found.domain ? el("span", {}, found.domain) : el("span", { class: "tag neutral" }, "未分类")),
    row("资产类型", found.kind),
    row("能力范围 / 资格判定", found.qualified === null ? el("span", { class: "tag neutral" }, "未判定") : el("span", { class: "tag info" }, String(found.qualified))),
    el("p", { class: "uif-spec-note" }, found.qualificationReason ?? "资格依据：本条记录自带判定，无需补充理由。"),
    row("许可", found.license ?? "（无记录）"),
    row("处置 / 存在状态", `${found.disposition ?? "—"} · ${found.presence ?? "—"}`),
    row("修订", el(
      "span",
      {},
      el(
        "span",
        { class: "tag " + (found.revisionState === "VERIFIED" ? "ok" : "warn") },
        en(found.revisionState)
      ),
      found.revision ? el("span", { class: "mono" }, ` ${found.revision}`) : ""
    )),
    row("证据级", found.evidenceLevel ? el(
      "span",
      { class: "tag " + (found.evidenceLevel === "E0" ? "warn" : "info") },
      en(found.evidenceLevel)
    ) : el("span", { class: "tag neutral" }, "未记录")),
    row("热度（非质量分）", found.popularity ? `★ ${found.popularity.stargazerCount ?? "—"} · fork ${found.popularity.forkCount ?? "—"} · ${found.popularity.observedAt?.slice(0, 10) ?? "未记时间"}` : "未观测"),
    found.removalPath ? row("撤回路径", el("span", { class: "mono" }, found.removalPath)) : "",
    el("h4", {}, "分类轴"),
    el(
      "p",
      { class: "uif-spec-note" },
      '轴值来自候选分类账；为空的轴显示"未分类"而不是 0，也不由界面代填——填它是人工分类判断，属 DL-FINAL-T06 的验收内容。'
    ),
    el("ul", { class: "cap-drawer-axes" }, ...Object.entries(found.axes ?? {}).map(([axis, v]) => el("li", {}, `${axis} · ${axisValueText(v)}`))),
    el(
      "div",
      { class: "uif-row" },
      el("button", { type: "button", class: "primary-btn", disabled: "" }, "用于本次制作"),
      el(
        "span",
        { class: "theme-toggle-note" },
        "禁用：把这条 ID 与 revision 带进制作上下文属 DL-UI-U04/U05，接通前它不该看起来可点。"
      )
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      "本面板不宣称执行资格：分析、目标包生成、真实执行、原生工程交付与真人评审是不同结论，这里只读回记录里已有的字段。"
    )
  );
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") window.location.hash = "#/capabilities";
  });
  return panel;
}
const DOMAIN_TONE = {
  // VALIDATES is the only green, and it is green about structure. NOT_CHECKED is
  // deliberately warn rather than bad: no verdict was produced, which is not a failure.
  VALIDATES: "ok",
  INVALID: "bad",
  UNREADABLE: "bad",
  NOT_CHECKED: "warn"
};
const DOMAIN_UNREAD = "未读回";
const DOMAIN_UNDECLARED = "未声明";
function domainRead(value) {
  return value ? value : DOMAIN_UNREAD;
}
function domainDeclared(value) {
  return value === void 0 ? DOMAIN_UNREAD : value ?? DOMAIN_UNDECLARED;
}
function domainDependencies(values) {
  if (values === void 0) return DOMAIN_UNREAD;
  if (values === null) return DOMAIN_UNDECLARED;
  return values.length ? values.join(" / ") : "声明为空（无依赖）";
}
function domainVerdict(value) {
  return value === void 0 ? DOMAIN_UNREAD : en(value);
}
function domainTone(value) {
  return value === void 0 ? "warn" : DOMAIN_TONE[value] ?? "warn";
}
function domainPackRow(pack) {
  const go = domainDetailHash(pack.packId);
  const verdict = el(
    "span",
    { class: "tag " + domainTone(pack.validation) },
    domainVerdict(pack.validation)
  );
  return el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, pack.displayName ?? domainRead(pack.directory)),
      el("small", {}, `目录 ${domainRead(pack.directory)} · pack_id ${domainDeclared(pack.packId)} · 版本 ${domainDeclared(pack.version)} · 领域 ${domainDeclared(pack.domain)} · 清单 schema ${domainDeclared(pack.manifestSchemaVersion)} · 依赖 ${domainDependencies(pack.dependencies)}`)
    ),
    verdict,
    go ? el("button", {
      type: "button",
      class: "secondary",
      onclick: () => {
        window.location.hash = go;
      }
    }, "查看详情") : el("span", { class: "muted" }, "无独立地址：清单未声明 pack_id")
  );
}
function domainJoinRow(found, join) {
  if (join === null) {
    return el("span", { class: "muted" }, "列表页不读能力目录；只有打开某个域包的地址才做这次读回。");
  }
  if (join.state === "NOT_READ") {
    return el(
      "span",
      {},
      el("span", { class: "tag warn" }, "未读回"),
      ` ${join.why}。没有读到能力目录，就既不能说有几个关联，也不能说没有关联。`
    );
  }
  if (!found.domain) {
    return el(
      "span",
      {},
      el("span", { class: "tag neutral" }, "无关联键"),
      ` 该域包没有声明领域（pack_id 为 ${domainDeclared(found.packId)} 的清单里 domain 字段缺失），所以没有可查的关联键。这既不是"有 ${join.matched} 条"，也不是"该领域没有能力"。`
    );
  }
  if (join.matched > 0) {
    return el(
      "span",
      {},
      el("span", { class: "tag ok" }, `已接线 ${join.matched} 条`),
      ` 能力目录 ${join.records} 条读回里有 ${join.matched} 条在 axes.domains 声明 ${domainRead(found.domain)}；跳转只做地址切换。`
    );
  }
  if (join.records === 0) {
    return el(
      "span",
      {},
      el("span", { class: "tag warn" }, "目录为空"),
      ' 能力目录这次读回 0 条记录：这是目录本身为空，不能读成"该领域没有能力"。'
    );
  }
  if (join.unclassified >= join.records) {
    return el(
      "span",
      {},
      el("span", { class: "tag neutral" }, "还没有分类"),
      ` 能力目录 ${join.records} 条读回里，声明该领域的有 0 条；而 ${join.unclassified}/${join.records} 条的 domains 轴都在服务自己的未分类轴清单里 —— 这是"分类还没做"，不是"该领域没有能力"。补分类属 DL-FINAL-T06，不由界面猜测。`
    );
  }
  return el(
    "span",
    {},
    el("span", { class: "tag neutral" }, "无已接线关联"),
    ` 能力目录 ${join.records} 条里有 ${join.records - join.unclassified} 条已给出 domains 分类，其中声明 ${domainRead(found.domain)} 的为 0 条 —— 这是"没有已接线关联"，仍不等于"该领域没有能力"：能力目录只覆盖已登记的来源与模型。`
  );
}
function domainDrawer(packs, openId, join = null) {
  if (!openId) return el("div", { class: "cap-drawer-slot", hidden: "" });
  const found = packs.find((pack) => pack.packId === openId) ?? null;
  const row = (label2, value) => el(
    "div",
    { class: "cap-drawer-row" },
    el("span", { class: "muted" }, label2),
    typeof value === "string" ? el("span", {}, value) : value
  );
  if (!found) {
    return el(
      "section",
      {
        class: "cap-drawer",
        id: "domain-drawer",
        tabindex: "-1",
        "aria-labelledby": "domain-drawer-title"
      },
      el("h3", { id: "domain-drawer-title" }, "详情地址指向的域包不在本批读回里"),
      stateBlock({
        kind: "unknown",
        title: "未找到该域包",
        weight: "neutral",
        producer: `#/domains/${openId} 不在本批 GET /api/domains 的 ${packs.length} 个域包目录读回里；地址本身合法，但域包身份以读回为准。`,
        next: "返回域包登记重选一条；不要按 pack_id 猜测它的判定、版本或依赖。"
      }),
      el(
        "div",
        { class: "uif-row" },
        el("button", {
          type: "button",
          class: "secondary",
          onclick: () => {
            window.location.hash = "#/domains";
          }
        }, "返回域包登记")
      )
    );
  }
  const facts = [
    row("目录", el("span", { class: "mono" }, domainRead(found.directory))),
    row("pack_id", el("span", { class: "mono" }, domainDeclared(found.packId))),
    row("声明领域", domainDeclared(found.domain)),
    row("版本", domainDeclared(found.version)),
    row("清单 schema", el(
      "span",
      { class: "mono" },
      domainDeclared(found.manifestSchemaVersion)
    )),
    row("依赖", domainDependencies(found.dependencies)),
    row("结构判定", el(
      "span",
      { class: "tag " + domainTone(found.validation) },
      domainVerdict(found.validation)
    )),
    row("判定原因", found.validationErrors.length ? el("span", {}, found.validationErrors.join(" ｜ ") + (found.validationErrors.length < (found.validationErrorCount ?? 0) ? `（校验器共 ${found.validationErrorCount} 条，此处每条只取首行）` : "")) : found.validation === "VALIDATES" ? "校验器未给出问题条目（结构级 E1，不是领域能力验收）" : "校验器未给出逐条原因"),
    row("服务备注", found.note ?? "（服务未给备注）"),
    row("能力关联", domainJoinRow(found, join)),
    el(
      "div",
      { class: "cap-drawer-row" },
      el(
        "button",
        {
          type: "button",
          class: "secondary",
          id: "domain-view-capabilities",
          // The condition the tooltip promises travels with the jump. Before this the hash was a
          // bare `#/capabilities`, so the button said "filter by the declared domain" and then
          // showed the unfiltered library -- the one thing a reader could not check from here.
          onclick: () => {
            window.location.hash = capabilityHashForDomain(found.domain);
          },
          disabled: join && join.matched > 0 ? void 0 : "",
          title: join === null ? "列表页不读能力目录；打开某个域包的地址才会做第二次读回。" : join.state === "NOT_READ" ? `没读到能力目录：${join.why}。既不能说有几个关联，也不能说没有。` : join.matched > 0 ? `只做地址跳转，并把“声明领域 = ${found.domain}”带过去：能力目录按 axes.domains 过滤，不启动宿主、不改变资格。` : "没有可跳转的关联：该领域的分类还没接线（原因见上一行）。"
        },
        "按该领域查看能力"
      ),
      el(
        "span",
        { class: "muted" },
        "这一行的每个数字都来自本路由第二次读回 ",
        el("span", { class: "mono" }, domainRead("GET /api/capabilities")),
        "；关联键只用能力记录自己声明的 ",
        el("span", { class: "mono" }, domainRead("axes.domains")),
        "，不拿 capability.domain 的字符串巧合当关联。"
      )
    )
  ];
  const panel = el(
    "section",
    {
      class: "cap-drawer",
      id: "domain-drawer",
      tabindex: "-1",
      "aria-labelledby": "domain-drawer-title"
    },
    el(
      "div",
      { class: "cap-drawer-head" },
      el(
        "h3",
        { id: "domain-drawer-title" },
        found.displayName ?? domainRead(found.directory)
      ),
      el("button", {
        type: "button",
        class: "secondary",
        id: "domain-drawer-close",
        onclick: () => {
          window.location.hash = "#/domains";
        }
      }, "返回域包登记")
    ),
    ...facts,
    el(
      "p",
      { class: "view-hint" },
      "这里的每一项都来自 GET /api/domains 对这一个目录的读回；判定词来自仓内校验器 ",
      el("span", { class: "mono" }, domainRead("design-lab/scripts/verify_domain_pack_v2.py")),
      "。",
      en("VALIDATES"),
      " 只说明结构合规。"
    )
  );
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") window.location.hash = "#/domains";
  });
  return panel;
}
async function renderAutomationConnectors(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回自动化连接器登记…"));
  const answer = await apiOrEmpty(
    "/automation-connectors",
    OFFLINE.automationConnectors
  );
  const notice = shapeNotice(answer);
  const rows = answer.connectors ?? [];
  const counts = answer.counts;
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "自动化连接器"),
      el(
        "p",
        { class: "muted" },
        "查看登记、证据与启用状态；本页不调用连接器。"
      )
    ),
    el("div", { class: "page-actions" })
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(rows.length), "已登记连接器", "本项目注册表与投递包登记的条数"),
    kpiCard(String(counts.probed_by_design_lab), "本项目已探测", "为零就是说从未探测过，不是探测失败"),
    kpiCard(String(counts.enabled), "已启用", "owner 2026-10-28 未授权启用任何一个"),
    kpiCard(
      String(counts.native_tool_calls_executed),
      "原生工具调用",
      "本轮为零；包里逐条 nativeToolCalled:false"
    )
  );
  const table = el("ul", { class: "list" }, ...rows.map((row) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, row.id),
      el("small", {}, [
        row.transport ?? "传输未声明",
        row.design_lab_state,
        row.design_lab_enabled ? "已启用" : "未启用",
        row.activation === "NOT_ACTIVATED_BY_OWNER" ? "owner 明确不启用" : "未申请启用",
        row.handshaked_in_pack_evidence ? `包内证据：握手过，列得 ${row.tools_listed_in_pack_evidence ?? 0} 条工具` : "包内证据：未握手",
        row.same_named_project_adapters.length ? `同名既有注册行 ${row.same_named_project_adapters.length} 条（仅同名，未判定同一上游）` : "本项目此前没有同名注册行",
        `权利 ${row.rights}`
      ].join(" · "))
    ),
    el(
      "div",
      { class: "actions" },
      el(
        "span",
        { class: `tag ${row.design_lab_enabled ? "info" : "warn"}` },
        row.design_lab_enabled ? "已启用" : "未启用"
      )
    )
  )));
  const closed = el(
    "section",
    { class: "panel" },
    el("p", { class: "eyebrow" }, "NOT ACTIVATED"),
    el("h3", {}, "留在关闭位的"),
    el(
      "ul",
      { class: "items-stack" },
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "windows 桌面 UI 自动化"),
          el("small", {}, "受控 UI 自动化这一档本轮不启用；启用需要 owner 另给明确授权。")
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "真启动宿主软件 / 调用任何工具"),
          el("small", {}, "逐次的 Human Gate 决定；这一屏不提供该动作。")
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "包内 21 个真实公司名品牌模板"),
          el("small", {}, "商标与许可归属仍待 Rights gate，本轮只逐字节登记。")
        )
      )
    ),
    el(
      "p",
      { class: "view-hint" },
      `惰性隔离的第三方指令体（SKILL.md 等）读数：${answer.inert_instruction_blobs ?? "未读回"}；`,
      " 它们不进入本项目的指令面、prompt、工具发现或能力计数。"
    )
  );
  const claims = el(
    "section",
    { class: "panel" },
    el("p", { class: "eyebrow" }, "这一屏没有说的事"),
    el("ul", { class: "items-stack" }, ...(answer.claims_not_made ?? []).map((line) => el(
      "li",
      { class: "list-item" },
      el("div", {}, el("small", {}, line))
    ))),
    el(
      "p",
      { class: "view-hint" },
      "证据等级上限：",
      answer.evidence_ceiling || "未读回，因此本页不下等级结论。"
    )
  );
  target.replaceChildren(
    pageHead,
    ...notice ? [el("p", { class: "error", role: "alert" }, `未读回：${notice}`)] : [],
    el("section", { class: "panel connector-register" }, el("h3", {}, "连接器登记"), table),
    el(
      "details",
      { class: "workspace-disclosure" },
      el("summary", {}, "读回口径与未启用范围"),
      el("p", {}, answer.meaning, " · ", answer.unprobedMeans),
      el(
        "p",
        {},
        el("span", { class: "value-mono" }, `注册表 ${answer.registry_state}`),
        " · ",
        el("span", { class: "value-mono" }, `投递包 ${answer.pack_state}`)
      ),
      kpis,
      closed,
      claims
    )
  );
}
async function renderDomains(target, opts = {}) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回域包…"));
  const data = await apiOrEmpty("/domains", OFFLINE.domains);
  const packs = data.packs.map((pack) => ({
    ...pack,
    validationErrors: Array.isArray(pack.validationErrors) ? pack.validationErrors : []
  }));
  const tallies = data.counts.byValidation;
  const findings = packs.filter((pack) => pack.validation !== "VALIDATES");
  const judged = (state) => packs.filter((pack) => pack.validation === state).length;
  const truncated = findings.filter((pack) => pack.validationErrors.length < (pack.validationErrorCount ?? pack.validationErrors.length));
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "设计领域"),
      el(
        "p",
        { class: "muted" },
        "域包清单、身份与判定全部来自 ",
        el("span", { class: "mono" }, domainRead(data.root)),
        " 的服务端读回；判定由仓内校验器 ",
        el("span", { class: "mono" }, domainRead(data.checker.path)),
        " 逐包给出。",
        en("VALIDATES"),
        " 只表示结构（E1）合规：不是宿主运行、不是设计验收、也不是该领域能力已被认定。未声明与未读回是两件事，分开写。"
      )
    ),
    el("div", { class: "page-actions" })
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(packs.length), "域包目录", `${domainRead(data.root)} 读回`),
    kpiCard(String(judged("VALIDATES")), "结构校验通过", "校验器判定，E1 结构级"),
    kpiCard(String(judged("INVALID")), "校验不通过", "下方逐项列出校验器原因"),
    kpiCard(
      String(packs.length - judged("VALIDATES")),
      "未通过 / 无判定",
      "校验不通过、清单读不到或未产生判定，逐项见下方"
    )
  );
  const unavailable = [];
  if (data.rootState !== "PRESENT") {
    unavailable.push(`域包根 ${domainRead(data.root)} 的状态是 ${domainRead(data.rootState)}，没有目录被列出`);
  }
  if (data.checker.state !== "LOADED") {
    unavailable.push(`校验器 ${domainRead(data.checker.path)} 未能载入${data.checker.note ? `（${data.checker.note}）` : ""}，因此没有任何域包获得判定`);
  }
  const banner = unavailable.length ? [el("p", { class: "error" }, "未读回判定基础：" + unavailable.join("；") + "。")] : [];
  const entries = Object.entries(tallies);
  const tallyLine = el(
    "p",
    { class: "view-hint" },
    entries.length ? `判定分布（路由统计）：${entries.map(([state, count]) => `${state} ${count}`).join(" · ")}` : disconnectedNotice(data) ? "判定分布未读回：连接服务后才有计数。" : "判定分布为空：本次读回没有给出判定计数，逐包状态见上方列表"
  );
  const packList = el(
    "div",
    { class: "panel" },
    el("h3", {}, `域包登记（${packs.length}）`),
    el(
      "ul",
      { class: "list" },
      ...packs.length ? packs.map(domainPackRow) : [emptyLi(
        data,
        shapeFieldMissing(data, "packs") ? "未读回" : "尚无域包目录",
        shapeFieldMissing(data, "packs") ? "响应没有给出 packs，所以这一屏不是服务端答出来的空台账" : `${domainRead(data.root)} 下没有可读回的域包目录`
      )]
    ),
    tallyLine
  );
  const findingPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, `结构校验发现（${findings.length}）`),
    ...findings.length ? findings.map((pack) => el(
      "p",
      { class: "view-hint" },
      el("span", { class: "mono" }, domainRead(pack.directory)),
      " · ",
      domainVerdict(pack.validation),
      `：${pack.validationErrors.length ? pack.validationErrors.join(" ｜ ") : "（校验器未给出逐条原因）"}`,
      pack.validationErrors.length < (pack.validationErrorCount ?? 0) ? `（校验器共 ${pack.validationErrorCount} 条，此处每条只取首行）` : "",
      pack.note ? ` 备注：${pack.note}` : ""
    )) : [el(
      "p",
      { class: "view-hint" },
      data.checker.state === "LOADED" && data.rootState === "PRESENT" ? "本次读回的每个域包目录都通过结构校验；这不构成领域能力验收。" : "没有可报告的发现，因为判定基础本身未读回（见上方告警）。"
    )]
  );
  let join = null;
  if (opts.openId) {
    const caps = await apiOrEmpty("/capabilities", OFFLINE.capabilities);
    const unread = disconnectedNotice(caps) || shapeNotice(caps);
    const rows = Array.isArray(caps.capabilities) ? caps.capabilities : [];
    const slug = packs.find((pack) => pack.packId === opts.openId)?.domain ?? null;
    const unclassified = domainsUnclassified;
    join = unread ? {
      state: "NOT_READ",
      records: 0,
      matched: 0,
      unclassified: 0,
      // unread 现在可能只是状态词「未读回」（原因归顶部离线提示），也可能带 shapeNotice
      // 的缺字段清单——两者都是"没读到"，但只有后者需要逐字上屏。
      why: shapeNotice(caps) || "连接服务后才有记录。"
    } : {
      state: "READ",
      records: rows.length,
      matched: slug ? rows.filter((row) => declaredDomains(row).includes(slug)).length : 0,
      unclassified: rows.filter(unclassified).length,
      why: ""
    };
  }
  target.replaceChildren(
    pageHead,
    kpis,
    ...banner,
    domainDrawer(packs, opts.openId ?? null, join),
    packList,
    findingPanel,
    el(
      "p",
      { class: "view-hint" },
      `${domainRead(data.meaning)} ${domainRead(data.unmeasuredMeans)}` + (truncated.length ? `（其中 ${truncated.length} 项的校验原因按每条首行截断）` : "") + " 本页不安装、不生成、不改写域包，也不判定设计质量。"
    ),
    ...shapeNoticeRows(data)
  );
}
async function renderSettings(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回运行环境…"));
  const [env, catalog, knowledge] = await Promise.all([
    apiOrEmpty("/environment", OFFLINE.environment),
    apiOrEmpty("/models", OFFLINE.models),
    apiOrEmpty(
      "/knowledge-entries/search?limit=1",
      OFFLINE.knowledgeLibrary
    )
  ]);
  const catalogOffline = disconnectedNotice(catalog) || shapeNotice(catalog);
  const knowledgeOffline = disconnectedNotice(knowledge) || shapeNotice(knowledge);
  const environmentUnread = disconnectedNotice(env) || shapeNotice(env);
  const rows = [
    { label: "环境状态", value: env.status, long: false },
    { label: "诊断契约", value: env.schemaVersion, long: true },
    { label: "项目根", value: env.project_root, long: true },
    { label: "项目本地根", value: env.project_local_root, long: true },
    { label: "写入痕迹", value: `写入 ${env.write_trace} · 迁移 ${env.migration}`, long: false },
    { label: "代理配置", value: `${env.agent_profile.status} · ${env.agent_profile.writable ? "可写" : "不可写"}`, long: false }
  ];
  const writablePill = (writable) => el(
    "span",
    { class: "tag " + (writable ? "warn" : "info") },
    writable ? "声明可写（未探测）" : "只读"
  );
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "系统设置"),
      el("p", {}, "调整本机外观；模型、目标工具、导入和诊断信息保持只读。")
    ),
    relatedViews("设置相关入口", [["#/capabilities", "能力目录"], ["#/automation", "连接器登记"]])
  );
  const modelsPanel = el(
    "section",
    { class: "panel", id: "settings-models" },
    el("h3", {}, "模型服务"),
    ...catalogOffline ? [el("p", { class: "error" }, "模型候选、端点与资格计数都未读回。")] : [
      el(
        "ul",
        { class: "list" },
        valueRow("目录契约", catalog.schemaVersion, true),
        valueRow("观测时间", catalog.observed_at ?? "未记录", false),
        valueRow(
          "候选 / 可调用端点",
          `${catalog.counts.models} / ${catalog.counts.endpoints}`,
          false
        ),
        valueRow("合格本地模型", String(catalog.counts.qualified_local), false),
        valueRow("默认启用", String(catalog.counts.default_enabled_true), false),
        valueRow(
          "选择传输",
          `${catalog.selection.transport} · executed=${String(catalog.selection.executed)}`,
          true
        )
      ),
      el(
        "p",
        { class: "view-hint" },
        '选择按项目记录，记下的只是"谁在什么时候选了哪个"；它不代表加载、推理或发送。默认 fail-closed 与"用户能选"是两件事：选了也不改变合格状态。'
      )
    ],
    el(
      "div",
      { class: "kb-actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/models";
        }
      }, "打开模型选择")
    )
  );
  const targetProfilesPanel = el(
    "section",
    { class: "panel", id: "settings-target-profiles" },
    el("h3", {}, "目标工具档案"),
    // 2026-10-24 DL-KB-09/10：这一节此前写着"本服务没有档案路由，也没有可读回的档案行"。那句话
    // 当时是真的，现在不是：/api/target-profile-axes、/api/target-profiles（读与写）、
    // /api/target-profiles/{id} 与 …/validate 五条路由已经上线，屏上也真的在读它们。留着旧句
    // 会让下一会话错误地不信任远端已经存在的能力，所以改成按读回说话。
    el(
      "p",
      { class: "view-hint" },
      "目标工具档案在「目标组合」那一屏逐项显示。其中「本项目实测」本轮恒为空：没有任何外部产品或模型被运行过。"
    ),
    el(
      "div",
      { class: "kb-actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/target-profiles";
        }
      }, "打开目标组合"),
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/tools";
        }
      }, "创作工具现状"),
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/models";
        }
      }, "模型候选")
    )
  );
  const importPanel = el(
    "section",
    { class: "panel", id: "settings-import" },
    el("h3", {}, "导入更新"),
    el(
      "p",
      { class: "view-hint" },
      "知识条目的新增、修订、导入与「导入新版本并替代」都在知识与提示词库：导入只写本机服务、不抓取来源，旧版本保留不覆盖。"
    ),
    el(
      "p",
      { class: "view-hint" },
      '本服务没有联网更新或安装包通道；这一页不提供"检查更新"按钮，也不宣称有新版本。'
    ),
    el(
      "div",
      { class: "kb-actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/knowledge";
        }
      }, "打开知识与提示词库")
    )
  );
  const indexLine = knowledgeOffline ? el("p", { class: "error" }, "检索索引状态未读回。") : el(
    "p",
    {},
    `知识条目 ${knowledge.index.rows} 条 · 派生索引 ${knowledge.index.indexed} 行` + (knowledge.index.rebuilt_at ? ` · 上次重建 ${knowledge.index.rebuilt_at}` : "") + (knowledge.index.indexed === knowledge.index.rows ? "" : "（不完整，可在库内重建）")
  );
  const backupPanel = el(
    "section",
    { class: "panel", id: "settings-backup" },
    // 面板标题与首行不能再同名（此前两处都叫"环境状态"，读起来像重复）；标题说明这是
    // 哪一类信息，行内才是值。
    el("h3", {}, "备份与诊断"),
    environmentUnread ? el("p", { class: "error" }, "运行环境未完整读回，不能判定本机状态。") : el("ul", { class: "list" }, ...rows.map((r) => valueRow(
      r.label,
      r.value,
      r.long,
      r.label === "代理配置" ? "warn" : "info"
    ))),
    indexLine,
    el("p", {}, el("span", { class: "tag neutral" }, "备份未接入"), " 备份是文件系统操作，工作台不执行。")
  );
  const appearancePanel = document.documentElement?.getAttribute?.("data-palette") === "aiwork-v3" ? renderAppearancePanel() : null;
  const sections = [...appearancePanel ? [appearancePanel] : [], modelsPanel, targetProfilesPanel, importPanel, backupPanel];
  const diagnostics = el(
    "details",
    { class: "advanced" },
    el("summary", {}, "服务端路径诊断（默认收起）"),
    el(
      "div",
      { class: "advanced-body" },
      el(
        "div",
        { class: "three-col" },
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "项目根（服务声明可写，未探测）"),
          el(
            "ul",
            { class: "list" },
            ...Object.keys(env.roots).length ? Object.entries(env.roots).map(([name, root]) => el(
              "li",
              { class: "list-item" },
              el("div", {}, el("strong", {}, name), el("small", {}, root.path)),
              writablePill(root.writable)
            )) : [emptyLi(env, "尚无根登记", "服务未返回 roots")]
          )
        ),
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "外置输入（只读 · DECLARED_NOT_PROBED）"),
          el(
            "ul",
            { class: "list" },
            ...Object.keys(env.shared_inputs).length ? Object.entries(env.shared_inputs).map(([name, input]) => el(
              "li",
              { class: "list-item" },
              el("div", {}, el("strong", {}, name), el("small", {}, input.path)),
              el("span", { class: "tag info" }, input.status)
            )) : [emptyLi(env, "尚无外置输入", "服务未返回 shared_inputs")]
          )
        )
      )
    )
  );
  const privateNote = el("p", { class: "view-hint" }, "代理配置私有状态不可写：PRIVATE_NOT_INSPECTED · 不可写。本服务不读取、不打印任何凭据。");
  const labels = [...appearancePanel ? ["外观"] : [], "模型服务", "目标工具档案", "导入更新", "备份与诊断"];
  const v3 = appearancePanel !== null;
  const choose = (i, focus) => {
    sections.forEach((section2, n) => {
      if (v3) {
        section2.hidden = n !== i;
        if (n === i) buttons[n]?.setAttribute("aria-current", "true");
        else buttons[n]?.removeAttribute("aria-current");
      }
    });
    if (focus) {
      sections[i]?.focus({ preventScroll: true });
      if (!v3) sections[i]?.scrollIntoView({ block: "start" });
    }
  };
  const buttons = sections.map((section2, i) => {
    section2.tabIndex = -1;
    return el("button", {
      type: "button",
      class: "ghost-btn",
      "aria-controls": section2.id,
      onclick: () => choose(i, true)
    }, labels[i]);
  });
  const jump = el("nav", { class: "kb-actions settings-sections", "aria-label": "设置分区" }, ...buttons);
  if (v3) {
    backupPanel.append(diagnostics, privateNote);
    choose(0, false);
    target.replaceChildren(
      pageHead,
      el(
        "div",
        { class: "settings-workspace" },
        jump,
        el("div", { class: "settings-content" }, ...sections)
      ),
      ...shapeNoticeRows(env, catalog, knowledge)
    );
  } else {
    target.replaceChildren(
      pageHead,
      jump,
      el("div", { class: "two-col" }, modelsPanel, targetProfilesPanel),
      el("div", { class: "two-col" }, importPanel, backupPanel),
      diagnostics,
      privateNote,
      ...shapeNoticeRows(env, catalog, knowledge)
    );
  }
}
const KB_STRATEGY_MEANING = {
  BROWSE: "没有检索词，按写入时间从新到旧浏览",
  TRIGRAM: "全部检索词都由 FTS5 trigram 索引回答",
  SHORT_FALLBACK: "检索词短于 3 个字符，trigram 索引答不了，由子串回退命中",
  MIXED: "部分检索词由索引回答；索引答空或过短的词走子串回退"
};
const KB_FIELD_LABELS = {
  title: "标题",
  summary: "摘要",
  body: "正文",
  domain_tags: "领域标签",
  task_tags: "任务标签",
  target_tools: "目标工具"
};
function showCopyFallback(text2, note) {
  const area = el("textarea", {
    class: "input as-copy-fallback",
    rows: "6",
    readonly: "readonly"
  });
  area.value = text2;
  note.replaceChildren(el(
    "span",
    {},
    "浏览器没有允许写入剪贴板：文本已在下方展开并选中，按 Ctrl+C 复制。这只是复制，不是选用。"
  ), area);
  area.focus();
  area.select();
}
function kbTypeLabel(vocabulary, value) {
  return vocabulary.find((option2) => option2.value === value)?.label ?? value;
}
function kbTagList(raw) {
  return raw.split(/[,，、;；]/).map((value) => value.trim()).filter(Boolean);
}
function kbSourceRows(source) {
  return [
    valueRow("来源 ID", source.sourceId, true),
    valueRow("来源版本", source.version, false),
    valueRow("出处", source.origin, true),
    valueRow("作者", source.author, true),
    valueRow(
      "许可",
      source.license,
      false,
      source.license === "UNKNOWN" ? "neutral" : "info"
    ),
    valueRow(
      "许可状态",
      source.licenseStatus,
      false,
      source.licenseStatus === "reviewed" ? "ok" : source.licenseStatus === "reference-only" ? "warn" : "neutral"
    ),
    valueRow("允许用途", source.allowedUsage, true),
    valueRow("引用范围", source.citationScope, true),
    valueRow("观测时间", source.observedAt, false),
    valueRow("来源内容哈希", source.contentHash, true),
    valueRow(
      "核验状态",
      source.verification,
      false,
      source.verification === "UNVERIFIED" ? "warn" : "neutral"
    )
  ];
}
function kbReadbackVersion(detail, revision, doc) {
  if (revision === null || !doc || doc.knowledge_entry_id !== detail.knowledge_entry_id || doc.revision !== revision || typeof doc.body !== "string" || !/^sha256:[0-9a-f]{64}$/.test(doc.content_sha256)) return null;
  const rows = detail.revisions.filter((row) => row.revision === revision);
  return rows.length === 1 && rows[0].readable === true && rows[0].content_sha256 === doc.content_sha256 && rows[0].entry_type === doc.entry_type ? doc : null;
}
function kbEntryBlocks(doc, vocabulary, recommendedRevision) {
  return [
    el(
      "div",
      { class: "kb-badges kb-badges-start" },
      el("span", { class: "tag info" }, kbTypeLabel(vocabulary, doc.entry_type)),
      el(
        "span",
        { class: "tag " + (doc.revision === recommendedRevision ? "ok" : "neutral") },
        doc.revision === recommendedRevision ? "推荐版本" : "非推荐版本"
      ),
      el("span", { class: "tag neutral" }, `r${doc.revision}`)
    ),
    el("p", { class: "kb-body" }, doc.body),
    el(
      "ul",
      { class: "list" },
      valueRow("摘要", doc.summary, true),
      valueRow("适用场景", doc.applicability, true),
      valueRow("边界与反例", doc.limits, true),
      valueRow("领域标签", doc.domain_tags.join("、"), true),
      valueRow("任务标签", doc.task_tags.join("、"), true),
      valueRow("适用目标", doc.target_tools.join("、"), true),
      valueRow(
        "关联能力",
        doc.related_capability_ids.length ? doc.related_capability_ids.join("、") : "（无）",
        true
      ),
      valueRow("内容哈希", doc.content_sha256, true),
      valueRow("写入时间 / 记录人", `${doc.created_at} · ${doc.created_by}`, true),
      valueRow("取代", doc.supersedes ?? "（无）", true)
    )
  ];
}
const KB_JUDGEMENT_KIND_LABELS = {
  RECOMMENDATION: "推荐版本",
  SOURCE_STATE: "来源状态"
};
const KB_SOURCE_STATE_LABELS = { ACTIVE: "仍然有效", INVALID: "已失效" };
const REFERENCE_KIND_LABELS = {
  ASSET: "素材",
  BRIEF: "需求 Brief",
  DIRECTION: "方向",
  PROMPT_RESULT: "提示词结果",
  KNOWLEDGE: "知识条目"
};
function kbJudgementSentence(item) {
  if (!item) return "";
  const who = `${item.recorded_by} 于 ${item.recorded_at}`;
  if (item.kind === "RECOMMENDATION") return `推荐 r${item.revision} —— ${who}记下，理由：${item.reason}`;
  return `${KB_SOURCE_STATE_LABELS[item.value ?? ""] ?? en(item.value ?? "")}${item.replaced_by ? `，替代条目 ${item.replaced_by}` : ""} —— ${who}记下，理由：${item.reason}`;
}
function kbJudgementList(judgements) {
  return el("ul", { class: "list" }, ...judgements.map((item) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, KB_JUDGEMENT_KIND_LABELS[item.kind] ?? en(item.kind)),
      el("small", {}, kbJudgementSentence(item))
    ),
    el("span", { class: "tag neutral" }, item.judgement_id)
  )));
}
function kbJudgementPanel(detail, judge) {
  const basis = detail.recommendation_basis === "recorded-judgement" ? `当前推荐 r${detail.recommended_revision} 来自一次后来记下的判断，不是写入时的标记。` : detail.recommendation_basis === "written-flag" ? `当前推荐 r${detail.recommended_revision} 是写入那个版本时一起记下的标记；之后没有人改过。` : "当前没有推荐版本：没有人写下推荐，服务也不会自动排一个。";
  const source = detail.source_state ? `来源状态：${kbJudgementSentence(detail.source_state)}` : "来源状态没有人说过——「没有人说过」不等于「来源没问题」。";
  const revision = el(
    "select",
    {
      id: "kb-judge-revision",
      class: "input",
      "aria-label": "要推荐哪一个已存下的修订"
    },
    ...detail.revisions.map((row) => el(
      "option",
      { value: String(row.revision) },
      `r${row.revision} · ${row.title}${row.readable ? "" : " · JSON 不可读"}`
    ))
  );
  const preferred = detail.recommended_revision ?? detail.latest_revision;
  if (preferred !== null) revision.value = String(preferred);
  const reason = el("input", {
    id: "kb-judge-reason",
    class: "input",
    maxlength: "300",
    placeholder: "为什么改推荐这一版（必填）",
    "aria-label": "改推荐理由"
  });
  const decider = el("input", {
    id: "kb-judge-name",
    class: "input",
    maxlength: "80",
    placeholder: "记录人姓名（必填）",
    "aria-label": "推荐判断的记录人"
  });
  const recommendNotice = el("div", { role: "status", "aria-live": "polite" });
  const recommendSubmit = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "kb-judge-submit"
  }, "记录推荐判断");
  recommendSubmit.onclick = () => {
    if (!reason.value.trim()) {
      recommendNotice.replaceChildren(el(
        "p",
        { class: "error" },
        "判断必须写出理由：没有理由的排序，服务会直接拒绝。"
      ));
      return;
    }
    if (!decider.value.trim()) {
      recommendNotice.replaceChildren(el(
        "p",
        { class: "error" },
        "必须填上记录人：验收只接受具名真人，这一页不会替你铸造一个名字。"
      ));
      return;
    }
    recommendSubmit.disabled = true;
    recommendNotice.replaceChildren(el("p", { class: "view-loading" }, "正在记录…"));
    void (async () => {
      try {
        await judge({
          kind: "RECOMMENDATION",
          revision: Number(revision.value),
          value: null,
          replaced_by: null,
          reason: reason.value.trim(),
          recorded_by: decider.value.trim(),
          recorded_by_kind: "HUMAN"
        });
        recommendNotice.replaceChildren(el("p", {}, "已记下，正在按服务的答案读回这条判断。"));
      } catch (error) {
        recommendNotice.replaceChildren(el("p", { class: "error" }, `记录或读回失败：${errMsg(error)}`));
        recommendSubmit.disabled = false;
      }
    })();
  };
  const stateValue = el(
    "select",
    {
      id: "kb-source-value",
      class: "input",
      "aria-label": "来源现在的状态"
    },
    el("option", { value: "ACTIVE" }, KB_SOURCE_STATE_LABELS.ACTIVE),
    el("option", { value: "INVALID" }, KB_SOURCE_STATE_LABELS.INVALID)
  );
  const replacement = el("input", {
    id: "kb-source-replacement",
    class: "input",
    placeholder: "kentry-…（标记失效时必填：用哪一条替代）",
    "aria-label": "替代条目编号"
  });
  const sourceReason = el("input", {
    id: "kb-source-reason",
    class: "input",
    maxlength: "300",
    placeholder: "为什么这样判定（必填）",
    "aria-label": "来源判定理由"
  });
  const sourceDecider = el("input", {
    id: "kb-source-name",
    class: "input",
    maxlength: "80",
    placeholder: "记录人姓名（必填）",
    "aria-label": "来源判断的记录人"
  });
  const sourceNotice = el("div", { role: "status", "aria-live": "polite" });
  const sourceSubmit = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "kb-source-submit"
  }, "记录来源判断");
  sourceSubmit.onclick = () => {
    const invalid = stateValue.value === "INVALID";
    if (invalid && !replacement.value.trim()) {
      sourceNotice.replaceChildren(el(
        "p",
        { class: "error" },
        "标记失效必须写出替代条目的编号：一个打不开的替代不是替代，服务会拒绝。"
      ));
      return;
    }
    if (!sourceReason.value.trim() || !sourceDecider.value.trim()) {
      sourceNotice.replaceChildren(el(
        "p",
        { class: "error" },
        "理由与记录人都必填：这条判断只接受具名真人写明为什么。"
      ));
      return;
    }
    sourceSubmit.disabled = true;
    sourceNotice.replaceChildren(el("p", { class: "view-loading" }, "正在记录…"));
    void (async () => {
      try {
        await judge({
          kind: "SOURCE_STATE",
          revision: null,
          value: stateValue.value,
          replaced_by: invalid ? replacement.value.trim() : null,
          reason: sourceReason.value.trim(),
          recorded_by: sourceDecider.value.trim(),
          recorded_by_kind: "HUMAN"
        });
        sourceNotice.replaceChildren(el("p", {}, "已记下，正在按服务的答案读回这条判断。"));
      } catch (error) {
        sourceNotice.replaceChildren(el("p", { class: "error" }, `记录或读回失败：${errMsg(error)}`));
        sourceSubmit.disabled = false;
      }
    })();
  };
  return el(
    "div",
    { class: "kb-judgements" },
    el("h4", {}, "判断与来源状态（真人记录，不改写任何版本）"),
    el(
      "p",
      { class: "view-hint" },
      `${basis} ${source} 修订行是只追加的，所以「把推荐退回旧版本」只能靠这样一条记录表达：写下判断不会新增修订，也不会改动任何已存字节。`
    ),
    ...detail.judgements.length ? [kbJudgementList(detail.judgements)] : [el(
      "p",
      { class: "muted" },
      "尚无人工判断。需要时展开记录。"
    )],
    el(
      "details",
      { class: "kb-judge-disclosure" },
      el("summary", {}, "记录推荐与来源判断"),
      el(
        "div",
        { class: "kb-judge-grid" },
        el(
          "div",
          {},
          fieldRow("推荐哪一个已存版本", revision, "kb-judge-revision"),
          fieldRow("理由", reason, "kb-judge-reason"),
          fieldRow("记录人", decider, "kb-judge-name"),
          el("div", { class: "kb-actions" }, recommendSubmit),
          recommendNotice
        ),
        el(
          "div",
          {},
          fieldRow("来源状态", stateValue, "kb-source-value"),
          fieldRow("替代条目（仅失效时必填）", replacement, "kb-source-replacement"),
          fieldRow("理由", sourceReason, "kb-source-reason"),
          fieldRow("记录人", sourceDecider, "kb-source-name"),
          el("div", { class: "kb-actions" }, sourceSubmit),
          sourceNotice
        )
      )
    )
  );
}
function kbDetailPanel(detail, vocabulary, actions) {
  const current = kbReadbackVersion(detail, detail.latest_revision, detail.current);
  const recommended = kbReadbackVersion(detail, detail.recommended_revision, detail.recommended);
  const sameRevision = detail.recommended_revision !== null && detail.recommended_revision === detail.latest_revision;
  const headBadges = [
    el(
      "span",
      { class: "tag " + (detail.status === "ACTIVE" ? "ok" : "neutral") },
      en(detail.status)
    ),
    sameRevision ? el("span", { class: "tag ok" }, `最新 r${detail.latest_revision} · 推荐版本`) : el("span", { class: "tag info" }, `最新 r${detail.latest_revision ?? "？"}`)
  ];
  if (detail.recommended_revision === null) {
    headBadges.push(el("span", { class: "tag neutral" }, "无推荐版本"));
  } else if (!sameRevision) {
    headBadges.push(el("span", { class: "tag warn" }, `推荐 r${detail.recommended_revision}`));
  }
  const children = [
    el(
      "div",
      { class: "kb-detail-head" },
      el(
        "div",
        {},
        el("h3", {}, current ? current.title : `条目 ${detail.knowledge_entry_id}`),
        el("p", { class: "value-mono" }, detail.knowledge_entry_id)
      ),
      el("div", { class: "kb-badges" }, ...headBadges)
    )
  ];
  if (detail.superseded_by) {
    children.push(el(
      "p",
      { class: "view-hint" },
      "这条条目已被取代，取代它的是 ",
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => actions.open(detail.superseded_by)
      }, detail.superseded_by)
    ));
  }
  const versionHost = el("section", { class: "kb-version-content", "aria-label": "固定版本正文" });
  const latestButton = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "kb-view-latest",
    "aria-pressed": "true"
  }, `最新 r${detail.latest_revision ?? "？"}`);
  const oldButton = el(
    "button",
    {
      type: "button",
      class: "ghost-btn",
      id: "kb-view-recommended",
      "aria-pressed": "false"
    },
    `推荐版本 r${detail.recommended_revision}（不是最新 r${detail.latest_revision}）`
  );
  const distinct = detail.recommended_revision !== null && !sameRevision;
  function showVersion(doc, isLatest) {
    latestButton.setAttribute("aria-pressed", String(isLatest));
    oldButton.setAttribute("aria-pressed", String(!isLatest));
    if (!doc) {
      versionHost.replaceChildren(el(
        "p",
        { class: "error" },
        "版本正文未核对：未读取替代内容（不可读版本 " + detail.unreadable_count + " 个）。"
      ));
      return;
    }
    const blocks = kbEntryBlocks(doc, vocabulary, detail.recommended_revision);
    const copyNote = el("p", { class: "view-hint", role: "status", id: "kb-copy-status" });
    const copyButton = el(
      "button",
      { type: "button", class: "ghost-btn", id: "kb-copy-body" },
      `复制 r${doc.revision} 正文`
    );
    copyButton.onclick = () => {
      const text2 = doc.body;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text2).then(() => {
          copyNote.textContent = `已复制 r${doc.revision} 正文 ${text2.length} 个字符：这只是复制到剪贴板，没有发送任何东西，也没有改动条目。`;
        }, () => showCopyFallback(text2, copyNote));
        return;
      }
      showCopyFallback(text2, copyNote);
    };
    const actionsForVersion = isLatest ? [
      el("button", {
        type: "button",
        class: "primary-btn",
        onclick: () => actions.revise(doc)
      }, "修订为新版本"),
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => actions.importReplace(doc)
      }, "导入新版本并替代")
    ] : [];
    versionHost.replaceChildren(
      ...blocks,
      el("h4", {}, "来源与许可"),
      el("ul", { class: "list" }, ...kbSourceRows(doc.source)),
      el("div", { class: "kb-actions" }, ...actionsForVersion, copyButton),
      copyNote
    );
  }
  latestButton.onclick = () => showVersion(current, true);
  oldButton.onclick = () => showVersion(recommended, false);
  if (distinct) {
    children.push(el(
      "div",
      { class: "kb-version-switch", role: "group", "aria-label": "选择固定版本" },
      latestButton,
      oldButton
    ));
    children.push(el(
      "p",
      { class: "view-hint" },
      detail.recommendation_basis === "recorded-judgement" ? "推荐来自后来记下的判断，不是自动排序或写入时标记。" : "推荐来自写入时判断，不是自动排序。"
    ));
  }
  showVersion(current, true);
  children.push(versionHost);
  children.push(kbJudgementPanel(detail, actions.judge));
  children.push(el("h4", {}, "修订历史（旧版本保留，不覆盖）"));
  children.push(el("p", { class: "view-hint" }, "其他历史版本本次只读回元数据，不以最新正文替代。"));
  children.push(el("ul", { class: "list" }, ...detail.revisions.map((revision) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, `r${revision.revision} · ${revision.title}`),
      el(
        "small",
        {},
        `${revision.created_at} · ${revision.created_by}` + (revision.readable ? "" : " · 固定版本不可读")
      ),
      el("small", { class: "value-mono" }, revision.content_sha256)
    ),
    el(
      "div",
      { class: "kb-badges" },
      el(
        "span",
        { class: "tag " + (revision.revision === detail.recommended_revision ? "ok" : "neutral") },
        revision.revision === detail.recommended_revision ? "推荐" : "记录"
      )
    )
  ))));
  if (detail.unreadable_count) {
    children.push(el(
      "p",
      { class: "error" },
      `另有 ${detail.unreadable_count} 个版本行内容校验或解析失败；它们仍计入历史，不会被隐藏。`
    ));
  }
  if (detail.does_not_say.length) {
    children.push(el("h4", {}, "服务声明它没有说的话"));
    children.push(el("ul", { class: "list" }, ...detail.does_not_say.map((line) => el("li", { class: "list-item" }, line))));
  }
  return el("section", { class: "panel kb-detail-panel" }, ...children);
}
function knowledgeEntryFields(prefix, vocabulary, licenseStates, initial) {
  const entryType = el(
    "select",
    { id: `${prefix}-entry-type`, class: "input" },
    ...vocabulary.length ? vocabulary.map((option2) => el("option", { value: option2.value }, option2.label)) : [el("option", { value: "" }, "类型清单未读回")]
  );
  const title = el("input", {
    id: `${prefix}-title`,
    class: "input",
    maxlength: "160",
    placeholder: "例如：分镜拆解三步法"
  });
  const summary = el("input", {
    id: `${prefix}-summary`,
    class: "input",
    maxlength: "300",
    placeholder: "一句话说明它能解决什么问题"
  });
  const body = el("textarea", {
    id: `${prefix}-body`,
    class: "input",
    rows: "6",
    placeholder: "方法、步骤、提示词或配方正文"
  });
  const applicability = el("input", {
    id: `${prefix}-applicability`,
    class: "input",
    maxlength: "400",
    placeholder: "什么时候适用；留空则服务写 UNKNOWN"
  });
  const limits = el("input", {
    id: `${prefix}-limits`,
    class: "input",
    maxlength: "400",
    placeholder: "边界、反例与失败条件；留空则服务写 UNKNOWN"
  });
  const domainTags = el("input", {
    id: `${prefix}-domains`,
    class: "input",
    placeholder: "例如：film、brand"
  });
  const taskTags = el("input", {
    id: `${prefix}-tasks`,
    class: "input",
    placeholder: "例如：storyboard、naming"
  });
  const targetTools = el("input", {
    id: `${prefix}-targets`,
    class: "input",
    placeholder: "例如：photoshop、figma"
  });
  const related = el("input", {
    id: `${prefix}-related`,
    class: "input",
    placeholder: "capability id，逗号分隔（可选）"
  });
  const sourceId = el("input", {
    id: `${prefix}-source-id`,
    class: "input",
    maxlength: "200",
    placeholder: "例如：internal-style-guide"
  });
  const sourceVersion = el("input", {
    id: `${prefix}-source-version`,
    class: "input",
    maxlength: "120",
    placeholder: "例如：2026-10"
  });
  const sourceOrigin = el("input", {
    id: `${prefix}-source-origin`,
    class: "input",
    maxlength: "400",
    placeholder: "路径或 URL（服务不会去抓取）"
  });
  const sourceAuthor = el("input", {
    id: `${prefix}-source-author`,
    class: "input",
    maxlength: "200",
    placeholder: "原作者或机构"
  });
  const license = el("input", {
    id: `${prefix}-license`,
    class: "input",
    maxlength: "120",
    placeholder: "例如：CC-BY-4.0；留空则 UNKNOWN"
  });
  const licenseStatus = el(
    "select",
    { id: `${prefix}-license-status`, class: "input" },
    ...licenseStates.length ? licenseStates.map((state) => el("option", { value: state }, state)) : [el("option", { value: "" }, "许可状态清单未读回")]
  );
  if (!initial && licenseStates.includes("unknown")) licenseStatus.value = "unknown";
  const allowedUsage = el("input", {
    id: `${prefix}-allowed-usage`,
    class: "input",
    maxlength: "400",
    placeholder: "允许的用途范围"
  });
  const citationScope = el("input", {
    id: `${prefix}-citation-scope`,
    class: "input",
    maxlength: "400",
    placeholder: "引用范围（内部 / 署名 / 不可转引）"
  });
  const author = el("input", {
    id: `${prefix}-author`,
    class: "input",
    maxlength: "120",
    placeholder: "你的名字或代号（必填，服务不持有身份）"
  });
  const recommended = el("input", { type: "checkbox", id: `${prefix}-recommended` });
  const setIf = (input, value) => {
    if (value && value !== "UNKNOWN") input.value = value;
  };
  if (initial) {
    title.value = initial.title;
    summary.value = initial.summary;
    body.value = initial.body;
    setIf(applicability, initial.applicability);
    setIf(limits, initial.limits);
    setIf(domainTags, initial.domain_tags.join("、"));
    setIf(taskTags, initial.task_tags.join("、"));
    setIf(targetTools, initial.target_tools.join("、"));
    setIf(related, initial.related_capability_ids.join("、"));
    setIf(sourceId, initial.source.sourceId);
    setIf(sourceVersion, initial.source.version);
    setIf(sourceOrigin, initial.source.origin);
    setIf(sourceAuthor, initial.source.author);
    setIf(license, initial.source.license);
    setIf(allowedUsage, initial.source.allowedUsage);
    setIf(citationScope, initial.source.citationScope);
    if (vocabulary.some((option2) => option2.value === initial.entry_type))
      entryType.value = initial.entry_type;
    if (licenseStates.includes(initial.source.licenseStatus))
      licenseStatus.value = initial.source.licenseStatus;
    recommended.checked = initial.recommended;
  } else {
    recommended.checked = true;
  }
  const element = el(
    "div",
    { class: "two-col kb-form-fields" },
    fieldRow("类型", entryType, `${prefix}-entry-type`),
    fieldRow("标题（必填）", title, `${prefix}-title`),
    fieldRow("一句话用途（必填）", summary, `${prefix}-summary`),
    fieldRow("适用目标（逗号分隔）", targetTools, `${prefix}-targets`),
    fieldRow("领域标签（逗号分隔）", domainTags, `${prefix}-domains`),
    fieldRow("任务标签（逗号分隔）", taskTags, `${prefix}-tasks`),
    el(
      "div",
      { class: "kb-span" },
      fieldRow("正文（必填）", body, `${prefix}-body`)
    ),
    el(
      "div",
      { class: "kb-span" },
      fieldRow("适用场景（可选）", applicability, `${prefix}-applicability`)
    ),
    el(
      "div",
      { class: "kb-span" },
      fieldRow("边界与反例（可选）", limits, `${prefix}-limits`)
    ),
    fieldRow("来源 ID", sourceId, `${prefix}-source-id`),
    fieldRow("来源版本", sourceVersion, `${prefix}-source-version`),
    fieldRow("出处（路径或 URL）", sourceOrigin, `${prefix}-source-origin`),
    fieldRow("来源作者", sourceAuthor, `${prefix}-source-author`),
    fieldRow("许可", license, `${prefix}-license`),
    fieldRow("许可状态", licenseStatus, `${prefix}-license-status`),
    fieldRow("允许用途", allowedUsage, `${prefix}-allowed-usage`),
    fieldRow("引用范围", citationScope, `${prefix}-citation-scope`),
    el(
      "div",
      { class: "kb-span" },
      fieldRow("关联能力 ID（逗号分隔，可选）", related, `${prefix}-related`)
    ),
    el(
      "div",
      { class: "kb-span" },
      fieldRow("记录人（必填）", author, `${prefix}-author`)
    ),
    fieldRow("标记为推荐版本", recommended, `${prefix}-recommended`)
  );
  return {
    entryType,
    title,
    summary,
    body,
    applicability,
    limits,
    domainTags,
    taskTags,
    targetTools,
    related,
    sourceId,
    sourceVersion,
    sourceOrigin,
    sourceAuthor,
    license,
    licenseStatus,
    allowedUsage,
    citationScope,
    author,
    recommended,
    element
  };
}
function knowledgeFormPanel(kind, vocabulary, licenseStates, initial, replaceId, onWritten, onCancel, promptOnly = false) {
  const prefix = kind === "create" ? "kb-new" : kind === "revise" ? "kb-revise" : "kb-import";
  const fields = knowledgeEntryFields(prefix, vocabulary, licenseStates, initial);
  if (promptOnly) {
    fields.entryType.value = vocabulary.some((row) => row.value === "PROMPT") ? "PROMPT" : "";
    fields.entryType.disabled = true;
  }
  const supersedes = el("input", {
    id: `${prefix}-supersedes`,
    class: "input",
    placeholder: "kentry-…（可选：这条导入替代哪一条）"
  });
  if (replaceId) supersedes.value = replaceId;
  const notice = el("div", { role: "status", "aria-live": "polite" });
  const submit = el(
    "button",
    { type: "button", class: "primary-btn" },
    kind === "revise" ? `提交 r${(initial?.revision ?? 0) + 1}` : kind === "import" ? "导入并读回" : "写入并读回"
  );
  const cancel = el("button", {
    type: "button",
    class: "ghost-btn",
    id: `${prefix}-cancel`,
    onclick: onCancel
  }, "取消");
  const heading = kind === "create" ? promptOnly ? "新增提示词" : "新增条目" : kind === "revise" ? `修订 r${initial?.revision ?? "？"} → r${(initial?.revision ?? 0) + 1}` : "从文件导入";
  const caption = kind === "create" ? "编号由服务生成（kentry-…）；写入后立即读回。来源核验状态永远是 UNVERIFIED——保存不等于核验。" : kind === "revise" ? "旧版本保留，当前版本是最大修订号；提交会带上读到的 expected_revision，冲突时服务拒绝而不是覆盖。" : "同一来源 ID + 版本的同内容再导入返回 DUPLICATE（不写）；不同版本并存，结果里会列出 related_entries。导入不抓取来源。";
  const collect = () => {
    const source = {};
    const fromInput = (key, input) => {
      const value = input.value.trim();
      if (value) source[key] = value;
    };
    fromInput("sourceId", fields.sourceId);
    fromInput("version", fields.sourceVersion);
    fromInput("origin", fields.sourceOrigin);
    fromInput("author", fields.sourceAuthor);
    fromInput("license", fields.license);
    fromInput("allowedUsage", fields.allowedUsage);
    fromInput("citationScope", fields.citationScope);
    if (fields.licenseStatus.value) source.licenseStatus = fields.licenseStatus.value;
    return {
      entry_type: fields.entryType.value,
      title: fields.title.value.trim(),
      summary: fields.summary.value.trim(),
      body: fields.body.value.trim(),
      // Both keys always go on the wire. The create route demands the exact key set, and the store
      // is what turns an empty string into the literal UNKNOWN -- dropping the key here used to make
      // "left 适用场景 blank" fail with a bare INVALID_PROJECT_FIELDS the reader cannot act on
      // (found by the browser walk on 2026-10-24; the DOM harness never caught it because its
      // fixture typed both boxes).
      applicability: fields.applicability.value.trim(),
      limits: fields.limits.value.trim(),
      domain_tags: kbTagList(fields.domainTags.value),
      task_tags: kbTagList(fields.taskTags.value),
      target_tools: kbTagList(fields.targetTools.value),
      related_capability_ids: kbTagList(fields.related.value),
      recommended: fields.recommended.checked,
      source
    };
  };
  const refusalLines = [];
  const clearRefusals = () => {
    refusalLines.splice(0).forEach(({ line, control }) => {
      control.removeAttribute("aria-describedby");
      line.remove();
    });
  };
  const fieldRefusals = () => {
    const problems = [];
    const blank = (input) => !input.value.trim();
    if (!fields.entryType.value)
      problems.push({
        control: fields.entryType,
        label: "类型",
        message: "类型清单未读回（未连接本机服务）：先连接服务，类型选项才会从服务端读回。"
      });
    if (blank(fields.title))
      problems.push({
        control: fields.title,
        label: "标题",
        message: "标题为空：服务把空标题写成 UNKNOWN，这条检索不到，也没法在列表里认出它。"
      });
    if (blank(fields.summary))
      problems.push({
        control: fields.summary,
        label: "一句话用途",
        message: "一句话用途为空：服务把空摘要写成 UNKNOWN，列表里只剩标题。"
      });
    if (blank(fields.body))
      problems.push({
        control: fields.body,
        label: "正文",
        message: "正文为空：方法、步骤或提示词本体还没有内容，服务不会存一条空条目。"
      });
    if (blank(fields.author))
      problems.push({
        control: fields.author,
        label: "记录人",
        message: "记录人为空：服务不持有身份，页面不会替你铸造一个，之后也没人能被找到。" + (kind === "import" ? "导入同样要署名——导入人就是这条的记录人。" : "")
      });
    if (kind === "import" && blank(fields.sourceId))
      problems.push({
        control: fields.sourceId,
        label: "来源 ID",
        message: '来源 ID 为空：重复导入无法和"新版本"区分，服务会直接拒绝这条写入。'
      });
    if (kind === "import" && blank(fields.sourceVersion))
      problems.push({
        control: fields.sourceVersion,
        label: "来源版本",
        message: "来源版本为空：没有版本 pin，同内容的第二次导入无法判定为 DUPLICATE。"
      });
    return problems;
  };
  const paintRefusals = (problems) => {
    clearRefusals();
    problems.forEach((problem) => {
      const line = el("p", { class: "error" });
      if (problem.control.id) {
        line.id = `${problem.control.id}-refusal`;
        line.setAttribute("data-for", problem.control.id);
        problem.control.setAttribute("aria-describedby", line.id);
      }
      line.textContent = problem.message;
      const row = problem.control.closest(".field-row");
      (row ?? problem.control.parentNode ?? problem.control).append(line);
      refusalLines.push({ line, control: problem.control });
    });
    notice.replaceChildren(el(
      "p",
      { class: "error" },
      `${problems.length} 处拦住了这次写入：${problems.map((p) => p.label).join("、")}。每条说明写在它拦住的输入框下面。`
    ));
    problems[0]?.control.focus();
  };
  submit.onclick = () => {
    const problems = fieldRefusals();
    if (problems.length) {
      paintRefusals(problems);
      return;
    }
    clearRefusals();
    submit.disabled = true;
    notice.replaceChildren(el("p", { class: "view-loading" }, "正在写入…"));
    void (async () => {
      try {
        if (kind === "import") {
          const body = collect();
          body.imported_by = fields.author.value.trim();
          body.supersedes = supersedes.value.trim() || null;
          const response = await api("/knowledge-entries/import", body);
          notice.replaceChildren(
            el(
              "p",
              {},
              "导入结果 ",
              el(
                "span",
                { class: "tag " + (response.outcome === "DUPLICATE" ? "warn" : "ok") },
                en(response.outcome)
              ),
              ` · ${response.knowledge_entry_id} · r${response.revision}`
            ),
            el("p", { class: "value-mono" }, en(response.explanation)),
            ...response.related_entries.length ? [el("p", { class: "muted" }, `同源其它版本：${response.related_entries.join("、")}`)] : []
          );
          onWritten(response.knowledge_entry_id);
        } else if (kind === "revise" && initial) {
          const body = collect();
          body.created_by = fields.author.value.trim();
          body.expected_revision = initial.revision;
          const response = await api(
            `/knowledge-entries/${initial.knowledge_entry_id}/revisions`,
            body
          );
          notice.replaceChildren(
            el("p", {}, `已写入 r${response.revision} · ${response.entry.knowledge_entry_id}`),
            el("p", { class: "value-mono" }, response.entry.content_sha256),
            el("p", { class: "muted" }, "旧版本仍在修订历史里；写入不等于核验，也不会导出。")
          );
          onWritten(response.entry.knowledge_entry_id);
        } else {
          const body = collect();
          body.created_by = fields.author.value.trim();
          body.supersedes = null;
          const response = await api("/knowledge-entries", body);
          notice.replaceChildren(
            el("p", {}, `已写入 r${response.revision} · ${response.entry.knowledge_entry_id}`),
            el("p", { class: "value-mono" }, response.entry.content_sha256),
            el("p", { class: "muted" }, "已按服务返回的编号读回；保存不等于核验，也不会导出。")
          );
          onWritten(response.entry.knowledge_entry_id);
        }
      } catch (error) {
        notice.replaceChildren(el("p", { class: "error" }, `写入失败：${errMsg(error)}`));
      } finally {
        submit.disabled = false;
      }
    })();
  };
  return el(
    "section",
    { class: "panel kb-form" },
    el(
      "div",
      { class: "kb-detail-head" },
      el("h3", {}, heading),
      el("span", { class: "tag neutral" }, "真实写入")
    ),
    el("p", { class: "view-hint" }, caption),
    fields.element,
    ...kind === "import" ? [fieldRow("替代哪一条（可选）", supersedes, `${prefix}-supersedes`)] : [],
    el("div", { class: "kb-actions" }, submit, cancel),
    notice
  );
}
const PROMPT_LIBRARY_HASH = "#/knowledge?scope=prompt";
async function renderKnowledgeLibrary(target) {
  const promptOnly = hashCondition(window.location.hash, "scope") === "prompt";
  const query = el("input", {
    id: "kb-query",
    class: "input kb-search",
    type: "search",
    placeholder: "搜索标题、摘要、正文、标签或目标工具（中文短词也可以）",
    "aria-label": "知识检索词"
  });
  const type = el("select", { id: "kb-type", class: "input", "aria-label": "按条目类型筛选" });
  type.append(el("option", { value: "" }, "全部类型"));
  const domain = el("input", {
    id: "kb-domain",
    class: "input",
    placeholder: "领域标签",
    "aria-label": "按领域标签精确匹配筛选"
  });
  const task = el("input", {
    id: "kb-task",
    class: "input",
    placeholder: "任务标签",
    "aria-label": "按任务标签精确匹配筛选"
  });
  const targetTool = el("input", {
    id: "kb-target",
    class: "input",
    placeholder: "目标工具",
    "aria-label": "按目标工具精确匹配筛选"
  });
  const searchButton = el("button", { type: "submit", class: "primary-btn", id: "kb-search" }, "搜索");
  const clearButton = el("button", { type: "button", class: "ghost-btn", id: "kb-clear" }, "清空条件");
  const newButton = el("button", { type: "button", class: "ghost-btn", id: "kb-new" }, promptOnly ? "新增提示词" : "新增条目");
  const importButton = el("button", { type: "button", class: "ghost-btn", id: "kb-import" }, "导入条目");
  const rebuildButton = el("button", { type: "button", class: "ghost-btn", id: "kb-rebuild" }, "重建检索索引");
  const meta = el("div", { class: "kb-meta", role: "status", "aria-live": "polite" });
  meta.replaceChildren(el("p", { class: "view-loading" }, "正在检索…"));
  const results = el("ul", { class: "list", id: "kb-results" });
  const moreHost = el("div", { class: "kb-actions", id: "kb-more" });
  const listPanel = el(
    "section",
    { class: "panel" },
    el("h3", {}, "检索结果"),
    results,
    moreHost
  );
  const detailNote = el("div", { id: "kb-detail-outside" });
  const detailContent = el(
    "div",
    { id: "kb-detail-content" },
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "条目详情"),
      // 空态只说「做什么能填满它」。改前那句列举了六样内容（正文、来源、许可、内容哈希、
      // 修订历史、推荐版本），而这六样在选中后会各自带标题出现——先列一遍等于让读者
      // 在空面板上背一遍目录。
      el("p", { class: "muted" }, "在左侧选择一条条目查看详情。")
    )
  );
  const detailHost = el("div", { id: "kb-detail" }, detailNote, detailContent);
  const formHost = el("div", { id: "kb-form" });
  const notes = el("div", { id: "kb-notes" });
  let vocabulary = [];
  let licenseStates = [];
  let shown = 0;
  let selectedId = "";
  let visibleIds = /* @__PURE__ */ new Set();
  let searchRevision = 0;
  let detailRevision = 0;
  let displayedFilterKey = null;
  let searchPending = false;
  let pendingNotice = "";
  let committed2 = false;
  if (promptOnly) type.hidden = true;
  const tagFilters = el(
    "details",
    { class: "kb-tag-filters" },
    el("summary", {}, "按标签筛选"),
    el("div", { class: "kb-tag-row" }, domain, task, targetTool)
  );
  const searchForm = el("form", { class: "toolbar kb-library-toolbar", onsubmit: (event) => {
    event.preventDefault();
    void runSearch(0);
  } }, query, type, searchButton, clearButton, tagFilters);
  const readFilters = () => {
    const params = new URLSearchParams();
    if (query.value.trim()) params.set("q", query.value.trim());
    if (promptOnly || type.value) params.set("type", promptOnly ? "PROMPT" : type.value);
    if (domain.value.trim()) params.set("domain", domain.value.trim());
    if (task.value.trim()) params.set("task", task.value.trim());
    if (targetTool.value.trim()) params.set("target", targetTool.value.trim());
    return params;
  };
  const load = async (offset, revision, params, initial) => {
    params.set("offset", String(offset));
    params.set("limit", "50");
    try {
      const answer = await apiOrEmpty(
        `/knowledge-entries/search?${params.toString()}`,
        OFFLINE.knowledgeLibrary
      );
      if (revision !== searchRevision) return null;
      pendingNotice = shapeNotice(answer);
      if (promptOnly && !disconnectedNotice(answer) && (answer.filters.type !== "PROMPT" || answer.entries.some((entry) => entry.entry_type !== "PROMPT")))
        throw new Error("服务没有返回有效的提示词筛选结果。没有改用其它类别。");
      return answer;
    } catch (error) {
      if (revision !== searchRevision) return null;
      if (initial && !committed2) throw error;
      displayedFilterKey = null;
      visibleIds.clear();
      setDetailOutside(Boolean(selectedId));
      results.replaceChildren();
      moreHost.replaceChildren();
      notes.replaceChildren();
      meta.replaceChildren(el(
        "p",
        { class: "error" },
        `检索失败：${errMsg(error)}（列表已清空，避免把上一次的答案留在这里）`
      ));
      return null;
    }
  };
  function setDetailOutside(outside) {
    detailNote.replaceChildren(...outside ? [el(
      "p",
      { class: "view-hint" },
      "右侧是上次选中的条目，不在本次检索结果里——它不是这次检索的命中。"
    )] : []);
  }
  function renderDetail(detail) {
    detailContent.replaceChildren(kbDetailPanel(detail, vocabulary, {
      open: (id2) => {
        void openDetail(id2);
      },
      revise: (doc) => openForm("revise", doc, null),
      importReplace: (doc) => openForm("import", doc, doc.knowledge_entry_id),
      // The judgement route answers the entry's own readback, and the honest confirmation is that
      // readback re-rendered -- list badges included -- not a sentence this page wrote about a
      // POST it hopes succeeded.
      judge: async (body) => {
        const revision = detailRevision;
        await api(
          `/knowledge-entries/${detail.knowledge_entry_id}/judgements`,
          body
        );
        await runSearch(0);
        if (revision === detailRevision) await openDetail(detail.knowledge_entry_id);
      }
    }));
  }
  async function openDetail(id2) {
    const revision = ++detailRevision;
    selectedId = "";
    detailNote.replaceChildren();
    detailContent.replaceChildren(el("p", { class: "view-loading" }, "正在读回条目…"));
    try {
      const detail = await api(`/knowledge-entries/${id2}`);
      if (revision !== detailRevision) return;
      if (detail.knowledge_entry_id !== id2)
        throw new Error("服务未读回所选条目；不会显示其它条目的正文或写入操作。");
      if (promptOnly && detail.current?.entry_type !== "PROMPT") {
        const latest = Array.isArray(detail.revisions) ? detail.revisions.filter((row) => row.revision === detail.latest_revision) : [];
        if (!(detail.current === null && latest.length === 1 && latest[0].entry_type === "PROMPT" && latest[0].readable === false))
          throw new Error("没有读回此提示词。不会用其它类别或旧内容替代。");
      }
      selectedId = id2;
      for (const button2 of results.querySelectorAll(".kb-open")) {
        if (button2.dataset.knowledgeEntry === id2) button2.setAttribute("aria-current", "true");
        else button2.removeAttribute("aria-current");
      }
      renderDetail(detail);
      setDetailOutside(!visibleIds.has(id2));
    } catch (error) {
      if (revision !== detailRevision) return;
      detailContent.replaceChildren(el("p", { class: "error" }, `条目读回失败：${errMsg(error)}`));
    }
  }
  function openForm(kind, doc, replaceId) {
    formHost.replaceChildren(knowledgeFormPanel(
      kind,
      vocabulary,
      licenseStates,
      doc,
      replaceId,
      (entryId) => {
        void runSearch(0, entryId);
      },
      () => {
        formHost.replaceChildren();
      },
      promptOnly
    ));
    formHost.scrollIntoView({ block: "start" });
  }
  const rowFor = (row, showMatch) => {
    const targets = row.target_tools.length ? row.target_tools.join("、") : "UNKNOWN";
    const why = showMatch && row.matched_fields.length ? `命中：${row.matched_fields.map((field2) => KB_FIELD_LABELS[field2] ?? field2).join("、")}（检索词 ${row.matched_terms.join("、")}）` : "";
    const recommendedIsLatest = row.recommended_is_latest && row.recommended_revision !== null;
    const badges = [
      recommendedIsLatest ? el("span", { class: "tag info" }, `最新 r${row.revision} · 推荐版本`) : el("span", { class: "tag info" }, `r${row.revision}`),
      el(
        "span",
        { class: "tag " + (row.status === "ACTIVE" ? "ok" : "neutral") },
        en(row.status)
      )
    ];
    if (row.recommended_revision === null) {
      badges.push(el("span", { class: "tag neutral" }, "无推荐版本"));
    } else if (!recommendedIsLatest) {
      badges.push(el(
        "span",
        { class: "tag warn" },
        `推荐 r${row.recommended_revision} · 非最新`
      ));
    }
    return el(
      "li",
      { class: "list-item kb-row" },
      el(
        "div",
        { class: "kb-row-main" },
        el(
          "button",
          {
            type: "button",
            class: "kb-open",
            dataset: { knowledgeEntry: row.knowledge_entry_id },
            ...selectedId === row.knowledge_entry_id ? { "aria-current": "true" } : {},
            onclick: () => {
              void openDetail(row.knowledge_entry_id);
            }
          },
          el("strong", {}, row.title)
        ),
        el("small", {}, row.summary),
        el("small", {}, `适用：${targets}`),
        el("small", {}, `来源版本：${row.source_version || "未记录"} · 许可：${row.license || "未记录"}（${row.license_status || "未记录"}）`),
        ...why ? [el("small", { class: "muted" }, why)] : []
      ),
      el("div", { class: "kb-badges" }, ...badges)
    );
  };
  const renderAnswer = (data, append) => {
    committed2 = true;
    if (data.entryTypes.length) {
      vocabulary = data.entryTypes;
      if (type.options.length !== vocabulary.length + 1) {
        const selected = type.value;
        type.replaceChildren(
          el("option", { value: "" }, "全部类型"),
          ...vocabulary.map((option2) => el("option", { value: option2.value }, option2.label))
        );
        type.value = vocabulary.some((option2) => option2.value === selected) ? selected : "";
      }
    }
    if (data.licenseStates.length) licenseStates = data.licenseStates;
    const offline = disconnectedNotice(data);
    const activeFilters = [
      data.filters.type,
      data.filters.domain,
      data.filters.task,
      data.filters.target
    ].filter(Boolean);
    if (offline) {
      meta.replaceChildren(el(
        "p",
        { class: "muted" },
        "这一页不会用 0 或 BROWSE 代替没有问到的读数。"
      ));
    } else {
      const strategy = KB_STRATEGY_MEANING[data.strategy];
      const indexNote = data.index.indexed === data.index.rows ? `索引 ${data.index.indexed}/${data.index.rows}` : `索引 ${data.index.indexed}/${data.index.rows}（不完整，可重建）`;
      meta.replaceChildren(
        el(
          "p",
          {},
          `共 ${data.total} 条`,
          data.query ? ` · 检索词「${data.query}」` : " · 浏览模式",
          activeFilters.length ? ` · 筛选 ${activeFilters.join("、")}` : "",
          " · 策略 ",
          en(data.strategy),
          strategy ? `：${strategy}` : "：本页没有这个策略的解释文案",
          ` · ${indexNote}`
        ),
        ...data.index.indexed !== data.index.rows ? [el(
          "p",
          { class: "error" },
          "派生索引与条目数不一致：这次答案可能不完整；重建索引后重搜。"
        )] : [],
        ...pendingNotice ? [el("p", { class: "error" }, pendingNotice)] : []
      );
    }
    const showMatch = Boolean(data.query);
    if (!append) {
      results.replaceChildren();
      shown = 0;
      visibleIds = new Set(data.entries.map((row) => row.knowledge_entry_id));
    } else {
      for (const row of data.entries) visibleIds.add(row.knowledge_entry_id);
    }
    setDetailOutside(Boolean(selectedId) && !visibleIds.has(selectedId));
    if (!data.entries.length) {
      const condition = Boolean(data.query) || activeFilters.length > 0;
      results.append(el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, offline ? "未读回" : condition ? "没有符合条件的结果" : "当前没有条目"),
          el("small", {}, offline ? "连接服务后这里才有条目。" : data.explanation || '服务没有给出解释；本页不会推荐"相近"的条目来填空。')
        )
      ));
      moreHost.replaceChildren();
      notes.replaceChildren();
      return;
    }
    const rows = data.entries.map((row) => rowFor(row, showMatch));
    if (append) results.append(...rows);
    else results.replaceChildren(...rows);
    shown += data.entries.length;
    moreHost.replaceChildren(...data.next_offset === null ? [] : [el("button", {
      type: "button",
      class: "ghost-btn",
      onclick: () => {
        void runSearch(data.next_offset);
      }
    }, `加载更多（已显示 ${shown} / 共 ${data.total}）`)]);
    if (!offline && data.does_not_say.length) {
      notes.replaceChildren(el(
        "p",
        { class: "view-hint" },
        `服务声明：${data.does_not_say.join("；")}`
      ));
    } else {
      notes.replaceChildren();
    }
  };
  async function runSearch(offset, focusId, initial = false) {
    const params = readFilters();
    const filterKey = params.toString();
    if (offset > 0) {
      if (searchPending) return;
      if (displayedFilterKey !== filterKey) offset = 0;
    }
    const revision = ++searchRevision;
    const detailAtStart = detailRevision;
    searchPending = true;
    if (offset === 0) {
      displayedFilterKey = null;
      moreHost.replaceChildren();
    }
    try {
      const data = await load(offset, revision, params, initial);
      if (!data || revision !== searchRevision) return;
      renderAnswer(data, offset > 0);
      displayedFilterKey = filterKey;
      if (focusId && detailAtStart === detailRevision) await openDetail(focusId);
    } finally {
      if (revision === searchRevision) searchPending = false;
    }
  }
  clearButton.onclick = () => {
    query.value = "";
    type.value = "";
    domain.value = "";
    task.value = "";
    targetTool.value = "";
    void runSearch(0);
  };
  newButton.onclick = () => openForm("create", null, null);
  importButton.onclick = () => openForm("import", null, null);
  rebuildButton.onclick = () => {
    rebuildButton.disabled = true;
    void (async () => {
      try {
        const response = await api(
          "/knowledge-entries/index-rebuild",
          {}
        );
        const receipt2 = el(
          "p",
          { class: "view-hint" },
          `索引已重建：${response.indexed} 条 · ${response.rebuilt_at}。重建只动派生索引，不改任何条目。`
        );
        await runSearch(0);
        meta.append(receipt2);
      } catch (error) {
        meta.replaceChildren(el("p", { class: "error" }, `重建失败：${errMsg(error)}`));
      } finally {
        rebuildButton.disabled = false;
      }
    })();
  };
  target.replaceChildren(
    // 标题下只留一句「这一页是什么」，操作细节归到按钮自己的 title 与下方的检索说明，
    // 不在标题区堆三件事。2026-12-05 owner 截图：改前这里一段 60 余字讲了三件事
    // （查什么 / 列表是什么 / 写入后读回），与下方检索说明、meta 区互相重叠。
    el(
      "div",
      { class: "page-head kb-head" },
      el(
        "div",
        {},
        el("h2", {}, promptOnly ? "提示词库" : "知识与提示词库"),
        el("p", {}, promptOnly ? "保存与修订可复用的提示词正文。本页不发送到外部工具，也不等于已绑定任务。" : "检索规范、方法、提示词与配方。新增与修订写入本机服务后立刻读回。")
      ),
      el(
        "div",
        { class: "page-actions" },
        newButton,
        importButton,
        el("details", { class: "kb-maintenance" }, el("summary", {}, "索引维护"), rebuildButton)
      )
    ),
    relatedViews("资源库相关入口", promptOnly ? [["#/knowledge", "查看全部知识条目"], ["#/prompts", "按项目装配提示词"], ["#/brand-systems", "品牌登记版本"]] : [["#/knowledge?scope=prompt", "只看提示词"], ["#/tools", "查看工具与连接授权"], ["#/evidence", "查看项目许可依据"]]),
    searchForm,
    // 检索说明压成一句。改前这句 50 余字且与标题区重叠。
    // 「精确匹配」四个字必须留：三个标签框收进折叠区后，placeholder 不再自带这个语义，
    // 而标签与检索词的匹配方式不同（一个是等值、一个是子串），不说清会让人以为
    // 往标签框里填半个词也能命中。
    el(
      "details",
      { class: "kb-search-rules" },
      el("summary", {}, "检索口径"),
      el("p", { class: "view-hint" }, "检索词匹配标题、摘要与正文，不扩写近义词、不调用模型；标签筛选是精确匹配。")
    ),
    meta,
    formHost,
    el("div", { class: "split kb-split" }, listPanel, detailHost),
    ...!promptOnly ? [el(
      "details",
      { class: "advanced" },
      el("summary", {}, "外部来源与授权边界"),
      el(
        "div",
        { class: "advanced-body" },
        el(
          "p",
          {},
          el("span", { class: "tag neutral" }, "AAOS 未接入"),
          " 只浏览或导入本机条目，不连接或同步外部知识库。"
        ),
        el("p", {}, "选中条目可查看登记的来源版本、许可范围和失效判断；登记、失效与撤销外部系统权限不是同一个操作。")
      )
    )] : [],
    notes
  );
  await runSearch(0, void 0, true);
}
const ASSIST_UNKNOWN = "UNKNOWN";
const ASSIST_UNUSED = "UNUSED";
function formatByteSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const text2 = unit === 0 ? String(Math.round(value)) : value.toFixed(value >= 10 ? 0 : 1);
  return `${text2} ${units[unit]}`;
}
function assistanceWords(value) {
  return value.split(/[、,，\n]/).map((part) => part.trim()).filter(Boolean);
}
function assistanceSteps(text2) {
  const rows = [];
  for (const line of text2.split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split("|").map((part) => part.trim());
    const step = parts[0] ?? "";
    if (!step) return null;
    rows.push({
      step,
      tool: parts[1] || null,
      job_id: parts[2] || null,
      operation_id: parts[3] || null
    });
  }
  return rows;
}
function assistanceRefusal(error) {
  const envelope = error?.serviceEnvelope;
  const code = envelope?.error;
  const detail = envelope?.detail;
  if (typeof code !== "string") return errMsg(error);
  return typeof detail === "string" && detail ? `${code}：${detail}` : code;
}
async function renderDesignAssistant(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读取输出类型与工作区…"));
  const objective = el("textarea", {
    id: "as-objective",
    class: "input",
    rows: "4",
    placeholder: "例如：为秋季新品做一张克制的主视觉海报，给标题留出大面积空白。"
  });
  const objectiveCount = el("span", { class: "as-count", id: "as-objective-count" }, "0 字");
  const objectiveClear = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "as-objective-clear"
  }, "清空");
  const objectiveMeta = el(
    "div",
    { class: "as-field-meta" },
    objectiveClear,
    objectiveCount,
    el("span", { class: "as-hint" }, "Shift+Return 换行")
  );
  const syncObjectiveMeta = () => {
    objectiveCount.textContent = `${objective.value.length} 字`;
  };
  objective.addEventListener("input", syncObjectiveMeta);
  objectiveClear.addEventListener("click", () => {
    objective.value = "";
    syncObjectiveMeta();
    objective.focus();
  });
  const outputType = el("div", {
    class: "as-chips",
    id: "as-output-type",
    role: "radiogroup",
    "aria-label": "输出类型",
    tabindex: "-1"
  });
  const chosenOutputType = () => outputType.querySelector("input:checked")?.value ?? "";
  const chooseOutputType = (value) => {
    for (const chip of Array.from(outputType.querySelectorAll("input"))) {
      chip.checked = chip.value === value;
    }
  };
  const workspace = el("select", { id: "as-workspace", class: "input" });
  const workspaceName = el("input", {
    id: "as-workspace-name",
    class: "input",
    maxlength: "160",
    placeholder: "工作区名称（留空则取需求前 20 字）"
  });
  const workspaceNameRow = el(
    "label",
    { class: "field-row as-new-workspace" },
    el("span", {}, "新工作区名称"),
    workspaceName
  );
  const author = el("input", {
    id: "as-author",
    class: "input",
    maxlength: "120",
    placeholder: "你的名字或代号（必填）"
  });
  const assetSelect = el("select", { id: "as-reference-select", class: "input" });
  const addReference = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "as-reference-add"
  }, "添加参考");
  const referenceList = el("ul", { class: "list as-refs", id: "as-references" });
  const referenceCount = el(
    "span",
    { class: "as-count", id: "as-reference-count" },
    "已关联 0 项参考"
  );
  const submit = el(
    "button",
    { type: "submit", class: "primary-btn", id: "as-submit" },
    "整理方案"
  );
  const cancelEdit = el("button", {
    type: "button",
    class: "ghost-btn as-hidden",
    id: "as-cancel-edit"
  }, "取消修订");
  const formError = el("p", { class: "error", id: "as-form-error", role: "alert" });
  const formStatus = el("p", { class: "view-hint", id: "as-form-status", role: "status" });
  function showFieldRefusal(control, message2) {
    formError.textContent = message2;
    if (control.id) formError.setAttribute("data-for", control.id);
    const row = control.closest(".field-row") ?? control;
    const slot = row.closest(".as-row") ?? row;
    slot.parentNode?.insertBefore(formError, slot.nextSibling);
    control.focus();
  }
  function clearFieldRefusal() {
    formError.replaceChildren();
    formError.removeAttribute("data-for");
    formStatus.parentNode?.insertBefore(formError, formStatus);
  }
  const creative = el("textarea", {
    id: "as-creative",
    class: "input",
    rows: "4",
    placeholder: "一段中性的创意说明；留空则方案只有目标（保存成功，但未提供创意）。"
  });
  const brand = el("input", {
    id: "as-brand",
    class: "input",
    placeholder: "例如：只用两种油墨（用、或逗号分隔）"
  });
  const role = el("input", {
    id: "as-role",
    class: "input",
    placeholder: "例如：面向采购负责人（用、或逗号分隔）"
  });
  const lens = el("input", {
    id: "as-lens",
    class: "input",
    placeholder: "镜头或视角要求（可留空）"
  });
  const sound = el("input", {
    id: "as-sound",
    class: "input",
    placeholder: "声音或配乐要求（可留空）"
  });
  const gaps = el("input", {
    id: "as-gaps",
    class: "input",
    placeholder: "待补充内容（可留空）"
  });
  const limits = el("input", {
    id: "as-limits",
    class: "input",
    placeholder: "这次不做什么（可留空）"
  });
  const stepText = el("textarea", {
    id: "as-steps",
    class: "input",
    rows: "3",
    placeholder: "每行一条：步骤 | 工具 | 作业编号 | 操作编号\n后三项可留空；服务会写 UNKNOWN / UNUSED，不自造编号。"
  });
  const shotHost = el("div", { class: "as-shot-rows", id: "as-shot-rows" });
  const addShot = el(
    "button",
    { type: "button", class: "ghost-btn", id: "as-add-shot" },
    "加一行镜头"
  );
  const shotHint = el(
    "p",
    { class: "view-hint", id: "as-shot-hint" },
    "每行一个镜头：时长（秒，可留空）、这一镜头要完成什么（必填）、镜头运动、声音、参考角色。序号按行顺序生成。留空的整行不写入。"
  );
  const shotRows = [];
  function addShotRow(seed) {
    const duration = el("input", {
      class: "input",
      type: "number",
      min: "0",
      step: "0.1",
      maxlength: "8",
      placeholder: "例如 4（留空=未定）"
    });
    const purpose = el("input", {
      class: "input",
      maxlength: "500",
      placeholder: "这一镜头要完成什么"
    });
    const camera = el("input", { class: "input", maxlength: "200", placeholder: "镜头运动（可留空）" });
    const soundNote = el("input", { class: "input", maxlength: "200", placeholder: "声音（可留空）" });
    const role2 = el("input", { class: "input", maxlength: "100", placeholder: "参考角色（可留空）" });
    const remove = el("button", { type: "button", class: "ghost-btn" }, "去掉");
    const row = { duration, purpose, camera, soundNote, role: role2, remove };
    if (seed) {
      duration.value = seed.duration ?? "";
      purpose.value = seed.purpose ?? "";
      camera.value = seed.camera ?? "";
      soundNote.value = seed.soundNote ?? "";
      role2.value = seed.role ?? "";
    }
    remove.onclick = () => {
      const at = shotRows.indexOf(row);
      if (at >= 0) shotRows.splice(at, 1);
      paintShotRows();
    };
    shotRows.push(row);
    paintShotRows();
    purpose.focus();
  }
  function paintShotRows() {
    shotHost.replaceChildren(...shotRows.map((row, position) => el(
      "div",
      { class: "field-grid as-shot-row" },
      el(
        "label",
        { class: "field-row" },
        el("span", {}, `序号 ${position + 1}`),
        el("input", {
          class: "input",
          value: String(position + 1),
          readonly: "readonly",
          "aria-label": `第 ${position + 1} 行的序号`
        })
      ),
      el("label", { class: "field-row" }, el("span", {}, "时长秒"), row.duration),
      el("label", { class: "field-row" }, el("span", {}, "要完成什么"), row.purpose),
      el("label", { class: "field-row" }, el("span", {}, "镜头运动"), row.camera),
      el("label", { class: "field-row" }, el("span", {}, "声音"), row.soundNote),
      el("label", { class: "field-row" }, el("span", {}, "参考角色"), row.role),
      row.remove
    )));
  }
  function clearShotRows() {
    shotRows.splice(0, shotRows.length);
    paintShotRows();
  }
  const shotCell = (value) => value === null || value === ASSIST_UNKNOWN || value === ASSIST_UNUSED ? "" : value;
  function fillShotRows(rows) {
    clearShotRows();
    for (const row of rows) {
      addShotRow({
        duration: row.duration_s === null ? "" : String(row.duration_s),
        purpose: row.purpose,
        camera: shotCell(row.camera),
        soundNote: shotCell(row.sound),
        role: shotCell(row.reference_role)
      });
    }
    objective.focus();
  }
  function shotTable() {
    const rows = [];
    for (let position = 0; position < shotRows.length; position += 1) {
      const row = shotRows[position];
      const purpose = row.purpose.value.trim();
      const duration = row.duration.value.trim();
      const camera = row.camera.value.trim();
      const soundNote = row.soundNote.value.trim();
      const role2 = row.role.value.trim();
      if (!purpose && !duration && !camera && !soundNote && !role2) continue;
      if (!purpose) {
        return { rows: [], problem: `第 ${position + 1} 行没有写「要完成什么」：一行分镜至少要说要拍什么，否则导出的表格里那一行没人能核对。` };
      }
      let seconds = null;
      if (duration) {
        const parsed = Number(duration);
        if (!Number.isFinite(parsed) || parsed < 0) {
          return { rows: [], problem: `第 ${position + 1} 行的时长「${duration}」不是一个不小于 0 的秒数：留空表示未定，页面不替你猜一个数。` };
        }
        seconds = parsed;
      }
      rows.push({
        index: position + 1,
        duration_s: seconds,
        purpose,
        camera: camera || null,
        sound: soundNote || null,
        reference_role: role2 || null
      });
    }
    return { rows, problem: "" };
  }
  addShot.onclick = () => addShotRow();
  const more = el(
    "details",
    { class: "advanced", id: "as-advanced" },
    el("summary", {}, "更多设置（设计建议、约束与外部步骤）"),
    el(
      "div",
      { class: "advanced-body as-more" },
      el("label", { class: "field-row" }, el("span", {}, "设计建议"), creative),
      el("label", { class: "field-row" }, el("span", {}, "品牌约束"), brand),
      el("label", { class: "field-row" }, el("span", {}, "角色约束"), role),
      el("label", { class: "field-row" }, el("span", {}, "镜头 / 视角"), lens),
      el("label", { class: "field-row" }, el("span", {}, "声音"), sound),
      el(
        "div",
        { class: "field-row" },
        el("span", {}, "镜头表（分镜）"),
        addShot
      ),
      shotHint,
      shotHost,
      el("label", { class: "field-row" }, el("span", {}, "待补充内容"), gaps),
      el("label", { class: "field-row" }, el("span", {}, "边界（不做什么）"), limits),
      el("label", { class: "field-row" }, el("span", {}, "外部步骤"), stepText)
    )
  );
  const form = el(
    "form",
    { class: "panel as-form", id: "as-form" },
    el("h3", {}, "你想完成什么设计？"),
    el(
      "p",
      { class: "view-hint" },
      "写下目标就能保存一条方案。保存的是方案本身，不是一次模型运行；工具与模型不在这里选，稍后在工具交接里补。"
    ),
    el("label", { class: "field-row" }, el("span", {}, "需求"), objective),
    objectiveMeta,
    el(
      "div",
      { class: "as-row" },
      el("label", { class: "field-row" }, el("span", {}, "工作区"), workspace),
      workspaceNameRow
    ),
    el(
      "label",
      { class: "field-row" },
      el("span", {}, "参考附件"),
      el("div", { class: "as-row" }, assetSelect, addReference, referenceCount)
    ),
    referenceList,
    el(
      "div",
      { class: "as-row" },
      // A <label> cannot wrap a group of labelled chips (label inside label), and the group
      // carries its own accessible name, so this row is a plain .field-row container.
      el("div", { class: "field-row" }, el("span", {}, "输出类型"), outputType),
      el("label", { class: "field-row" }, el("span", {}, "记录人"), author)
    ),
    more,
    formError,
    formStatus,
    el("div", { class: "as-actions" }, submit, cancelEdit)
  );
  const filterSeed = readPlanFilters();
  let filterDriftNotice = "";
  const planSearch = el("input", {
    id: "as-plan-search",
    class: "input",
    type: "search",
    maxlength: "200",
    value: filterSeed.text,
    placeholder: "按目标文字找回方案（在这一次读回的结果里筛）"
  });
  const planTypeFilter = el("select", {
    id: "as-plan-filter-type",
    class: "input",
    "aria-label": "按输出类型筛选方案"
  });
  const stateFilters = [
    { value: "all", label: "全部状态", keep: () => true },
    { value: "provided", label: "已提供创意", keep: (row) => row.provided },
    { value: "open", label: "还没写创意", keep: (row) => !row.provided },
    { value: "chosen", label: "已被具名选用", keep: (row) => row.chosen_revision !== null }
  ];
  const planStateFilter = el(
    "select",
    {
      id: "as-plan-filter-state",
      class: "input",
      "aria-label": "按方案状态筛选"
    },
    ...stateFilters.map((item) => el("option", { value: item.value }, item.label))
  );
  if (!stateFilters.some((item) => item.value === filterSeed.state)) {
    planStateFilter.value = "all";
  } else {
    planStateFilter.value = filterSeed.state;
  }
  const keepFilters = () => {
    filterDriftNotice = "";
    writePlanFilters({
      text: planSearch.value,
      outputType: planTypeFilter.value,
      state: planStateFilter.value
    });
  };
  planSearch.addEventListener("input", () => {
    keepFilters();
    renderPlans();
  });
  planTypeFilter.addEventListener("change", () => {
    keepFilters();
    renderPlans();
  });
  planStateFilter.addEventListener("change", () => {
    keepFilters();
    renderPlans();
  });
  const planList = el("ul", { class: "list", id: "as-list" });
  const listMeta = el("p", { class: "view-hint", id: "as-list-meta" });
  const listPanel = el(
    "section",
    { class: "panel" },
    el("h3", {}, "最近的方案"),
    el(
      "div",
      { class: "as-row" },
      el("label", { class: "field-row" }, el("span", {}, "找回"), planSearch),
      el("label", { class: "field-row" }, el("span", {}, "类型"), planTypeFilter),
      el("label", { class: "field-row" }, el("span", {}, "状态"), planStateFilter)
    ),
    listMeta,
    planList
  );
  const meta = el("div", { class: "as-meta", id: "as-meta", role: "status" });
  const detailHost = el("div", { id: "as-detail" });
  let outputTypes = [];
  let materials = [];
  let workspaces = [];
  let selected = "";
  let references = [];
  let knowledgeChoices = [];
  let projectChoices = [];
  let assets = [];
  let plans = [];
  let planAnswer = OFFLINE.assistancePlans;
  let editing = null;
  let duplicateFrom = "";
  let busy2 = false;
  let vocabularyNotice = "";
  let workspaceNotice = "";
  let plansNotice = "";
  let assetsNotice = "";
  let knowledgeNotice = "";
  let projectNotice = "";
  async function loadVocabulary() {
    const answer = await apiOrEmpty(
      "/assistance-plan-output-types",
      OFFLINE.assistanceOutputTypes
    );
    vocabularyNotice = shapeNotice(answer);
    return answer;
  }
  async function loadWorkspaces() {
    const answer = await apiOrEmpty("/projects", OFFLINE.projects);
    workspaceNotice = shapeNotice(answer);
    return answer;
  }
  async function loadPlans(projectId) {
    const answer = await apiOrEmpty(
      `/projects/${projectId}/assistance-plans?limit=20`,
      OFFLINE.assistancePlans
    );
    plansNotice = shapeNotice(answer);
    return answer;
  }
  async function loadAssets(projectId) {
    const answer = await apiOrEmpty(
      `/projects/${projectId}/assets`,
      OFFLINE.assets
    );
    assetsNotice = shapeNotice(answer);
    return answer;
  }
  async function loadKnowledgeChoices() {
    const answer = await apiOrEmpty(
      "/knowledge-entries/search?limit=200",
      OFFLINE.knowledgeLibrary
    );
    knowledgeNotice = shapeNotice(answer);
    knowledgeChoices = (answer.entries ?? []).map((entry) => ({
      id: entry.knowledge_entry_id,
      title: entry.title
    }));
    fillAssets();
    renderReferences();
  }
  async function loadProjectChoices(projectId) {
    const [briefs, directions, results] = await Promise.all([
      apiOrEmpty(`/projects/${projectId}/briefs`, OFFLINE.briefs),
      apiOrEmpty(`/projects/${projectId}/directions`, OFFLINE.directions),
      apiOrEmpty(
        `/projects/${projectId}/prompt-results`,
        OFFLINE.promptResults
      )
    ]);
    const latestResult = /* @__PURE__ */ new Map();
    for (const row of results.results ?? []) {
      if (!row.result_id) continue;
      const seen = latestResult.get(row.result_id);
      if (!seen || (row.revision ?? 0) > (seen.revision ?? 0)) latestResult.set(row.result_id, row);
    }
    projectChoices = [
      ...(briefs.briefs ?? []).map((brief) => ({
        kind: "BRIEF",
        id: brief.brief_id,
        label: `${brief.title} · r${brief.version}`
      })),
      ...(directions.directions ?? []).map((direction) => ({
        kind: "DIRECTION",
        id: direction.direction_id,
        label: `${direction.title} · r${direction.version}`
      })),
      ...[...latestResult].map(([id2, row]) => ({
        kind: "PROMPT_RESULT",
        id: id2,
        label: `${row.kind === "reversal" ? "反推" : "生成"} · r${row.revision}`
      }))
    ];
    const truncated = [
      briefs.next_cursor ? "需求 Brief" : "",
      directions.next_cursor ? "方向" : ""
    ].filter(Boolean).join("、");
    projectNotice = [
      shapeNotice(briefs),
      shapeNotice(directions),
      shapeNotice(results),
      truncated ? `这一页之后还有更早的${truncated}没有读到` : ""
    ].filter(Boolean).join("；");
    fillAssets();
    renderReferences();
  }
  const labelOf = (value) => outputTypes.find((option2) => option2.value === value)?.label ?? value;
  const notices = () => [
    vocabularyNotice,
    workspaceNotice,
    plansNotice,
    assetsNotice,
    projectNotice,
    knowledgeNotice
  ].filter(Boolean).join("；");
  function fillWorkspaces() {
    workspace.replaceChildren(
      el("option", { value: "" }, "＋ 新建轻量工作区"),
      ...workspaces.map((project2) => el("option", { value: project2.id }, project2.name))
    );
    workspace.value = selected;
    workspaceNameRow.classList.toggle("as-hidden", selected !== "");
  }
  function referenceGroup(kind, label2, options, emptyText) {
    return el(
      "optgroup",
      { label: label2 },
      ...options.length ? options.map((option2) => el("option", { value: `${kind}:${option2.id}` }, option2.text)) : [el("option", { value: "" }, emptyText)]
    );
  }
  const ofKind = (kind) => projectChoices.filter((choice2) => choice2.kind === kind);
  function fillAssets() {
    const groups = [
      referenceGroup(
        "ASSET",
        "本工作区素材",
        assets.map((asset) => ({
          // Every word here is a field the route served. There is no name to show: the stored
          // filename is a publish-time constant (`image_assets.py:144` writes reference.png or
          // reference.jpg; native_tasks.py:172 writes native.<ext>), never the name the designer
          // gave the file, so printing it would look like a caption while saying nothing.
          // The short id tail is what distinguishes two same-size images from each other.
          id: asset.id,
          text: `${asset.media_type} · ${asset.width}×${asset.height} · ${formatByteSize(asset.byte_size)} · ${asset.id.slice(0, 12)}…`
        })),
        assetsNotice || "这个工作区还没有素材"
      ),
      referenceGroup(
        "BRIEF",
        "本工作区的需求 Brief",
        ofKind("BRIEF").map((choice2) => ({ id: choice2.id, text: `${choice2.label} · ${choice2.id}` })),
        projectNotice || "这个工作区还没有需求 Brief"
      ),
      referenceGroup(
        "DIRECTION",
        "本工作区的方向",
        ofKind("DIRECTION").map((choice2) => ({
          id: choice2.id,
          text: `${choice2.label} · ${choice2.id}`
        })),
        projectNotice || "这个工作区还没有方向"
      ),
      referenceGroup(
        "PROMPT_RESULT",
        "本工作区的提示词结果",
        ofKind("PROMPT_RESULT").map((choice2) => ({
          id: choice2.id,
          text: `${choice2.label} · ${choice2.id}`
        })),
        projectNotice || "这个工作区还没有提示词结果"
      ),
      referenceGroup(
        "KNOWLEDGE",
        "知识与提示词库",
        knowledgeChoices.map((entry) => ({ id: entry.id, text: `${entry.title} · ${entry.id}` })),
        knowledgeNotice || "库里还没有条目"
      )
    ];
    const offered = assets.length + projectChoices.length + knowledgeChoices.length;
    assetSelect.replaceChildren(
      el("option", { value: "" }, offered ? "选择参考（素材、需求、方向、提示词结果或知识条目）" : [assetsNotice, projectNotice, knowledgeNotice].filter(Boolean).join("；") || "这一页没有可引用的材料"),
      ...groups
    );
    addReference.disabled = offered === 0;
  }
  function renderReferences() {
    const known = /* @__PURE__ */ new Set([
      ...assets.map((asset) => `ASSET:${asset.id}`),
      ...projectChoices.map((choice2) => `${choice2.kind}:${choice2.id}`),
      ...knowledgeChoices.map((entry) => `KNOWLEDGE:${entry.id}`)
    ]);
    const kindLabel = (kind) => REFERENCE_KIND_LABELS[kind] ?? kind;
    const assetById = new Map(assets.map((asset) => [asset.id, asset]));
    const choiceById = new Map(projectChoices.map((choice2) => [`${choice2.kind}:${choice2.id}`, choice2]));
    const knowledgeById = new Map(knowledgeChoices.map((entry) => [entry.id, entry]));
    const captionOf = (kind, id2) => {
      if (kind === "ASSET") {
        const asset = assetById.get(id2);
        return asset ? `${asset.media_type} · ${asset.width}×${asset.height} · ${formatByteSize(asset.byte_size)}` : "";
      }
      if (kind === "KNOWLEDGE") return knowledgeById.get(id2)?.title ?? "";
      return choiceById.get(`${kind}:${id2}`)?.label ?? "";
    };
    syncObjectiveMeta();
    referenceCount.textContent = `已关联 ${references.length} 项参考`;
    referenceList.replaceChildren(...references.length ? references.map((reference) => el(
      "li",
      { class: "list-item as-ref" },
      el("span", { class: "tag neutral" }, kindLabel(reference.kind)),
      ...captionOf(reference.kind, reference.id) ? [el("span", { class: "as-ref-caption" }, captionOf(reference.kind, reference.id))] : [],
      el("span", { class: "value-mono" }, reference.id),
      el(
        "span",
        { class: "tag " + (known.has(`${reference.kind}:${reference.id}`) ? "neutral" : "warn") },
        known.has(`${reference.kind}:${reference.id}`) ? "已选参考" : "不在当前清单（保留方案里原有的引用）"
      ),
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          references = references.filter((entry) => entry.id !== reference.id || entry.kind !== reference.kind);
          renderReferences();
        }
      }, "移除")
    )) : [el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "未添加参考"),
        el("small", {}, "参考只登记链接与当时的版本；服务不会因此分析图片。")
      )
    )]);
  }
  function fillPlanTypeFilter() {
    const values = outputTypes.map((row) => row.value);
    const wanted = values.includes(filterSeed.outputType) ? filterSeed.outputType : "all";
    if (filterSeed.outputType !== "all" && wanted === "all") {
      filterDriftNotice = `上一次选的输出类型「${filterSeed.outputType}」已不在这一版词表里，筛选回到「全部类型」。`;
    }
    planTypeFilter.replaceChildren(
      el("option", { value: "all" }, "全部类型"),
      ...outputTypes.map((row) => el("option", { value: row.value }, row.label))
    );
    planTypeFilter.value = wanted;
  }
  function renderPlans() {
    if (!selected) {
      listMeta.textContent = "还没有工作区：保存第一条方案时会新建一个轻量工作区。";
      planList.replaceChildren();
      return;
    }
    if (plansNotice) {
      listMeta.textContent = plansNotice;
      planList.replaceChildren(el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "未读回"),
          el("small", {}, `${plansNotice}，因此不能说这个工作区没有方案。`)
        )
      ));
      return;
    }
    const scope = `这个工作区共 ${planAnswer.total} 条，这一页读到 ${plans.length} 条` + (planAnswer.next_offset === null ? "" : "，还有更早的没有读到");
    const needle = planSearch.value.trim().toLowerCase();
    const typeWanted = planTypeFilter.value;
    const stateFilter = stateFilters.find((item) => item.value === planStateFilter.value) ?? stateFilters[0];
    const filtering = needle !== "" || typeWanted !== "all" || stateFilter.value !== "all";
    const visible = filtering ? plans.filter((row) => (needle === "" || row.objective.toLowerCase().includes(needle)) && (typeWanted === "all" || row.output_type === typeWanted) && stateFilter.keep(row)) : plans;
    listMeta.textContent = filterDriftNotice + (filtering ? `${scope}；按当前条件显示 ${visible.length} 条。筛选只在这 ${plans.length} 条里做，不是全库搜索。` : `${scope}（这一页最多 ${planAnswer.limit} 条）。`);
    if (!plans.length) {
      planList.replaceChildren(emptyLi(
        planAnswer,
        "尚无方案",
        "在上方写下需求并保存第一条；保存后会在这里读回。"
      ));
      return;
    }
    if (!visible.length) {
      planList.replaceChildren(el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "这一页里没有匹配的"),
          el("small", {}, `${plans.length} 条已读回的方案里，没有同时满足「${needle || "文字"}」、类型「${typeWanted === "all" ? "全部" : labelOf(typeWanted)}」与状态「${stateFilter.label}」的。清空条件即可看回全部。`)
        )
      ));
      return;
    }
    planList.replaceChildren(...visible.map((row) => {
      const badges = [el("span", { class: "tag info" }, `r${row.revision}`)];
      badges.push(row.provided ? el("span", { class: "tag ok" }, "方案已提供") : el("span", { class: "tag warn" }, "尚未提供创意"));
      badges.push(row.chosen_revision === null ? el("span", { class: "tag neutral" }, "尚无用户选用") : el("span", { class: "tag ok" }, `用户选用 r${row.chosen_revision}`));
      return el(
        "li",
        { class: "list-item as-plan-row" },
        el(
          "button",
          {
            type: "button",
            class: "as-plan-open",
            onclick: () => {
              void openPlan(row.plan_id);
            }
          },
          el("strong", {}, row.objective),
          el("small", {}, `${labelOf(row.output_type)} · ${row.created_by} · ${row.created_at}`)
        ),
        el("div", { class: "as-badges" }, ...badges)
      );
    }));
  }
  async function refreshPlans() {
    if (!selected) {
      plans = [];
      planAnswer = OFFLINE.assistancePlans;
      plansNotice = "";
      renderPlans();
      return;
    }
    const answer = await loadPlans(selected);
    plans = answer.plans;
    planAnswer = answer;
    renderPlans();
  }
  async function refreshReferenceSources() {
    if (!selected) {
      assets = [];
      assetsNotice = "";
      projectChoices = [];
      projectNotice = "";
      fillAssets();
      renderReferences();
      return;
    }
    const answer = await loadAssets(selected);
    assets = answer.assets;
    await loadProjectChoices(selected);
  }
  function referenceRow(status) {
    const unavailable = status.kind === "KNOWLEDGE" ? "当前固定内容不可用（缺失或校验失败）" : "找不到";
    const stateLabel = status.state === "CURRENT" ? "当前" : status.state === "CHANGED" ? "已变化" : unavailable;
    const stateClass = status.state === "CURRENT" ? "ok" : status.state === "CHANGED" ? "warn" : "bad";
    const analysisLabel = status.analysis === "ANALYZED" ? "已分析" : status.analysis === "LINKED_ONLY" ? "仅登记链接" : "不适用";
    return el(
      "li",
      { class: "list-item value-row" },
      el(
        "div",
        { class: "as-ref-head" },
        el("span", { class: "tag info" }, status.kind),
        el("span", { class: "tag " + stateClass }, stateLabel),
        el(
          "span",
          { class: "tag " + (status.analysis === "ANALYZED" ? "ok" : "neutral") },
          analysisLabel
        )
      ),
      el("span", { class: "value-mono" }, status.id),
      el(
        "small",
        {},
        `登记 r${status.recorded_revision} · 现为 ` + (status.current_revision === null ? unavailable : `r${status.current_revision}`)
      )
    );
  }
  function stepRow(step) {
    const label2 = (value) => {
      if (value === ASSIST_UNKNOWN) return el("span", { class: "tag neutral" }, "未登记");
      if (value === ASSIST_UNUSED) return el("span", { class: "tag neutral" }, "未使用 ", en(ASSIST_UNUSED));
      return value;
    };
    return el(
      "li",
      { class: "list-item value-row" },
      el("span", {}, step.step),
      el("small", {}, "工具："),
      el("span", {}, label2(step.tool)),
      el("small", {}, "作业编号："),
      el("span", {}, label2(step.job_id)),
      el("small", {}, "操作编号："),
      el("span", {}, label2(step.operation_id))
    );
  }
  async function readMaterial(answer, note, format) {
    if (!format) {
      note.textContent = "没有选中材料格式：页面不知道该把哪一种交给浏览器。";
      return null;
    }
    const expected = answer.current;
    if (!expected || expected.revision !== answer.latest_revision || !expected.content_sha256) {
      note.textContent = "未读到当前方案的固定修订，请重新打开方案。";
      return null;
    }
    note.textContent = "正在从服务读取这份材料…";
    try {
      const reply = await api(
        `/projects/${answer.project_id}/assistance-plans/${answer.plan_id}/export?format=${encodeURIComponent(format)}&expected_revision=${expected.revision}`
      );
      if (reply.project_id !== answer.project_id || reply.plan_id !== answer.plan_id || reply.revision !== expected.revision || reply.plan_content_sha256 !== expected.content_sha256) {
        note.textContent = "材料与当前查看的项目、方案或修订不符，未复制也未下载。请重新打开方案。";
        return null;
      }
      return reply;
    } catch (problem) {
      note.textContent = `材料没有读到：${assistanceRefusal(problem)}。这一句说的是这份材料，方案本身没有因此变动。`;
      return null;
    }
  }
  function materialReply(file, done) {
    return `${done} ${file.format_label}（r${file.revision} · ${file.body_bytes} 字节 · ${file.body_sha256}）。这只是把材料交出去，不是选用，也不是发送。${file.not_executed}`;
  }
  async function copyMaterial(answer, note, format) {
    const file = await readMaterial(answer, note, format);
    if (!file) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(file.body).then(
        () => {
          note.textContent = materialReply(file, "已复制");
        },
        () => showCopyFallback(file.body, note)
      );
      return;
    }
    showCopyFallback(file.body, note);
  }
  async function downloadMaterial(answer, note, format) {
    const file = await readMaterial(answer, note, format);
    if (!file) return;
    const blob = new Blob([file.body], { type: file.content_type + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = el("a", { href: url, download: file.filename });
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    note.textContent = materialReply(file, "已下载");
  }
  function renderDetail(answer) {
    const doc = answer.current;
    if (!doc) {
      detailHost.replaceChildren(el(
        "p",
        { class: "error" },
        "这个方案的最新修订无法解析：页面不展示正文，也不猜测它的内容。"
      ));
      return;
    }
    const states = answer.states;
    const choice2 = answer.choice;
    const chosenElsewhere = choice2.chosen && !choice2.is_latest;
    const chips = el(
      "div",
      { class: "as-states", id: "as-states" },
      el(
        "span",
        {
          class: "tag " + (states.saved ? "ok" : "neutral"),
          id: "as-saved",
          dataset: { state: String(states.saved) }
        },
        states.saved ? "已保存" : "尚未保存"
      ),
      el(
        "span",
        {
          class: "tag " + (states.provided ? "ok" : "warn"),
          id: "as-provided",
          dataset: { state: String(states.provided) }
        },
        states.provided ? "方案已提供" : "尚未提供创意"
      ),
      el(
        "span",
        {
          class: "tag " + (states.chosen ? "ok" : "neutral"),
          id: "as-chosen",
          dataset: { state: String(states.chosen) }
        },
        states.chosen ? `用户选用 · r${choice2.revision}` : "尚无用户选用"
      ),
      el(
        "span",
        {
          class: "tag " + (states.externally_verified ? "ok" : "warn"),
          id: "as-external",
          dataset: { state: String(states.externally_verified) }
        },
        states.externally_verified ? "外部已验证" : "外部未验证"
      )
    );
    const note = el("p", { class: "view-hint as-copy-note", id: "as-copy-note" });
    const actions = el("div", { class: "as-actions", id: "as-actions" });
    const materialSelect = el(
      "select",
      {
        id: "as-material",
        class: "input",
        "aria-label": "要带走的材料格式"
      },
      ...materials.length ? materials.map((row) => el("option", { value: row.value }, row.label)) : [el("option", { value: "" }, "材料格式未读回")]
    );
    const copyButton = el("button", {
      type: "button",
      class: "ghost-btn",
      id: "as-copy",
      onclick: () => {
        void copyMaterial(answer, note, materialSelect.value);
      }
    }, "复制材料");
    const downloadButton = el(
      "button",
      {
        type: "button",
        class: "ghost-btn",
        id: "as-download",
        onclick: () => {
          void downloadMaterial(answer, note, materialSelect.value);
        }
      },
      "下载材料"
    );
    const duplicateButton = el("button", {
      type: "button",
      class: "ghost-btn",
      id: "as-duplicate",
      onclick: () => {
        void startDuplicating(answer);
      }
    }, "复制一份");
    copyButton.disabled = materials.length === 0;
    downloadButton.disabled = materials.length === 0;
    if (!materials.length) {
      note.textContent = "材料格式没有从服务读回：这两种动作都要按服务给出的格式表走，页面不替你抄一份格式表，所以现在按不动。";
    }
    let primary;
    if (!states.provided) {
      primary = el("button", {
        type: "button",
        class: "primary-btn",
        id: "as-supply",
        onclick: () => {
          void startEditing(answer, true);
        }
      }, "补充创意");
    } else if (!states.chosen || chosenElsewhere) {
      primary = el(
        "button",
        {
          type: "button",
          class: "primary-btn",
          id: "as-choose",
          onclick: () => openChooseForm(answer, actions, note)
        },
        chosenElsewhere ? `设为选用 r${answer.latest_revision}` : "设为选用"
      );
    } else {
      primary = el("button", {
        type: "button",
        class: "primary-btn",
        id: "as-revise",
        onclick: () => {
          void startEditing(answer, false);
        }
      }, "修订方案");
    }
    const reviseGhost = states.provided && !(primary.id === "as-revise") ? el("button", {
      type: "button",
      class: "ghost-btn",
      id: "as-revise",
      onclick: () => {
        void startEditing(answer, false);
      }
    }, "修订方案") : null;
    actions.replaceChildren(
      primary,
      ...reviseGhost ? [reviseGhost] : [],
      materialSelect,
      copyButton,
      downloadButton,
      duplicateButton,
      el("a", { class: "ghost-btn", href: "#/handoffs?" + new URLSearchParams({
        designProject: selected,
        plan: answer.plan_id,
        revision: String(doc.revision)
      }) }, "用此方案创建交接任务")
    );
    const sections = [
      el(
        "div",
        { class: "as-detail-head" },
        el(
          "div",
          {},
          el("h3", {}, doc.objective),
          el(
            "p",
            { class: "muted" },
            `${labelOf(doc.output_type)} · 最新 r${answer.latest_revision} · 记录人 ${doc.created_by} · ${doc.created_at}`
          )
        ),
        chips
      )
    ];
    if (chosenElsewhere) {
      sections.push(el(
        "p",
        { class: "error" },
        `选用记录在 r${choice2.revision}，最新已是 r${answer.latest_revision}：选用的不是最新修订，两者都如实保留。`
      ));
    }
    if (choice2.chosen && choice2.actor) {
      sections.push(el(
        "p",
        { class: "view-hint", id: "as-choice" },
        `选用人 ${choice2.actor} · ${choice2.chosen_at ?? "时间未读回"}` + (choice2.is_latest ? "" : `（选用的是 r${choice2.revision}，不是最新修订）`)
      ));
    }
    sections.push(el("h4", {}, "目标与方向"));
    sections.push(el("p", { class: "as-body" }, doc.objective));
    sections.push(el(
      "ul",
      { class: "list" },
      valueRow("输出类型", labelOf(doc.output_type), false),
      valueRow("品牌约束", doc.brand_constraints.join("、") || "未登记", true),
      valueRow("角色约束", doc.role_constraints.join("、") || "未登记", true),
      valueRow("镜头 / 视角", doc.lens === ASSIST_UNKNOWN ? "未登记" : doc.lens, true),
      valueRow("声音", doc.sound === ASSIST_UNKNOWN ? "未登记" : doc.sound, true),
      valueRow("边界", doc.limits.join("、") || "未登记", true)
    ));
    sections.push(el("h4", {}, "设计建议"));
    sections.push(el(
      "p",
      { class: states.provided ? "as-body" : "view-hint" },
      states.provided ? doc.neutral_creative : "尚未提供创意：这条方案已经保存，只是还没有写到创意。用「补充创意」补上。"
    ));
    sections.push(el("h4", {}, "脚本与分镜"));
    const storedShots = doc.shots ?? [];
    if (storedShots.length) {
      sections.push(el(
        "ul",
        { class: "list as-shot-list", id: "as-shots" },
        ...storedShots.map((shot) => el(
          "li",
          { class: "list-item value-row" },
          el("span", {}, `镜头 ${shot.index}`),
          el("small", {}, shot.duration_s === null ? "时长未定" : `时长 ${shot.duration_s} 秒`),
          el("span", {}, shot.purpose),
          el("small", {}, "镜头运动："),
          el("span", {}, shotCell(shot.camera) || "未登记"),
          el("small", {}, "声音："),
          el("span", {}, shotCell(shot.sound) || "未登记"),
          el("small", {}, "参考角色："),
          el("span", {}, shotCell(shot.reference_role) || "未登记")
        ))
      ));
      sections.push(el(
        "p",
        { class: "view-hint" },
        `镜头表读到 ${storedShots.length} 行：分镜 CSV、markdown 与纯文本里的镜头段都来自这一张表，页面不另写一份。`
      ));
    } else if (!states.provided) {
      sections.push(el(
        "p",
        { class: "view-hint" },
        "尚未提供创意，因此还没有可读的脚本；这条方案也没有登记镜头行。"
      ));
    } else {
      sections.push(el("p", { class: "as-body" }, doc.neutral_creative));
      sections.push(el(
        "p",
        { class: "view-hint" },
        "这条方案没有登记镜头行，所以脚本就是上面这段正文。要一张能在拍摄现场核对的分镜表，在「更多设置」里逐行写镜头，保存后这里会读回来；没有镜头行时分镜 CSV 会被服务按名字拒绝，页面不画一张空表冒充分镜。"
      ));
    }
    sections.push(el("h4", {}, "工具交接材料"));
    sections.push(doc.external_steps.length ? el("ul", { class: "list" }, ...doc.external_steps.map(stepRow)) : el("p", { class: "view-hint" }, "本方案没有登记外部步骤。"));
    sections.push(el(
      "p",
      { class: "view-hint" },
      "服务不派发也不核验这些步骤；编号是登记值，不是执行证据。"
    ));
    const referenceSummary = `当前 ${answer.reference_status.length} 条参考 · 已分析 ${answer.analysis_summary.analyzed} · 仅登记链接 ${answer.analysis_summary.linked_only}`;
    sections.push(el(
      "details",
      { class: "advanced", id: "as-basis" },
      el("summary", {}, `参考与依据（${referenceSummary}）`),
      el(
        "div",
        { class: "advanced-body" },
        el("ul", { class: "list" }, ...answer.reference_status.length ? answer.reference_status.map(referenceRow) : [el("li", { class: "list-item" }, "这条方案没有登记参考。")]),
        el(
          "p",
          { class: "view-hint" },
          "参考按写入时的版本与摘要固定；「已变化」表示对象后来前进了，「仅登记链接」表示没有那次摘要的反推证据。"
        )
      )
    ));
    const tools = doc.external_steps.map((step) => step.tool).filter((tool) => tool !== ASSIST_UNKNOWN && tool !== ASSIST_UNUSED);
    sections.push(el(
      "details",
      { class: "advanced", id: "as-tools" },
      el("summary", {}, "适用工具"),
      el(
        "div",
        { class: "advanced-body" },
        tools.length ? el("p", {}, `方案登记的工具：${tools.join("、")}。工具组合可以稍后再选。`) : el("p", { class: "view-hint" }, "还没有登记工具；这不妨碍保存与复制方案。")
      )
    ));
    sections.push(el(
      "details",
      { class: "advanced", id: "as-gaps" },
      el("summary", {}, `待补充内容（${doc.known_gaps.length}）`),
      el(
        "div",
        { class: "advanced-body" },
        doc.known_gaps.length ? el("ul", { class: "list" }, ...doc.known_gaps.map((gap) => el("li", { class: "list-item" }, gap))) : el("p", { class: "view-hint" }, "服务没有记录待补充项。")
      )
    ));
    const revisionRow = (revision) => el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, `r${revision.revision}`),
        el("small", {}, `${revision.created_by} · ${revision.created_at}` + (revision.readable ? "" : " · JSON 不可读")),
        el("small", { class: "value-mono" }, revision.content_sha256)
      ),
      el(
        "span",
        { class: "tag " + (revision.revision === answer.latest_revision ? "info" : "neutral") },
        revision.revision === answer.latest_revision ? "最新" : "旧版本"
      )
    );
    sections.push(el(
      "details",
      { class: "advanced", id: "as-revisions" },
      el("summary", {}, `修订历史（${answer.revisions.length}）`),
      el(
        "div",
        { class: "advanced-body" },
        el("ul", { class: "list" }, ...answer.revisions.map(revisionRow))
      )
    ));
    if (answer.does_not_say.length) {
      sections.push(el(
        "details",
        { class: "advanced", id: "as-claims" },
        el("summary", {}, "服务声明它没有说的话"),
        el(
          "div",
          { class: "advanced-body" },
          el("ul", { class: "list" }, ...answer.does_not_say.map((line) => el("li", { class: "list-item" }, line)))
        )
      ));
    }
    sections.push(comparePanel(answer), feedbackPanel(answer), actions, note);
    detailHost.replaceChildren(el(
      "section",
      { class: "panel as-detail", id: "as-plan" },
      ...sections
    ));
  }
  function feedbackPanel(answer) {
    let verdictWords = [];
    let wordsRead = false;
    let justRecorded = null;
    const outcome = el(
      "select",
      { id: "as-fb-outcome", class: "input" },
      el("option", { value: "" }, "暂不记录")
    );
    const target2 = el("input", {
      id: "as-fb-target",
      class: "input",
      maxlength: "200",
      placeholder: "拿去的入口（例如 elevenlabs--web-app--music）"
    });
    const actor = el("input", {
      id: "as-fb-actor",
      class: "input",
      maxlength: "200",
      placeholder: "记录人姓名（必填：这是一条具名的人的陈述）"
    });
    const noteArea = el("textarea", {
      id: "as-fb-note",
      class: "input",
      rows: "2",
      placeholder: "发生了什么（可选）：哪里可用、哪里不行、要带哪个限制走"
    });
    const sourceRef = el("input", {
      id: "as-fb-source",
      class: "input",
      maxlength: "200",
      placeholder: "外部编号（可留空：留空记为 UNUSED，页面不代铸）"
    });
    const model = el("input", {
      id: "as-fb-model",
      class: "input",
      maxlength: "200",
      placeholder: "当时用的模型/版本（可留空：留空记为未说明，不推断）"
    });
    const timecodes = el("input", {
      id: "as-fb-timecodes",
      class: "input",
      maxlength: "400",
      placeholder: "问题时间码，逗号分隔（例如 00:03-00:05）"
    });
    const dimensionHost = el("div", { class: "as-fb-dimensions", id: "as-fb-dimensions" });
    const addButton = el("button", {
      type: "button",
      class: "ghost-btn",
      id: "as-fb-add-dimension"
    }, "加一条维度");
    addButton.disabled = true;
    const dimensionRows = [];
    function addDimensionRow() {
      const name = el("input", {
        class: "input",
        maxlength: "120",
        placeholder: "维度（例如 画幅 / 时长 / 品牌色）"
      });
      const verdict = el(
        "select",
        { class: "input" },
        ...verdictWords.map((word) => el("option", { value: word.value }, word.label))
      );
      const note = el("input", {
        class: "input",
        maxlength: "1000",
        placeholder: "这一维度上的具体情况（可选）"
      });
      dimensionRows.push({ name, verdict, note });
      dimensionHost.append(el(
        "div",
        { class: "field-grid as-fb-dimension" },
        el("label", { class: "field-row" }, el("span", {}, "维度"), name),
        el("label", { class: "field-row" }, el("span", {}, "结论"), verdict),
        el("label", { class: "field-row" }, el("span", {}, "情况"), note)
      ));
    }
    const save = el(
      "button",
      { type: "button", class: "ghost-btn", id: "as-fb-save" },
      "记录这次外部使用"
    );
    save.disabled = true;
    const status = el("p", { class: "view-hint", id: "as-fb-status", role: "status" });
    const error = el("p", { class: "error", id: "as-fb-error", role: "alert" });
    const history = el("ul", { class: "list", id: "as-fb-history" });
    const planId = answer.plan_id;
    const revision = answer.latest_revision;
    function fillWords(words, select, keepDefault) {
      const previous = select.value;
      const defaultOption = [el("option", { value: "" }, "暂不记录")];
      select.replaceChildren(
        ...defaultOption,
        ...words.map((word) => el("option", { value: word.value }, word.label))
      );
      if (previous && words.some((word) => word.value === previous)) select.value = previous;
    }
    function tallyOf(list, value) {
      const count = list.outcome_histogram[value];
      return typeof count === "number" ? String(count) : "未说明";
    }
    function paint2(records, problem) {
      error.textContent = problem ?? "";
      const confirmed = justRecorded;
      justRecorded = null;
      const say = (line) => {
        status.textContent = (confirmed ?? "") + line;
      };
      if (!records) {
        history.replaceChildren();
        say(wordsRead ? "未读回：这一次没有从服务读到这条方案的反馈历史。" : "未读回：结果词随反馈历史一起从服务读到，读到之前这个面板不能写 —— 页面不替你手抄状态词。");
        return;
      }
      verdictWords = records.dimension_verdict_words;
      fillWords(records.outcome_words, outcome);
      if (!wordsRead) {
        wordsRead = true;
        save.disabled = false;
        addButton.disabled = false;
      }
      if (!records.total) {
        history.replaceChildren();
        say("尚无记录 —— 不记录是正常状态，页面不替你补一条 UNKNOWN。");
        return;
      }
      history.replaceChildren(...records.records.map((row) => el(
        "li",
        { class: "list-item", id: `as-fb-row-${row.feedback_no}` },
        `${row.outcome_label}（r${row.revision}） · ${row.target_key} · ${row.actor} · ${row.recorded_at} · 外部编号 ${row.source_ref}` + (row.note ? ` —— ${row.note}` : "")
      )));
      say(`已读回 ${records.total} 条自愿记录：` + records.outcome_words.map((word) => `${word.label} ${tallyOf(records, word.value)}`).join(" / ") + "。这些记录不把「外部未验证」改成已验证。");
    }
    async function readBack() {
      if (!selected) {
        paint2(null, "还没有工作区：这条记录要落到哪个工作区说不清，所以不写。");
        return;
      }
      try {
        paint2(await api(
          `/projects/${selected}/assistance-plans/${planId}/feedback`
        ), null);
      } catch (problem) {
        paint2(null, `反馈历史读回失败：${assistanceRefusal(problem)}`);
      }
    }
    save.onclick = () => {
      const workspace2 = selected;
      if (!workspace2 || busy2) return;
      if (!outcome.value) {
        error.textContent = "没有选择结果：不记录就不写入，页面不会替你补一个 UNKNOWN。";
        return;
      }
      if (!actor.value.trim()) {
        error.textContent = "记录人姓名必填：一条外部使用反馈是人的陈述，得说得出是谁说的。";
        actor.focus();
        return;
      }
      if (!target2.value.trim()) {
        error.textContent = "要写清拿去哪个入口，否则这条经验回到方案里也对不上号。";
        target2.focus();
        return;
      }
      busy2 = true;
      save.disabled = true;
      void (async () => {
        try {
          const written = await api(
            `/projects/${workspace2}/assistance-plans/${planId}/feedback`,
            {
              outcome: outcome.value,
              target_key: target2.value.trim(),
              target_model: model.value.trim() || null,
              dimensions: dimensionRows.map((row) => ({
                name: row.name.value.trim(),
                verdict: row.verdict.value,
                note: row.note.value.trim() || null
              })).filter((row) => row.name),
              issue_timecodes: timecodes.value.split(/[,\n]/).map((s) => s.trim()).filter((s) => s),
              actor: actor.value.trim(),
              note: noteArea.value.trim() || null,
              source_ref: sourceRef.value.trim() || null,
              revision
            }
          );
          error.textContent = "";
          justRecorded = `已记录：${written.feedback.outcome_label}（外部编号 ${written.feedback.source_ref}）。这是你的陈述：系统没有核验外部运行，方案的「外部未验证」保持不变。`;
          await readBack();
        } catch (problem) {
          error.textContent = `记录失败：${assistanceRefusal(problem)}。你的输入还在。`;
        } finally {
          busy2 = false;
          save.disabled = false;
        }
      })();
    };
    addButton.onclick = addDimensionRow;
    void readBack();
    return el(
      "section",
      { class: "panel as-feedback", id: "as-feedback" },
      el("h3", {}, "外部使用反馈（自愿）"),
      el(
        "p",
        { class: "view-hint" },
        "把材料拿去外部工具之后发生了什么，由你决定记不记。这条记录与「已保存／已提供／已选用／外部未验证」四个状态分开：记一条「可用」不会让系统核验通过，也不改变材料准备状态。"
      ),
      el(
        "div",
        { class: "field-grid" },
        el("label", { class: "field-row" }, el("span", {}, "结果"), outcome),
        el("label", { class: "field-row" }, el("span", {}, "拿去的入口"), target2),
        el("label", { class: "field-row" }, el("span", {}, "记录人"), actor),
        el("label", { class: "field-row" }, el("span", {}, "外部编号"), sourceRef)
      ),
      el("label", { class: "field-row" }, el("span", {}, "当时模型/版本"), model),
      el("label", { class: "field-row" }, el("span", {}, "问题时间码"), timecodes),
      el(
        "div",
        { class: "field-row" },
        el("span", {}, "逐维度结论"),
        addButton
      ),
      dimensionHost,
      el("label", { class: "field-row" }, el("span", {}, "发生了什么"), noteArea),
      save,
      status,
      error,
      el("p", { class: "view-hint", id: "as-fb-history-label" }, "已记录的历史"),
      history
    );
  }
  function comparePanel(answer) {
    const readable = answer.revisions.filter((row) => row.readable);
    const revisionOptions = () => readable.map((row) => el(
      "option",
      { value: String(row.revision) },
      `r${row.revision} · ${row.created_by} · ${row.created_at}`
    ));
    const from = el("select", {
      id: "as-compare-from",
      class: "input",
      "aria-label": "对比的较早修订"
    }, ...revisionOptions());
    const to = el("select", {
      id: "as-compare-to",
      class: "input",
      "aria-label": "对比的较晚修订"
    }, ...revisionOptions());
    if (readable.length >= 2) {
      to.value = String(readable[readable.length - 1].revision);
    }
    const run = el(
      "button",
      { type: "button", class: "ghost-btn", id: "as-compare-run" },
      "对比这两个修订"
    );
    const status = el("p", { class: "view-hint", id: "as-compare-status", role: "status" });
    const body = el("div", { id: "as-compare-body" });
    const fields = [
      { label: "目标", read: (doc) => doc.objective },
      { label: "输出类型", read: (doc) => labelOf(doc.output_type) },
      { label: "设计建议", read: (doc) => doc.neutral_creative },
      { label: "品牌约束", read: (doc) => doc.brand_constraints.join("、") || "未登记" },
      { label: "角色约束", read: (doc) => doc.role_constraints.join("、") || "未登记" },
      { label: "镜头 / 视角", read: (doc) => doc.lens },
      { label: "声音", read: (doc) => doc.sound },
      { label: "镜头表", read: (doc) => (doc.shots ?? []).map((shot) => `${shot.index} · ${shot.duration_s === null ? "时长未定" : `${shot.duration_s} 秒`} · ${shot.purpose}`).join(" / ") || "没有镜头行" },
      { label: "边界", read: (doc) => doc.limits.join("、") || "未登记" },
      { label: "待补充", read: (doc) => doc.known_gaps.join("、") || "未登记" },
      { label: "外部步骤", read: (doc) => doc.external_steps.map((step) => `${step.step} | ${step.tool} | ${step.job_id} | ${step.operation_id}`).join(" / ") || "没有登记" },
      { label: "参考", read: (doc) => doc.references.map((reference) => `${reference.kind} ${reference.id} r${reference.revision}`).join(" / ") || "没有登记" }
    ];
    async function compare() {
      const left = Number(from.value);
      const right = Number(to.value);
      if (!readable.length) {
        status.textContent = "这条方案没有可读的修订：正文解析不了，页面不猜内容。";
        body.replaceChildren();
        return;
      }
      if (left === right) {
        status.textContent = "两个下拉选的是同一个修订：对比需要两份不同的正文。";
        body.replaceChildren();
        return;
      }
      status.textContent = "正在读回这两个修订…";
      try {
        const read = (revision) => api(
          `/projects/${answer.project_id}/assistance-plans/${answer.plan_id}/revisions/${revision}`
        );
        const [older, newer] = await Promise.all([read(left), read(right)]);
        const rows = fields.map((field2) => {
          const before = field2.read(older.document);
          const after = field2.read(newer.document);
          return el(
            "li",
            { class: "list-item value-row" },
            el("span", {}, field2.label),
            el(
              "span",
              { class: "tag " + (before === after ? "neutral" : "info") },
              before === after ? "相同" : "不同"
            ),
            el("small", {}, `r${older.revision}：`),
            el("span", {}, before),
            el("small", {}, `r${newer.revision}：`),
            el("span", {}, after)
          );
        });
        body.replaceChildren(el("ul", { class: "list" }, ...rows));
        status.textContent = `对比的是 r${older.revision}（${older.content_sha256}）与 r${newer.revision}（${newer.content_sha256}）：两份正文各来自一次按修订读取，选用状态` + (older.is_chosen === newer.is_chosen ? `两边一致（${older.is_chosen ? "已选用" : "未选用"}）` : "在两边不同") + "。";
      } catch (problem) {
        body.replaceChildren();
        status.textContent = `对比读回失败：${assistanceRefusal(problem)}。没有读到正文就不比较，页面不拿一个版本冒充另一个。`;
      }
    }
    run.onclick = () => {
      void compare();
    };
    if (!readable.length) {
      run.disabled = true;
      status.textContent = "这条方案没有可读的修订，对比按不动：正文解析不了，页面不猜内容。";
    }
    return el(
      "details",
      { class: "advanced", id: "as-compare" },
      el("summary", {}, `修订对比（读到 ${readable.length} 个可读版本）`),
      el(
        "div",
        { class: "advanced-body" },
        el(
          "div",
          { class: "as-row" },
          el("label", { class: "field-row" }, el("span", {}, "较早"), from),
          el("label", { class: "field-row" }, el("span", {}, "较晚"), to)
        ),
        el("div", { class: "as-row" }, run),
        el(
          "p",
          { class: "view-hint" },
          "两份正文都从「按修订读取」的接口读回：新版本从来不覆盖旧版本，这里比较的就是服务里真实存下的两条记录。"
        ),
        status,
        body
      )
    );
  }
  function openChooseForm(answer, actions, note) {
    const name = el("input", {
      id: "as-choose-name",
      class: "input",
      maxlength: "200",
      placeholder: "选用人姓名（必填；这是一条具名人工记录）"
    });
    const error = el("p", { class: "error", role: "alert" });
    const confirm = el("button", {
      type: "submit",
      class: "primary-btn",
      id: "as-choose-submit"
    }, "确认选用");
    const cancel = el("button", {
      type: "button",
      class: "ghost-btn",
      id: "as-choose-cancel"
    }, "取消");
    const chooseForm = el(
      "form",
      { class: "as-choose", id: "as-choose-form" },
      el("label", { class: "field-row" }, el("span", {}, "以谁的名义选用"), name),
      el(
        "p",
        { class: "view-hint" },
        `将记录：${answer.latest_revision} 这一次修订被具名的人选用。它不是评分，也不是系统推荐；复制文本不需要这一步。`
      ),
      error,
      el("div", { class: "as-actions" }, confirm, cancel)
    );
    chooseForm.onsubmit = (event) => {
      event.preventDefault();
      const actor = name.value.trim();
      if (!actor) {
        error.textContent = "请填写选用人姓名：只有具名的人可以选用，代理不能替人选用。";
        name.focus();
        return;
      }
      confirm.disabled = true;
      void (async () => {
        try {
          const chosen = await api(
            `/projects/${selected}/assistance-plans/${answer.plan_id}/choose`,
            { actor, actor_kind: "human", revision: answer.latest_revision }
          );
          note.textContent = `已记录：${actor} 选用 r${answer.latest_revision}。`;
          renderDetail(chosen);
          await refreshPlans();
        } catch (failure) {
          error.textContent = `选用失败：${assistanceRefusal(failure)}`;
          confirm.disabled = false;
        }
      })();
    };
    cancel.onclick = () => {
      actions.replaceChildren();
      renderDetail(answer);
    };
    actions.replaceChildren(chooseForm);
    name.focus();
  }
  function endEditing() {
    editing = null;
    duplicateFrom = "";
    submit.textContent = "整理方案";
    cancelEdit.classList.add("as-hidden");
  }
  const DRAFT_PREFIX = "design-lab.plan-draft";
  const DRAFT_TTL_MS = 24 * 60 * 60 * 1e3;
  const DRAFT_MAX_CHARS = 12e3;
  const draftSlot = () => editing ? `revise:${editing.planId}:r${editing.expectedRevision}` : duplicateFrom ? `duplicate:${duplicateFrom}` : `new:${selected}`;
  const draftValues = () => ({
    objective: objective.value,
    creative: creative.value,
    brand: brand.value,
    role: role.value,
    lens: lens.value,
    sound: sound.value,
    gaps: gaps.value,
    limits: limits.value,
    steps: stepText.value,
    author: author.value
  });
  const draftShots = () => shotRows.map((row) => ({
    duration: row.duration.value,
    purpose: row.purpose.value,
    camera: row.camera.value,
    soundNote: row.soundNote.value,
    role: row.role.value
  }));
  const hasDraftText = (fields, shots) => Object.values(fields).some((value) => value.trim() !== "") || shots.some((row) => Object.values(row).some((value) => value.trim() !== ""));
  const writeDraft = () => {
    const slot = draftSlot();
    const fields = draftValues();
    const shots = draftShots();
    if (!hasDraftText(fields, shots)) return;
    try {
      const payload = JSON.stringify({ slot, savedAt: Date.now(), fields, shots });
      if (payload.length > DRAFT_MAX_CHARS) return;
      globalThis.localStorage?.setItem(`${DRAFT_PREFIX}:${slot}`, payload);
    } catch {
    }
  };
  const clearDraft = (slot) => {
    try {
      globalThis.localStorage?.removeItem(`${DRAFT_PREFIX}:${slot}`);
    } catch {
    }
  };
  const offerDraft = () => {
    const slot = draftSlot();
    let saved = null;
    try {
      const raw = globalThis.localStorage?.getItem(`${DRAFT_PREFIX}:${slot}`);
      if (!raw || raw.length > DRAFT_MAX_CHARS) return;
      saved = JSON.parse(raw);
    } catch {
      return;
    }
    if (!saved || saved.slot !== slot || typeof saved.savedAt !== "number" || Date.now() - saved.savedAt > DRAFT_TTL_MS) return;
    const fields = saved.fields;
    const restored = {
      ...draftValues(),
      ...Object.fromEntries(Object.entries(fields ?? {}).filter(([, value]) => typeof value === "string"))
    };
    const rawShots = Array.isArray(saved.shots) ? saved.shots : [];
    const shots = rawShots.filter((row) => row && typeof row === "object" && typeof row.purpose === "string" && typeof row.duration === "string" && typeof row.camera === "string" && typeof row.soundNote === "string" && typeof row.role === "string");
    if (!hasDraftText(restored, shots)) return;
    for (const [key, value] of Object.entries(restored)) {
      const node = {
        objective,
        creative,
        brand,
        role,
        lens,
        sound,
        gaps,
        limits,
        steps: stepText,
        author
      }[key];
      node.value = value;
    }
    if (shots.length) {
      clearShotRows();
      for (const row of shots) addShotRow(row);
      objective.focus();
    }
    formStatus.textContent = `这台机器上有一份未完成的编辑（${new Date(saved.savedAt).toLocaleString()}），已经放回表单：它只在本机，超过 24 小时就不再拿回来，保存成功后会清掉。输出类型按这条方案原本的类型与服务读回的词表，参考与附件不在草稿里，需要重新挑。`;
  };
  let draftTimer = null;
  const scheduleDraft = () => {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(writeDraft, 400);
  };
  const cancelDraftWrite = (slot) => {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = null;
    clearDraft(slot);
  };
  form.addEventListener("input", scheduleDraft);
  form.addEventListener("change", scheduleDraft);
  async function openFormFor(doc, submitLabel, statusLine, focusTarget) {
    if (!workspaces.some((project2) => project2.id === doc.project_id)) {
      workspaces = (await loadWorkspaces()).projects;
    }
    selected = doc.project_id;
    fillWorkspaces();
    objective.value = doc.objective;
    chooseOutputType(doc.output_type);
    creative.value = doc.neutral_creative === ASSIST_UNKNOWN ? "" : doc.neutral_creative;
    brand.value = doc.brand_constraints.join("、");
    role.value = doc.role_constraints.join("、");
    lens.value = doc.lens === ASSIST_UNKNOWN ? "" : doc.lens;
    sound.value = doc.sound === ASSIST_UNKNOWN ? "" : doc.sound;
    gaps.value = doc.known_gaps.join("、");
    limits.value = doc.limits.join("、");
    stepText.value = doc.external_steps.map((step) => [
      step.step,
      step.tool === ASSIST_UNKNOWN ? "" : step.tool,
      step.job_id === ASSIST_UNUSED ? "" : step.job_id,
      step.operation_id === ASSIST_UNUSED ? "" : step.operation_id
    ].join(" | ")).join("\n");
    fillShotRows(doc.shots ?? []);
    references = doc.references.map((reference) => ({
      kind: reference.kind,
      id: reference.id
    }));
    await refreshReferenceSources();
    await refreshPlans();
    submit.textContent = submitLabel;
    cancelEdit.classList.remove("as-hidden");
    more.open = true;
    formStatus.textContent = statusLine;
    clearFieldRefusal();
    offerDraft();
    form.scrollIntoView({ block: "start" });
    focusTarget.focus();
  }
  async function startEditing(answer, focusCreative) {
    const doc = answer.current;
    if (!doc) return;
    editing = { planId: answer.plan_id, expectedRevision: answer.latest_revision };
    duplicateFrom = "";
    await openFormFor(
      doc,
      "保存为新修订",
      `正在修订 r${answer.latest_revision}：保存会追加一条新修订，旧版本保留。`,
      focusCreative ? creative : objective
    );
  }
  async function startDuplicating(answer) {
    const doc = answer.current;
    if (!doc) return;
    editing = null;
    duplicateFrom = answer.plan_id;
    await openFormFor(
      doc,
      "另存为新方案",
      `以上内容取自 ${answer.plan_id} 的 r${doc.revision}：保存会新建一条方案（编号由服务铸造），这一条与它的修订历史都不变。参考与附件只带 id，保存时由服务重新核对，对不上会被点名拒绝。`,
      objective
    );
  }
  async function openPlan(planId) {
    if (!selected) return;
    detailHost.replaceChildren(el("p", { class: "view-loading" }, "正在读回方案…"));
    try {
      const answer = await api(
        `/projects/${selected}/assistance-plans/${planId}`
      );
      renderDetail(answer);
      document.getElementById("as-plan")?.scrollIntoView({ block: "start" });
    } catch (error) {
      detailHost.replaceChildren(
        el("p", { class: "error" }, `方案读回失败：${assistanceRefusal(error)}`),
        el("button", {
          type: "button",
          class: "ghost-btn",
          onclick: () => {
            void openPlan(planId);
          }
        }, "重新读回")
      );
    }
  }
  async function afterWrite(planId, message2) {
    formStatus.textContent = message2;
    await openPlan(planId);
    await refreshPlans();
  }
  async function submitPlan() {
    if (busy2) return;
    clearFieldRefusal();
    formStatus.replaceChildren();
    const text2 = objective.value.trim();
    if (!text2) {
      showFieldRefusal(
        objective,
        "请先写下要完成的设计目标：保存的是一条方案记录，不是一次运行。"
      );
      return;
    }
    if (!author.value.trim()) {
      showFieldRefusal(author, "记录人不能为空：方案要写明是谁写的。");
      return;
    }
    if (!chosenOutputType()) {
      showFieldRefusal(
        outputType,
        "输出类型未读回，暂时无法保存；这个选择来自服务，页面不手抄一份词表。"
      );
      return;
    }
    const stepRows = assistanceSteps(stepText.value);
    if (stepRows === null) {
      showFieldRefusal(
        stepText,
        "外部步骤每行都要有步骤名称：格式是「步骤 | 工具 | 作业编号 | 操作编号」，后三项可留空。"
      );
      return;
    }
    const shots = shotTable();
    if (shots.problem) {
      more.open = true;
      showFieldRefusal(shotHost, shots.problem);
      return;
    }
    busy2 = true;
    submit.disabled = true;
    const draftWasFor = draftSlot();
    try {
      if (!selected) {
        const name = workspaceName.value.trim() || text2.slice(0, 20);
        const created = await api("/projects", { name });
        selected = created.project.id;
        workspaces = (await loadWorkspaces()).projects;
        fillWorkspaces();
      }
      const body = {
        objective: text2,
        output_type: chosenOutputType(),
        neutral_creative: creative.value.trim() || null,
        brand_constraints: assistanceWords(brand.value),
        role_constraints: assistanceWords(role.value),
        lens: lens.value.trim() || null,
        sound: sound.value.trim() || null,
        references: references.map((reference) => ({
          kind: reference.kind,
          id: reference.id
        })),
        external_steps: stepRows,
        known_gaps: assistanceWords(gaps.value),
        limits: assistanceWords(limits.value),
        shots: shots.rows,
        created_by: author.value.trim()
      };
      if (editing) {
        const saved = await api(
          `/projects/${selected}/assistance-plans/${editing.planId}/revisions`,
          { ...body, expected_revision: editing.expectedRevision }
        );
        const planId = saved.plan.plan_id;
        cancelDraftWrite(draftWasFor);
        endEditing();
        objective.value = "";
        creative.value = "";
        references = [];
        stepText.value = "";
        clearShotRows();
        renderReferences();
        await afterWrite(planId, `已保存为 r${saved.revision}：旧修订保留，新修订成为最新。`);
      } else {
        const copiedFrom = duplicateFrom;
        const saved = await api(
          `/projects/${selected}/assistance-plans`,
          body
        );
        cancelDraftWrite(draftWasFor);
        objective.value = "";
        creative.value = "";
        references = [];
        stepText.value = "";
        clearShotRows();
        renderReferences();
        endEditing();
        await afterWrite(
          saved.plan.plan_id,
          (copiedFrom ? `已复制为新的方案 ${saved.plan.plan_id}：内容取自 ${copiedFrom}，那一条与它的修订历史都没有变化。` : "已保存 ") + `r${saved.revision}。` + (saved.plan.neutral_creative === ASSIST_UNKNOWN ? "这条方案还没有创意，四态里「方案已提供」会保持为否。" : "")
        );
      }
      await refreshReferenceSources();
    } catch (error) {
      const envelope = error?.serviceEnvelope;
      if (editing && envelope?.error === "ASSISTANCE_PLAN_REVISION_CONFLICT") {
        clearFieldRefusal();
        formError.replaceChildren(
          el("span", {}, `保存失败：${assistanceRefusal(error)}。这次写入按 r${editing.expectedRevision} 准备，服务里的方案已经前进；你的输入还在，读回最新后可以再保存。`),
          el("button", {
            type: "button",
            class: "ghost-btn",
            id: "as-reload-latest",
            onclick: () => {
              void (async () => {
                const planId = editing?.planId;
                if (!planId) return;
                const answer = await api(
                  `/projects/${selected}/assistance-plans/${planId}`
                );
                renderDetail(answer);
                await startEditing(answer, false);
              })();
            }
          }, "读回最新并保留我的输入")
        );
      } else {
        const refusal = assistanceRefusal(error);
        clearFieldRefusal();
        formError.textContent = `保存失败：${refusal}${refusal.endsWith("。") ? "" : "。"}你的输入还在这个表单里，改动没有离开它。`;
      }
    } finally {
      busy2 = false;
      submit.disabled = outputTypes.length === 0;
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    void submitPlan();
  };
  cancelEdit.onclick = () => {
    const copiedFrom = duplicateFrom;
    const planBeingRevised = editing?.planId ?? "";
    endEditing();
    formStatus.textContent = copiedFrom ? `已取消复制：${copiedFrom} 与它的内容都没有任何变化，也没有新方案被写入。` : `已取消修订${planBeingRevised ? "：" + planBeingRevised : ""}；服务里的方案没有变化。`;
    clearFieldRefusal();
  };
  addReference.onclick = () => {
    const chosen = assetSelect.value;
    const separator = chosen.indexOf(":");
    if (separator < 1) return;
    const reference = { kind: chosen.slice(0, separator), id: chosen.slice(separator + 1) };
    if (references.some((entry) => entry.kind === reference.kind && entry.id === reference.id))
      return;
    references = [...references, reference];
    renderReferences();
  };
  workspace.onchange = () => {
    selected = workspace.value;
    workspaceNameRow.classList.toggle("as-hidden", selected !== "");
    references = [];
    void (async () => {
      try {
        await refreshReferenceSources();
        await refreshPlans();
      } catch (error) {
        showFieldRefusal(workspace, `工作区读数失败：${assistanceRefusal(error)}`);
      }
    })();
  };
  const types = await loadVocabulary();
  outputTypes = types.output_types;
  materials = types.export_formats ?? [];
  fillPlanTypeFilter();
  outputType.replaceChildren(
    ...outputTypes.length ? outputTypes.map((option2) => el(
      "label",
      { class: "as-chip" },
      el("input", { type: "radio", name: "as-output-type", value: option2.value }),
      el("span", {}, option2.label)
    )) : [el("span", { class: "as-chips-empty" }, "输出类型未读回")]
  );
  submit.disabled = outputTypes.length === 0;
  const listing = await loadWorkspaces();
  workspaces = listing.projects;
  selected = workspaces.length ? workspaces[workspaces.length - 1].id : "";
  fillWorkspaces();
  fillAssets();
  renderReferences();
  void (async () => {
    try {
      await loadKnowledgeChoices();
    } catch (error) {
      knowledgeNotice = `库未读回：${assistanceRefusal(error)}`;
      fillAssets();
      renderReferences();
    }
  })();
  renderPlans();
  offerDraft();
  if (selected) {
    await refreshReferenceSources();
    await refreshPlans();
  } else {
    assetsNotice = "";
  }
  const notice = notices();
  meta.replaceChildren(
    ...notice ? [el("p", { class: "error" }, notice)] : [],
    el(
      "p",
      { class: "view-hint" },
      "四态由服务读回：已保存、方案已提供、用户选用、外部未验证。「已保存」不等于「已生成」；「外部未验证」不是警告，是服务不派发也不核验外部步骤。"
    )
  );
  target.replaceChildren(
    el(
      "div",
      { class: "page-head as-head" },
      el(
        "div",
        {},
        el("h2", {}, "设计辅助"),
        el("p", {}, "写下一个目标，保存为一条可读的方案：先有需求、参考附件与输出类型，工具与模型稍后再选。页面不做聊天气泡流、节点画布或多 Agent 控制台。")
      )
    ),
    el("div", { class: "split as-split" }, form, listPanel),
    detailHost,
    meta
  );
}
const TP_PICK_ORDER = ["software", "agent", "entry", "model", "task_mode"];
const TP_ADVANTAGE_FIELDS = ["input_modality", "reference_roles", "output_form", "prompt_style"];
const TP_LIMIT_FIELDS = ["negative_input", "known_conflicts", "asset_limits", "ranges"];
const TP_OFFICIAL_PROVENANCE = ["OFFICIAL_DOC", "OPEN_SOURCE_IMPL"];
const TP_SUPPORT_TAG = {
  DOCUMENTED_CLAIM: "info",
  CONDITIONAL: "warn",
  UNREACHED: "bad",
  USER_DRAFT: "neutral"
};
const TP_SUPPORT_NOTE = {
  DOCUMENTED_CLAIM: "官方页面写到了这一项，但本项目没有跑过",
  CONDITIONAL: "官方页面自述尚未交付，或只在另一个入口成立",
  UNREACHED: "本轮没有取回任何官方字节，全部字段保持未知",
  USER_DRAFT: "某个人在这里登记了意向，没有对外部目标的证据"
};
const TP_VERDICT_TAG = {
  DOCUMENTED_SUPPORT: "info",
  DOCUMENTED_NOT_SUPPORT: "bad",
  UNKNOWN: "neutral",
  NOT_APPLICABLE: "warn"
};
const TP_DEFAULT_ASK = {
  modality: "一段文本加一张参考图",
  reference_role: "这张参考图承担 style",
  asset_count: "3 张参考图",
  asset_format: "PNG",
  duration: "8 秒",
  aspect: "9:16",
  resolution: "1080x1920",
  negative_input: "一段负向提示",
  parameter: "seed"
};
const TP_DEFAULT_DIMENSIONS = ["modality", "reference_role", "negative_input", "parameter"];
function tpFieldText(field2) {
  if (!field2) return "这一项没有读回来";
  if (field2.value !== null && field2.value !== void 0) return field2.value;
  return field2.reason ?? "没有值，也没有说明为什么没有值（这是档案的缺陷，不是一种支持声明）";
}
function tpSupportBadge(state) {
  return el("span", {
    class: "tag " + (TP_SUPPORT_TAG[state] ?? "neutral"),
    dataset: { support: state }
  }, en(state));
}
function tpRefusal(error) {
  const envelope = error?.serviceEnvelope;
  const code = envelope?.error;
  const detail = envelope?.detail;
  if (typeof code !== "string") return errMsg(error);
  return typeof detail === "string" && detail ? `${code}：${detail}` : code;
}
async function renderTargetProfiles(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回目标档案词表与档案清单…"));
  const axesRead = await apiOrEmpty(
    "/target-profile-axes",
    OFFLINE.targetProfileAxes
  );
  const listRead = await apiOrEmpty(
    "/target-profiles?limit=100",
    OFFLINE.targetProfiles
  );
  let axesNotice = shapeNotice(axesRead);
  let listNotice = shapeNotice(listRead);
  let axesOffline = disconnectedNotice(axesRead);
  let listOffline = disconnectedNotice(listRead);
  const axes = axesRead;
  let profiles = listRead.profiles;
  const axisLabel = new Map(axes.axes.map((option2) => [option2.key, option2.label]));
  const fieldLabel = new Map(axes.capability_fields.map((option2) => [option2.key, option2.label]));
  const provenanceLabel = new Map(
    axes.provenance_kinds.map((option2) => [option2.key, option2.label])
  );
  const measuredFields = axesOffline || typeof axes.measured_fields !== "number" ? null : axes.measured_fields;
  const histogramCount = (kind) => {
    if (listOffline) return null;
    const value = listRead.provenance_histogram?.[kind];
    return typeof value === "number" ? value : null;
  };
  const numberOr = (value) => value === null ? "未读回" : String(value);
  const chosen = {};
  for (const key of TP_PICK_ORDER) chosen[key] = "";
  let planOnly = false;
  let resolved = null;
  let answer = null;
  let stale = false;
  let busy2 = false;
  const askedInputs = /* @__PURE__ */ new Map();
  const software = el("select", { id: "tp-software", class: "input" });
  const agent = el("select", { id: "tp-agent", class: "input" });
  const entry = el("select", { id: "tp-entry", class: "input" });
  const model = el("select", { id: "tp-model", class: "input" });
  const taskMode = el("select", { id: "tp-task-mode", class: "input" });
  const pickers = {
    software,
    agent,
    entry,
    model,
    task_mode: taskMode
  };
  const planOnlyBox = el("input", { type: "checkbox", id: "tp-plan-only" });
  const actor = el("input", {
    id: "tp-actor",
    class: "input",
    maxlength: "200",
    placeholder: "你的名字或代号（登记草稿目标时必填，页面不代人签名）"
  });
  const sourceRef = el("input", {
    id: "tp-source-ref",
    class: "input",
    maxlength: "200",
    placeholder: "外部作业编号：自己填写；留空就是不使用，服务写 UNUSED"
  });
  const combination = el("p", { class: "view-hint tp-name", id: "tp-combination", role: "status" });
  const limits = el("p", { class: "view-hint tp-name", id: "tp-limits" });
  const creative = el("textarea", {
    id: "tp-creative",
    class: "input",
    rows: "4",
    placeholder: "一段中性的创意说明。它不跟着目标重写：02:68「更换模型时保留故事、品牌、镜头目的与素材角色」。"
  });
  const brand = el("input", {
    id: "tp-brand",
    class: "input",
    placeholder: "品牌约束（用、或逗号分隔），切换目标后仍在原位"
  });
  const verifyState = el("div", { class: "view-hint", id: "tp-verify-state", role: "status" });
  const verdictHost = el("div", { id: "tp-verdicts" });
  const validate = el(
    "button",
    { type: "button", class: "primary-btn", id: "tp-validate" },
    "按这个目标重新校验"
  );
  const verifyError = el("p", { class: "error", id: "tp-verify-error", role: "alert" });
  const officialHead = el("div", { class: "kb-meta", id: "tp-official-head" });
  const officialList = el("ul", { class: "list", id: "tp-official-list" });
  const untestedHead = el("div", { class: "kb-meta", id: "tp-untested-head" });
  const untestedList = el("ul", { class: "list", id: "tp-untested-list" });
  const officialPanel = el(
    "section",
    {
      class: "panel",
      id: "tp-official",
      dataset: { column: "official" }
    },
    el("h3", {}, "官方支持"),
    officialHead,
    officialList
  );
  const untestedPanel = el(
    "section",
    {
      class: "panel",
      id: "tp-untested",
      dataset: { column: "untested" }
    },
    el("h3", {}, "本项目未测试"),
    untestedHead,
    untestedList
  );
  const routeNote = el("p", { class: "view-hint", id: "tp-route-note" });
  const routeHost = el("div", { class: "grid-stack", id: "tp-routes" });
  const fieldHost = el("div", { class: "grid-stack", id: "tp-more-fields" });
  const dimensionHost = el("div", { class: "grid-stack", id: "tp-dimensions" });
  const draftOut = el("p", { class: "tp-line", id: "tp-draft-out", role: "status" });
  const draftSave = el(
    "button",
    { type: "button", class: "ghost-btn", id: "tp-draft-save" },
    "把当前组合登记为草稿目标"
  );
  const meta = el("div", { class: "kb-meta", id: "tp-meta", role: "status" });
  function poolBefore(axisIndex) {
    if (axisIndex > 0 && !chosen.software) return [];
    let pool = profiles;
    for (let i = 0; i < axisIndex; i += 1) {
      const key = TP_PICK_ORDER[i];
      if (!chosen[key]) break;
      pool = pool.filter((profile) => profile.axes[key] === chosen[key]);
    }
    return pool;
  }
  function optionValues(axisIndex, key) {
    const seen = [];
    for (const profile of poolBefore(axisIndex)) {
      const value = profile.axes[key];
      if (typeof value === "string" && value && !seen.includes(value)) seen.push(value);
    }
    return seen.sort();
  }
  function fillPicker(key, axisIndex, emptyLabel) {
    const select = pickers[key];
    const pool = poolBefore(axisIndex);
    const values = optionValues(axisIndex, key);
    if (chosen[key] && !values.includes(chosen[key])) chosen[key] = "";
    select.replaceChildren(
      el("option", { value: "" }, emptyLabel),
      ...values.map((value) => el(
        "option",
        { value },
        `${value} · 这个入口下 ${pool.filter((profile) => profile.axes[key] === value).length} 份档案`
      ))
    );
    select.value = chosen[key];
  }
  function fillPickers() {
    const catalogued = profiles.map((profile) => profile.axes.software ?? "");
    const values = [...new Set([...axes.software, ...catalogued].filter((value) => value))].sort();
    software.replaceChildren(
      el("option", { value: "" }, "暂不指定（未知目标，不是一次可运行的选择）"),
      ...values.map((value) => el(
        "option",
        { value },
        catalogued.includes(value) ? value : `${value} · 服务词表里有，档案还没覆盖`
      ))
    );
    software.value = chosen.software;
    const pending = chosen.software ? "" : "（先选软件或 Agent）";
    fillPicker("agent", 1, `未声明 Agent：档案没填这一轴，不等于没有 Agent${pending}`);
    fillPicker("entry", 2, `接入方式未指定${pending}`);
    fillPicker("model", 3, `模型未指定${pending}`);
    fillPicker("task_mode", 4, `任务模式未指定${pending}`);
  }
  function resolveTarget() {
    const pool = poolBefore(TP_PICK_ORDER.length);
    resolved = pool.length === 1 ? pool[0] : null;
  }
  function combinationText() {
    if (!chosen.software) {
      return "当前组合：暂不指定目标。这不是一个可运行的目标，只是一个还没指定的规划状态" + (planOnly ? " ｜ 已勾选仅规划" : "");
    }
    if (resolved) {
      const parts2 = TP_PICK_ORDER.map((key) => `${axisLabel.get(key) ?? key}：${resolved?.axes[key] ?? "未声明"}`);
      return `${parts2.join(" · ")} —— 唯一对应档案 ${resolved.profile_key}（${resolved.origin === "SEEDED" ? "配置内种子" : "某人登记的草稿"}）` + (planOnly ? " ｜ 仅规划" : "");
    }
    const parts = TP_PICK_ORDER.map((key) => `${axisLabel.get(key) ?? key}：${chosen[key] || "未选"}`);
    return `${parts.join(" · ")} —— 当前组合对应 ${poolBefore(TP_PICK_ORDER.length).length} 份档案，还没唯一到一个目标` + (planOnly ? " ｜ 仅规划" : "");
  }
  function limitsText() {
    if (!chosen.software) {
      return `「暂不指定」的限制：这一屏不推荐路线、不校验参数，也不会运行任何东西。服务在清单应答里写着 executable=${String(listRead.executable)}；"没有指定目标" 与 "目标已经可以跑" 是两件事。`;
    }
    if (!resolved) {
      return `还没唯一到一个目标：可以读档案，但不能校验一个不存在的组合。服务的可执行常量是 executable=${String(listRead.executable)}。`;
    }
    if (planOnly) {
      return `「仅规划」的限制：这个组合只作为规划材料留着。02:66 说用户仍能保留仅规划的未验证路线，但系统不能标它已可执行；本轮对这份档案读到的 executable=${String(resolved.executable)}，没有一次外部调用。`;
    }
    return `两条始终成立的限制：左栏「官方支持」只是别人的页面或实现里写了什么，右栏「本项目未测试」才是我们自己的状态（实测字段 ${numberOr(measuredFields)} 项）；并且本轮不运行任何外部产品或模型（读到的 executable=${String(resolved.executable)}）。`;
  }
  function fieldRow2(labelText, field2) {
    const state = field2?.state ?? "UNKNOWN";
    const tag = state === "DOCUMENTED" ? "info" : state === "NOT_DOCUMENTED" ? "warn" : "bad";
    const provenance = field2?.provenance ?? "";
    return el(
      "li",
      { class: "list-item value-row" },
      el(
        "div",
        { class: "kb-badges kb-badges-start" },
        el("strong", { class: "tp-name" }, labelText),
        el("span", { class: "tag " + tag }, en(state)),
        el(
          "span",
          { class: "tag neutral" },
          provenanceLabel.get(provenance) ?? "出处不在服务词表里"
        )
      ),
      el("small", { class: "tp-name" }, tpFieldText(field2)),
      ...field2?.source ? [el(
        "small",
        { class: "value-mono" },
        `${field2.source}${field2.observed_at ? ` · 读到日 ${field2.observed_at}` : ""}`
      )] : []
    );
  }
  function rowsFor(keys, fields) {
    return keys.map((key) => fieldRow2(fieldLabel.get(key) ?? key, fields[key]));
  }
  function measuredFieldCount(fields) {
    return Object.keys(fields).filter((key) => fields[key].provenance === "PROJECT_MEASURED").length;
  }
  function renderTruthColumns() {
    const subject = resolved;
    const fields = subject?.fields ?? {};
    const keys = Object.keys(fields);
    const officialKeys = keys.filter(
      (key) => TP_OFFICIAL_PROVENANCE.includes(fields[key].provenance)
    );
    const untestedKeys = keys.filter((key) => !officialKeys.includes(key));
    officialHead.replaceChildren(
      el("p", {}, subject ? `这份档案里出处属于官方文档或开源实现的字段：${officialKeys.length} 项` : listOffline ? "本批有几份档案、各出处多少项，都是没问到的数，不写成 0。" : `还没唯一到一个目标。本批 ${profiles.length} 份档案合计：官方文档出处 ${numberOr(histogramCount("OFFICIAL_DOC"))} 项、开源实现证据 ${numberOr(histogramCount("OPEN_SOURCE_IMPL"))} 项（读自清单应答的 provenance_histogram，不是页面自己数的）`),
      el("p", {}, '这一栏只说"别人的页面或实现里写着什么"。它不等于本项目验证过——验证过的东西在右栏，右栏现在是空的。')
    );
    officialList.replaceChildren(...subject && officialKeys.length ? rowsFor(officialKeys, fields) : [emptyLi(
      listRead,
      "尚无官方出处字段",
      subject ? "这份档案的每个字段都不是官方文档或开源实现的出处。" : "唯一到一个目标之后，这里逐项列出它的官方出处字段。"
    )]);
    untestedHead.replaceChildren(
      el(
        "p",
        {
          id: "tp-measured-count",
          // 全批的实测字段数读服务的 axes.measured_fields；这一份档案自己的数现数，不写死。
          dataset: {
            all: numberOr(measuredFields),
            profile: subject ? String(measuredFieldCount(fields)) : ""
          }
        },
        subject ? `本项目实测字段数（这份档案）：${measuredFieldCount(fields)}` : `本项目实测字段数（全部档案合计，读自 axes.measured_fields）：${numberOr(measuredFields)}`
      ),
      el("p", {}, `出处直方图里的本项目实测（PROJECT_MEASURED）：${numberOr(histogramCount("PROJECT_MEASURED"))} 项`),
      el("p", {}, axes.measured_note || '未读回服务关于"这一列为什么是这个数"的说明。'),
      el(
        "div",
        { class: "grid-stack", id: "tp-support-histogram" },
        ...Object.entries(listRead.support_histogram ?? {}).length ? Object.entries(listRead.support_histogram ?? {}).map(([state, count]) => el(
          "p",
          { class: "tp-line" },
          tpSupportBadge(state),
          ` ${TP_SUPPORT_NOTE[state] ?? "这一档不在服务的 support_states 词表里，按原词显示"}：${count} 份档案`
        )) : [el(
          "p",
          { class: "tp-line", id: "tp-support-histogram-empty" },
          listOffline ? "支持状态直方图未读回。" : "支持状态直方图未读回：应答里没有这个映射。"
        )]
      )
    );
    untestedList.replaceChildren(
      ...subject ? rowsFor(untestedKeys.length ? untestedKeys : keys, fields) : profiles.map((profile) => el(
        "li",
        { class: "list-item value-row" },
        el(
          "div",
          { class: "kb-badges kb-badges-start" },
          el("strong", { class: "tp-name" }, profile.axes.software ?? profile.profile_key),
          tpSupportBadge(profile.support_state)
        ),
        el(
          "small",
          { class: "tp-name" },
          `${TP_SUPPORT_NOTE[profile.support_state] ?? "按原词显示"}；档案 ${profile.profile_key} 里本项目实测 0 项`
        )
      )),
      ...(subject?.reach_attempts ?? []).length ? [el(
        "li",
        { class: "list-item value-row", id: "tp-reach-attempts" },
        el("strong", { class: "tp-name" }, "取回尝试（档案正文登记的每一次）"),
        ...(subject?.reach_attempts ?? []).map((attempt) => el(
          "small",
          { class: "value-mono" },
          attempt
        ))
      )] : [],
      ...subject?.conditional_reason ? [el(
        "li",
        { class: "list-item value-row", id: "tp-conditional-reason" },
        el("strong", { class: "tp-name" }, "条件成立的原因（档案正文原句）"),
        el("small", { class: "tp-name" }, subject.conditional_reason)
      )] : []
    );
  }
  function routePool() {
    if (!chosen.software) return [];
    return poolBefore(1);
  }
  function renderRoutes() {
    const pool = routePool();
    if (!pool.length) {
      routeHost.replaceChildren(el(
        "p",
        { class: "tp-line", id: "tp-routes-empty" },
        chosen.software ? '这个软件下没有可读回的档案：不推荐任何路线，也不把"没有档案"写成"不支持"。' : '暂不指定目标：这一屏不给路线。"没指定"不是一条通用路线，也不是一次可运行的选择。'
      ));
      routeNote.textContent = "上面那句是状态说明，不是一条候选。";
      return;
    }
    const documented = pool.filter((profile) => profile.support_state === "DOCUMENTED_CLAIM");
    const ordered = (documented.length ? documented : pool).slice().sort((a, b) => a.profile_key.localeCompare(b.profile_key));
    const picked = ordered.slice(0, 2);
    routeHost.replaceChildren(...picked.map((profile, index) => el(
      "article",
      {
        class: "row-card grid-stack",
        id: `tp-route-${index + 1}`,
        dataset: { profile: profile.profile_key, support: profile.support_state }
      },
      el(
        "h4",
        { class: "tp-name" },
        `${profile.axes.software ?? "软件未声明"} · ${profile.axes.entry ?? "接入方式未声明"} · ${profile.axes.task_mode ?? "任务模式未声明"}`
      ),
      el(
        "div",
        { class: "kb-badges kb-badges-start" },
        tpSupportBadge(profile.support_state),
        el("span", { class: "tag neutral" }, "并列候选，不排名"),
        ...planOnly ? [el("span", { class: "tag warn" }, "仅规划")] : []
      ),
      el(
        "div",
        { class: "grid-stack", id: `tp-route-${index + 1}-advantage` },
        el("p", { class: "tp-line" }, el("strong", {}, "优势（档案正文原句）")),
        ...TP_ADVANTAGE_FIELDS.map((key) => el(
          "p",
          { class: "tp-line" },
          `${fieldLabel.get(key) ?? key}：${tpFieldText(profile.fields[key])}`
        ))
      ),
      el(
        "div",
        { class: "grid-stack", id: `tp-route-${index + 1}-limit` },
        el("p", { class: "tp-line" }, el("strong", {}, "限制（档案正文原句）")),
        ...TP_LIMIT_FIELDS.map((key) => el(
          "p",
          { class: "tp-line" },
          `${fieldLabel.get(key) ?? key}：${tpFieldText(profile.fields[key])}`
        ))
      ),
      ...profile.conditional_reason ? [el("p", { class: "tp-line" }, `条件：${profile.conditional_reason}`)] : [],
      el(
        "p",
        { class: "view-hint" },
        "这两段只有档案里已有的句子，页面不加判断、不给分、不排名；「本项目实测 0 项」是本项目自己的状态，不是这份档案的缺点。"
      )
    )));
    routeNote.textContent = picked.length === pool.length ? `当前组合下共 ${pool.length} 条候选，全部列出（屏幕三的上限是两条）。` : `当前组合下还有 ${pool.length - picked.length} 条候选没有列出——这一屏最多两条，这不是把它们判成了次选。`;
  }
  function renderVerify() {
    const subject = resolved;
    verifyState.replaceChildren(el("p", { class: "tp-name" }, combinationText()));
    if (!subject) {
      validate.disabled = true;
      validate.textContent = "按这个目标重新校验";
      verdictHost.replaceChildren();
      return;
    }
    validate.disabled = busy2;
    validate.textContent = stale ? "按新目标重新校验" : "按这个目标重新校验";
    verifyState.append(el("p", {}, stale || !answer ? `目标已指向 ${subject.profile_key}：参数与参考角色需要重新校验。上面那两栏创意方向与品牌约束保留原位，不需要重填（06:20 验收 B2）。` : `目标 ${answer.profile_key} 已重新校验：${answer.verdicts.length} 条 verdict，每条都不授予可执行状态。`));
    if (answer && !stale) {
      const allFalse = answer.verdicts.every((verdict) => verdict.grants_execution === false);
      verdictHost.replaceChildren(el(
        "ul",
        {
          class: "list",
          id: "tp-verdict-list",
          // grants_execution 是服务在每条 verdict 里自带的字段；这里把"整批都为 false"写成一个
          // 可被几何闸读到的属性，而不是页面上的一句口号。
          dataset: { grantsExecution: String(allFalse), answerKey: answer.profile_key }
        },
        ...answer.verdicts.map((verdict) => el(
          "li",
          { class: "list-item value-row" },
          el(
            "div",
            { class: "kb-badges kb-badges-start" },
            el("strong", { class: "tp-name" }, `${verdict.dimension} ｜ 问的是：${verdict.asked}`),
            el("span", {
              class: "tag " + (TP_VERDICT_TAG[verdict.verdict] ?? "neutral"),
              dataset: { verdict: verdict.verdict }
            }, en(verdict.verdict)),
            el(
              "span",
              { class: "tag bad", dataset: { grants: String(verdict.grants_execution) } },
              en("grants_execution=false")
            )
          ),
          el("small", { class: "tp-name" }, `依据字段：${fieldLabel.get(verdict.field) ?? verdict.field} ｜ ${verdict.reason}`),
          ...verdict.source ? [el("small", { class: "value-mono" }, String(verdict.source))] : []
        )),
        el(
          "li",
          { class: "list-item value-row", id: "tp-execution-note" },
          el("strong", { class: "tp-name" }, "这次校验说了什么、没说什么"),
          el("small", { class: "tp-name" }, answer.execution_note),
          el(
            "small",
            { class: "tp-name" },
            "读到的 executable=",
            String(answer.executable),
            " · 这份档案的支持状态：",
            en(answer.support_state)
          ),
          el("small", { class: "tp-name" }, `退路（档案正文）：${tpFieldText(answer.fallback)}`)
        )
      ));
      return;
    }
    verdictHost.replaceChildren();
  }
  async function runValidate() {
    const subject = resolved;
    if (!subject) return;
    busy2 = true;
    validate.disabled = true;
    verifyError.textContent = "";
    const dimensions = {};
    for (const box of Array.from(dimensionHost.querySelectorAll(
      "input[type=checkbox]"
    ))) {
      if (!box.checked) continue;
      const asked = askedInputs.get(box.value);
      dimensions[box.value] = asked ? asked.value : box.value;
    }
    if (!Object.keys(dimensions).length) {
      verifyError.textContent = "先在「更多设置」里勾出要问的维度，再校验。";
      busy2 = false;
      renderVerify();
      return;
    }
    try {
      answer = await api(
        `/target-profiles/${subject.profile_id}/validate`,
        { dimensions }
      );
      stale = false;
    } catch (error) {
      answer = null;
      stale = true;
      verifyError.textContent = `校验没有回来：${errMsg(error)}`;
    } finally {
      busy2 = false;
    }
    renderVerify();
    renderMeta();
  }
  async function loadDetail(profile) {
    askedInputs.clear();
    if (!profile) {
      fieldHost.replaceChildren(el(
        "p",
        { class: "tp-line" },
        "还没唯一到一个目标：单份档案的完整字段读回要先有一个 profile_id。"
      ));
      return;
    }
    fieldHost.replaceChildren(el("p", { class: "view-loading" }, "正在读回这份档案的专业参数…"));
    let document2;
    try {
      document2 = await api(`/target-profiles/${profile.profile_id}`);
    } catch (error) {
      fieldHost.replaceChildren(el(
        "p",
        { class: "error" },
        `单份档案读回失败：${errMsg(error)}`
      ));
      return;
    }
    const reasons = Object.entries(document2.axis_reasons);
    const keys = axes.capability_fields.length ? axes.capability_fields.map((option2) => option2.key) : Object.keys(document2.fields);
    fieldHost.replaceChildren(
      el(
        "h4",
        { class: "tp-name" },
        `档案 ${document2.profile_key} 的专业参数（02:64 那 13 项，逐项带出处与读到日）`
      ),
      el("p", { class: "view-hint", id: "tp-axis-reasons" }, reasons.length ? reasons.map(([key, reason]) => `${axisLabel.get(key) ?? key}：${reason}`).join(" ｜ ") : "七个身份轴都填了值，没有需要解释的空轴。"),
      el("ul", { class: "list" }, ...keys.map((key) => fieldRow2(
        fieldLabel.get(key) ?? key,
        document2.fields[key]
      )))
    );
  }
  function renderDimensions() {
    dimensionHost.replaceChildren(
      el("h4", { class: "tp-name" }, "要校验的维度（服务给的 validate_dimensions，不新增维度）")
    );
    if (!axes.validate_dimensions.length) {
      dimensionHost.append(el(
        "p",
        { class: "error" },
        axesOffline ? "校验维度词表未读回。" : "校验维度词表未读回；离线时不显示手抄维度。"
      ));
      return;
    }
    for (const dimension of axes.validate_dimensions) {
      const box = el("input", { type: "checkbox", id: `tp-dim-${dimension}`, value: dimension });
      if (TP_DEFAULT_DIMENSIONS.includes(dimension)) box.checked = true;
      const asked = el("input", {
        class: "input",
        id: `tp-ask-${dimension}`,
        "aria-label": `要问「${dimension}」的具体输入`,
        value: TP_DEFAULT_ASK[dimension] ?? dimension
      });
      askedInputs.set(dimension, asked);
      dimensionHost.append(el(
        "div",
        { class: "tp-dimension" },
        el(
          "label",
          { class: "tp-dimension-name", for: `tp-dim-${dimension}` },
          box,
          el("span", {}, en(dimension))
        ),
        asked
      ));
    }
  }
  async function saveDraft() {
    draftOut.textContent = "";
    if (!actor.value.trim()) {
      draftOut.textContent = "草稿目标要具名记录人：这一栏不代人签名。";
      actor.focus();
      return;
    }
    const subject = resolved ?? poolBefore(TP_PICK_ORDER.length)[0] ?? null;
    if (!chosen.software || !subject) {
      draftOut.textContent = "没有可登记的组合：先选一个软件；想保持「暂不指定」就别写草稿。";
      return;
    }
    const entryKind = subject.axes.entry ?? "UNSTATED";
    if (!axes.entry_kinds.includes(entryKind)) {
      draftOut.textContent = `入口 ${entryKind} 不在服务的 entry_kinds 词表里，不提交。`;
      return;
    }
    busy2 = true;
    draftSave.disabled = true;
    try {
      const written = await api("/target-profiles", {
        software: subject.axes.software ?? "",
        agent: subject.axes.agent ?? null,
        model: subject.axes.model ?? null,
        provider: subject.axes.provider ?? null,
        version: subject.axes.version ?? null,
        entry: entryKind,
        task_mode: subject.axes.task_mode ?? "",
        actor: actor.value.trim(),
        // 编号仍由人填写；留空发空串，服务把它写成字面 UNUSED，页面不代铸一个标识当来源证据。
        source_ref: sourceRef.value.trim(),
        fields: {}
      });
      draftOut.textContent = `已存为草稿 ${written.profile.profile_id}（r${written.revision}，support_state=${written.profile.support_state}，外部编号=${written.profile.source_ref ?? "UNUSED"}）。服务同时声明：${written.claims_not_made.join("；")}。`;
      const refreshed = await apiOrEmpty(
        "/target-profiles?limit=100",
        OFFLINE.targetProfiles
      );
      listNotice = shapeNotice(refreshed);
      listOffline = disconnectedNotice(refreshed);
      listRead.profiles = refreshed.profiles;
      listRead.total = refreshed.total;
      listRead.support_histogram = refreshed.support_histogram;
      listRead.provenance_histogram = refreshed.provenance_histogram;
      profiles = listRead.profiles;
      fillPickers();
      resolveTarget();
      renderAll();
      meta.dataset.reread = "done";
    } catch (error) {
      draftOut.textContent = `草稿没有写入：${tpRefusal(error)}`;
    } finally {
      busy2 = false;
      draftSave.disabled = false;
    }
  }
  function renderMeta() {
    const notes = [axesNotice, listNotice, axesOffline, listOffline].filter(Boolean);
    meta.replaceChildren(
      ...notes.length ? [el("p", { class: "error" }, notes.join("；"))] : [],
      el(
        "p",
        { class: "tp-line" },
        `清单应答：total=${listRead.total} · 本页 ${profiles.length} 条 · offset=${listRead.offset} · limit=${listRead.limit}`
      ),
      el(
        "p",
        { class: "tp-line" },
        "这一面读的是目标档案路由：词表、清单、单份档案、草稿写入与校验各一条。它不运行任何东西，也不替外部产品或模型声明已测试。"
      )
    );
  }
  function renderAll() {
    combination.textContent = combinationText();
    combination.dataset.mode = !chosen.software ? "unspecified" : !resolved ? "partial" : planOnly ? "plan-only" : "target";
    limits.textContent = limitsText();
    renderTruthColumns();
    renderRoutes();
    renderVerify();
    renderMeta();
  }
  function onPickChanged(key, value) {
    chosen[key] = value;
    for (const later of TP_PICK_ORDER.slice(TP_PICK_ORDER.indexOf(key) + 1)) chosen[later] = "";
    const before = resolved?.profile_id ?? "";
    fillPickers();
    resolveTarget();
    if ((resolved?.profile_id ?? "") !== before) {
      stale = true;
      answer = null;
      verifyError.textContent = "";
      void loadDetail(resolved);
    }
    renderAll();
  }
  for (const key of TP_PICK_ORDER) {
    pickers[key].addEventListener("change", () => onPickChanged(key, pickers[key].value));
  }
  planOnlyBox.addEventListener("change", () => {
    planOnly = planOnlyBox.checked;
    renderAll();
  });
  validate.addEventListener("click", () => {
    void runValidate();
  });
  draftSave.addEventListener("click", () => {
    void saveDraft();
  });
  fillPickers();
  resolveTarget();
  renderDimensions();
  await loadDetail(resolved);
  renderAll();
  target.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", {}, "目标组合选择面板"),
        el("p", {}, "先选软件与 Agent，再只看这个入口真的被记过的模型、接入方式与任务模式。官方写了什么、本项目测过什么，是两栏，不是一个分数。")
      )
    ),
    el(
      "div",
      { class: "split kb-split" },
      el(
        "section",
        { class: "panel" },
        el("h3", {}, "第一步：软件 / Agent"),
        el(
          "p",
          { class: "view-hint" },
          "顺序来自屏幕三那句「用户先选软件/Agent，再看到该入口可用的模型/模式」。「暂不指定」与「仅规划」是这一屏上的两个显式状态，不是一次可运行的选择。"
        ),
        el(
          "div",
          { class: "tp-row" },
          el(
            "label",
            { class: "field-row" },
            el("span", {}, axisLabel.get("software") ?? "软件"),
            software
          ),
          el(
            "label",
            { class: "field-row" },
            el("span", {}, axisLabel.get("agent") ?? "Agent"),
            agent
          )
        ),
        el("h3", {}, "第二步：这个入口可用的接入方式 / 模型 / 任务模式"),
        el(
          "div",
          { class: "tp-row" },
          el(
            "label",
            { class: "field-row" },
            el("span", {}, axisLabel.get("entry") ?? "入口"),
            entry
          ),
          el(
            "label",
            { class: "field-row" },
            el("span", {}, axisLabel.get("model") ?? "模型"),
            model
          ),
          el(
            "label",
            { class: "field-row" },
            el("span", {}, axisLabel.get("task_mode") ?? "任务模式"),
            taskMode
          )
        ),
        el(
          "label",
          { class: "tp-plan" },
          planOnlyBox,
          el("span", {}, "仅规划：这个组合只作为规划材料保留，不标为可执行")
        ),
        combination,
        limits,
        // 08:9（屏幕一）那句「方案助手模型是另一种配置，不混进同一菜单」在这一屏照样成立：
        // 这里选的是外部制作目标（软件 × 模型 × 接入方式 × 任务模式），助手模型在 #/models 与
        // #/assistant 那一屏配置，两个菜单不合并成一个。
        el(
          "p",
          { class: "view-hint" },
          '这里的模型是"外部制作目标"，不是方案助手模型：助手模型在「模型选择」那一屏配置，两个菜单不合并（这条规则出自 08 line 9，不是屏幕三那一句）。'
        )
      ),
      el(
        "section",
        { class: "panel" },
        el("h3", {}, "创意方向与品牌约束（切换目标后仍在原位）"),
        el(
          "p",
          { class: "view-hint" },
          "06:20 验收 B2「切换目标模型，原创意和品牌约束保留，参数及参考角色重新校验」；02:68 也说更换模型时保留故事、品牌、镜头目的与素材角色，不把旧参数原样搬到新模型。这两栏是本屏的规划文本，不写进服务，也不冒充一条已保存的方案。"
        ),
        el("label", { class: "field-row" }, el("span", {}, "创意方向"), creative),
        el("label", { class: "field-row" }, el("span", {}, "品牌约束"), brand),
        el("h3", {}, "参数与参考角色的重新校验"),
        verifyState,
        verdictHost,
        el("div", { class: "as-actions" }, validate),
        verifyError
      )
    ),
    el("div", { class: "two-col kb-split" }, officialPanel, untestedPanel),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, "推荐路线（最多两条，并列，不排名）"),
      routeNote,
      routeHost
    ),
    el(
      "details",
      { class: "advanced" },
      el("summary", {}, "更多设置（专业参数、校验维度与草稿目标）"),
      el(
        "div",
        { class: "advanced-body as-more" },
        fieldHost,
        dimensionHost,
        el("h4", { class: "tp-name" }, "把当前组合登记为草稿目标"),
        el(
          "p",
          { class: "view-hint" },
          '草稿写进服务的 target_profile_draft，支持状态由存储侧固定成 USER_DRAFT：页面不能把一个人的猜测写成官方支持，也写不进"本项目实测"。'
        ),
        el(
          "div",
          { class: "tp-row" },
          el("label", { class: "field-row" }, el("span", {}, "记录人"), actor),
          el(
            "label",
            { class: "field-row" },
            el("span", {}, "外部作业编号（可留空＝不使用）"),
            sourceRef
          )
        ),
        el("div", { class: "kb-actions" }, draftSave),
        draftOut
      )
    ),
    meta
  );
}
async function projectPickerPanel(target, title, body, preamble, caption = "只读回服务端台账；本页不提交、不修改。") {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回项目台账…"));
  const data = await apiOrEmpty("/projects", OFFLINE.projects);
  const unread = shapeNotice(data);
  const offline = disconnectedNotice(data);
  if (!data.projects.length) {
    target.replaceChildren(
      el(
        "div",
        { class: "page-head" },
        el(
          "div",
          {},
          el("h2", {}, title),
          el("p", {}, caption)
        )
      ),
      ...preamble ? [preamble] : [],
      el(
        "p",
        { class: unread || offline ? "error" : "view-hint" },
        unread ? `${unread}，因此无法判断台账是否为空` : offline ? "台账未读回，不能断言为空" : "尚无项目。先在工作台新建项目，再读回此视图。"
      ),
      ...!unread && !offline ? [el("a", { href: "#/projects", class: "ghost-btn" }, "新建或选择项目")] : []
    );
    return;
  }
  const sole = data.projects.length === 1 ? data.projects[0] : null;
  const select = el("select", { class: "project-select", id: `${title.replace(/\s+/g, "-")}-project` });
  if (!sole) select.append(el("option", { value: "" }, `选择项目（共 ${data.projects.length} 个）`));
  for (const p of data.projects) select.append(el("option", { value: p.id }, p.name));
  const content = el("div", { class: "route-view-body" });
  target.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", {}, title),
        el("p", {}, caption)
      )
    ),
    ...preamble ? [preamble] : [],
    el("label", { class: "project-picker" }, "项目", select),
    content,
    ...shapeNoticeRows(data)
  );
  let loadRevision = 0;
  const load = async () => {
    const revision = ++loadRevision;
    const id2 = select.value;
    if (!id2) {
      content.replaceChildren(el(
        "div",
        { class: "empty" },
        el("div", { class: "icon", "aria-hidden": "true" }, "—"),
        el("p", {}, `未选择项目，${title}没有可读回的记录`),
        el("small", {}, "在上方「项目」中选择项目后，本页从服务端台账只读回；未读回不显示数字。")
      ));
      return;
    }
    content.replaceChildren(el("p", { class: "view-loading" }, "正在读回该项目…"));
    try {
      const result = await body(id2);
      if (loadRevision === revision) content.replaceChildren(result);
    } catch (error) {
      if (loadRevision === revision) content.replaceChildren(el("p", { class: "error" }, `读回失败：${errMsg(error)}`));
    }
  };
  select.onchange = () => {
    void load();
  };
  await load();
}
async function renderProjects(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回项目台账…"));
  const data = await apiOrEmpty("/projects", OFFLINE.projects);
  const n = data.projects.length;
  const unread = Boolean(shapeNotice(data) || disconnectedNotice(data));
  const isCount = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
  const count = (value) => value === null ? "未建表" : isCount(value) ? String(value) : "未读回";
  const total = (pick) => {
    if (unread) return "—";
    const values = data.projects.map(pick);
    if (!values.every(isCount)) return "—";
    const sum = values.reduce((a, b) => a + b, 0);
    return Number.isSafeInteger(sum) ? String(sum) : "—";
  };
  const last = (value) => value === null ? "暂无已登记活动" : typeof value === "string" && Number.isFinite(Date.parse(value)) ? el("time", { datetime: value }, value) : "未读回";
  const canvasStatus = el("p", { class: "view-hint", role: "status", "aria-live": "polite" });
  let navigationGeneration = 0;
  function destination(legacyId, kind) {
    const btn = el("button", { type: "button", class: "ghost-btn", dataset: { projectDestination: kind }, onclick: async () => {
      const generation = ++navigationGeneration;
      const current = window.location.hash;
      btn.disabled = true;
      canvasStatus.textContent = "正在核对项目统一登记…";
      try {
        const id2 = await resolveUnifiedDesignProject(legacyId);
        if (generation !== navigationGeneration || window.location.hash !== current || !btn.isConnected) return;
        window.location.hash = kind === "canvas" ? resultCanvasHash(id2) : "#/handoffs?" + new URLSearchParams({ project: id2 });
      } catch (error) {
        if (generation === navigationGeneration && window.location.hash === current && btn.isConnected)
          canvasStatus.textContent = "未打开所选项目：" + errMsg(error);
      } finally {
        btn.disabled = false;
      }
    } }, kind === "canvas" ? "成果画布" : "任务交接");
    return btn;
  }
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "项目"),
      el("p", {}, "回到已有设计项目，或查看固定成果；本页读取服务端台账。")
    ),
    el(
      "div",
      { class: "page-actions" },
      el("a", { class: "ghost-btn", href: "#/result-canvas" }, "打开成果画布"),
      el("button", {
        type: "button",
        class: "primary-btn",
        onclick: () => {
          window.location.hash = "#/handoffs?create=1&fresh=1";
        }
      }, "+ 新建项目")
    )
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(unread ? "—" : String(n), "项目", "服务端台账读回"),
    kpiCard(total((p) => p.objects?.assets), "参考素材记录", "仅已登记素材，并非制作完成"),
    kpiCard(total((p) => p.waiting?.promptResultsUnsigned), "提示词待签", "计数缺席则不汇总；并非执行状态")
  );
  const list = el(
    "div",
    {
      class: "table-wrap",
      tabindex: "0",
      role: "region",
      "aria-label": "项目台账表（可横向滚动）"
    },
    el(
      "table",
      { class: "table" },
      el("thead", {}, el(
        "tr",
        {},
        el("th", { scope: "col" }, "项目"),
        el("th", { scope: "col" }, "资料与简报"),
        el("th", { scope: "col" }, "待人工决定"),
        el("th", { scope: "col" }, "最近登记活动"),
        el("th", { scope: "col" }, "操作")
      )),
      el(
        "tbody",
        {},
        ...data.projects.length ? data.projects.map((p) => el(
          "tr",
          {},
          el("th", { scope: "row" }, expandableTitle(p.name), el("details", { class: "project-id-detail" }, el("summary", {}, "项目编号"), el("span", { class: "mono" }, p.id))),
          el("td", {}, el("span", {}, "参考 " + count(p.objects?.assets)), el("br"), el("span", {}, "当前简报 " + count(p.objects?.currentBriefs))),
          el("td", {}, el("span", {}, "提示词待签 " + count(p.waiting?.promptResultsUnsigned)), el("br"), el("span", {}, "知识待评审 " + count(p.waiting?.knowledgeCandidatesPendingReview))),
          el("td", {}, last(p.last_activity_at)),
          el("td", {}, el("div", { class: "actions project-entry-actions" }, el("button", { type: "button", class: "ghost-btn", onclick: () => {
            window.location.hash = projectDetailHash(p.id);
          } }, "打开"), destination(p.id, "handoffs"), destination(p.id, "canvas")))
        )) : [el("tr", {}, emptyTd(data, "尚无项目", "在工作台新建项目后出现。", 5))]
      )
    )
  );
  target.replaceChildren(
    pageHead,
    kpis,
    el("div", { class: "panel" }, el("h3", {}, unread ? "项目（未读回）" : `项目（${n}）`), canvasStatus, list),
    ...shapeNoticeRows(data)
  );
}
const TOOL_ADAPTERS = [
  { name: "Illustrator / AI", kind: "illustrator", state: "declared", path: "宿主驱动" },
  { name: "Photoshop / PSD", kind: "photoshop", state: "declared", path: "宿主驱动" }
];
function toolDirectoryTitle(row, kind) {
  const metadata = kind === "connection" ? row.tool_ref : row.role;
  return typeof metadata === "string" && metadata.trim() || (kind === "connection" ? row.connection_id : row.tool_id) || "未记录";
}
function toolDirectoryMatches(row, scope, query) {
  if (scope !== "all" && !row.bound_capability.startsWith(scope + ".")) return false;
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const text2 = [
    row.tool_id,
    row.connection_id,
    row.tool_ref,
    row.role,
    row.entry,
    row.note,
    row.bound_capability,
    row.operation,
    row.state,
    row.qualification,
    row.authorization,
    row.dependency
  ].filter((value) => typeof value === "string").join(" ").toLowerCase();
  return terms.every((term) => text2.includes(term));
}
function toolDirectoryPanel(hash) {
  const params = new URLSearchParams(hash.split("?")[1]);
  const focus = [...params].filter(([key]) => key === "tool" || key === "connection");
  const slug = (value) => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
  const valid = focus.length === 0 || focus.length === 1 && slug(focus[0][1]);
  const groups = focus.length === 1 ? [focus[0][0]] : ["connection", "tool"];
  const body = el("div", { class: "tool-directory-groups" + (focus.length ? " tool-directory-exact" : ""), "aria-live": "polite" });
  const search = el("input", {
    type: "search",
    class: "input",
    maxlength: 160,
    placeholder: "搜索软件、适配器、能力或状态",
    "aria-label": "搜索工具目录"
  });
  const scope = el(
    "select",
    { class: "input", "aria-label": "工具所属领域" },
    el("option", { value: "all" }, "全部登记"),
    el("option", { value: "design" }, "创意制作"),
    el("option", { value: "work" }, "Agent 治理")
  );
  const loaded = /* @__PURE__ */ new Map();
  const filter = () => {
    for (const group of loaded.values()) {
      let shown = 0;
      for (const entry of group.rows) {
        const matches = toolDirectoryMatches(entry.row, scope.value, search.value);
        entry.node.hidden = !matches;
        if (matches) shown++;
      }
      group.count.textContent = `显示 ${shown}/${group.rows.length} 条已读回目录记录`;
      group.empty.hidden = shown !== 0 || group.rows.length === 0;
    }
  };
  search.oninput = filter;
  scope.onchange = filter;
  const reload = el("button", { type: "button", class: "ghost-btn", onclick: refresh2 }, "重新读取工具目录");
  const panel = el(
    "section",
    { class: "panel", "aria-label": "本机工具与连接目录" },
    el("h3", {}, "本机工具与连接目录"),
    el("p", {}, "登记、探测资格、连接、授权是不同事实。只查看本机内核已登记的操作和探测记录，不启动软件、适配器或模型。"),
    el(
      "p",
      {},
      el("span", { class: "tag neutral" }, "技能安装与权限变更未接入此目录"),
      " 此处只核对登记与读回证据。"
    ),
    el(
      "div",
      { class: "actions" },
      ...focus.length ? [el("a", { href: "#/tools", class: "ghost-btn" }, "返回工具目录")] : [],
      ...valid ? [reload] : [],
      el("a", { href: "#/automation", class: "ghost-btn" }, "查看自动化连接器登记"),
      el("a", { href: "#/capabilities", class: "ghost-btn" }, "查看能力目录"),
      el("a", { href: "#/knowledge", class: "ghost-btn" }, "查看本机知识与来源"),
      el("a", { href: "#/knowledge?scope=prompt", class: "ghost-btn" }, "浏览提示词资产")
    ),
    ...!focus.length && valid ? [el("div", { class: "tool-directory-filters" }, search, scope)] : [],
    body
  );
  const label2 = { tool: "本机处理组件", connection: "外部连接" };
  const rowId = (row, kind) => kind === "tool" ? row.tool_id : row.connection_id;
  const unknown = (value) => typeof value === "string" && value ? value : "未记录";
  async function renderGroup(kind, holder) {
    const heading = el("h4", {}, label2[kind]);
    holder.replaceChildren(heading, el("p", {}, "正在读回登记与探测证据…"));
    try {
      const key = kind === "tool" ? "tools" : "connections";
      const data = await api("/v1/" + key);
      const rows = data[key];
      if (!Array.isArray(rows) || rows.length !== data.count || !/^[0-9a-f]{64}$/.test(data.candidate_version)) throw new Error("台账回复不完整。");
      const ids = rows.map((row) => row && rowId(row, kind));
      if (ids.some((id2) => !slug(id2)) || new Set(ids).size !== rows.length || rows.some((row) => row.candidate_version !== data.candidate_version || ![
        row.state,
        row.qualification,
        row.authorization,
        row.dependency,
        row.bound_capability,
        row.operation
      ].every((value) => typeof value === "string" && value) || !Array.isArray(row.unavailable_reasons) || !(row.evidence === null || row.evidence && typeof row.evidence.matches_running_candidate === "boolean")))
        throw new Error("目录条目不完整，不能推定可用状态。");
      const exact = focus.length === 1;
      const displayed = exact ? rows.filter((row) => rowId(row, kind) === focus[0][1]) : rows;
      const indexed = displayed.map((row) => {
        const id2 = rowId(row, kind);
        const probe = row.evidence;
        const evidence = el(
          "details",
          { ...exact ? { open: "" } : {} },
          el("summary", {}, "证据与理由"),
          probe ? el("p", {}, `记录结果 ${unknown(probe.outcome)} · 范围 ${unknown(probe.scope)} · 来源 ${unknown(probe.data_origin)} · ${probe.matches_running_candidate ? "对应当前候选" : "记录对应其他候选"} · 时间 ${unknown(probe.observed_at)} · 有效至 ${unknown(probe.expires_at)}`) : el("p", {}, "没有对应此操作的探测记录。未探测不等于不可用。"),
          ...row.unavailable_reasons.map((reason) => el("p", {}, String(reason))),
          ...typeof row.entry === "string" && row.entry ? [el("p", {}, "登记入口：" + row.entry)] : [],
          ...typeof row.note === "string" && row.note ? [el("p", {}, "登记备注：" + row.note)] : []
        );
        const title = toolDirectoryTitle(row, kind);
        const node = el("li", { class: "list-item tool-directory-row", dataset: { registryId: id2 } }, el(
          "div",
          {},
          el("strong", {}, title),
          el("small", {}, title === id2 ? "" : id2),
          el("small", {}, `${row.bound_capability} · ${row.operation}`),
          el("small", {}, `资格 ${row.qualification} · 连接 ${row.state} · 授权 ${row.authorization} · 依赖 ${row.dependency}`),
          evidence
        ), ...exact ? [] : [el("a", {
          class: "ghost-btn",
          href: "#/tools?" + new URLSearchParams({ [kind]: id2 }),
          "aria-label": `查看固定读回 · ${id2}`
        }, "固定读回")]);
        return { row, node };
      });
      const count = el("small", { class: "tool-directory-count", role: "status" });
      const empty = el("p", { hidden: "", class: "view-hint" }, "当前筛选没有匹配登记；清空条件可恢复完整读回。");
      holder.replaceChildren(
        heading,
        el("small", {}, "当前候选 · " + data.candidate_version.slice(0, 12)),
        ...!exact ? [count] : [],
        indexed.length ? el("ul", { class: "list" }, ...indexed.map((entry) => entry.node)) : el("p", {}, exact ? "未找到指定登记，未显示其他条目作为替代。" : "已读回：此组没有登记条目。"),
        ...!exact ? [empty] : []
      );
      if (!exact) {
        loaded.set(kind, { rows: indexed, count, empty });
        filter();
      }
    } catch (error) {
      holder.replaceChildren(heading, el("p", { class: "error" }, "目录未读回。" + errMsg(error)));
    }
  }
  async function refresh2() {
    reload.disabled = true;
    loaded.clear();
    const holders = groups.map((kind) => el("section", { class: "tool-directory-group", dataset: { registryKind: kind } }));
    body.replaceChildren(...holders);
    try {
      await Promise.all(groups.map((kind, i) => renderGroup(kind, holders[i])));
    } finally {
      reload.disabled = false;
    }
  }
  if (valid) void refresh2();
  else body.replaceChildren(el("p", { class: "error" }, "固定目录地址无效；未替换成任一工具。"));
  return panel;
}
async function renderCreativeTools(target) {
  const hash = window.location.hash;
  const params = new URLSearchParams(hash.split("?")[1]);
  if (params.has("tool") || params.has("connection")) {
    target.replaceChildren(el(
      "div",
      { class: "page-head" },
      el("div", {}, el("h2", {}, "创作工具"), el("p", {}, "仅核对指定目录登记。"))
    ), toolDirectoryPanel(hash));
    return;
  }
  await projectPickerPanel(target, "创作工具", async (id2) => {
    const tasks2 = await apiOrEmpty(`/projects/${id2}/tasks`, OFFLINE.tasks);
    const env = await apiOrEmpty("/environment", OFFLINE.environment);
    const mcpCard = CAPABILITY_REGISTRY.find((c) => c.capabilityId === "mcp-diagnostics");
    const hostCard = CAPABILITY_REGISTRY.find((c) => c.capabilityId === "host-adapter-live");
    const hostStatus = el(
      "div",
      { class: "panel" },
      el("h3", {}, "宿主 / Capability 状态"),
      el(
        "div",
        { class: "three-col" },
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "宿主读回"),
          el(
            "ul",
            { class: "list" },
            ...TOOL_ADAPTERS.map((a) => el(
              "li",
              { class: "list-item" },
              el(
                "div",
                {},
                el("strong", {}, a.name),
                el("small", {}, a.path)
              ),
              el("span", { class: "tag neutral" }, en("UNKNOWN"))
            ))
          ),
          el("p", { class: "view-hint" }, "宿主在线状态尚未有服务路由；此处 UNKNOWN，不假报可用。")
        ),
        el(
          "div",
          { class: "panel" },
          el("h3", {}, "共享输入"),
          el("ul", { class: "list" }, ...sharedInputRows(env)),
          el("p", { class: "view-hint" }, "服务端环境读回。")
        ),
        hostCard ? capabilityCard(hostCard) : el("div", { class: "panel" }),
        mcpCard ? capabilityCard(mcpCard) : el("div", { class: "panel" })
      )
    );
    const adapterGrid = el(
      "div",
      { class: "card-flow" },
      ...TOOL_ADAPTERS.map(
        (a) => el(
          "div",
          { class: "panel" },
          el("h3", {}, a.name),
          el(
            "div",
            { class: "status-stack" },
            el("span", { class: "tag info" }, a.state),
            // Neutral, not ok: the fact here is that an adapter entry exists in
            // integrations/adapter-registry.json. Nothing probed the host, and the panel
            // above this one says so ("UNKNOWN，不假报可用"). A green pill on the same
            // page contradicted it.
            el("span", { class: "tag neutral" }, "登记于 adapter-registry")
          )
        ),
        el("p", { class: "view-hint" }, "连接方式 / 权限 / 可执行能力由宿主与 service 裁定；本页只读回，不触发实操。")
      )
    );
    const rows = tasks2.tasks.length ? tasks2.tasks.map((t) => el(
      "tr",
      {},
      el("td", {}, t.kind),
      el("td", {}, t.state),
      el("td", {}, t.attempt.state)
    )) : [el("tr", {}, emptyTd(tasks2, "尚无宿主任务", "创作任务由 Illustrator / Photoshop 在工作台高级区提交。", 3))];
    return el(
      "div",
      {},
      hostStatus,
      adapterGrid,
      el("p", { class: "view-hint" }, "宿主任务只读回服务端任务台账。提交 / 运行 / 取消由宿主（Illustrator / Photoshop）在工作台执行；本页不触发实操。"),
      el(
        "div",
        { class: "panel" },
        el("h3", {}, `任务（${tasks2.tasks.length}）`),
        el(
          "div",
          {
            class: "table-wrap",
            tabindex: "0",
            role: "region",
            "aria-label": "设计领域任务表（可横向滚动）"
          },
          el(
            "table",
            { class: "table" },
            el("thead", {}, el("tr", {}, el("th", {}, "类型"), el("th", {}, "状态"), el("th", {}, "尝试"))),
            el("tbody", {}, ...rows)
          )
        )
      ),
      ...shapeNoticeRows(env, tasks2)
    );
  }, toolDirectoryPanel(window.location.hash));
}
const DELIVERABLE_FORMATS = [
  { format: "PSD", producedBy: "native.psd" },
  { format: "AI", producedBy: "native.ai" },
  { format: "PNG", producedBy: "preview.png" },
  { format: "SVG", producedBy: "preview.svg" },
  { format: "Archive", producedBy: "delivery.zip" },
  { format: "PDF", producedBy: null },
  { format: "Video", producedBy: null },
  { format: "3D", producedBy: null }
];
const PREFLIGHT_PROFILES = ["print", "digital", "video"];
const OUTCOME_TAGS = {
  PASS: "ok",
  WARNING: "warn",
  FAIL: "bad",
  NOT_MEASURED: "warn",
  NOT_APPLICABLE: "neutral"
};
function artifactPreflightPanel(bundleId, data) {
  const tagClass = data.verdict === "PASS" ? "ok" : data.verdict === "WARN" || data.verdict === "INCOMPLETE" ? "warn" : data.verdict === "BLOCKED" ? "bad" : "neutral";
  const unmeasured = data.counts["NOT_MEASURED"] ?? 0;
  return el(
    "div",
    { class: "bundle-preflight-readback" },
    el(
      "p",
      {},
      el("span", { class: "tag " + tagClass }, en(data.verdict)),
      el(
        "span",
        { class: "muted" },
        `profile ${en(data.profile)} · 判据版本 ${String(data.profileSchema)} · 未量 ${unmeasured} 项 / 共 ${data.findings.length} 项`
      )
    ),
    // The rule that keeps INCOMPLETE honest is the service's sentence, not the page's.
    el("p", { class: "view-hint" }, data.meaning),
    el(
      "div",
      {
        class: "table-wrap",
        tabindex: "0",
        role: "region",
        "aria-label": "产物预检结果表（可横向滚动）"
      },
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", {}, "检查项"),
          el("th", {}, "严重度"),
          el("th", {}, "结论"),
          el("th", {}, "读回与判据")
        )),
        el("tbody", {}, ...data.findings.map((finding) => el(
          "tr",
          {},
          el("td", {}, finding.id),
          el("td", {}, el("span", { class: "tag info" }, en(finding.severity))),
          el("td", {}, el("span", {
            class: "tag " + (OUTCOME_TAGS[finding.outcome] ?? "neutral")
          }, en(finding.outcome))),
          // Both strings travel: the reading and the criterion it was judged against.
          // A table of verdicts with no stated basis is what this module exists to stop.
          el(
            "td",
            {},
            finding.detail,
            el("div", { class: "value-mono" }, "判据：" + finding.criterion)
          )
        )))
      )
    )
  );
}
const bundleChoice = (b) => b.id + "@" + (b.version_id || "");
const preflightReadId = /* @__PURE__ */ new WeakMap();
function resetArtifactPreflight(host) {
  preflightReadId.delete(host);
  host.replaceChildren(el("p", { class: "view-hint" }, "选择已变化。可对所选版本重新预检。"));
}
async function runArtifactPreflight(projectId, bundle, profile, host) {
  const { id: bundleId, version_id: versionId, version_no: versionNo } = bundle;
  const read = {};
  preflightReadId.set(host, read);
  host.replaceChildren(el(
    "p",
    { class: "view-loading" },
    `正在按 ${profile} profile 预检 v${versionNo}…`
  ));
  try {
    if (!versionId || !bundle.sha256) throw new Error("该包没有同时读回固定版本和摘要。");
    const data = await api(
      `/projects/${projectId}/bundles/${bundleId}/preflight?` + new URLSearchParams({ profile, version_id: versionId }).toString(),
      {}
    );
    if (preflightReadId.get(host) !== read) return;
    const digest2 = data.findings?.find((row) => row.id === "archive-digest")?.measured;
    const plain = (value) => value.replace(/^sha256:/, "");
    if (data.profile !== profile || digest2?.scope !== "CURRENT_MEASUREMENT_OF_PINNED_ARCHIVE" || digest2.bundle_id !== bundleId || digest2.version_id !== versionId || digest2.version_no !== versionNo || typeof digest2.sha256 !== "string" || plain(digest2.sha256) !== plain(bundle.sha256))
      throw new Error("返回的预检没有证明它测的是所选版本。未展示结论。");
    host.replaceChildren(
      el("p", { class: "view-hint" }, `v${versionNo} 固定归档的本次测量 · 不代替历史收据或人工验收`),
      artifactPreflightPanel(bundleId, data)
    );
  } catch (error) {
    if (preflightReadId.get(host) !== read) return;
    host.replaceChildren(el(
      "p",
      { class: "error" },
      `预检未确认：${errMsg(error)}。服务端拒绝时没有写入任何结论。`
    ));
  }
}
const ROLLBACK_STATE_TAGS = {
  RESOLVED: "ok",
  SOURCE_MISSING: "bad",
  OTHER_PROJECT: "bad",
  SOURCE_NOT_ACTIVE: "warn",
  REF_UNPARSED: "warn",
  ALL_RESOLVED: "info",
  PARTLY_UNRESOLVED: "warn",
  NONE_RESOLVED: "bad",
  NOTHING_TO_CHECK: "neutral",
  LEDGER_UNREADABLE: "warn"
};
const RECEIPT_AXIS_TAGS = { PASS: "ok", PARTIAL: "warn" };
function receiptIdentityRow(label2, value) {
  return el(
    "tr",
    {},
    el("th", { scope: "row" }, label2),
    el("td", {}, el("div", { class: "value-mono" }, value))
  );
}
function deliveryReceiptTableWrap(label2, table) {
  return el("div", {
    class: "table-wrap",
    tabindex: "0",
    role: "region",
    "aria-label": label2
  }, table);
}
function receiptLine(value, fallback, marked, mono) {
  const present = typeof value === "string" && value.length > 0;
  if (!present) return el("div", { class: "muted" }, fallback);
  const text2 = value;
  const body = marked ? en(text2) : text2;
  return el("div", mono ? { class: "value-mono" } : {}, body);
}
function rollbackLimits(readback) {
  const lines = Array.isArray(readback.does_not_prove) ? readback.does_not_prove : [];
  if (!lines.length) {
    return el(
      "p",
      { class: "view-hint" },
      "本读回未给出 does_not_prove，因此无法说明这些核对结论不覆盖什么。"
    );
  }
  return el("ul", { class: "list" }, ...lines.map((line) => el(
    "li",
    { class: "list-item" },
    el("span", {}, en(line))
  )));
}
function publishedWords(list) {
  return Array.isArray(list) ? list.filter((word) => typeof word === "string") : null;
}
function rollbackTagFor(word, list) {
  const published = publishedWords(list);
  if (published !== null && !published.includes(word)) return "bad";
  return ROLLBACK_STATE_TAGS[word] ?? "neutral";
}
function rollbackUnpublishedNote(word, list) {
  const published = publishedWords(list);
  return published !== null && !published.includes(word) ? "（不在响应公布的词表内）" : "";
}
function rollbackProofTable(readback) {
  const proofs = Array.isArray(readback.rollback_proofs) ? readback.rollback_proofs : [];
  const meaning = readback.state_meaning ?? {};
  return el(
    "div",
    {
      class: "table-wrap",
      tabindex: "0",
      role: "region",
      "aria-label": "回滚参照核对表（可横向滚动）"
    },
    el(
      "table",
      { class: "table" },
      el("thead", {}, el(
        "tr",
        {},
        el("th", {}, "交付物"),
        el("th", {}, "回滚参照"),
        el("th", {}, "核对"),
        el("th", {}, "依据")
      )),
      el("tbody", {}, ...proofs.map((proof) => {
        const state = typeof proof.state === "string" ? proof.state : "";
        const note = typeof meaning[state] === "string" ? meaning[state] : null;
        return el(
          "tr",
          {},
          el("td", {}, proof.deliverable_id ?? "未记录"),
          el("td", {}, receiptLine(proof.backup_ref, "文档未记录 backup_ref", false, true)),
          el(
            "td",
            {},
            el(
              "span",
              { class: "tag " + rollbackTagFor(state, readback.rollback_states) },
              state ? en(state) : "未读回",
              rollbackUnpublishedNote(state, readback.rollback_states)
            ),
            receiptLine(proof.version_no === null || proof.version_no === void 0 ? null : `版本 v${proof.version_no}`, "未解析出版本号", false, true)
          ),
          el(
            "td",
            {},
            receiptLine(proof.reason, "服务端未给出依据", true, false),
            receiptLine(note, "该状态的释义未随响应给出", true, false)
          )
        );
      }))
    )
  );
}
function rollbackNothingChecked(readback) {
  const state = typeof readback.rollback_state === "string" && readback.rollback_state.length ? readback.rollback_state : "";
  const cause = state === "LEDGER_UNREADABLE" ? "台账在本次读回中无法查询，所以没有任何一个引用被核对过；这不说明那些源版本已经不存在。" : '这份收据没有交付物条目可供核对，"没有可核对的东西"与"全部可兑现"不是同一件事。';
  return el(
    "p",
    { class: "view-hint" },
    "回滚核对未做（",
    state ? en(state) : "状态未读回",
    "）：",
    cause
  );
}
function rollbackProofRows(readback) {
  if (!Array.isArray(readback.rollback_proofs)) {
    return [el(
      "p",
      { class: "error" },
      "回滚参照未读回：响应没有给出 rollback_proofs，本页不替它宣布这些引用可兑现或不可兑现。"
    )];
  }
  if (!readback.rollback_proofs.length) return [rollbackNothingChecked(readback)];
  return [rollbackProofTable(readback)];
}
function deliveryReceiptPanel(readback) {
  const data = readback.receipt;
  if (!data || !Array.isArray(data.deliverables)) {
    return el(
      "p",
      { class: "error" },
      "收据形状未读回：文档没有给出 deliverables，本页不替它猜交付物数量。"
    );
  }
  const axis = typeof data.axes?.delivery === "string" ? data.axes.delivery : "";
  const aggregate = typeof readback.rollback_state === "string" ? readback.rollback_state : "";
  const identity = [
    receiptIdentityRow("文档版本", String(data.schemaVersion ?? "")),
    receiptIdentityRow("收据 id", String(data.receipt_id ?? "")),
    receiptIdentityRow("收据摘要", String(data.receipt_sha256 ?? "")),
    receiptIdentityRow("绑定任务", String(data.job_id ?? "")),
    receiptIdentityRow("记录时间", String(data.created_at ?? "文档未记录时间"))
  ];
  const entries = data.deliverables.map((entry) => el(
    "tr",
    {},
    el("td", {}, entry.deliverable_id),
    el("td", {}, String(entry.byte_size)),
    el("td", {}, entry.editable ? "可编辑源文件" : "预览（压平）"),
    // The readback columns are what the PARTIAL axis is about: a real delivery here
    // never re-opens its own artifact in the host, so this says 无 rather than passing.
    el("td", {}, entry.host_readback ? entry.readback_matches_artifact === false ? "有读回记录 · 与交付摘要不一致" : "有读回记录" : "无宿主读回记录"),
    el(
      "td",
      {},
      el("div", { class: "value-mono" }, String(entry.artifact_sha256)),
      el(
        "div",
        { class: "value-mono" },
        `回滚参照：${String(entry.rollback?.backup_ref ?? "文档未记录")}`
      )
    )
  ));
  const requirements = data.deliverables.flatMap((entry) => (entry.requirements ?? []).map((requirement) => el(
    "tr",
    {},
    el("td", {}, entry.deliverable_id),
    el("td", {}, requirement.req_id),
    // The status word is the document's own, never a paraphrase: a receipt that
    // records NOT_RUN for rights must not be painted 未通过 or 已验收.
    el("td", {}, el("span", { class: "tag info" }, en(String(requirement.status))))
  )));
  return el(
    "div",
    { class: "delivery-receipt-readback" },
    el(
      "p",
      {},
      el(
        "span",
        { class: "tag " + (RECEIPT_AXIS_TAGS[axis] ?? "neutral") },
        axis ? en(axis) : "轴值未读回"
      ),
      el(
        "span",
        {
          class: "tag " + rollbackTagFor(aggregate, readback.rollback_state_vocabulary)
        },
        aggregate ? en(aggregate) : "回滚汇总未读回",
        rollbackUnpublishedNote(aggregate, readback.rollback_state_vocabulary)
      ),
      el("span", { class: "muted" }, `交付收据 · ${data.deliverables.length} 个交付物`)
    ),
    deliveryReceiptTableWrap(
      "交付收据身份与时间表（可横向滚动）",
      el("table", { class: "table" }, el("tbody", {}, ...identity))
    ),
    deliveryReceiptTableWrap(
      "交付收据条目表（可横向滚动）",
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", {}, "交付物"),
          el("th", {}, "字节"),
          el("th", {}, "可编辑性"),
          el("th", {}, "宿主读回"),
          el("th", {}, "产物摘要 / 回滚参照")
        )),
        el("tbody", {}, ...entries)
      )
    ),
    deliveryReceiptTableWrap(
      "交付收据要求项表（可横向滚动）",
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", {}, "交付物"),
          el("th", {}, "要求项"),
          el("th", {}, "登记状态")
        )),
        el("tbody", {}, ...requirements)
      )
    ),
    ...rollbackProofRows(readback),
    el(
      "p",
      { class: "view-hint" },
      "收据读回的是交付时登记的事实：成员摘要、字节、可编辑性声明与逐项要求状态。要求项为 NOT_RUN / UNVERIFIED 说的是这些门当时没有跑，不是跑失败了；本页不把它读成 rights 或质量验收。"
    ),
    el(
      "p",
      { class: "view-hint" },
      "回滚核对只回答一件事：收据点名的那个不可变源版本，现在还在不在本项目的台账里。RESOLVED 不等于已经回滚过——收据自己把这条记录称为计划，本页不替它执行。"
    ),
    rollbackLimits(readback)
  );
}
function receiptRefusal(error) {
  const envelope = error.serviceEnvelope;
  const code = typeof envelope?.["error"] === "string" ? envelope["error"] : errMsg(error);
  if (code === "DELIVERY_RECEIPT_NOT_FOUND") {
    return "未读回交付收据（DELIVERY_RECEIPT_NOT_FOUND）：该 ACTIVE 版本没有已登记的收据文档。没有收据不等于交付失败，也不等于已验收；要出证需由交付流程写入。";
  }
  if (code === "DELIVERY_RECEIPT_UNVERIFIED") {
    return "拒绝出证（DELIVERY_RECEIPT_UNVERIFIED）：已登记的收据文档与它自己记录的摘要对不上，服务端没有读出它，本页也不会替它解释或补全。这不是请求写错，是这批字节不再被证明。";
  }
  return `收据未确认：${code}。服务端拒绝时没有写入任何结论。`;
}
const deliveryReadId = /* @__PURE__ */ new WeakMap();
async function runDeliveryReceipt(projectId, bundleId, versionId, host) {
  const read = {};
  deliveryReadId.set(host, read);
  host.replaceChildren(el(
    "p",
    { class: "view-loading" },
    `正在读回 ${versionId} 的交付收据…`
  ));
  try {
    const data = await api(
      `/projects/${projectId}/bundles/${bundleId}/versions/${versionId}/receipt`
    );
    if (deliveryReadId.get(host) === read) host.replaceChildren(deliveryReceiptPanel(data));
  } catch (error) {
    if (deliveryReadId.get(host) !== read) return;
    host.replaceChildren(el("p", { class: "error" }, receiptRefusal(error)));
  }
}
function evidenceDeliveryColumn(projectId, bundles) {
  const picker = el("select", { class: "input", id: "evidence-delivery-target" });
  const versions = new Map(bundles.bundles.map((bundle) => [bundleChoice(bundle), bundle]));
  if (bundles.bundles.length) {
    for (const bundle of bundles.bundles) {
      picker.append(new Option(`v${bundle.version_no} · ${bundle.id}`, bundleChoice(bundle)));
    }
  } else {
    const [head, note] = emptyWording(
      bundles,
      "暂无交付包可读回",
      "交付发布后在此列出，预检与收据按包读回。"
    );
    picker.append(new Option(`${head} · ${note}`, ""));
  }
  const profilePicker = el(
    "select",
    { class: "input", id: "evidence-delivery-profile" },
    ...PREFLIGHT_PROFILES.map((name) => new Option(name, name))
  );
  const preflightOut = el(
    "div",
    {
      class: "bundle-preflight-outcome",
      id: "evidence-preflight-outcome"
    },
    el(
      "p",
      { class: "view-hint" },
      "尚未预检：预检只读取归档自带字节与随包清单，不修改交付包，也不代替 rights / 质量验收。"
    )
  );
  const receiptOut = el(
    "div",
    {
      class: "delivery-receipt-outcome",
      id: "evidence-receipt-outcome"
    },
    el(
      "p",
      { class: "view-hint" },
      "尚未读回交付收据：收据是交付时写下的文档，选中交付包后在此读回它说了什么、没说什么。"
    )
  );
  const preflightRun = el("button", {
    type: "button",
    class: "primary-btn",
    id: "evidence-preflight-run"
  }, "预检所选交付包");
  const receiptRun = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "evidence-receipt-run"
  }, "读回交付收据");
  preflightRun.disabled = bundles.bundles.length === 0;
  receiptRun.disabled = bundles.bundles.length === 0;
  picker.onchange = () => {
    resetArtifactPreflight(preflightOut);
    deliveryReadId.delete(receiptOut);
    receiptOut.replaceChildren(el("p", { class: "view-hint" }, "已切换版本，请读回所选版本的收据。"));
  };
  profilePicker.onchange = () => resetArtifactPreflight(preflightOut);
  preflightRun.onclick = () => {
    const bundle = versions.get(picker.value);
    if (!bundle) {
      preflightOut.replaceChildren(el(
        "p",
        { class: "error" },
        "未预检：没有可选的交付登记，预检不能对一个凭记忆写出的 id 给出结论。"
      ));
      return;
    }
    void runArtifactPreflight(projectId, bundle, profilePicker.value, preflightOut);
  };
  receiptRun.onclick = () => {
    const bundle = versions.get(picker.value);
    const bundleId = bundle?.id;
    const versionId = bundle?.version_id;
    if (!bundleId || !versionId) {
      receiptOut.replaceChildren(el(
        "p",
        { class: "error" },
        "未读回收据：交付读回没有同时给出该包的 id 与版本 id，收据不能指向一个凭记忆写出的版本。"
      ));
      return;
    }
    void runDeliveryReceipt(projectId, bundleId, versionId, receiptOut);
  };
  return el(
    "div",
    { class: "panel" },
    el("h3", {}, "交付登记的读回 · 产物预检与交付收据"),
    el(
      "div",
      { class: "toolbar" },
      el("label", { class: "muted" }, "交付包", picker),
      el("label", { class: "muted" }, "profile", profilePicker),
      preflightRun,
      receiptRun
    ),
    el(
      "p",
      { class: "view-hint" },
      "两项都先选交付包：结论属于那一个版本。预检运行检查，收据读回交付时已登记的文档；两者都不修改交付包。"
    ),
    ...bundles.has_more ? [el("p", {}, "列表最多显示 100 个已发布版本。")] : [],
    preflightOut,
    receiptOut
  );
}
async function renderDeliverables(target) {
  await projectPickerPanel(target, "交付中心", async (id2) => {
    const [tasks2, bundles] = await Promise.all([
      apiOrEmpty(`/projects/${id2}/tasks`, OFFLINE.tasks),
      apiOrEmpty(`/projects/${id2}/bundles?history=1`, OFFLINE.bundles)
    ]);
    const bundleRows = bundles.bundles.length ? bundles.bundles.map((b) => el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, `交付包 · v${b.version_no}`),
        el("small", {}, `${b.id} · ${b.byte_size} 字节 · ${b.rights}`)
      ),
      el(
        "div",
        { class: "actions" },
        el("button", {
          type: "button",
          class: "ghost-btn",
          onclick: () => {
            window.location.hash = "#/projects/" + encodeURIComponent(id2);
          }
        }, "在项目页下载"),
        el(
          "span",
          { class: b.rights === "NOT_REVIEWED" ? "tag warn" : "tag info" },
          b.rights === "NOT_REVIEWED" ? "权利未审查" : b.rights
        )
      )
    )) : [emptyLi(bundles, "尚无交付包", "任务完成并打包后，交付会在此读回。")];
    const bundleList = el(
      "ul",
      { class: "list" },
      ...bundleRows.filter((x) => x !== null)
    );
    const bundlePicker = el("select", { class: "input", id: "bundle-preflight-target" });
    if (bundles.bundles.length) {
      for (const b of bundles.bundles) {
        bundlePicker.append(new Option(`v${b.version_no} · ${b.id}`, bundleChoice(b)));
      }
    } else {
      const [head, note] = emptyWording(
        bundles,
        "暂无交付包可预检",
        "任务完成并打包后，交付会在此读回并可预检。"
      );
      bundlePicker.append(new Option(`${head} · ${note}`, ""));
    }
    const profilePicker = el(
      "select",
      { class: "input", id: "bundle-preflight-profile" },
      ...PREFLIGHT_PROFILES.map((name) => new Option(name, name))
    );
    const preflightOut = el(
      "div",
      {
        class: "bundle-preflight-outcome",
        id: "bundle-preflight-outcome"
      },
      el(
        "p",
        { class: "view-hint" },
        "尚未预检：预检只读取归档自带字节与随包清单，不修改交付包，也不代替 rights / 质量验收。"
      )
    );
    const preflightRun = el("button", {
      type: "button",
      class: "primary-btn",
      id: "bundle-preflight-run"
    }, "预检所选交付包");
    preflightRun.disabled = bundles.bundles.length === 0;
    bundlePicker.onchange = () => resetArtifactPreflight(preflightOut);
    profilePicker.onchange = () => resetArtifactPreflight(preflightOut);
    preflightRun.onclick = () => {
      const bundle = bundles.bundles.find((b) => bundleChoice(b) === bundlePicker.value);
      if (!bundle) {
        preflightOut.replaceChildren(el(
          "p",
          { class: "error" },
          "未预检：没有可选的交付登记，预检不能对一个凭记忆写出的 id 给出结论。"
        ));
        return;
      }
      void runArtifactPreflight(id2, bundle, profilePicker.value, preflightOut);
    };
    const bundlePanel = el(
      "div",
      { class: "panel" },
      el("h3", {}, `交付包版本（${bundles.bundles.length}）`),
      ...bundles.has_more ? [el("p", {}, "列表最多显示 100 个已发布版本。")] : [],
      bundleList,
      el("p", { class: "view-hint" }, "交付包来自原生宿主导出；下载与 hash 核对在项目页执行（fail-closed）。"),
      el(
        "div",
        { class: "toolbar" },
        el("label", { class: "muted" }, "交付包", bundlePicker),
        el("label", { class: "muted" }, "profile", profilePicker),
        preflightRun
      ),
      preflightOut
    );
    const tasksRows = tasks2.tasks.length ? tasks2.tasks.map((t) => el(
      "tr",
      {},
      el("td", {}, t.kind),
      el("td", {}, t.state),
      el(
        "td",
        {},
        t.attempt.state,
        // RECEIPTED alone cannot tell an uncontested completion from one the operator
        // asked to stop and the host delivered anyway; the flags are what separate them.
        t.cancel.requested && !t.cancel.acknowledged ? el("span", { class: "tag warn" }, "取消未确认") : ""
      )
    )) : [el("tr", {}, emptyTd(tasks2, "尚无任务", "任务完成后交付包随读回导出。", 3))];
    const tasksPanel = el(
      "div",
      { class: "panel" },
      el("h3", {}, `交付候选任务（${tasks2.tasks.length}）`),
      el(
        "div",
        {
          class: "table-wrap",
          tabindex: "0",
          role: "region",
          "aria-label": "交付候选任务表（可横向滚动）"
        },
        el(
          "table",
          { class: "table" },
          el("thead", {}, el("tr", {}, el("th", {}, "类型"), el("th", {}, "状态"), el("th", {}, "尝试"))),
          el("tbody", {}, ...tasksRows.filter((x) => x !== null))
        )
      )
    );
    const manifestKpis = el(
      "div",
      { class: "kpi-grid" },
      kpiCard(String(tasks2.tasks.length), "交付候选", "读回任务台账 · 非已打包"),
      kpiCard(String(bundles.bundles.length), "交付包", "读回 /bundles · 可下载核对 hash"),
      kpiCard("—", "人工验收", "字体 / 链接 / rights / 质量")
    );
    for (const v of manifestKpis.querySelectorAll("strong[data-count]")) {
      const t = v.textContent;
      if (t !== null && /^\d+$/.test(t)) v.dataset.count = t;
    }
    const kindGrid = el(
      "div",
      { class: "three-col" },
      ...DELIVERABLE_FORMATS.map((f) => el(
        "div",
        { class: "panel" },
        el("h3", {}, f.format),
        f.producedBy ? el("span", { class: "tag ok" }, `可产出 · ${f.producedBy}`) : el("span", { class: "tag warn" }, "当前不产出 · 未接入")
      ))
    );
    return el(
      "div",
      {},
      manifestKpis,
      kindGrid,
      el("p", { class: "view-hint" }, "交付包按任务在下载时打包（字体 / 链接 / rights / 质量仍需人工验收）。本页只读回，不下载也不打包。"),
      bundlePanel,
      tasksPanel,
      ...shapeNoticeRows(bundles, tasks2)
    );
  });
}
async function renderEvidence(target) {
  await projectPickerPanel(target, "证据系统", async (id2) => {
    const [layerResp, bundlesResp, juryResp, rightsResp] = await Promise.all([
      apiOrEmpty(`/projects/${id2}/design-layer`, OFFLINE.designLayer),
      apiOrEmpty(`/projects/${id2}/bundles?history=1`, OFFLINE.bundles),
      apiOrEmpty(`/projects/${id2}/jury`, JURY_UNREADABLE),
      apiOrEmpty(`/projects/${id2}/rights`, RIGHTS_UNREADABLE)
    ]);
    const juryUnread = shapeNotice(juryResp) || disconnectedNotice(juryResp);
    const rightsUnread = shapeNotice(rightsResp) || disconnectedNotice(rightsResp);
    const layer = layerResp.design_layer;
    const chosen = layer.chosen_direction ? `${layer.chosen_direction.title} · v${layer.chosen_direction.version}` : "（尚未选定方向）";
    const active = layer.active_binding ? `${layer.active_binding.design_system_name} · 绑定 ${layer.active_binding.direction_id}` : "（无活动绑定）";
    const bindingChain = el(
      "div",
      { class: "panel" },
      el("h3", {}, "证据绑定链"),
      el(
        "ul",
        { class: "list" },
        el(
          "li",
          { class: "list-item" },
          el("div", {}, el("strong", {}, "项目"), el("small", {}, id2)),
          el("span", { class: "tag ok" }, "已读回")
        ),
        el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, `Brief（${layer.briefs.length} 版本）`),
            el("small", {}, layer.briefs.length ? layer.briefs.map((b) => `v${b.version}`).join(" → ") : "（无）")
          ),
          el(
            "span",
            { class: layer.briefs.length ? "tag ok" : "tag info" },
            layer.briefs.length ? "已读回" : "空"
          )
        ),
        el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, "选定方向"),
            el("small", {}, chosen)
          ),
          el(
            "span",
            { class: layer.chosen_direction ? "tag ok" : "tag warn" },
            layer.chosen_direction ? "已选定" : "未选定"
          )
        ),
        el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, `交付包（${bundlesResp.bundles.length}）`),
            el("small", {}, bundlesResp.bundles.length ? bundlesResp.bundles.map((b) => `v${b.version_no}`).join(" → ") : "（无）")
          ),
          el(
            "span",
            { class: bundlesResp.bundles.length ? "tag ok" : "tag info" },
            bundlesResp.bundles.length ? "已读回" : "空"
          )
        )
      ),
      el("p", { class: "view-hint" }, "绑定链只读回；方向选定与交付打包在项目页和工作台高级区执行。")
    );
    const kpis = el(
      "div",
      { class: "kpi-grid" },
      kpiCard(String(layer.briefs.length), "briefs", "设计简报版本"),
      kpiCard(String(layer.directions.length), "directions", "设计方向版本"),
      kpiCard(String(layer.design_systems.length), "设计系统", "登记系统"),
      kpiCard(String(bundlesResp.bundles.length), "交付包", "/bundles 读回"),
      kpiCard(
        juryUnread || typeof juryResp.verdict_count !== "number" ? "—" : String(juryResp.verdict_count),
        "人工裁决",
        juryUnread ? "裁决未读回" : "GET /jury 读回 · 仅人工签署"
      )
    );
    for (const v of kpis.querySelectorAll("strong[data-count]")) {
      const t = v.textContent;
      if (t !== null && /^\d+$/.test(t)) v.dataset.count = t;
    }
    const systems = el(
      "div",
      { class: "panel" },
      el("h3", {}, "设计系统登记"),
      el(
        "ul",
        { class: "list" },
        ...layer.design_systems.map((s) => el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, `${s.name} · ${s.title}`),
            el("small", {}, `v${s.version} · 证据 ${s.evidence_level}`)
          ),
          el("span", { class: "tag info" }, s.version)
        ))
      )
    );
    const done = el(
      "div",
      { class: "evidence-workspace" },
      bindingChain,
      evidenceJuryColumn(juryResp),
      evidenceRightsColumn(rightsResp, rightsUnread),
      evidenceDeliveryColumn(id2, bundlesResp)
    );
    done.append(el(
      "details",
      { class: "workspace-disclosure" },
      el("summary", {}, "版本契约与登记摘要"),
      kpis,
      el(
        "div",
        { class: "panel" },
        el("h3", {}, "方向契约"),
        el(
          "div",
          {
            class: "table-wrap",
            tabindex: "0",
            role: "region",
            "aria-label": "设计层版本计数表"
          },
          el(
            "table",
            { class: "table" },
            el(
              "tbody",
              {},
              el("tr", {}, el("th", { scope: "row" }, "briefs"), el("td", {}, String(layer.briefs.length))),
              el("tr", {}, el("th", { scope: "row" }, "directions"), el("td", {}, String(layer.directions.length))),
              el("tr", {}, el("th", { scope: "row" }, "选定方向"), el("td", {}, chosen)),
              el("tr", {}, el("th", { scope: "row" }, "活动绑定"), el("td", {}, active))
            )
          )
        )
      ),
      systems,
      el("p", { class: "view-hint" }, "版本链（brief / direction 逐版本）在工作台点单条时读回；本页为只读证据视图，不修改 lineage。交付登记的预检和收据需要选中交付包后读取。能力探测记录由上方卡片读取。")
    ), ...shapeNoticeRows(layerResp, bundlesResp, juryResp, rightsResp));
    return done;
  }, el(
    "div",
    {},
    el("p", { class: "view-hint" }, "这里查看设计项目证据。工作执行证据的区间查询尚未接入此界面。"),
    relatedViews("证据相关入口", [["#/deliverables", "查交付包与收据"], ["#/records", "查执行事件"], ["#/knowledge", "查知识来源与使用许可"]]),
    el("details", { class: "workspace-disclosure" }, el("summary", {}, "能力探测来源与读回"), qualificationEvidencePanel())
  ));
}
const PROJECT_STAGES = [
  { key: "brief", label: "Brief", panelId: "#pd-brief-editor", state: "IMPLEMENTED" },
  { key: "references", label: "References", panelId: "#pd-reference-panel", state: "IMPLEMENTED" },
  {
    key: "research",
    label: "Research",
    panelId: "",
    state: "PLANNED",
    note: "研究洞察无后端路由（见能力登记表 research-insights）"
  },
  { key: "directions", label: "Directions", panelId: "#pd-direction-panel", state: "IMPLEMENTED" },
  { key: "design-system", label: "Design System", panelId: "#pd-design-system-panel", state: "IMPLEMENTED" },
  { key: "production", label: "Production", panelId: "#pd-tasks-panel", state: "IMPLEMENTED" },
  // Until 2026-10-13 no #pd-versions-panel was rendered: version readback lived in the brief /
  // direction panels and the Inspector ring, and a PLANNED node kept the stage honest, because an
  // IMPLEMENTED chip whose anchor does not exist is a button that silently does nothing
  // (buildStageNav only reveals `note` as a pointer-only title, so assistive tech and keyboard
  // users never saw it). The anchor exists now, so the chip is IMPLEMENTED.
  // DL-UI-U07: the Versions stage now has a real anchor. The panel reads the version chain a
  // route already returns; what it does *not* have is a revision editor, so the stage note says
  // so -- and the panel repeats it in visible text, because buildStageNav only exposes a note as
  // a pointer-only title (the same reason the sibling PLANNED nodes keep their boundary in prose).
  {
    key: "versions",
    label: "Versions",
    panelId: "#pd-versions-panel",
    state: "IMPLEMENTED",
    note: "版本链读回已实现（#pd-versions-panel）；局部改稿仍只有后端的 patch 路由，没有桌面编辑器"
  },
  // The only preflight with a route is /api/task-preflight — the repo's
  // task-resource doctor. Design quality, Jury and production preflight have no
  // route, so the stage name carries the boundary in visible text.
  {
    key: "review",
    label: "资源预检 + 人工评审",
    panelId: "#/preflight",
    state: "IMPLEMENTED",
    note: "任务包资源预检与 Human Jury 裁决均可读回；设计质量趋势与生产产物预检尚无入口"
  },
  {
    key: "handoff",
    label: "Handoff",
    panelId: "",
    state: "PLANNED",
    note: "交接清单模型未建（能力登记表）"
  },
  // #pd-deliveries is a bundle manifest (id/kind/size/sha256/rights). E0-E5
  // evidence records have no HTTP route, so this stage is not the Evidence gate.
  {
    key: "evidence",
    label: "Evidence",
    panelId: "#pd-deliveries",
    state: "PLANNED",
    note: "交付包清单与证据链完整性投影均可读回；E0–E5 逐条证据记录仍无路由"
  }
];
function buildStageNav(currentStageKey) {
  const nav = el("ol", { class: "stage-nav", "aria-label": "项目阶段导航" });
  for (const stage of PROJECT_STAGES) {
    const li = el("li", { class: "stage-nav-item", dataset: { stage: stage.key, state: stage.state } });
    const isCurrent = stage.key === currentStageKey;
    if (isCurrent) li.setAttribute("aria-current", "step");
    const btnAttrs = {
      type: "button",
      class: "stage-nav-btn" + (stage.state === "IMPLEMENTED" ? "" : " is-planned") + (isCurrent ? " is-current" : ""),
      onclick: () => {
        if (stage.panelId.startsWith("#/")) {
          window.location.hash = stage.panelId.slice(1);
        } else if (stage.panelId) {
          const target = document.querySelector(stage.panelId);
          if (target) {
            const reduce = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
            target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
            if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
            target.focus({ preventScroll: true });
          }
        }
      },
      title: stage.note ?? (stage.state === "IMPLEMENTED" ? "点击跳转到该阶段" : stage.note ?? "")
    };
    const tag = stage.state !== "IMPLEMENTED" ? el("span", { class: "tag " + (stage.state === "BLOCKED" ? "warn" : "neutral") }, en(stage.state)) : null;
    li.append(el(
      "button",
      btnAttrs,
      el("span", { class: "stage-nav-label" }, stage.label),
      ...tag ? [tag] : []
    ));
    nav.append(li);
  }
  return nav;
}
function buildInspectorPanel(id2, layer) {
  const versionData = layer.directions.map((d) => ({
    version: d.version,
    chosen: d.chosen,
    superseded_by: d.superseded_by
  }));
  const ring = buildVersionRing(versionData);
  const chosen = layer.chosen_direction;
  const binding = layer.active_binding;
  const sysItems = layer.design_systems.length ? [el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, "设计系统"),
      el("small", {}, layer.design_systems.map((s) => s.name).join(", "))
    )
  )] : [];
  const body = el(
    "div",
    { class: "inspector-body" },
    ...ring ? [ring] : [],
    el("p", { class: "view-hint" }, `${layer.directions.length} 个方向版本` + (chosen ? ` · 选定：${chosen.title} v${chosen.version}` : " · 尚未选定方向")),
    el(
      "ul",
      { class: "list" },
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "活动绑定"),
          el("small", {}, binding ? `${binding.design_system_name} → ${binding.direction_id}` : "（无活动绑定）")
        )
      ),
      ...sysItems.filter((x) => x !== null)
    )
  );
  return el(
    "aside",
    { class: "inspector", id: "pd-inspector", "aria-label": "项目 Inspector" },
    el(
      "div",
      { class: "inspector-head" },
      el("h3", {}, "Inspector"),
      el("button", {
        type: "button",
        class: "ghost-btn inspector-toggle",
        "aria-expanded": "true",
        onclick: (e) => {
          const btn = e.currentTarget;
          const collapsed = btn.getAttribute("aria-expanded") === "false";
          btn.setAttribute("aria-expanded", String(!collapsed));
          btn.parentElement?.parentElement?.classList.toggle("is-collapsed", collapsed);
        }
      }, "收起")
    ),
    body
  );
}
function fieldRow(labelText, input, id2) {
  const label2 = el("label", { class: "field-label", for: id2 }, labelText);
  return el("div", { class: "field-row" }, label2, input);
}
function briefFieldRow(prefix) {
  const title = el("input", { id: `${prefix}-title`, class: "input", maxlength: "160", placeholder: "例如：秋季品牌视觉" });
  const goals = el("input", { id: `${prefix}-goals`, class: "input", maxlength: "400", placeholder: "现代, 温暖, 克制" });
  const constraints = el("input", { id: `${prefix}-constraints`, class: "input", maxlength: "400", placeholder: "例如：不改变 logo 拓扑" });
  const row = el(
    "div",
    { class: "row-card grid-stack" },
    fieldRow("简报标题（必填）", title, `${prefix}-title`),
    fieldRow("目标（逗号分隔，必填）", goals, `${prefix}-goals`),
    fieldRow("约束（可选）", constraints, `${prefix}-constraints`)
  );
  return { row, title, goals, constraints };
}
const TITLE_MAX = 18;
function expandableTitle(text2, suffix = "") {
  const shown = `${text2}${suffix}`;
  const wrap = el("span", { class: "title-cell" });
  if (shown.length <= TITLE_MAX) {
    wrap.append(el("strong", { class: "title-text" }, shown));
    return wrap;
  }
  const node = el("strong", { class: "title-text", title: shown }, `${shown.slice(0, TITLE_MAX)}…`);
  const btn = el("button", {
    type: "button",
    class: "ghost-btn title-expand",
    "aria-expanded": "false",
    onclick: () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      node.textContent = expanded ? `${shown.slice(0, TITLE_MAX)}…` : shown;
      btn.textContent = expanded ? "全称" : "收起";
    }
  }, "全称");
  wrap.append(node, btn);
  return wrap;
}
function renderBriefEditor(id2, layer, target) {
  const status = el("p", { class: "view-hint", id: "pd-brief-status", role: "status" }, "本页可真实创建并保存简报；保存成功后从服务端重新读回。");
  const stateChip = el("span", { class: "tag info", id: "pd-brief-state" }, "未修改");
  const setState = (kind) => {
    const chip = document.getElementById("pd-brief-state") || stateChip;
    const label2 = {
      idle: "未修改",
      dirty: "未保存（dirty）",
      saving: "保存中（saving）",
      saved: "已保存（saved）",
      conflict: "冲突（conflict·可恢复）",
      failed: "失败"
    };
    chip.className = kind === "saved" ? "tag ok" : kind === "conflict" ? "tag warn" : kind === "failed" ? "tag bad" : "tag info";
    chip.textContent = label2[kind];
  };
  const draftKey = (form) => `design-lab.brief-draft:${id2}:${form}`;
  const DRAFT_TTL_MS = 24 * 60 * 60 * 1e3;
  const DRAFT_MAX_CHARS = 2e3;
  const readDraft = (form) => {
    try {
      const raw = globalThis.localStorage?.getItem(draftKey(form));
      if (!raw || raw.length > DRAFT_MAX_CHARS) return null;
      const o = JSON.parse(raw);
      if (typeof o?.title !== "string" && typeof o?.goals !== "string") return null;
      if (typeof o.savedAt !== "number" || Date.now() - o.savedAt > DRAFT_TTL_MS) return null;
      return { title: String(o.title ?? ""), goals: String(o.goals ?? ""), constraints: String(o.constraints ?? "") };
    } catch {
      return null;
    }
  };
  const writeDraft = (form, v) => {
    try {
      const payload = JSON.stringify({ ...v, savedAt: Date.now() });
      if (payload.length > DRAFT_MAX_CHARS) return;
      globalThis.localStorage?.setItem(draftKey(form), payload);
    } catch {
    }
  };
  const clearDraft = (form) => {
    try {
      globalThis.localStorage?.removeItem(draftKey(form));
    } catch {
    }
  };
  const refresh2 = async () => {
    const live = document.getElementById("route-view");
    await renderProjectDetail(id2, live || target);
  };
  const liveStatus = () => document.getElementById("pd-brief-status") || status;
  const clearInvalid = (...fields) => {
    for (const f of fields) f.removeAttribute("aria-invalid");
  };
  const fail = (error, focus) => {
    const node = liveStatus();
    node.className = "error";
    node.textContent = revisionHint(error);
    setState(errMsg(error) === "STALE_REVISION" ? "conflict" : "failed");
    if (focus) {
      focus.setAttribute("aria-invalid", "true");
      focus.focus();
    }
  };
  const ok = (message2) => {
    const node = liveStatus();
    node.className = "view-hint";
    node.textContent = message2;
  };
  const versions = /* @__PURE__ */ new Map();
  for (const row of layer.briefs) versions.set(row.brief_id, row.version);
  const create = briefFieldRow("pd-brief");
  const createBtn = el("button", { type: "button", class: "primary-btn", id: "pd-brief-create" }, "新建简报");
  let submittedCreate = { identity: "", key: "" };
  const createValues = () => ({ title: create.title.value, goals: create.goals.value, constraints: create.constraints.value });
  for (const f of [create.title, create.goals, create.constraints]) {
    f.addEventListener("input", () => {
      setState("dirty");
      writeDraft("create", createValues());
    });
  }
  createBtn.addEventListener("click", () => {
    void (async () => {
      setState("saving");
      status.className = "view-hint";
      status.textContent = "正在提交…";
      const title = create.title.value.trim();
      let goals;
      try {
        goals = splitList(create.goals.value, 300, "目标");
      } catch (error) {
        fail(error, create.goals);
        return;
      }
      clearInvalid(create.title, create.goals);
      if (!title) {
        fail(new Error("简报需要标题与至少一条目标"), create.title);
        return;
      }
      if (!goals.length) {
        fail(new Error("简报需要标题与至少一条目标"), create.goals);
        return;
      }
      const constraints = create.constraints.value.trim() || null;
      const identity = JSON.stringify({ id: id2, title, goals, constraints });
      if (submittedCreate.identity !== identity) submittedCreate = { identity, key: uuid() };
      createBtn.disabled = true;
      try {
        await api(`/projects/${id2}/briefs`, {
          title,
          goals,
          constraints,
          reference_asset_ids: [],
          idempotency_key: submittedCreate.key
        });
        clearDraft("create");
        await refresh2();
        ok(`简报已保存并读回：「${title}」。`);
        setState("saved");
      } catch (error) {
        fail(error);
      } finally {
        createBtn.disabled = false;
      }
    })();
  });
  const rev = briefFieldRow("pd-rev");
  const revHint = el(
    "p",
    { class: "view-hint", id: "pd-rev-target" },
    "在某一简报行点「新版本」以载入该版本内容；保存会新增版本，旧版本只保留为历史。"
  );
  const revBtn = el("button", { type: "button", class: "primary-btn", id: "pd-brief-revise" }, "保存新版本");
  let revTarget = null;
  const lineageBox = el("ul", { class: "list", id: "pd-brief-lineage" });
  const loadLineage = async (briefId) => {
    const data = await apiOrEmpty(`/projects/${id2}/briefs/${briefId}/lineage`, {
      lineage: { brief_id: briefId, root_id: briefId, requested_id: briefId, live_id: null, versions: [] }
    });
    const rows = data.lineage.versions;
    const liveId = data.lineage.live_id;
    const notice = shapeNotice(data);
    lineageBox.replaceChildren(
      ...notice ? [el("li", { class: "error" }, notice)] : [],
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `版本链（${rows.length}）`),
          el("small", {}, `当前 ${liveId ? `版本 ${versions.get(liveId) ?? "?"}` : "—"}`)
        )
      ),
      ...rows.map((row) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `版本 ${row.version} · ${row.title}`),
          el("small", {}, `${row.goals.join(" / ")}${row.constraints ? ` · ${row.constraints}` : ""} · 参考 ${row.reference_asset_ids.length} · ${row.created_at}`)
        ),
        el("span", { class: row.brief_id === liveId ? "tag ok" : "tag warn" }, versionState(row.superseded_by, versions))
      ))
    );
  };
  const startRevision = (brief) => {
    void (async () => {
      revTarget = brief;
      rev.title.value = brief.title;
      rev.goals.value = brief.goals.join(", ");
      rev.constraints.value = brief.constraints ?? "";
      revHint.textContent = `正在修订「${brief.title}」版本 ${brief.version}；保存会新增一个版本，版本 ${brief.version} 只保留为历史。` + (brief.superseded_by === null ? "" : " 注意：该版本已被取代，服务端会以 STALE_REVISION 拒绝这次修订。");
      rev.title.focus();
      await loadLineage(brief.brief_id);
    })();
  };
  const revValues = () => ({ title: rev.title.value, goals: rev.goals.value, constraints: rev.constraints.value });
  for (const f of [rev.title, rev.goals, rev.constraints]) {
    f.addEventListener("input", () => {
      setState("dirty");
      writeDraft("rev", revValues());
    });
  }
  revBtn.addEventListener("click", () => {
    void (async () => {
      const source = revTarget;
      if (!source) {
        fail(new Error("请先在某一简报行点击「新版本」以载入要修订的内容"));
        return;
      }
      setState("saving");
      status.className = "view-hint";
      status.textContent = "正在提交修订…";
      const title = rev.title.value.trim();
      let goals;
      try {
        goals = splitList(rev.goals.value, 300, "目标");
      } catch (error) {
        fail(error, rev.goals);
        return;
      }
      clearInvalid(rev.title, rev.goals);
      if (!title) {
        fail(new Error("修订需要标题与至少一条目标"), rev.title);
        return;
      }
      if (!goals.length) {
        fail(new Error("修订需要标题与至少一条目标"), rev.goals);
        return;
      }
      const constraints = rev.constraints.value.trim() || null;
      revBtn.disabled = true;
      try {
        const data = await api(`/projects/${id2}/briefs/${source.brief_id}/revisions`, {
          title,
          goals,
          constraints,
          // carry the source version's references: the route shell has no reference
          // picker yet (that is W04), and silently dropping them would lose data.
          reference_asset_ids: source.reference_asset_ids,
          idempotency_key: uuid()
        });
        clearDraft("rev");
        await refresh2();
        ok(`简报已保存为版本 ${data.brief.version}；版本 ${source.version} 只保留为历史，旧内容未被改写。`);
        setState("saved");
      } catch (error) {
        fail(error);
      } finally {
        revBtn.disabled = false;
      }
    })();
  });
  const briefRows = layer.briefs.length ? layer.briefs.map((brief) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      expandableTitle(brief.title, ` · v${brief.version}`),
      el("small", {}, `${brief.goals.join(" / ")}${brief.constraints ? ` · ${brief.constraints}` : ""} · 参考 ${brief.reference_asset_ids.length} · ${brief.created_at}`)
    ),
    el(
      "div",
      { class: "actions" },
      el("span", { class: brief.superseded_by === null ? "tag ok" : "tag warn" }, versionState(brief.superseded_by, versions)),
      el("button", { type: "button", class: "ghost-btn", onclick: () => startRevision(brief) }, "新版本")
    )
  )) : [emptyLi(layer, "尚无简报", "用下方表单创建该项目的第一份简报（真实写入，保存后读回）")];
  const restored = [];
  const createDraft = readDraft("create");
  if (createDraft) {
    create.title.value = createDraft.title;
    create.goals.value = createDraft.goals;
    create.constraints.value = createDraft.constraints;
    restored.push("新建简报");
  }
  const revDraft = readDraft("rev");
  if (revDraft) {
    rev.title.value = revDraft.title;
    rev.goals.value = revDraft.goals;
    rev.constraints.value = revDraft.constraints;
    restored.push("修订");
  }
  if (restored.length) setState("dirty");
  const draftNote = el("p", { class: "view-hint", id: "pd-brief-draft" }, restored.length ? `已恢复上次未保存的草稿：${restored.join("、")}。草稿仅保存在本机；保存成功或丢弃后即清除。` : "");
  const discardBtn = el("button", {
    type: "button",
    class: "ghost-btn",
    id: "pd-brief-discard",
    onclick: () => {
      clearDraft("create");
      clearDraft("rev");
      setState("idle");
      draftNote.textContent = "草稿已丢弃；表单内容未改动服务端任何状态。";
    }
  }, "丢弃草稿");
  const panel = el("div", { class: "panel", id: "pd-brief-editor" });
  panel.append(
    el("h3", {}, `简报（Brief）· ${layer.briefs.length} 个版本`),
    el("ul", { class: "list" }, ...briefRows),
    el(
      "div",
      { class: "row-card", style: "display:grid;gap:10px" },
      el("strong", {}, "新建简报"),
      create.row,
      el("div", { class: "actions" }, createBtn)
    ),
    el(
      "div",
      { class: "row-card", style: "display:grid;gap:10px" },
      el("strong", {}, "修订 / 新增版本"),
      revHint,
      rev.row,
      el("div", { class: "actions" }, revBtn)
    ),
    lineageBox,
    el("div", { class: "actions", id: "pd-brief-statebar" }, stateChip, discardBtn),
    draftNote,
    status
  );
  return panel;
}
function renderReferencePanel(id2) {
  const heading = el("h3", { id: "pd-ref-heading" }, "参考素材");
  const list = el(
    "ul",
    { class: "list", id: "pd-ref-list" },
    el("li", { class: "list-item" }, el("div", {}, el("strong", {}, "正在读回…")))
  );
  const preview2 = el("img", { id: "pd-ref-preview", class: "ref-preview", alt: "参考素材预览" });
  preview2.hidden = true;
  const info2 = el(
    "p",
    { class: "view-hint", id: "pd-ref-info" },
    "点某一行的「预览」按需读取该资产；清单本身不预加载整图。"
  );
  const status = el("p", { class: "view-hint", id: "pd-ref-status", role: "status" }, "");
  const showError = (message2) => {
    status.className = "error";
    status.textContent = message2;
  };
  const showHint = (message2) => {
    status.className = "view-hint";
    status.textContent = message2;
  };
  const previewAsset = async (assetId) => {
    showHint(`正在读取 ${assetId} …`);
    try {
      const data = await api(`/projects/${id2}/assets/${assetId}/content`);
      const a = data.asset;
      if (!["image/png", "image/jpeg"].includes(a.media_type)) throw new Error(`UNSUPPORTED_PREVIEW:${a.media_type}`);
      preview2.src = `data:${a.media_type};base64,${data.content_base64}`;
      preview2.hidden = false;
      info2.textContent = `${a.width} × ${a.height} · ${a.media_type} · rights: ${a.rights} · sha256 ${a.sha256.slice(0, 16)}…`;
      showHint(`已按需读回 ${assetId}。`);
    } catch (error) {
      preview2.hidden = true;
      preview2.removeAttribute("src");
      info2.textContent = "—";
      showError(`资产 ${assetId} 读取失败：${errMsg(error)}`);
    }
  };
  const assetRow = (a) => {
    const rights = a.rights === "NOT_REVIEWED" ? el("span", { class: "tag warn" }, "权利未审查") : el("span", { class: "tag info" }, a.rights);
    const fixed = projectMaterialHash(id2, a.id, a.version_id, a.sha256);
    const headline = `${a.media_type} · ${a.width} × ${a.height} · ${formatByteSize(a.byte_size)}`;
    const provenance = [
      `版本记录 ${a.version_id.slice(0, 12)}…`,
      `sha256 ${a.sha256.replace(/^sha256:/, "").slice(0, 16)}…`,
      a.id
    ].join(" · ");
    return el(
      "li",
      { class: "list-item" },
      el("div", {}, el("strong", {}, headline), el("small", {}, provenance)),
      el(
        "div",
        { class: "actions" },
        rights,
        ...fixed ? [el("a", { href: fixed, class: "ghost-btn" }, "打开固定版本")] : [],
        el("button", { type: "button", class: "ghost-btn", id: `pd-ref-preview-${a.id}`, onclick: () => {
          void previewAsset(a.id);
        } }, "预览")
      )
    );
  };
  const loadAssets = async () => {
    try {
      const data = await api(`/projects/${id2}/assets`);
      const assets = data.assets;
      heading.textContent = `参考素材（${assets.length}）`;
      list.replaceChildren(
        ...assets.length ? assets.map(assetRow) : [el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, "尚无参考素材"),
            el("small", {}, "用下方批量导入，或在旧工作台导入；未知权利可研究，但会阻止生产认证。")
          )
        )]
      );
      showHint(assets.some((a) => a.rights === "NOT_REVIEWED") ? "清单已读回。存在「权利未审查」的素材：可继续研究，但在权利清除前不能作为生产认证依据（服务端 fail-closed）。" : "清单已读回；图片内容按需读取。");
      return true;
    } catch (error) {
      heading.textContent = "参考素材";
      list.replaceChildren(el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "未读回"),
          el("small", {}, "资产清单读取失败；此处不显示 0，避免把「没读到」说成「没有」。")
        )
      ));
      showError(`资产清单读取失败：${errMsg(error)}`);
      return false;
    }
  };
  void loadAssets();
  const fileInput = el("input", {
    type: "file",
    id: "pd-ref-files",
    class: "input",
    multiple: "multiple",
    accept: "image/png,image/jpeg"
  });
  const importBtn = el("button", { type: "button", class: "primary-btn", id: "pd-ref-import" }, "开始导入");
  const cancelBtn = el("button", { type: "button", class: "ghost-btn", id: "pd-ref-cancel" }, "取消");
  cancelBtn.disabled = true;
  const results = el("ul", { class: "list", id: "pd-ref-import-results" });
  const summary = el("p", { class: "view-hint", id: "pd-ref-import-summary" }, "尚未导入。");
  const selection = el("p", { class: "view-hint", id: "pd-ref-selection" }, "未选择文件。");
  let batchRunning = false;
  let cancelRequested = false;
  const renderResults = (rows, pending) => {
    results.replaceChildren(...rows.map((r) => el(
      "li",
      { class: "list-item" },
      el("div", {}, el("strong", {}, r.name), el("small", {}, r.detail)),
      el(
        "span",
        { class: r.status === "ok" ? "tag ok" : r.status === "cancelled" ? "tag warn" : "tag bad" },
        r.status === "ok" ? "已导入" : r.status === "cancelled" ? "已取消" : "失败"
      )
    )));
    const ok = rows.filter((r) => r.status === "ok").length;
    const failed = rows.filter((r) => r.status === "failed").length;
    const cancelled = rows.filter((r) => r.status === "cancelled").length;
    summary.className = "view-hint";
    summary.textContent = `导入 ${rows.length} 个：成功 ${ok} · 失败 ${failed} · 已取消 ${cancelled}` + (failed ? "（失败项按失败记；同一文件重试复用同一个键，不会变成第二份素材）" : "") + (pending ? ` · ${pending}` : "");
  };
  fileInput.addEventListener("change", () => {
    const n = fileInput.files ? fileInput.files.length : 0;
    selection.textContent = n ? `已选择 ${n} 个文件。` : "未选择文件。";
  });
  cancelBtn.addEventListener("click", () => {
    if (!batchRunning) return;
    cancelRequested = true;
    cancelBtn.disabled = true;
    selection.textContent = "已请求取消：正在上传的这个文件会完成，其余不再开始。";
  });
  importBtn.addEventListener("click", () => {
    void (async () => {
      if (batchRunning) return;
      const files = Array.from(fileInput.files ?? []);
      if (!files.length) {
        showError("请先选择要导入的图片（PNG / JPEG）。");
        return;
      }
      batchRunning = true;
      cancelRequested = false;
      importBtn.disabled = true;
      cancelBtn.disabled = false;
      const rows = [];
      for (const file of files) {
        if (cancelRequested) {
          rows.push({ name: file.name, status: "cancelled", detail: "取消后未开始" });
          continue;
        }
        if (!["image/png", "image/jpeg"].includes(file.type)) {
          rows.push({ name: file.name, status: "failed", detail: `不支持的媒体类型 ${file.type || "(空)"}：仅 PNG / JPEG` });
          renderResults(rows);
          continue;
        }
        if (file.size > 32 * 1024 * 1024) {
          rows.push({ name: file.name, status: "failed", detail: `超过 32 MiB（${Math.round(file.size / 1048576)} MiB）` });
          renderResults(rows);
          continue;
        }
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          let binary = "";
          for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
          await api(
            `/projects/${id2}/assets`,
            { content_base64: btoa(binary), idempotency_key: await sha256Hex(bytes) }
          );
          rows.push({ name: file.name, status: "ok", detail: `${Math.round(file.size / 1024)} KiB · 服务端已确认` });
        } catch (error) {
          rows.push({ name: file.name, status: "failed", detail: errMsg(error) });
        }
        renderResults(rows);
      }
      batchRunning = false;
      importBtn.disabled = false;
      cancelBtn.disabled = true;
      renderResults(rows, "正在从服务端重新读回清单…");
      const listRead = await loadAssets();
      renderResults(rows);
      const ok = rows.filter((r) => r.status === "ok").length;
      const cancelled = rows.filter((r) => r.status === "cancelled").length;
      if (cancelRequested) {
        showHint(`已取消：成功 ${ok}，已取消 ${cancelled}（取消后未开始的文件未写入服务端；正在上传的那个已按其真实结果记入）。`);
      } else if (ok === rows.length) {
        showHint(listRead ? `全部 ${ok} 个文件已导入并从服务端读回。` : `全部 ${ok} 个文件已导入；导入后的清单未读回，请稍后刷新。`);
      } else {
        showHint(`导入结束：成功 ${ok} / ${rows.length}；失败项按失败记，同一文件重试不会变成第二份素材；` + (listRead ? "清单已从服务端重新读回。" : "清单未读回，请稍后刷新。"));
      }
    })();
  });
  return el(
    "div",
    { class: "panel", id: "pd-reference-panel" },
    heading,
    list,
    el(
      "div",
      { class: "row-card grid-stack" },
      el("strong", {}, "预览（按需读取）"),
      preview2,
      info2
    ),
    el(
      "div",
      { class: "row-card grid-stack" },
      el("strong", {}, "批量导入（PNG / JPEG，单个 ≤ 32 MiB）"),
      fieldRow("选择要导入的图片", fileInput, "pd-ref-files"),
      selection,
      el("div", { class: "actions" }, importBtn, cancelBtn),
      results,
      summary
    ),
    status
  );
}
function renderDirectionPanel(id2, layer, target) {
  const status = el("p", { class: "view-hint", id: "pd-dir-status", role: "status" }, "");
  const showError = (m) => {
    status.className = "error";
    status.textContent = m;
  };
  const showHint = (m) => {
    status.className = "view-hint";
    status.textContent = m;
  };
  const refresh2 = async () => {
    const live = document.getElementById("route-view");
    await renderProjectDetail(id2, live || target);
  };
  const briefById = new Map(layer.briefs.map((b) => [b.brief_id, b]));
  const liveBriefs = layer.briefs.filter((b) => b.superseded_by === null);
  const chosen = layer.chosen_direction;
  const binding = layer.active_binding;
  const consistency = !chosen ? binding ? "不一致：存在活动绑定但没有选定方向" : "尚未选定方向" : binding ? binding.direction_id === chosen.direction_id ? `一致：选定方向与活动绑定同为一个（${chosen.title}）` : `不一致：选定方向「${chosen.title}」≠ 活动绑定所属方向 ${binding.direction_id}` : "方向已选定，但尚未绑定设计系统（属正常中间态，不宣称已一致到交付）";
  const directionRow = (d) => {
    const bound = briefById.get(d.brief_id);
    const stale = bound ? bound.superseded_by !== null : true;
    const mood = [d.color_mood ? `色感 ${d.color_mood}` : null, d.typography_mood ? `字感 ${d.typography_mood}` : null].filter(Boolean).join(" · ") || "（未填色感/字感）";
    const notes = d.style_notes && d.style_notes.length ? d.style_notes.join(" / ") : null;
    return el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        expandableTitle(d.title, ` · v${d.version}`),
        el("small", {}, `${mood}${notes ? ` · ${notes}` : ""} · ${d.direction_id}`),
        el("small", {}, d.actor ? `选定人：${d.actor}（${d.actor_kind ?? "未标注类型"}）` : "尚未有人选定"),
        ...stale ? [el("small", { class: "error" }, bound ? `绑定的简报版本 v${bound.version} 已被取代 → 该方向需重新审查（不自动失效，也不自动沿用）` : "绑定的简报已不在当前项目中 → 需重新审查")] : []
      ),
      el(
        "div",
        { class: "actions" },
        d.chosen ? el("span", { class: "tag ok" }, "已选定") : el("span", { class: "tag info" }, "候选"),
        ...d.chosen ? [] : [el("button", {
          type: "button",
          class: "ghost-btn",
          id: `pd-dir-choose-${d.direction_id}`,
          onclick: () => {
            void (async () => {
              showHint(`正在以人工身份选定「${d.title}」…`);
              try {
                await api(`/projects/${id2}/directions/${d.direction_id}/choose`, {
                  actor: "workbench-user",
                  actor_kind: "human",
                  idempotency_key: uuid()
                });
                await refresh2();
              } catch (error) {
                showError(`方向选择未确认：${errMsg(error)}`);
              }
            })();
          }
        }, "选定（人工）")]
      )
    );
  };
  const briefSelect = el(
    "select",
    { id: "pd-dir-brief", class: "input" },
    ...liveBriefs.length ? liveBriefs.map((b) => el("option", { value: b.brief_id }, `${b.title} · v${b.version} · ${b.brief_id.slice(-8)}`)) : [el("option", { value: "" }, "（没有可用简报版本）")]
  );
  const title = el("input", { id: "pd-dir-title", class: "input", maxlength: "160", placeholder: "方向标题（必填）" });
  const colorMood = el("input", { id: "pd-dir-color", class: "input", maxlength: "120", placeholder: "色感（可选）" });
  const typeMood = el("input", { id: "pd-dir-type", class: "input", maxlength: "120", placeholder: "字感（可选）" });
  const createBtn = el("button", { type: "button", class: "primary-btn", id: "pd-dir-create" }, "新建方向候选");
  createBtn.addEventListener("click", () => {
    void (async () => {
      const briefId = briefSelect.value;
      const t = title.value.trim();
      if (!briefId) {
        showError("请先创建一份简报，再立方向。");
        return;
      }
      if (!t) {
        showError("方向需要标题。");
        title.setAttribute("aria-invalid", "true");
        title.focus();
        return;
      }
      title.removeAttribute("aria-invalid");
      createBtn.disabled = true;
      showHint("正在提交方向候选…");
      try {
        await api(`/projects/${id2}/directions`, {
          brief_id: briefId,
          title: t,
          style_notes: null,
          color_mood: colorMood.value.trim() || null,
          typography_mood: typeMood.value.trim() || null,
          idempotency_key: uuid()
        });
        await refresh2();
        const node = document.getElementById("pd-dir-status");
        if (node) {
          node.className = "view-hint";
          node.textContent = `方向候选「${t}」已保存并读回；候选不会自动成为选定方向，必须由人选定。`;
        }
      } catch (error) {
        showError(`方向未确认：${errMsg(error)}`);
      } finally {
        createBtn.disabled = false;
      }
    })();
  });
  return el(
    "div",
    { class: "panel", id: "pd-direction-panel" },
    el("h3", {}, `方向（Direction）· ${layer.directions.length} 个候选`),
    el("p", { class: "view-hint", id: "pd-dir-consistency" }, `版本链 / 选定 / 绑定一致性：${consistency}`),
    el(
      "ul",
      { class: "list" },
      ...layer.directions.length ? [...layer.directions].map(directionRow) : [emptyLi(layer, "尚无方向候选", "先建立简报，再用下方表单立候选；选定必须由人执行。")]
    ),
    el(
      "div",
      { class: "row-card grid-stack" },
      el("strong", {}, "新建方向候选（绑定到某个简报版本）"),
      fieldRow("所属简报版本", briefSelect, "pd-dir-brief"),
      fieldRow("方向标题（必填）", title, "pd-dir-title"),
      fieldRow("色感（可选）", colorMood, "pd-dir-color"),
      fieldRow("字感（可选）", typeMood, "pd-dir-type"),
      el("div", { class: "actions" }, createBtn)
    ),
    status
  );
}
function renderDesignSystemPanel(id2, layer, systems, target) {
  const status = el("p", { class: "view-hint", id: "pd-ds-status", role: "status" }, "");
  const showError = (m) => {
    status.className = "error";
    status.textContent = m;
  };
  const showHint = (m) => {
    status.className = "view-hint";
    status.textContent = m;
  };
  const refresh2 = async () => {
    const live = document.getElementById("route-view");
    await renderProjectDetail(id2, live || target);
  };
  const chosen = layer.chosen_direction;
  const active = layer.active_binding;
  const select = el(
    "select",
    { id: "pd-ds-name", class: "input" },
    ...systems.design_systems.length ? systems.design_systems.map((s) => el("option", { value: s.name }, `${s.title} · v${s.version} · 证据 ${s.evidence_level}`)) : [el("option", { value: "" }, "（目录为空或未读回）")]
  );
  const bindBtn = el("button", { type: "button", class: "primary-btn", id: "pd-ds-bind" }, "绑定到已选定方向");
  bindBtn.disabled = !chosen || !systems.design_systems.length;
  const gate = el("p", { class: "view-hint", id: "pd-ds-gate" }, !chosen ? "绑定不可用：尚无人选定方向。请先在「方向」面板人工选定一个候选（AI 候选不会自动成为选定方向）。" : !systems.design_systems.length ? "绑定不可用：设计系统目录为空或未读回。" : `将绑定到已选定方向「${chosen.title}」（v${chosen.version}）。`);
  bindBtn.addEventListener("click", () => {
    void (async () => {
      const name = select.value;
      if (!chosen) {
        showError("请先人工选定一个方向，再绑定设计系统。");
        return;
      }
      if (!name) {
        showError("请选择要绑定的设计系统。");
        return;
      }
      bindBtn.disabled = true;
      showHint(`正在绑定 ${name} …`);
      try {
        await api(`/projects/${id2}/directions/${chosen.direction_id}/bind`, {
          design_system_name: name,
          idempotency_key: uuid()
        });
        await refresh2();
        const node = document.getElementById("pd-ds-status");
        if (node) {
          node.className = "view-hint";
          node.textContent = `设计系统已绑定：${name}。设计契约已固定；制作与质量验收仍未执行。`;
        }
      } catch (error) {
        showError(`绑定未确认：${errMsg(error)}`);
        bindBtn.disabled = false;
      }
    })();
  });
  const consistent = !!(active && chosen && active.direction_id === chosen.direction_id);
  return el(
    "div",
    { class: "panel", id: "pd-design-system-panel" },
    el("h3", {}, `设计系统（DesignSystem）· 目录 ${systems.design_systems.length} 项 · 绑定 ${layer.bindings.length} 次`),
    el(
      "ul",
      { class: "list" },
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "活动绑定"),
          el("small", {}, active ? `${active.design_system_name} · 绑定于方向 ${active.direction_id} · v${active.version}` : "（无活动绑定）")
        ),
        el("span", { class: active ? "tag ok" : "tag info" }, active ? "已绑定" : "未绑定")
      ),
      ...active && chosen ? [el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "绑定与选定方向的一致性"),
          el("small", {}, consistent ? "一致：活动绑定所属方向就是人工选定的方向。" : `不一致：活动绑定属于 ${active.direction_id}，而人工选定的是 ${chosen.direction_id}。`)
        ),
        el("span", { class: consistent ? "tag ok" : "tag bad" }, consistent ? "一致" : "不一致")
      )] : []
    ),
    el(
      "div",
      { class: "row-card grid-stack" },
      el("strong", {}, "绑定设计系统（需先有人选定方向）"),
      gate,
      fieldRow("要绑定的设计系统", select, "pd-ds-name"),
      el("div", { class: "actions" }, bindBtn)
    ),
    el(
      "p",
      { class: "view-hint" },
      "Token 文档的写入与版本链在下方「设计系统 Token」面板执行（真实写入，读回持久化行）；版本 diff、发布与回滚尚无路由，本页不做假 diff。"
    ),
    status
  );
}
const TOKEN_SAMPLE_DOCUMENT = '{"color":{"$type":"color","brand":{"$value":"#2563EB"},"surface":{"$value":"{color.brand}"}},"scale":{"$type":"dimension","space":{"md":{"$value":"16px"}}}}';
function serviceErrorDetail(error) {
  const envelope = error?.serviceEnvelope;
  const detail = envelope?.detail;
  return Array.isArray(detail) ? detail.filter((line) => typeof line === "string") : [];
}
function tokenBaseline(documents, name) {
  return documents.find((row) => row.design_system_name === name) ?? null;
}
function renderTokenDocumentPanel(id2, tokens, systems, target) {
  const documents = tokens.token_documents;
  const status = el("p", { class: "view-hint", id: "pd-token-status", role: "status" }, "");
  const showError = (message2) => {
    status.className = "error";
    status.textContent = message2;
  };
  const showHint = (message2) => {
    status.className = "view-hint";
    status.textContent = message2;
  };
  const refresh2 = async () => {
    const live = document.getElementById("route-view");
    await renderProjectDetail(id2, live || target);
  };
  const select = el(
    "select",
    { id: "pd-token-name", class: "input" },
    ...systems.design_systems.length ? systems.design_systems.map((system) => el("option", {
      value: system.name
    }, `${system.title} · ${system.name} · 证据 ${system.evidence_level}`)) : [el("option", { value: "" }, "（目录为空或未读回）")]
  );
  const editor = el("textarea", {
    id: "pd-token-document",
    class: "input",
    rows: "10",
    spellcheck: "false",
    "aria-label": "DTCG Token 文档 JSON"
  });
  const gate = el("p", { class: "view-hint", id: "pd-token-gate" }, "");
  const fill = () => {
    const live = tokenBaseline(documents, select.value);
    editor.value = live ? JSON.stringify(live.document, null, 2) : TOKEN_SAMPLE_DOCUMENT;
    gate.textContent = !systems.design_systems.length ? "写入不可用：设计系统目录为空或未读回，服务端会以 UNKNOWN_DESIGN_SYSTEM 拒绝。" : live ? `将追加到 ${live.design_system_name} 的 v${live.version}（${live.token_count} 个 token）。本次提交基于 expected_version=${live.version}，服务端写入 v${live.version + 1}。` : `${select.value || "（未选择）"} 尚无 Token 文档；本次提交创建 v1。`;
  };
  fill();
  select.addEventListener("change", () => {
    fill();
  });
  const writeBtn = el("button", {
    type: "button",
    class: "primary-btn",
    id: "pd-token-write"
  }, documents.length ? "追加 Token 版本（真实写入）" : "提交 Token 文档（真实写入）");
  writeBtn.disabled = !systems.design_systems.length;
  writeBtn.addEventListener("click", () => {
    void (async () => {
      const name = select.value;
      if (!name) {
        showError("请先选择一个已登记的设计系统，再提交 Token 文档。");
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(editor.value);
      } catch (error) {
        showError(`Token 文档不是合法 JSON：${errMsg(error)}。本次未提交，服务端未写入任何内容。`);
        return;
      }
      const base = tokenBaseline(documents, name);
      const expectedVersion = base ? base.version : 0;
      writeBtn.disabled = true;
      showHint(`正在提交 ${name} 的 Token 文档（基于 v${expectedVersion}）…`);
      try {
        const result = await api(
          `/projects/${id2}/design-system-tokens/${name}`,
          {
            document: parsed,
            expected_version: expectedVersion,
            actor: "workbench-user",
            actor_kind: "human",
            idempotency_key: uuid()
          }
        );
        await refresh2();
        const node = document.getElementById("pd-token-status");
        if (node) {
          node.className = "view-hint";
          node.textContent = `已写入并读回 v${result.token_document.version}（${result.token_document.token_count} 个 token · DTCG ${result.token_document.dtcg_schema_version}）。持久化与版本追加已验证；宿主 Token 工具、权利与质量验收仍未执行。`;
        }
      } catch (error) {
        const detail = serviceErrorDetail(error);
        const stale = errMsg(error) === "STALE_REVISION";
        showError(`Token 文档未被接受：${errMsg(error)}` + (detail.length ? `；字段：${detail.slice(0, 3).join(" | ")}` : "") + (stale ? `；${revisionHint(error)}` : "") + "；服务端未写入任何内容。");
        writeBtn.disabled = false;
      }
    })();
  });
  const rows = documents.length ? documents.map((doc) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, `${doc.design_system_name} · v${doc.version}`),
      el("small", {}, `${doc.token_count} 个 token · DTCG ${doc.dtcg_schema_version} · ${doc.spec_sha256.slice(0, 17)}…`),
      el("small", {}, `写回：${doc.actor || "未标注"} · ${doc.created_at}`)
    ),
    el(
      "span",
      { class: doc.actor_kind === "human" ? "tag ok" : "tag info" },
      doc.actor_kind ? en(doc.actor_kind) : "未标注身份"
    )
  )) : [emptyLi(
    tokens,
    "尚无 Token 文档",
    "用下方表单提交一份 DTCG Token 文档；写入后在此读回持久化行。"
  )];
  return el(
    "div",
    { class: "panel", id: "pd-token-panel" },
    el("h3", {}, `设计系统 Token（DTCG）· 当前文档 ${documents.length}`),
    el("ul", { class: "list" }, ...rows),
    el(
      "div",
      { class: "row-card grid-stack" },
      el("strong", {}, documents.length ? "修订 Token 文档（追加新版本）" : "提交 Token 文档（创建 v1）"),
      gate,
      fieldRow("设计系统", select, "pd-token-name"),
      fieldRow("Token 文档 JSON", editor, "pd-token-document"),
      el("div", { class: "actions" }, writeBtn)
    ),
    status,
    el(
      "p",
      { class: "view-hint" },
      "写入前服务端跑 DTCG 结构（interop-dtcg-document.schema.json）与语义校验（$type 继承、别名解析与成环、composite 成员完整性），并按项目 + 设计系统追加版本；已写入的版本不可改写，发布与回滚尚无路由。"
    )
  );
}
function renderDeliveryPanel(id2, data) {
  const bundles = data.bundles;
  const heading = el("h3", { id: "pd-deliveries-heading" }, `交付包（${bundles.length}）`);
  const status = el("p", { class: "view-hint", id: "pd-deliveries-status", role: "status" }, "");
  const list = el(
    "ul",
    { class: "list", id: "pd-deliveries-list" },
    ...bundles.length ? [] : [el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, token ? "尚无交付包" : "未连接"),
        el("small", {}, token ? "任务完成并打包后，交付会在此读回。" : "连接本机设计服务后读回该项目的交付清单。")
      )
    )]
  );
  const download = async (bundle) => {
    const access = token;
    const route2 = `/projects/${id2}/bundles/${bundle.id}/versions/${bundle.version_id}/content`;
    status.textContent = `正在核对 ${bundle.id} 的交付包…`;
    const response = await fetch("/api" + route2, { headers: { Authorization: "Bearer " + access }, cache: "no-store" });
    if (!response.ok) {
      status.textContent = `交付包读取失败：HTTP ${response.status}。`;
      return;
    }
    const bytes = await response.arrayBuffer();
    const digest2 = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (b) => b.toString(16).padStart(2, "0")
    ).join("");
    if (digest2 !== bundle.sha256.replace(/^sha256:/, "") || bytes.byteLength !== bundle.byte_size) {
      status.textContent = "交付包与记录 hash 不一致，未采纳（fail-closed）。";
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `design-lab-${bundle.id.slice(-12)}.zip`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3e4);
    status.textContent = `交付包已下载并核对 hash；字体、链接、rights 与质量仍需验收。`;
  };
  const row = (b) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, `交付包 · v${b.version_no}`),
      el("small", {}, `${b.id} · ${b.byte_size} 字节 · sha256 ${String(b.sha256).replace(/^sha256:/, "").slice(0, 16)}…`)
    ),
    el(
      "div",
      { class: "actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          void download(b).catch((e) => {
            status.textContent = `交付包读取失败：${errMsg(e)}`;
          });
        }
      }, "下载交付包"),
      el(
        "span",
        { class: b.rights === "NOT_REVIEWED" ? "tag warn" : "tag info" },
        b.rights === "NOT_REVIEWED" ? "权利未审查" : b.rights
      )
    )
  );
  list.append(...bundles.map(row));
  status.textContent = bundles.length ? "交付清单已读回。hash 在点击「下载交付包」时核对；权利与质量仍需独立验收。" : token ? "该项目当前没有已交付的设计包。" : "未连接：交付清单未读回，不代表该项目没有交付包。";
  return el(
    "div",
    { class: "panel", id: "pd-deliveries" },
    heading,
    list,
    status,
    el(
      "p",
      { class: "view-hint" },
      "交付包内容：宿主导出的可编辑源 + 预览 + 输入清单（manifest）。BOM 尚未生成（PLANNED，无写入口）；读取与 hash 为只读回读，权利 / 质量 / 预检仍由人工验收。"
    )
  );
}
function renderVersionsPanel(bundlesResp) {
  const bundles = Array.isArray(bundlesResp.bundles) ? bundlesResp.bundles : [];
  const unread = disconnectedNotice(bundlesResp) || shapeNotice(bundlesResp);
  const byKind = /* @__PURE__ */ new Map();
  for (const b of bundles) {
    const list = byKind.get(b.kind) ?? [];
    list.push(b);
    byKind.set(b.kind, list);
  }
  const groups = [];
  for (const [kind, list] of byKind) {
    const ordered = [...list].sort((a, b) => b.version_no - a.version_no);
    const head = ordered[0];
    groups.push(el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, kind),
        el("small", {}, ordered.length > 1 ? `${ordered.length} 个版本 · 当前 v${head.version_no}` : `1 个版本 · v${head.version_no}`)
      ),
      el(
        "ul",
        { class: "list" },
        ...ordered.map((v, index) => el(
          "li",
          { class: "list-item" },
          el(
            "div",
            {},
            el("strong", {}, `v${v.version_no}${index === 0 ? " · 当前" : " · 已被后续版本取代"}`),
            el("small", {}, `${v.version_id} · ${v.byte_size} B · sha256 ${v.sha256.slice(0, 12)}…`)
          ),
          el(
            "span",
            { class: "tag neutral" },
            `权利 ${v.rights || "未读回"} · 核验 ${v.verification || "未读回"}`
          )
        ))
      )
    ));
  }
  const panel = el(
    "div",
    { class: "panel", id: "pd-versions-panel" },
    el("h3", {}, unread ? "成果版本（未读回）" : `成果版本（${byKind.size} 类 / ${bundles.length} 版本）`),
    unread ? el(
      "p",
      { class: "error" },
      '未读回：GET /api/projects/{id}/bundles 没有给回 bundles，所以这里既不列版本，也不说"没有版本"。'
    ) : bundles.length ? el("ul", { class: "list" }, ...groups) : el(
      "p",
      { class: "view-hint" },
      '尚无成果版本：本项目的 /bundles 读回是空集合，不是"版本读不到"。'
    ),
    el(
      "p",
      { class: "view-hint" },
      "两张表分开：**格式/版本**看这里（每个版本自己的 id、字节数、摘要、权利与核验原词），**结构与视觉**看交付包清单与预检面，**局部改稿**是写入动作，入口在高级区的 patch 路由 （POST /api/projects/{id}/tasks/{job}/patch），本面板只读回、不提交改稿，也不从 version_no 推断哪一版由改稿产生。"
    )
  );
  return panel;
}
async function renderProjectMaterial(target, hash) {
  const pinned = projectMaterialAddress(hash);
  if (!pinned) {
    target.replaceChildren(el("p", { class: "error" }, "固定参考素材地址无效。"));
    return;
  }
  const { project: project2, asset, version, sha } = pinned;
  const marker = el("p", { class: "view-hint" }, "正在核对固定图片字节…");
  target.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el("h2", {}, "项目资料 · 固定参考素材"),
      el("a", { href: projectDetailHash(project2), class: "ghost-btn" }, "返回原项目")
    ),
    el(
      "section",
      { class: "panel" },
      el("p", {}, `固定版本 ${version}`),
      el("small", {}, "sha256:" + sha),
      marker
    )
  );
  try {
    const pin = new URLSearchParams({ version_id: version, sha256: sha });
    const reply = await api(`/projects/${project2}/assets/${asset}/content?${pin}`);
    const meta = reply.asset;
    if (meta?.id !== asset || meta.version_id !== version || meta.sha256 !== "sha256:" + sha || !["image/png", "image/jpeg"].includes(meta.media_type) || typeof reply.content_base64 !== "string" || !reply.content_base64)
      throw new Error("读回的原件未与固定版本相符。");
    marker.replaceChildren(
      el("img", {
        class: "ref-preview",
        alt: "固定参考素材预览",
        src: `data:${meta.media_type};base64,${reply.content_base64}`
      }),
      el("small", {}, `${meta.width} × ${meta.height} · ${formatByteSize(meta.byte_size)} · 权利 ${meta.rights}`)
    );
  } catch {
    marker.className = "error";
    marker.replaceChildren("固定参考素材不可用或字节核对未通过。没有回退到其他版本，也未改动项目资料。");
  }
}
async function renderProjectDetail(id2, target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回该项目…"));
  rememberProject(id2);
  const listing = await apiOrEmpty("/projects", OFFLINE.projects);
  const named = listing.projects.find((p) => p.id === id2);
  const [tasks2, layerResp, systemsResp, bundlesResp, tokensResp] = await Promise.all([
    apiOrEmpty(`/projects/${id2}/tasks`, OFFLINE.tasks),
    apiOrEmpty(`/projects/${id2}/design-layer`, OFFLINE.designLayer),
    apiOrEmpty("/design-systems", OFFLINE.designSystems),
    apiOrEmpty(`/projects/${id2}/bundles`, OFFLINE.bundles),
    apiOrEmpty(
      `/projects/${id2}/design-system-tokens`,
      OFFLINE.tokenDocuments
    )
  ]);
  const layer = layerResp.design_layer;
  const chosen = layer.chosen_direction ? `${layer.chosen_direction.title} · v${layer.chosen_direction.version}` : "（尚未选定方向）";
  const active = layer.active_binding ? `${layer.active_binding.design_system_name} · 绑定 ${layer.active_binding.direction_id}` : "（无活动绑定）";
  let destinationGeneration = 0;
  const destinationStatus = el("p", { class: "view-hint", role: "status", "aria-live": "polite" });
  function openProjectDestination(kind) {
    const btn = el("button", { type: "button", class: kind === "canvas" ? "ghost-btn" : "primary-btn", onclick: async () => {
      const generation = ++destinationGeneration, current = window.location.hash;
      btn.disabled = true;
      destinationStatus.textContent = "正在核对项目统一登记…";
      try {
        const fixed = await resolveUnifiedDesignProject(id2);
        if (generation !== destinationGeneration || window.location.hash !== current || !btn.isConnected) return;
        window.location.hash = kind === "canvas" ? resultCanvasHash(fixed) : "#/handoffs?" + new URLSearchParams({ project: fixed });
      } catch (error) {
        if (generation === destinationGeneration && window.location.hash === current && btn.isConnected) destinationStatus.textContent = "未打开所选项目：" + errMsg(error);
      } finally {
        btn.disabled = false;
      }
    } }, kind === "canvas" ? "查看本项目成果" : "打开本项目的任务交接");
    return btn;
  }
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, named ? named.name : id2),
      el("p", {}, "汇集项目资料、任务与返回成果。")
    ),
    el(
      "div",
      { class: "page-actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => {
          window.location.hash = "#/projects";
        }
      }, "返回项目列表"),
      ...named ? [openProjectDestination("canvas"), openProjectDestination("handoffs")] : []
    )
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(tasks2.tasks.length), "任务", "读回 /tasks 台账"),
    kpiCard(String(layer.briefs.length), "简报版本", "读回 design-layer"),
    kpiCard(String(layer.directions.length), "方向版本", "读回 design-layer"),
    kpiCard(layer.active_binding ? "1" : "0", "活动绑定", active)
  );
  const taskPanel = el(
    "div",
    { class: "panel", id: "pd-tasks-panel" },
    el("h3", {}, `任务台账（${tasks2.tasks.length}）`),
    el(
      "ul",
      { class: "list" },
      ...tasks2.tasks.length ? tasks2.tasks.slice(0, 8).map((t) => el(
        "li",
        { class: "list-item" },
        el("div", {}, el("strong", {}, t.kind), el("small", {}, `尝试 ${t.attempt.attempt_no} · ${t.attempt.state}`)),
        el("span", { class: "tag info" }, t.state)
      )) : [emptyLi(tasks2, "尚无任务", "任务由工作台高级区提交")]
    )
  );
  const layerPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, "设计层契约"),
    el(
      "ul",
      { class: "list" },
      valueRow("选定方向", chosen, false),
      // `active` always embeds a 32-hex direction_id, so it is a long value by
      // construction and must never go into the nowrap .tag pill (F-2).
      valueRow("活动绑定", active, true),
      valueRow("设计系统登记", String(layer.design_systems.length), false)
    )
  );
  const stageNav = buildStageNav();
  const inspector = buildInspectorPanel(id2, layer);
  target.replaceChildren(
    pageHead,
    destinationStatus,
    el(
      "details",
      { class: "creative-project-registry" },
      el("summary", {}, "查看项目编号与台账读回"),
      el("code", {}, id2),
      kpis
    ),
    stageNav,
    el(
      "div",
      { class: "project-detail-layout" },
      el(
        "div",
        { class: "project-detail-main" },
        el("div", { class: "two-col spaced-top" }, taskPanel, layerPanel),
        el(
          "div",
          { class: "spaced-top" },
          renderDeliveryPanel(id2, bundlesResp),
          renderVersionsPanel(bundlesResp)
        ),
        el("div", { class: "spaced-top" }, renderBriefEditor(id2, layer, target)),
        el("div", { class: "spaced-top" }, renderDirectionPanel(id2, layer, target)),
        el("div", { class: "spaced-top" }, renderDesignSystemPanel(id2, layer, systemsResp, target)),
        el("div", { class: "spaced-top" }, renderTokenDocumentPanel(id2, tokensResp, systemsResp, target)),
        el("div", { class: "spaced-top" }, renderReferencePanel(id2))
      ),
      inspector
    ),
    el("p", { class: "view-hint" }, "tasks 与 design-layer 台账为只读；简报区可真实创建与修订并读回，Token 区可真实提交 DTCG 文档并按版本追加读回；参考素材区读回资产清单并按需预览。提交任务 / 运行 / 取消 / 导出仍由工作台高级区执行。"),
    ...shapeNoticeRows(bundlesResp, layerResp, listing, systemsResp, tasks2, tokensResp)
  );
}
function renderUnknownRoute(target) {
  const heading = el("h2", { tabindex: "-1" }, "找不到此页");
  target.replaceChildren(el(
    "section",
    { class: "route-recovery panel", "aria-labelledby": "missing-route-title" },
    el("small", { class: "eyebrow" }, "AIWORK / 地址不可用"),
    heading,
    el("p", {}, "这个地址可能不完整，或入口已迁移。此页保留原地址，没有切换项目、任务或成果版本。"),
    el(
      "div",
      { class: "actions" },
      el("a", { class: "primary-btn", href: "#/dashboard" }, "返回工作台"),
      el("a", { class: "ghost-btn", href: "#/projects" }, "打开项目"),
      el("a", { class: "ghost-btn", href: "#/handoffs" }, "打开任务交接")
    )
  ));
  heading.id = "missing-route-title";
  return heading;
}
function resolveAppView(hash) {
  if (isProjectMaterialPath(hash)) return "project-material";
  if (projectDetailId(hash)) return "project-detail";
  if (capabilityDetailId(hash)) return "capability-detail";
  if (domainDetailId(hash)) return "domain-detail";
  const path = hashPath(hash);
  if (path === "#/compatibility") return "workbench";
  if (path === "#/result-canvas") return "result-canvas";
  return ROUTE_VIEWS.find((route2) => route2.hash === path)?.view ?? "unknown-route";
}
async function renderRoute(view, target) {
  cancelPendingReads();
  target.replaceChildren();
  switch (view) {
    case "unknown-route":
      renderUnknownRoute(target);
      return;
    case "result-canvas":
      await renderResultCanvas(target, window.location.hash);
      return;
    case "handoffs":
      await renderHandoffs(target);
      return;
    case "dashboard":
      await renderDashboard(target);
      return;
    case "current-work":
      await renderCurrentWork(target);
      return;
    case "executions":
      await renderExecutions(target);
      return;
    case "brand-systems":
      await renderBrandSystems(target);
      return;
    case "preflight-qa":
      await renderPreflight(target);
      return;
    case "research":
      await renderResearchView(target);
      return;
    case "settings":
      await renderSettings(target);
      return;
    // DL-KB-03/04: 知识与提示词库。搜索是主视觉，列表是检索的答案；详情、修订、导入都读回服务。
    case "knowledge":
      await renderKnowledgeLibrary(target);
      return;
    case "assistant":
      await renderDesignAssistant(target);
      return;
    case "projects":
      await renderProjects(target);
      return;
    case "creative-tools":
      await renderCreativeTools(target);
      return;
    case "deliverables":
      await renderDeliverables(target);
      return;
    case "evidence":
      await renderEvidence(target);
      return;
    case "design-domains":
      await renderDomains(target);
      return;
    // owner 2026-10-28: the automation surface reads GET /api/automation-connectors and offers
    // no action, so nothing on this screen can be mistaken for a host being connected.
    case "automation-connectors":
      await renderAutomationConnectors(target);
      return;
    // R2 §2: the same registry addressed at one pack. The list stays rendered so the
    // detail is read inside its context instead of replacing it.
    case "domain-detail":
      await renderDomains(
        target,
        { openId: domainDetailId(window.location.hash) }
      );
      return;
    // DL-UI-U02 首批页面。能力目录读的是**已有**路由 GET /api/capabilities
    // （renderCapabilityLibrary 早就存在，此前只嵌在仪表盘里没有自己的入口）；它自己
    // 带标题「能力目录」，所以这里不再叠一层 h2——2026-10-09 读渲染图时发现两块标题
    // 叠在一起。界面状态与组件规范是规格面，不发请求，所以也不可能编造记录。
    case "capabilities":
      await renderCapabilityLibrary(target);
      return;
    // R2 §5: the same catalog, addressed at one record. The list stays rendered so the
    // detail is read *inside* its context instead of replacing it.
    case "capability-detail":
      await renderCapabilityLibrary(
        target,
        { openId: capabilityDetailId(window.location.hash) }
      );
      return;
    case "intake":
      await renderIntake(target);
      return;
    case "analysis":
      await renderAnalysis(target);
      return;
    // 提示词工程读的是已有设计层投影，写的是本批新加的两条 POST 路由；模型选择是一个
    // 诚实占位面——它只读 GET /api/capabilities 与 /api/environment，没有 /api/models。
    case "prompt-intelligence":
      await renderPromptIntelligence(target);
      return;
    case "model-selection":
      await renderModelSelection(target);
      return;
    // DL-KB-10 屏幕三：目标组合选择面板。选目标与配助手模型是两屏，不共用一个菜单。
    case "target-profiles":
      await renderTargetProfiles(target);
      return;
    case "plan":
      await renderPlan(target);
      return;
    case "records":
      await renderRecords(target);
      return;
    case "ui-states":
      renderUiStates(target);
      return;
    case "ui-components":
      renderUiComponents(target);
      return;
    // B07 `/projects/:id`. The id comes from the hash (renderRoute receives only
    // the resolved view, matching the existing signature).
    case "project-material":
      await renderProjectMaterial(target, window.location.hash);
      return;
    case "project-detail": {
      const id2 = projectDetailId(window.location.hash);
      if (!id2) {
        await renderProjects(target);
        return;
      }
      await renderProjectDetail(id2, target);
      return;
    }
    default: {
      const notOpen = VIEW_NOT_OPEN[view];
      const slotFor = (v) => v === "collaboration" ? "collaboration" : null;
      const wanted = slotFor(view);
      const cards = el(
        "div",
        { class: "card-flow" },
        ...CAPABILITY_REGISTRY.filter((c) => c.capabilityId === wanted).map(capabilityCard)
      );
      const hasCards = CAPABILITY_REGISTRY.some((c) => c.capabilityId === wanted);
      target.replaceChildren(
        el("h2", {}, notOpen ? viewLabel(view) : "工作台"),
        el("p", { class: "view-unopened" }, notOpen ?? "默认工作台。"),
        ...hasCards ? [cards] : []
      );
      return;
    }
  }
}
function mountAppShell() {
  const login = byId("login");
  const workspace = byId("workspace");
  const nav = el(
    "nav",
    { class: "app-nav", "aria-label": "AIWORK 导航" },
    // The owner's mark rides next to the wordmark rather than replacing it: the text is the
    // accessible name, so the glyph stays aria-hidden. The old sidebar tile this copies from
    // (shell.ts's commented-out legacy markup) renders at zero size, which is why the nav header
    // had no logo at all until now.
    el(
      "span",
      { class: "app-nav-brand" },
      el("i", { class: "app-nav-mark", "aria-hidden": "true" }),
      "AIWORK"
    ),
    ...navGroupChunks(ROUTE_VIEWS, (route2) => el("button", {
      type: "button",
      class: "app-nav-item",
      dataset: { route: route2.view },
      onclick: () => {
        window.location.hash = route2.hash === "" ? "" : route2.hash;
      }
    }, route2.label)),
    el("span", { class: "app-nav-meta", id: "shell-connection" }, "未连接")
  );
  const navDaily = [...NAV_DAILY_VIEWS, "workbench"];
  const navMore = el("button", {
    type: "button",
    class: "app-nav-more",
    "aria-expanded": "false",
    onclick: () => foldNav(!nav.classList.contains("nav-open"))
  }, "全部功能");
  const navMeta = nav.querySelector(".app-nav-meta");
  if (navMeta) nav.insertBefore(navMore, navMeta);
  else nav.append(navMore);
  function foldNav(open) {
    const host = nav;
    host.classList.toggle("nav-open", open);
    navMore.setAttribute("aria-expanded", String(open));
    navMore.textContent = open ? "收起次要入口" : "全部功能";
    for (const item of Array.from(host.querySelectorAll(".app-nav-item"))) {
      item.classList.toggle("is-folded", !open && !navDaily.includes(item.dataset.route ?? ""));
    }
  }
  foldNav(false);
  const syncLegacyNavCue = () => {
    const mobile = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 760px)").matches;
    const hasMore = mobile && nav.scrollWidth > nav.clientWidth && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
    nav.classList.toggle("has-scroll-more", hasMore);
  };
  nav.addEventListener("scroll", syncLegacyNavCue, { passive: true });
  window.addEventListener("resize", syncLegacyNavCue);
  const routeView = el("div", { class: "route-view", id: "route-view", tabindex: "-1" });
  document.body.append(nav);
  document.body.classList.add("dl-shell");
  const b10 = mountB10Shell(routeView, syncLegacyNavCue);
  if (!b10) document.body.append(routeView);
  mountThemeControls();
  const active = (view) => {
    for (const item of Array.from(nav.querySelectorAll(".app-nav-item"))) {
      const selected = item.dataset.route === view;
      item.classList.toggle("active", selected);
      if (selected) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    }
  };
  const current = () => resolveAppView(window.location.hash);
  if (typeof document.querySelector === "function") {
    const skipLink = document.querySelector("a.skip-link");
    skipLink?.addEventListener("click", (event) => {
      event.preventDefault();
      const target = current() === "workbench" ? workspace.hidden ? login : workspace : document.getElementById("content") ?? routeView;
      target.focus();
    });
  }
  let routeGeneration = 0;
  const show = () => {
    const view = current();
    refreshThemeControls();
    const showWorkbench = view === "workbench";
    const generation = ++routeGeneration;
    const routeToken = token;
    b10?.sync(view);
    login.hidden = showWorkbench ? connected : true;
    if (showWorkbench) {
      workspace.hidden = !connected;
      active("workbench");
      if (routeView.firstChild) {
        cancelPendingReads();
        routeView.replaceChildren();
        routeView.removeAttribute("aria-busy");
      }
      resumeDeferredLegacyProject();
      return;
    }
    login.hidden = true;
    workspace.hidden = true;
    active(DETAIL_NAV_OWNER[view] ?? view);
    const target = byId("route-view");
    if (view === "unknown-route") {
      cancelPendingReads();
      const heading = renderUnknownRoute(target);
      target.removeAttribute("aria-busy");
      announceRoute(viewLabel(view));
      heading.focus();
      return;
    }
    if (!token && !devMode()) {
      target.replaceChildren(
        el("h2", {}, viewLabel(view)),
        el("p", { class: "view-unopened" }, "请先在工作台连接本机设计服务，再读回此视图。"),
        el("button", {
          type: "button",
          class: "primary-btn",
          onclick: () => {
            window.location.hash = "";
          }
        }, "前往工作台连接")
      );
      target.removeAttribute("aria-busy");
      return;
    }
    target.replaceChildren(el("p", { class: "view-loading" }, "正在读回当前视图…"));
    target.setAttribute("aria-busy", "true");
    const pendingView = document.createElement("div");
    void renderRoute(view, pendingView).then(() => {
      if (generation !== routeGeneration || current() !== view || token !== routeToken) return;
      target.replaceChildren(...Array.from(pendingView.childNodes));
      target.removeAttribute("aria-busy");
      announceRoute(viewLabel(view));
      const routeFocus = target.querySelector?.("[data-route-focus]");
      if (routeFocus) routeFocus.focus();
      else if (document.activeElement === document.body) {
        const readableHeading = Array.from(target.querySelectorAll('h1,h2,h3,[role="heading"]')).find((heading) => !heading.closest('[hidden],.sr-only,[aria-hidden="true"]') && heading.getClientRects().length > 0);
        if (readableHeading) {
          if (!readableHeading.hasAttribute("tabindex")) readableHeading.tabIndex = -1;
          readableHeading.setAttribute("data-route-title-focus", "");
          readableHeading.focus({ preventScroll: true });
        } else target.focus({ preventScroll: true });
      }
    }).catch((error) => {
      if (generation !== routeGeneration || current() !== view || token !== routeToken) return;
      target.replaceChildren(el("p", { class: "error" }, `视图读回失败：${errMsg(error)}`));
      target.removeAttribute("aria-busy");
      announceRoute(`${viewLabel(view)} 读回失败`);
      if (document.activeElement === document.body) target.focus({ preventScroll: true });
    });
  };
  const routeAnnouncer = el("p", { class: "sr-status", role: "status" });
  document.body.append(routeAnnouncer);
  const announceRoute = (label2) => {
    routeAnnouncer.textContent = `${label2} 已载入`;
  };
  const connection = byId("connection");
  const syncMeta = () => {
    byId("shell-connection").textContent = connection.textContent || "未连接";
  };
  if (typeof MutationObserver !== "undefined")
    new MutationObserver(syncMeta).observe(connection, { childList: true, characterData: true });
  mountB10Overlays();
  window.addEventListener("hashchange", show);
  show();
}
function mountB10Shell(routeView, syncLegacyNavCue) {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") return null;
  const B10_NAV = ROUTE_VIEWS.filter((route2) => route2.view !== "workbench").map((route2) => ({
    route: route2.view,
    label: route2.label,
    hash: route2.hash,
    entry: route2.entry
  }));
  const navList = el(
    "nav",
    { class: "nav", "aria-label": "AIWORKLAB 导航" },
    ...B10_NAV.filter((n) => n.route === "knowledge").map((n) => el("button", {
      type: "button",
      dataset: { route: n.route, entry: n.entry },
      "data-hash": n.hash,
      onclick: () => {
        window.location.hash = PROMPT_LIBRARY_HASH;
      }
    }, el("span", { class: "nav-dot", "aria-hidden": "true" }), el("span", {}, "提示词库"))),
    ...navGroupChunks(
      B10_NAV.filter((n) => n.route !== "knowledge"),
      (n) => el(
        "button",
        {
          type: "button",
          dataset: { route: n.route, entry: n.entry },
          "data-hash": n.hash,
          onclick: () => {
            window.location.hash = n.hash;
          }
        },
        el("span", { class: "nav-dot" }),
        el("span", {}, n.label)
      ),
      // 组标题的 make：navGroupChunks 只在 entry 变化时调它一次，所以它就是该组的开关。
      (entry) => el(
        "button",
        {
          type: "button",
          class: "nav-group",
          dataset: { group: entry },
          "aria-expanded": "false",
          onclick: () => {
            toggleNavGroup(entry);
          }
        },
        el("span", { class: "nav-group-label" }, entry),
        el("span", { class: "nav-chevron", "aria-hidden": "true" }, "▸")
      )
    )
  );
  const openGroups = /* @__PURE__ */ new Set();
  let currentGroup = null;
  function applyGroupFold() {
    for (const head of Array.from(navList.querySelectorAll("button.nav-group"))) {
      const entry = head.dataset.group ?? "";
      const open = openGroups.has(entry);
      head.setAttribute("aria-expanded", String(open));
      head.classList.toggle("is-open", open);
    }
    for (const item of Array.from(navList.querySelectorAll("button[data-route]"))) {
      const entry = item.dataset.entry ?? "";
      item.classList.toggle("is-folded", item.dataset.route !== "knowledge" && !openGroups.has(entry));
    }
  }
  function toggleNavGroup(entry) {
    if (openGroups.has(entry)) openGroups.delete(entry);
    else openGroups.add(entry);
    applyGroupFold();
    syncNavCue();
  }
  applyGroupFold();
  const sidebar = el(
    "aside",
    { class: "sidebar", id: "app-sidebar" },
    el(
      "div",
      { class: "brand" },
      el("div", { class: "brand-mark fusion-mark", "aria-hidden": "true" }, "AW"),
      el(
        "div",
        {},
        el("h1", {}, el("span", { class: "legacy-brand-title" }, "AIWORKLAB"), el("span", { class: "v3-index-brand-title" }, "AIWORK")),
        el("small", {}, "个人工作台")
      )
    ),
    navList,
    // No identity route exists (/api/health returns status/version/scope only),
    // so the footer cannot name a logged-in workspace owner. 'Alex / Personal
    // Workspace' was leftover B10 mock-up content presented as fact.
    el(
      "div",
      { class: "sidebar-footer" },
      el("div", { class: "avatar", "aria-hidden": "true" }, "AW"),
      el(
        "div",
        {},
        el("strong", {}, "本地单用户"),
        el("small", { id: "personal-connection" }, "本机服务未连接")
      )
    )
  );
  const modKey = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent) ? "⌘" : "Ctrl";
  const navToggle = el("button", {
    type: "button",
    class: "nav-toggle ghost-btn",
    id: "navToggle",
    "aria-expanded": "false",
    "aria-controls": "app-sidebar"
  }, "导航");
  const setNavOpen = (open) => {
    sidebar.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    const mobile = window.matchMedia("(max-width: 840px)").matches;
    sidebar.toggleAttribute("inert", mobile && !open);
    if (open) sidebar.querySelector(".nav button")?.focus();
    else if (mobile && sidebar.contains(document.activeElement)) navToggle.focus();
  };
  navToggle.onclick = () => setNavOpen(!sidebar.classList.contains("open"));
  sidebar.addEventListener("click", (event) => {
    if (event.target.closest("button")) setNavOpen(false);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.classList.contains("open")) setNavOpen(false);
  });
  const v3Area = (view) => ["current-work", "executions", "automation-connectors", "evidence", "collaboration"].includes(view) ? "governance" : [
    "knowledge",
    "prompt-intelligence",
    "research",
    "brand-systems",
    "capabilities",
    "capability-detail",
    "creative-tools",
    "design-domains",
    "domain-detail",
    "model-selection",
    "target-profiles",
    "settings",
    "ui-states",
    "ui-components"
  ].includes(view) ? "resources" : "creative";
  const v3Tabs = [
    { id: "creative", label: "创意制作", href: "#/dashboard" },
    { id: "governance", label: "Agent 治理", href: "#/current-work" },
    { id: "resources", label: "资源库", href: "#/knowledge" }
  ].map(({ id: id2, label: label2, href }) => el("a", { href, dataset: { v3Area: id2 } }, label2));
  const v3RailLinks = {
    creative: [
      ["dashboard", "▦", "概览", "#/dashboard"],
      ["projects", "▤", "项目", "#/projects"],
      ["intake", "◇", "灵感", "#/intake"],
      ["handoffs", "↗", "交接", "#/handoffs"],
      ["result-canvas", "▣", "成果", "#/result-canvas"],
      ["records", "≡", "历史", "#/records"]
    ],
    governance: [
      ["current-work", "▦", "队列", "#/current-work"],
      ["executions", "≡", "执行", "#/executions"],
      ["evidence", "▤", "证据", "#/evidence"],
      ["automation-connectors", "◇", "连接", "#/automation"]
    ],
    resources: [
      ["knowledge", "▤", "知识", "#/knowledge"],
      ["prompt-intelligence", "◇", "提示词", "#/prompts"],
      ["brand-systems", "▣", "品牌", "#/brand-systems"],
      ["creative-tools", "⌘", "工具", "#/tools"],
      ["capabilities", "▦", "能力", "#/capabilities"]
    ],
    common: [["settings", "⚙", "设置", "#/settings"]]
  };
  const v3Rail = Object.entries(v3RailLinks).flatMap(([area, links]) => links.map(([view, icon, label2, href]) => el(
    "a",
    { href, dataset: { v3Route: view, v3RailArea: area } },
    el("span", { "aria-hidden": "true" }, icon),
    el("strong", {}, label2)
  )));
  const v3Menu = el(
    "button",
    {
      type: "button",
      class: "v3-index-trigger",
      "aria-expanded": "false",
      "aria-controls": "app-sidebar"
    },
    el("span", { "aria-hidden": "true" }, "☰"),
    el("strong", {}, "全功能")
  );
  function closeV3Index(restoreFocus = false) {
    sidebar.classList.remove("v3-index-open");
    v3Menu.setAttribute("aria-expanded", "false");
    if (restoreFocus) v3Menu.focus();
  }
  v3Menu.onclick = () => {
    if (sidebar.classList.contains("v3-index-open")) {
      closeV3Index();
      return;
    }
    sidebar.classList.add("v3-index-open");
    v3Menu.setAttribute("aria-expanded", "true");
    sidebar.querySelector(".nav button:not(.is-folded)")?.focus();
  };
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.classList.contains("v3-index-open")) closeV3Index(true);
  });
  sidebar.addEventListener("click", (event) => {
    if (sidebar.classList.contains("v3-index-open") && event.target.closest("button[data-route]")) closeV3Index(true);
  });
  const v3Toolbar = el(
    "div",
    { class: "v3-toolbar" },
    el(
      "a",
      { class: "v3-brand", href: "#/dashboard", "aria-label": "AIWORK 工作台" },
      el("span", { "aria-hidden": "true" }, "///"),
      "AIWORK"
    ),
    el("a", { class: "v3-project", href: "#/projects" }, "项目"),
    el("nav", { class: "v3-primary-nav", "aria-label": "工作区一级导航" }, ...v3Tabs)
  );
  const topbar = el(
    "header",
    { class: "topbar" },
    navToggle,
    v3Toolbar,
    el(
      "div",
      {
        class: "search",
        id: "openPalette",
        role: "button",
        tabindex: "0",
        "aria-label": `${modKey} K　搜索页面 / 命令 / 资源`
      },
      el("span", { class: "v3-search-copy", "aria-hidden": "true" }, `搜索页面 / 命令 / 资源`),
      el("kbd", { class: "v3-search-key", "aria-hidden": "true" }, modKey + " K")
    ),
    // DL-KB-06：右上角的设置入口。它是普通 .ghost-btn，不是 .app-nav-item —— 后者必须与
    // ROUTE_VIEWS 逐条相等（browser_design_layer_e2e.mjs），多一个按钮就多一条假路由。
    el(
      "div",
      { class: "top-actions" },
      el("button", {
        type: "button",
        class: "ghost-btn",
        id: "openSettings",
        "aria-label": "打开系统设置",
        onclick: () => {
          window.location.hash = "#/settings";
        }
      }, "设置"),
      el("button", { type: "button", class: "ghost-btn", id: "openDrawer" }, "工作区")
    )
  );
  const offlineNotice = el(
    "p",
    { class: "muted", id: "b10-offline" },
    "未连接本机服务，当前显示的是空占位，不是真实数据。"
  );
  const v3Breadcrumb = el("nav", { class: "v3-route-context", "aria-label": "当前功能位置" });
  v3Breadcrumb.hidden = true;
  const app = el(
    "div",
    { class: "app", id: "b10-app" },
    el("div", { class: "ambient" }),
    el("div", { class: "grid-bg" }),
    el("nav", { class: "v3-rail", "aria-label": "工作区快捷入口" }, ...v3Rail, v3Menu),
    sidebar,
    el(
      "main",
      { class: "main" },
      topbar,
      el("section", { class: "content", id: "content", tabindex: "-1" }, offlineNotice, v3Breadcrumb, routeView)
    )
  );
  document.body.append(app);
  function syncNavCue() {
    const more = navList.scrollHeight > navList.clientHeight + 1 && navList.scrollTop + navList.clientHeight < navList.scrollHeight - 1;
    navList.classList.toggle("has-scroll-more", more);
  }
  navList.addEventListener("scroll", syncNavCue, { passive: true });
  window.addEventListener("resize", syncNavCue);
  syncNavCue();
  const legacyNav = document.querySelector(".app-nav");
  const legacyChrome = Array.from(document.querySelectorAll("body > header, body > main, body > footer"));
  const sync = (view) => {
    const routed = view !== "workbench";
    app.hidden = !routed;
    app.dataset.v3View = view;
    const selectedArea = v3Area(view);
    app.dataset.v3Area = selectedArea;
    for (const tab of v3Tabs) {
      if (tab.getAttribute("data-v3-area") === selectedArea) tab.setAttribute("aria-current", "location");
      else tab.removeAttribute("aria-current");
    }
    syncV3RouteLocation(view, selectedArea, v3Rail, v3Breadcrumb);
    offlineNotice.hidden = Boolean(token) || !devMode();
    if (legacyNav) legacyNav.toggleAttribute("hidden", routed);
    for (const node of legacyChrome) node.toggleAttribute("hidden", routed);
    if (!routed) syncLegacyNavCue();
    byId("personal-connection").textContent = connected ? "本机服务已连接" : "本机服务未连接";
    for (const item of Array.from(sidebar.querySelectorAll(".nav button"))) {
      const highlight = DETAIL_NAV_OWNER[view] ?? view;
      const selected = item.dataset.route === highlight;
      item.classList.toggle("active", selected);
      if (selected) {
        item.setAttribute("aria-current", "page");
        const entry = item.dataset.entry ?? "";
        if (entry && entry !== currentGroup) {
          currentGroup = entry;
          openGroups.add(entry);
          applyGroupFold();
          syncNavCue();
        }
        const navBox = navList.getBoundingClientRect();
        const itemBox = item.getBoundingClientRect();
        const cueHeight = 26;
        const visibleTop = navBox.top;
        const visibleBottom = navBox.bottom - cueHeight;
        if (itemBox.top < visibleTop || itemBox.bottom > visibleBottom) {
          const offset = itemBox.top - navBox.top;
          navList.scrollTop += offset - Math.max(0, (visibleBottom - visibleTop) / 2 - itemBox.height / 2);
        }
      } else {
        item.removeAttribute("aria-current");
      }
    }
  };
  return { app, sync };
}
function mountB10Overlays() {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
  const toast = el("div", { class: "toast", role: "status", id: "toast" }, "Ready");
  document.body.append(toast);
  const toastTimer = { t: 0 };
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer.t);
    toastTimer.t = window.setTimeout(() => toast.classList.remove("show"), 1900);
  };
  window.__dlToast = showToast;
  const overlay = el("div", { class: "overlay", id: "modal" });
  const modalBox = el(
    "div",
    { class: "modal" },
    el("h3", { id: "modalTitle" }, "确认操作"),
    el("div", { class: "body", id: "modalBody" }, "该操作将写入本地状态。"),
    el(
      "div",
      { class: "actions" },
      el("button", { class: "ghost-btn", type: "button", "data-close-modal": "" }, "取消"),
      el("button", { class: "primary-btn", type: "button", id: "modalConfirm" }, "确认")
    )
  );
  overlay.append(modalBox);
  document.body.append(overlay);
  const cancelBtn = modalBox.querySelector(".actions .ghost-btn");
  const closeModal = () => {
    overlay.classList.remove("open");
  };
  cancelBtn.onclick = closeModal;
  const drawer = el(
    "aside",
    { class: "drawer", id: "drawer", "aria-label": "工作区详情" },
    el("h3", { style: "margin:0 0 8px" }, "工作区 / 前端说明"),
    el(
      "p",
      { class: "muted", style: "margin-top:0" },
      "Command Palette（Ctrl/Cmd + K）、Toast、Modal 与 Drawer 由本页真实驱动；台账视图内容来自服务读回，未连接时显示未读回而不是数据。"
    ),
    el(
      "div",
      { class: "status-stack", style: "margin:14px 0 20px" },
      el("span", { class: "tag info" }, "前端浮层"),
      el("span", { class: "tag info" }, "本机界面偏好"),
      el("span", { class: "tag warn" }, "只读不回写")
    ),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "前端能力（不代表数据读回）"),
      el(
        "ul",
        { class: "list" },
        el("li", { class: "list-item" }, el("span", {}, "本页浮层"), el("span", { class: "tag info" }, "已渲染")),
        el("li", { class: "list-item" }, el("span", {}, "动效"), el("span", { class: "tag info" }, "跟随系统偏好")),
        el("li", { class: "list-item" }, el("span", {}, "命令面板"), el("span", { class: "tag info" }, "Ctrl/Cmd + K"))
      )
    ),
    el("button", { class: "primary-btn", type: "button", id: "closeDrawer", style: "margin-top:18px;width:100%" }, "关闭")
  );
  document.body.append(drawer);
  const openDrawer = () => {
    drawer.classList.add("open");
  };
  const closeDrawer = () => {
    drawer.classList.remove("open");
  };
  drawer.querySelector("#closeDrawer").onclick = closeDrawer;
  const palette = el(
    "div",
    { class: "palette", id: "palette", role: "dialog", "aria-label": "命令面板" },
    el("input", { id: "paletteInput", placeholder: "搜索页面名称…", "aria-label": "搜索页面" })
  );
  const itemsBox = el("div", { id: "paletteItems" });
  palette.append(itemsBox);
  document.body.append(palette);
  const paletteInput = palette.querySelector("input");
  const OBJECT_GROUPS = [
    {
      label: "能力资产",
      path: "/capabilities",
      limit: 8,
      rows: (d) => searchGroupRows("/capabilities", d)
    },
    {
      label: "项目",
      path: "/projects",
      limit: 8,
      rows: (d) => searchGroupRows("/projects", d)
    },
    {
      label: "设计领域",
      path: "/domains",
      limit: 8,
      rows: (d) => searchGroupRows("/domains", d)
    },
    // See `searchGroupRows`: the projection lives outside this scope precisely so a test can
    // reach it. The route answers `{design_systems: …}` (DesignSystemListResponse) and this
    // group used to read `{systems: …}` -- a key no response carries.
    {
      label: "设计系统",
      path: "/design-systems",
      limit: 8,
      rows: (d) => searchGroupRows("/design-systems", d)
    }
  ];
  const searchCache = /* @__PURE__ */ new Map();
  const unreadNote = (path) => el(
    "p",
    { class: "error" },
    `未读回：GET /api${path} 没有给回对象集合，因此这一组既不显示条数，也不说"没有"。`
  );
  const buildGroup = (group) => {
    const body = el("div", { class: "palette-group-body" });
    const box = el(
      "div",
      { class: "palette-group", "data-group": group.label },
      el("p", { class: "palette-group-title" }, group.label),
      body
    );
    const cached = searchCache.get(group.path);
    if (cached === void 0) {
      body.replaceChildren(el("p", { class: "view-hint" }, `尚未读取：打开面板后才向 GET /api${group.path} 取这一组的对象。`));
    } else if (cached === "unread") {
      body.replaceChildren(unreadNote(group.path));
    } else {
      renderGroupRows(body, cached, group.limit);
    }
    return box;
  };
  const renderGroupRows = (body, rows, limit, needle = "") => {
    if (!rows.length) {
      body.replaceChildren(el("p", { class: "view-hint" }, needle ? `这一组没有符合“${needle}”的对象：过滤在整组读回上做，不是只查已画出的前几条。` : "这一组当前读回 0 个对象。"));
      return;
    }
    const shown = rows.slice(0, limit);
    body.replaceChildren(
      ...shown.map((r) => el("button", {
        type: "button",
        class: "item",
        dataset: { go: r.go },
        onclick: () => {
          window.location.hash = r.go;
          closePalette();
        }
      }, el("span", {}, r.name), el("small", {}, `${r.kind}`))),
      rows.length > shown.length ? el(
        "p",
        { class: "palette-more" },
        `还有 ${rows.length - shown.length} 个对象未列出：面板只画前 ${shown.length} 个，输入更具体的关键词可缩小范围。`
      ) : ""
    );
  };
  const objectsBox = el(
    "div",
    { id: "paletteObjects" },
    el(
      "p",
      { class: "palette-note" },
      '下面按对象类型分组列出可去到的真实对象。范围只限当前令牌已能读到的路由：本服务没有对象级读权限模型，所以这里不说"已按权限过滤"。'
    ),
    ...OBJECT_GROUPS.map((group) => buildGroup(group))
  );
  itemsBox.append(objectsBox);
  const readFailedNote = (path, err) => {
    const why = err instanceof Error ? err.message : String(err);
    return el(
      "p",
      { class: "error" },
      `读取失败：GET /api${path} 本次没有读回（${why}）。这一组既不显示条数，也不说"没有"——失败与空集合是两件事。`,
      el("button", {
        type: "button",
        class: "secondary",
        onclick: () => {
          void loadSearchObjects();
        }
      }, "重试这一组")
    );
  };
  let objectsLoad = "idle";
  const loadSearchObjects = async () => {
    if (objectsLoad !== "idle") return;
    objectsLoad = "loading";
    let failed = 0;
    for (const group of OBJECT_GROUPS) {
      if (searchCache.has(group.path)) continue;
      const holder = itemsBox.querySelector(`[data-group="${group.label}"]`);
      const body = holder?.querySelector(".palette-group-body") ?? null;
      try {
        const data = await apiOrEmpty(group.path, {});
        const unread = shapeNotice(data) || disconnectedNotice(data);
        const rows = unread ? "unread" : group.rows(data);
        searchCache.set(group.path, rows);
        if (!body) continue;
        if (rows === "unread") {
          body.replaceChildren(unreadNote(group.path));
        } else {
          renderGroupRows(body, rows, group.limit);
        }
      } catch (err) {
        failed += 1;
        if (body) body.replaceChildren(readFailedNote(group.path, err));
      }
    }
    objectsLoad = failed ? "idle" : "done";
  };
  const cmds = ROUTE_VIEWS.filter((r) => r.hash !== "").map((r) => ({ go: r.hash, label: r.label }));
  const routeGroup = el("div", { class: "palette-group-body" });
  itemsBox.append(el(
    "div",
    { class: "palette-group", "data-group": "页面" },
    el("p", { class: "palette-group-title" }, "页面"),
    routeGroup
  ));
  for (const c2 of cmds) {
    routeGroup.append(el("button", {
      type: "button",
      class: "item",
      dataset: { go: c2.go },
      onclick: () => {
        window.location.hash = c2.go;
        closePalette();
      }
    }, el("span", {}, c2.label), el("small", {}, "打开")));
  }
  let paletteInvoker = null;
  const openPalette = () => {
    paletteInvoker = document.activeElement;
    palette.classList.add("open");
    paletteInput.focus();
    paletteInput.select();
    applyPaletteFilter(paletteInput.value.trim().toLowerCase());
    void loadSearchObjects();
  };
  const closePalette = () => {
    if (!palette.classList.contains("open")) return;
    const restoreFocus = palette.contains(document.activeElement);
    palette.classList.remove("open");
    paletteInput.value = "";
    itemsBox.querySelectorAll(".item").forEach((i) => {
      i.style.display = "";
    });
    itemsBox.querySelectorAll(".palette-group").forEach((g) => {
      g.hidden = false;
    });
    if (restoreFocus && paletteInvoker instanceof HTMLElement && paletteInvoker.isConnected) {
      paletteInvoker.focus({ preventScroll: true });
    }
    paletteInvoker = null;
  };
  const applyPaletteFilter = (q) => {
    for (const group of OBJECT_GROUPS) {
      const holder = itemsBox.querySelector(`[data-group="${group.label}"]`);
      const body = holder?.querySelector(".palette-group-body") ?? null;
      if (!holder || !body) continue;
      const cached = searchCache.get(group.path);
      if (cached === void 0 || cached === "unread") continue;
      const hits2 = q ? cached.filter((r) => `${r.name} ${r.kind}`.toLowerCase().includes(q)) : cached;
      holder.hidden = hits2.length === 0;
      renderGroupRows(body, hits2, group.limit, q);
    }
    const routeGroup2 = itemsBox.querySelector('[data-group="页面"]');
    if (!routeGroup2) return;
    let hits = 0;
    for (const item of Array.from(routeGroup2.querySelectorAll(".item"))) {
      const match = !q || (item.textContent || "").toLowerCase().includes(q);
      item.style.display = match ? "flex" : "none";
      if (match) hits += 1;
    }
    routeGroup2.hidden = hits === 0;
  };
  paletteInput.addEventListener("input", () => {
    applyPaletteFilter(paletteInput.value.trim().toLowerCase());
  });
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette.classList.contains("open")) closePalette();
      else openPalette();
    }
    if (e.key === "Escape") {
      closePalette();
      closeDrawer();
      closeModal();
    }
  });
  wireB10Topbar(openPalette, openDrawer);
}
function wireB10Topbar(openPalette, openDrawer) {
  const search = document.getElementById("openPalette");
  if (search) {
    search.onclick = openPalette;
    search.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPalette();
      }
    };
  }
  const drawerBtn = document.getElementById("openDrawer");
  if (drawerBtn) drawerBtn.onclick = () => {
    openDrawer();
  };
}
const PALETTES = [
  { id: "ui2026", label: "UI-20261009 基线", schemes: ["dark", "light"], missingScheme: "" },
  {
    id: "design-lab",
    label: "DESIGN-LAB 色板",
    schemes: ["dark"],
    missingScheme: "这套色板没有声明过浅色值，不自造一套。"
  },
  // 20261023 包的 STITCH 提示词逐字给了六个值（强调 #356B92、正文 #17212B、次级 #566472、
  // 背景 #F4F6F8、内容 #FFFFFF、边界 #D8DFE5）。它只声明了珍珠白这一侧，
  // 所以这套色板只有一档：暗色值不在包里，不自造一套冒充"一比一"。
  {
    id: "stitch",
    label: "STITCH 珍珠白（20261023 包）",
    schemes: ["light"],
    missingScheme: "这份基线只声明了浅色一侧的值，暗色不自造。"
  },
  {
    id: "aiwork-v2",
    label: "AIWORK V2",
    schemes: ["light"],
    missingScheme: "V2 使用深色侧栏与浅色工作区；旧黑白主题仍保留。"
  },
  {
    id: "aiwork-v3",
    label: "AIWORK V3",
    schemes: ["dark"],
    missingScheme: "V3 使用当前外观预设（默认珍珠白与橙色），可在系统设置中调整。"
  }
];
function paletteSpec(id2) {
  return PALETTES.find((p) => p.id === id2) ?? PALETTES[0];
}
function urlParam(name) {
  try {
    const search = window.location.search;
    if (typeof search !== "string" || search.length === 0) return null;
    for (const pair of search.replace(/^\?/, "").split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      if (pair.slice(0, eq) === name) return decodeURIComponent(pair.slice(eq + 1));
    }
  } catch {
  }
  return null;
}
function readThemeChoice() {
  const applied = typeof document !== "undefined" && document.documentElement && typeof document.documentElement.getAttribute === "function" ? {
    palette: document.documentElement.getAttribute("data-palette"),
    scheme: document.documentElement.getAttribute("data-scheme")
  } : { palette: null, scheme: null };
  const knownPalette = (value) => PALETTES.some((entry) => entry.id === value) ? value : null;
  const fallback = typeof document !== "undefined" && document.body?.dataset?.localSession === "auto" ? "aiwork-v3" : PALETTES[0].id;
  const palette = knownPalette(applied.palette) ?? knownPalette(urlParam("palette")) ?? fallback;
  const spec = paletteSpec(palette);
  const fromUrlScheme = urlParam("scheme");
  const wanted = spec.schemes.includes(applied.scheme) ? applied.scheme : spec.schemes.includes(fromUrlScheme) ? fromUrlScheme : spec.schemes[0];
  return { palette, scheme: wanted };
}
function writeUrlParam(name, value) {
  const href = window.location.href;
  if (typeof href !== "string") return;
  let target;
  try {
    const url = new URL(href);
    url.searchParams.set(name, value);
    target = url.toString();
  } catch {
    return;
  }
  const history = window.history;
  if (history && typeof history.replaceState === "function") {
    history.replaceState(history.state ?? null, "", target);
    return;
  }
  window.location.href = target;
}
function applyTheme(choice2 = readThemeChoice()) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!root || typeof root.setAttribute !== "function") return;
  root.setAttribute("data-palette", choice2.palette);
  if (choice2.scheme === "dark") root.removeAttribute("data-scheme");
  else root.setAttribute("data-scheme", choice2.scheme);
}
function cyclePalette(current) {
  const index = PALETTES.findIndex((p) => p.id === current);
  return PALETTES[(index + 1) % PALETTES.length].id;
}
function themeControlNodes() {
  const choice2 = readThemeChoice();
  const spec = paletteSpec(choice2.palette);
  const nodes = [
    el("button", {
      type: "button",
      class: "theme-toggle",
      dataset: { themeAction: "palette" },
      "aria-label": "配色主题",
      onclick: () => {
        const now = readThemeChoice();
        const palette = cyclePalette(now.palette);
        const spec2 = paletteSpec(palette);
        const scheme = spec2.schemes.includes(now.scheme) ? now.scheme : spec2.schemes[0];
        const next = { palette, scheme };
        applyTheme(next);
        writeUrlParam("palette", next.palette);
        writeUrlParam("scheme", next.scheme);
        refreshThemeControls();
      }
    }, spec.label)
  ];
  if (spec.schemes.length > 1) {
    nodes.push(el("button", {
      type: "button",
      class: "theme-toggle",
      dataset: { themeAction: "scheme" },
      "aria-label": "明暗",
      onclick: () => {
        const now = readThemeChoice();
        const next = {
          ...now,
          scheme: now.scheme === "dark" ? "light" : "dark"
        };
        applyTheme(next);
        writeUrlParam("scheme", next.scheme);
        refreshThemeControls();
      }
    }, choice2.scheme === "light" ? "浅色" : "深色"));
  }
  nodes.push(el(
    "span",
    { class: "theme-toggle-note" },
    spec.schemes.length > 1 ? "" : spec.missingScheme
  ));
  return nodes;
}
function buildThemeControls() {
  return el("div", { class: "theme-toggle-group uif-row" }, ...themeControlNodes());
}
function refreshThemeControls() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
  for (const group of Array.from(document.querySelectorAll(".theme-toggle-group"))) {
    group.replaceChildren(...themeControlNodes());
  }
}
const STATE_SPECS = [
  {
    kind: "loading",
    title: "正在读回",
    weight: "neutral",
    producer: "renderRoute 进入视图时先写 .view-loading，读回没有到达前界面不留白。",
    next: "等本次读回；长时间不动就刷新重新发起，而不是复用上一屏的数据。"
  },
  {
    kind: "empty",
    title: "尚无记录",
    weight: "neutral",
    producer: 'emptyWording() 只在服务真的答了"这里没有"时给的说法。',
    next: "按页面提示创建第一条记录；空集合不等于失败，也不等于功能不可用。"
  },
  {
    kind: "unread",
    title: "未读回",
    weight: "neutral",
    producer: "shapeNotice() / disconnectedNotice()：服务答了但缺字段，或压根没连接。",
    next: '连接本机设计服务，或检查响应缺了哪个字段；缺字段不会被渲染成"尚无"。'
  },
  {
    kind: "unknown",
    title: "未判定",
    weight: "neutral",
    producer: "资格轴的 null 值。capabilityCard 用 .tag.neutral 显示，不借用判定的重量。",
    next: "补齐资格证据后才可能变成合格或不合格；null 既不是通过也不是失败。"
  },
  {
    kind: "offline",
    title: "未连接",
    weight: "neutral",
    producer: "dev/offline seam：apiOrEmpty() 在没有令牌时给出诚实空载荷，并打标记。",
    next: "用官方入口启动本机服务，或在高级连接里粘贴临时令牌。"
  },
  {
    kind: "forbidden",
    title: "无权进行",
    weight: "bad",
    producer: "服务端拒绝（权利门 / Human Gate 未过）时返回的结论，界面不自行降级。",
    next: "查看权利与人工门的说明；需要真人结论的动作不能由 Agent 代签。"
  },
  {
    kind: "error",
    title: "读取失败",
    weight: "bad",
    producer: "视图级 catch 会把这一面的读回失败与原因留在屏上，不吞成空白。",
    next: "刷新重读；持续失败时按给出的原因排查服务，而不是反复点击。"
  },
  {
    kind: "timeout",
    title: "本次请求超时",
    weight: "bad",
    producer: "宿主/任务读回路径：超时不等于失败，也不等于成功，先对账。",
    next: "先核对已经发生了什么再决定是否重发，避免对同一文档重复写入。"
  },
  {
    kind: "conflict",
    title: "版本冲突",
    weight: "bad",
    producer: "修订已取代的版本时服务端返回 STALE_REVISION，旧版本字节不被改写。",
    next: "在最新版本上重做这次修改；旧版本保留为历史。"
  },
  {
    kind: "cancelled",
    title: "取消已请求",
    weight: "neutral",
    producer: "原生取消没有 ack 事件：requested 与 acknowledged 分开，界面只说请求过。",
    next: '读回任务状态确认是否真的停下；"请求取消"不等于"已取消"。'
  },
  {
    kind: "queued",
    title: "已排队",
    weight: "neutral",
    producer: "计划提交后只排队不启动，启动是显式动作。",
    next: "在任务行上显式启动；提交本身不会碰宿主。"
  }
];
function stateBlock(spec) {
  return el(
    "article",
    { class: "uif-state", dataset: { stateKind: spec.kind } },
    el(
      "div",
      { class: "uif-state-head" },
      el("span", { class: "tag " + spec.weight }, spec.title)
    ),
    el("p", { class: "uif-state-reason" }, spec.producer),
    el("p", { class: "uif-state-next" }, el("strong", {}, "下一步 "), spec.next)
  );
}
function renderUiStates(target) {
  const filter = el("input", {
    class: "input",
    type: "search",
    id: "uif-state-filter",
    placeholder: "按状态名 / 来源 / 下一步过滤",
    "aria-label": "状态过滤"
  });
  const shown = el("span", { class: "muted" }, "");
  const grid = el("div", { class: "uif-states" });
  const render = () => {
    const needle = (filter.value || "").trim().toLowerCase();
    const keep = needle ? STATE_SPECS.filter((s) => `${s.title} ${s.kind} ${s.producer} ${s.next}`.toLowerCase().includes(needle)) : Array.from(STATE_SPECS);
    grid.replaceChildren(...keep.map((s) => stateBlock(s)));
    shown.textContent = keep.length === STATE_SPECS.length ? `共 ${STATE_SPECS.length} 个状态` : `${keep.length} / ${STATE_SPECS.length} 个状态，其余被过滤`;
  };
  filter.oninput = render;
  render();
  target.replaceChildren(
    el("h2", {}, viewLabel("ui-states")),
    el(
      "p",
      { class: "muted" },
      "这是产品自己的状态面：每一块写的都是这个状态由哪段代码产生、界面上必须给什么下一步，不是演示记录。没有读回过的集合一律说未读回，不说尚无。"
    ),
    el("div", { class: "uif-row" }, filter, shown),
    grid
  );
}
function tokenSwatch(name) {
  return el(
    "div",
    { class: "uif-swatch" },
    el("i", { style: `background:var(${name});` }),
    el("span", { class: "mono" }, name)
  );
}
function sampleInput() {
  return el("input", {
    class: "input",
    type: "search",
    placeholder: "例如：秋季品牌视觉",
    "aria-label": "组件样张输入框"
  });
}
function renderUiComponents(target) {
  const list = el(
    "ul",
    { class: "list" },
    el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "列表成员"),
        el("small", {}, "ul.list + li.list-item 是仓库既有约定，新页面直接用它；行卡片走 .row-card，两种语义不混。")
      )
    ),
    el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "空态有两种说法"),
        el("small", {}, 'emptyLi() 在服务真答"没有"时说尚无，在未连接或缺字段时说未读回。')
      )
    )
  );
  const table = el(
    "div",
    { class: "table-wrap" },
    el(
      "table",
      { class: "table" },
      el("thead", {}, el(
        "tr",
        {},
        el("th", {}, "规则"),
        el("th", {}, "为什么这样定")
      )),
      el(
        "tbody",
        {},
        el(
          "tr",
          {},
          el("td", {}, "状态权重"),
          el("td", {}, "非判定（未判定 / 未读回 / 计划中）用 .tag.neutral，不借用判定的饱和重量。")
        ),
        el(
          "tr",
          {},
          el("td", {}, "英文状态词"),
          el(
            "td",
            {},
            el("span", {}, "服务自己的词汇标记为 "),
            en("READY"),
            el("span", {}, "，不翻译成中文，避免产生第二套词汇。")
          )
        ),
        el(
          "tr",
          {},
          el("td", {}, "长中文文案"),
          el("td", {}, "控件与卡片 overflow-wrap:anywhere，窄窗口靠重排而不是裁切。")
        )
      )
    )
  );
  const echo = el(
    "p",
    { class: "uif-spec-note", role: "status", "aria-live": "polite" },
    "样张回显：还没有点击。"
  );
  const sample = (label2, cls) => el("button", {
    type: "button",
    class: cls,
    onclick: () => {
      echo.textContent = `样张回显：已点击「${label2}」，只在页面内回显，不触发产品动作。`;
    }
  }, label2);
  target.replaceChildren(
    el("h2", {}, viewLabel("ui-components")),
    el(
      "p",
      { class: "muted" },
      "这里的样张按钮只做一件事：在本页回显被点击。产品动作由各自视图接线；未接线的动作在各自主页面上以禁用加原因出现，不在这个页面上假装可用。"
    ),
    el(
      "div",
      { class: "uif-spec" },
      el(
        "section",
        { class: "uif-spec-block" },
        el("h3", {}, "配色与明暗"),
        // 开关只有一份，在左侧导航底部（路由视图）或扁平导航里（遗留工作台）。这里
        // 再放一份会在同一屏出现两个控件，且两处文案会随挂载时刻不同而不一致——
        // 2026-10-09 读渲染图时就是这样被抓出来的。
        el(
          "p",
          { class: "uif-spec-note" },
          "V3 的预设与自定义颜色在系统设置 → 外观调整；旧色板仍保留。下面六块是当前主题算出来的语义令牌：色块直接刷 var() 的值，所以它们显示的就是界面真正在用的颜色，不是抄来的第二份色表。"
        ),
        el(
          "p",
          { class: "uif-spec-note" },
          "UI-20261009 基线不只换颜色：在包自己的断点上它还换导航轨宽与内容沟槽（≥1200 轨 256/槽 30，768–1199 轨 216/槽 22，窄于此沿用既有折叠布局，手机端已按 owner 2026-10-19 授权移出范围）。DESIGN-LAB 默认主题一字节不变，仍是轨 168/让位 192。包里的排印尺度只有 body/small/h3/micro 已接到界面上，h1/h2 对应哪个标题角色还没定。"
        ),
        el(
          "div",
          { class: "uif-row" },
          tokenSwatch("--color-bg"),
          tokenSwatch("--color-surface"),
          tokenSwatch("--color-surface-2"),
          tokenSwatch("--color-border"),
          tokenSwatch("--color-text"),
          tokenSwatch("--color-muted")
        ),
        el(
          "p",
          { class: "uif-spec-note" },
          "V3 的品牌色、语义色和边界来自当前外观预设，经对比度核查；历史色板保留原有规则。"
        )
      ),
      el(
        "section",
        { class: "uif-spec-block" },
        el("h3", {}, "状态药丸"),
        el(
          "div",
          { class: "uif-row" },
          el("span", { class: "tag ok" }, "合格"),
          el("span", { class: "tag warn" }, "警告"),
          el("span", { class: "tag bad" }, "不合格"),
          el("span", { class: "tag info" }, "信息"),
          el("span", { class: "tag neutral" }, "未判定")
        )
      ),
      el(
        "section",
        { class: "uif-spec-block" },
        el("h3", {}, "按钮与输入"),
        el(
          "div",
          { class: "uif-row" },
          sample("主操作样张", "primary-btn"),
          sample("次操作样张", "secondary"),
          sample("危险操作样张", "danger-btn")
        ),
        echo,
        el("label", {}, "输入框样张", sampleInput()),
        el(
          "p",
          { class: "uif-spec-note" },
          "焦点环由全局 :focus-visible 规则给出，主题切换不重定义它；表单边界用 --border-strong（3:1 地板值），装饰边框用 --line。"
        )
      ),
      el("section", { class: "uif-spec-block" }, el("h3", {}, "列表"), list),
      el("section", { class: "uif-spec-block" }, el("h3", {}, "表格"), table),
      el(
        "section",
        { class: "uif-spec-block" },
        el("h3", {}, "状态面"),
        el("div", { class: "uif-states" }, ...STATE_SPECS.slice(0, 3).map(stateBlock))
      )
    )
  );
}
function mountThemeControls() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function" || typeof document.querySelector !== "function") return;
  const sidebar = document.querySelector("#app-sidebar");
  const flatNav = document.querySelector(".app-nav");
  if (sidebar) sidebar.append(buildThemeControls());
  if (flatNav) flatNav.append(buildThemeControls());
  applyTheme();
  restoreAppearance();
}
function navGroupChunks(items, make, makeHead) {
  const out = [];
  let current = null;
  for (const item of items) {
    if (item.entry !== current) {
      current = item.entry;
      out.push(makeHead ? makeHead(item.entry) : el("span", { class: "nav-group" }, item.entry));
    }
    out.push(make(item));
  }
  return out;
}
const DELIVERY_LEVELS = [
  { name: "分析与方向", wired: "已接线", note: "#/analysis 追加方向修订，不启动宿主、不改已交付版本。" },
  { name: "目标生成包", wired: "只排队", note: "POST /native-plans 返回 202；启动仍是任务面上的显式动作。" },
  { name: "原生可编辑工程", wired: "未取证", note: "宿主执行与关闭重开读回还没有 E2/E3 证据，这一档当前不是可交付。" },
  { name: "最终媒体（渲染/导出）", wired: "未接线", note: "仓库内没有渲染或导出路由，界面不假装这条路存在。" }
];
function intakeSelectedDeliveryLevels() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return [];
  return Array.from(document.querySelectorAll('input[name="intake-delivery-level"]')).filter((box) => box.checked).map((box) => box.value);
}
function composeConstraints(fields, freeText) {
  const parts = [];
  if (freeText.trim()) parts.push(freeText.trim());
  if (fields.exactText.value.trim()) parts.push(`精确文案：${fields.exactText.value.trim()}`);
  if (fields.lockRatio.checked) parts.push("锁定比例");
  if (fields.lockPosition.checked) parts.push("锁定位置");
  if (fields.editScope.value.trim()) parts.push(`编辑范围：${fields.editScope.value.trim()}`);
  const levels = intakeSelectedDeliveryLevels();
  if (levels.length) parts.push(`交付目标：${levels.join("、")}`);
  if (fields.toolFormat.value.trim()) parts.push(`工具与规格：${fields.toolFormat.value.trim()}`);
  return parts.join("；");
}
function intakeSelectedReferences() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return [];
  return Array.from(document.querySelectorAll('input[name="intake-reference-asset"]')).filter((box) => box.checked).map((box) => box.value);
}
function intakeForm(projectId) {
  const title = el("input", {
    class: "input",
    type: "text",
    maxlength: "160",
    id: "intake-title",
    placeholder: "例如：秋季品牌视觉"
  });
  const goals = el("input", {
    class: "input",
    type: "text",
    maxlength: "400",
    id: "intake-goals",
    placeholder: "现代, 温暖, 克制"
  });
  const freeConstraints = el("input", {
    class: "input",
    type: "text",
    maxlength: "400",
    id: "intake-constraints",
    placeholder: "可选：其它约束"
  });
  const fields = {
    exactText: el("input", {
      class: "input",
      type: "text",
      maxlength: "400",
      id: "intake-exact-text",
      placeholder: "必须逐字出现的文案"
    }),
    lockRatio: el("input", { type: "checkbox", id: "intake-lock-ratio" }),
    lockPosition: el("input", { type: "checkbox", id: "intake-lock-position" }),
    editScope: el("input", {
      class: "input",
      type: "text",
      maxlength: "200",
      id: "intake-edit-scope",
      placeholder: "例如：仅标题与副标题"
    }),
    toolFormat: el("input", {
      class: "input",
      type: "text",
      maxlength: "300",
      id: "intake-tool-format",
      placeholder: "例如：Illustrator · AI + PDF · 1080×1920 · 时长不适用"
    })
  };
  const outcome = el("div", { class: "intake-outcome" });
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "intake-submit" },
    "保存为简报"
  );
  const status = el(
    "p",
    { class: "view-hint", role: "status", "aria-live": "polite" },
    '提交即写入本机服务；这一步只固定"为什么设计"，不做制作，也不给质量结论。'
  );
  const readback = async () => {
    outcome.replaceChildren(el("p", { class: "view-loading" }, "正在读回简报…"));
    let data;
    try {
      data = await api(`/projects/${projectId}/briefs`);
    } catch (error) {
      outcome.replaceChildren(stateBlock({
        kind: "error",
        title: "读取失败",
        weight: "bad",
        producer: `GET /api/projects/{id}/briefs 被拒：${errMsg(error)}`,
        next: "刷新重读；持续失败时按给出的原因排查本机服务，而不是重复提交。"
      }));
      return;
    }
    const briefs = data.briefs;
    if (!briefs.length) {
      outcome.replaceChildren(el(
        "p",
        { class: "view-hint" },
        "本项目还没有简报。上面提交成功后这里会列出服务端返回的版本。"
      ));
      return;
    }
    outcome.replaceChildren(
      el("p", { class: "view-hint" }, `已读回 ${briefs.length} 份简报（版本与取代关系来自服务端）`),
      el("ul", { class: "list" }, ...briefs.map((b) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `${b.title} · v${b.version}`),
          el("small", {}, `目标 ${b.goals.join("、") || "未列"}；约束 ${b.constraints ?? "无"}；引用参考 ${b.reference_asset_ids.length} 个` + (b.superseded_by ? "；已被更新版本取代" : " · 现行版本"))
        )
      )))
    );
  };
  submit.onclick = () => {
    submit.disabled = true;
    status.textContent = "正在提交…";
    void (async () => {
      try {
        await createBrief({
          owner: projectId,
          title: title.value,
          goals: (goals.value || "").split(",").map((g) => g.trim()).filter(Boolean),
          constraints: composeConstraints(fields, freeConstraints.value),
          references: intakeSelectedReferences()
        });
        status.textContent = "简报已持久化；下面是服务端读回的版本。";
        await readback();
      } catch (error) {
        status.textContent = "";
        outcome.replaceChildren(stateBlock({
          kind: "forbidden",
          title: "未写入",
          weight: "bad",
          producer: `POST /api/projects/{id}/briefs 返回：${errMsg(error)}`,
          next: "按上面的原因修正后重试；相同内容重试会复用同一幂等键，不会重复建简报。"
        }));
      } finally {
        submit.disabled = false;
      }
    })();
  };
  return el(
    "div",
    { class: "intake-grid" },
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "需求与目标"),
      el("label", {}, "简报标题", title),
      el("label", {}, "目标（逗号分隔）", goals),
      el("label", {}, "其它约束", freeConstraints),
      el(
        "p",
        { class: "uif-spec-note" },
        "简报合同记录 title / goals / constraints / reference_asset_ids 四项；下面的输入属性会编排进 constraints 文本，不是四个独立字段。"
      ),
      el(
        "div",
        { class: "intake-hard" },
        el("label", {}, "精确文案（必须逐字出现）", fields.exactText),
        el("label", { class: "intake-check" }, fields.lockRatio, "锁定比例"),
        el("label", { class: "intake-check" }, fields.lockPosition, "锁定位置"),
        el("label", {}, "编辑范围", fields.editScope)
      ),
      el("div", { class: "uif-row" }, submit),
      status,
      el(
        "div",
        { class: "uif-row" },
        // The blanket disable here went stale the moment DL-UI-U05 landed the composer on
        // #/plan: 「不该看起来可用」 was justified by "目标生成包还没接通", which is no longer
        // true. What is still NOT wired is carrying THIS brief's fields into the package
        // (DL-FINAL-T09/T10), so the button now navigates and the note says precisely which
        // half is missing instead of hiding the whole step.
        el("button", {
          type: "button",
          class: "secondary",
          id: "intake-to-plan",
          onclick: () => {
            window.location.hash = "#/plan";
          }
        }, "到目标生成包继续"),
        el(
          "span",
          { class: "theme-toggle-note" },
          "这一步只是打开编排面：简报的标题 / 目标 / 约束留在服务端记录里，不会自动变成目标包字段，宿主与底图要重新选。把简报内容落成包结构属 DL-FINAL-T09 / DL-FINAL-T10，尚未接线，所以这里不声称已经接上。"
        )
      )
    ),
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "参考素材与职责"),
      referencePickerForProject(projectId),
      el(
        "p",
        { class: "uif-spec-note" },
        "勾选的素材作为 reference_asset_ids 随简报持久化。参考职责（结构 / 风格 / 内容来源）合同里没有独立字段，因此不假装持久化；一张风格参考不会自动成为内容来源或授权来源。"
      ),
      el(
        "div",
        { class: "uif-row" },
        el("button", { type: "button", class: "secondary", disabled: "" }, "上传音频 / 视频 / 3D 参考"),
        el(
          "span",
          { class: "theme-toggle-note" },
          "禁用：本机导入路由只接受不超过 32 MiB 的 PNG/JPEG 字节，其它模态未实现。"
        )
      ),
      el("h3", {}, "交付目标"),
      deliveryTargetPicker(fields.toolFormat),
      el("h3", {}, "能力与知识"),
      knowledgeContextForProject(projectId),
      el("h3", {}, "已提交的简报"),
      outcome
    )
  );
}
function deliveryTargetPicker(toolFormat) {
  return el(
    "div",
    { class: "intake-delivery" },
    ...DELIVERY_LEVELS.map((level) => el(
      "div",
      { class: "intake-delivery-row" },
      el(
        "label",
        { class: "intake-check" },
        el("input", { type: "checkbox", name: "intake-delivery-level", value: level.name }),
        el("span", {}, level.name),
        el("span", { class: "tag neutral" }, level.wired)
      ),
      el("p", { class: "uif-spec-note" }, level.note)
    )),
    el("label", {}, "工具与格式 / 尺寸 / 时长（可选）", toolFormat),
    el(
      "p",
      { class: "uif-spec-note" },
      "交付范围与规格会一并编排进 constraints 文本：简报合同没有为它们新造字段，所以这里持久化的是一句话，不是四个独立属性。未取证的档位可以勾选成需求，但它不会因此变成已具备的交付能力。"
    )
  );
}
function knowledgeContextForProject(projectId) {
  const host = el(
    "div",
    { class: "intake-knowledge" },
    el("p", { class: "view-loading" }, "正在读回本项目的方向、绑定与简报版本…")
  );
  void (async () => {
    let data;
    try {
      data = await api(`/projects/${projectId}/design-layer`);
    } catch (error) {
      host.replaceChildren(stateBlock({
        kind: "error",
        title: "能力上下文未读回",
        weight: "bad",
        producer: `GET /api/projects/{id}/design-layer 返回：${errMsg(error)}`,
        next: '刷新重读；未读回时本页不会把"没有方向"画成事实。'
      }));
      return;
    }
    const layer = data.design_layer;
    const chosen = layer.chosen_direction;
    const binding = layer.active_binding;
    host.replaceChildren(
      el(
        "div",
        { class: "intake-knowledge-row" },
        el("span", { class: "muted" }, "现行方向 revision"),
        el("span", {}, chosen ? `${chosen.title} · v${chosen.version}` : "未选定方向")
      ),
      el(
        "div",
        { class: "intake-knowledge-row" },
        el("span", { class: "muted" }, "绑定设计系统"),
        el("span", {}, binding ? `${binding.design_system_name} · 绑定 ${binding.direction_id}` : "无活动绑定")
      ),
      el(
        "div",
        { class: "intake-knowledge-row" },
        el("span", { class: "muted" }, "简报版本链"),
        el("span", {}, layer.briefs.length ? layer.briefs.map((b) => `v${b.version}`).join(" → ") : "尚无简报")
      ),
      el(
        "div",
        { class: "intake-knowledge-row" },
        el("span", { class: "muted" }, "获准知识 revision"),
        el("span", { class: "tag neutral" }, "未接线"),
        el(
          "span",
          { class: "theme-toggle-note" },
          "长期知识真值归 ArcheAxis，本项目只经 rights 检查与人工批准输出候选；这里不复制一份知识台账，也不声称已取回获准 revision。"
        )
      ),
      el(
        "div",
        { class: "intake-knowledge-row" },
        el("span", { class: "muted" }, "教学需要"),
        el("button", { type: "button", class: "secondary", disabled: "" }, "按教学场景导入"),
        el(
          "span",
          { class: "theme-toggle-note" },
          "禁用：教学表达是场景筛选与需求导入，属 DL-UI-U06/U07，接通前不显示为可用。"
        )
      )
    );
  })();
  return host;
}
function referencePickerForProject(projectId) {
  const host = el(
    "div",
    { class: "intake-references" },
    el("p", { class: "view-loading" }, "正在读回本项目素材…")
  );
  void (async () => {
    try {
      const data = await api(`/projects/${projectId}/assets`);
      if (!data.assets.length) {
        host.replaceChildren(el(
          "p",
          { class: "view-hint" },
          "本项目还没有已导入素材。导入后勾选，简报会引用它们。"
        ));
        return;
      }
      host.replaceChildren(el("ul", { class: "list" }, ...data.assets.map((asset) => el(
        "li",
        { class: "list-item" },
        el(
          "label",
          { class: "intake-check" },
          el("input", { type: "checkbox", name: "intake-reference-asset", value: asset.id }),
          el("span", {}, `${asset.media_type} · ${asset.width}×${asset.height} · ${asset.id.slice(-8)} · 权利 ${asset.rights} · 版本 ${asset.version_id.slice(0, 12)}…；导入与读回不等于获得素材使用权。`)
        )
      ))));
    } catch (error) {
      host.replaceChildren(stateBlock({
        kind: "error",
        title: "素材未读回",
        weight: "bad",
        producer: `GET /api/projects/{id}/assets 返回：${errMsg(error)}`,
        next: '刷新重读；未读回时本页不会把空列表画成"本项目没有素材"。'
      }));
    }
  })();
  return host;
}
async function renderIntake(target) {
  await projectPickerPanel(
    target,
    viewLabel("intake"),
    async (projectId) => intakeForm(projectId),
    el(
      "p",
      { class: "view-hint" },
      "简单任务不必走完整项目流程：在这里描述目标、勾选参考、给出强约束，就落成一份可追踪的简报。原始 RIR / JSON 属于高级开发者面，不让普通用户手填。"
    ),
    "选择项目后填写；本页会写入本机服务（保存简报），不会碰宿主也不改已有版本。"
  );
}
const TRIAGE_LABEL = {
  in_flight: "进行中",
  needs_human: "待人工核对",
  failed: "未成功",
  done: "已有回执",
  unknown: "未知状态"
};
function taskRecordRow(projectId, task) {
  const triage = taskTriage(task.attempt.state);
  const events2 = el(
    "div",
    { class: "record-events", id: `record-events-${task.job_id}` },
    el("p", { class: "view-hint" }, "最近确认点未读回：展开后才向 …/tasks/{job}/events 取，列表本身不替每条任务发请求。")
  );
  const detail = el(
    "details",
    { class: "record-detail" },
    el("summary", {}, "最近确认点与尝试"),
    events2
  );
  detail.ontoggle = () => {
    if (!detail.open || detail.dataset.loading === "1") return;
    detail.dataset.loading = "1";
    void loadTaskEvents(projectId, task.job_id, events2);
  };
  return el(
    "li",
    { class: "list-item record-row" },
    el(
      "div",
      { class: "record-head" },
      el("strong", { class: "mono" }, task.job_id),
      el(
        "span",
        { class: "tag " + (triage === "done" ? "ok" : triage === "failed" ? "bad" : triage === "unknown" ? "neutral" : "warn") },
        en(task.attempt.state)
      ),
      el("span", { class: "tag neutral" }, TRIAGE_LABEL[triage])
    ),
    el(
      "div",
      { class: "record-facts" },
      el("span", { class: "muted" }, `kind ${task.kind}`),
      el("span", { class: "muted" }, `第 ${task.attempt.attempt_no} 次尝试 · ${task.attempt.attempt_id}`),
      el("span", { class: "muted" }, task.cancel.requested ? `取消：已请求${task.cancel.acknowledged ? "且宿主已确认" : "，但宿主未确认（原生取消没有 ack 事件）"}` : "取消：未请求"),
      el("span", { class: "tag neutral" }, "领域：无该字段")
    ),
    detail,
    el(
      "div",
      { class: "uif-row" },
      ...task.kind.endsWith("-native") ? [el("button", {
        type: "button",
        class: "secondary",
        id: `record-continue-${task.job_id}`,
        onclick: () => {
          window.location.hash = "#/plan";
        }
      }, "接续：打开目标生成包")] : [],
      el("button", { type: "button", class: "secondary", disabled: "" }, "启动 / 取消"),
      el(
        "span",
        { class: "theme-toggle-note" },
        task.kind.endsWith("-native") ? "接续只做页面跳转：同一项目重新打开编排面，宿主与底图仍由你重新选一次（这里不替你选，也不把已排队任务读成完成）。启动 / 取消会驱动真实宿主并留下宿主侧效果，本会话未获该授权，本机既有工作台已提供同一动作。" : "这条记录是素材导入，没有对应的目标生成包，所以这里不给接续入口。启动 / 取消会驱动真实宿主并留下宿主侧效果，本会话未获该授权。"
      )
    )
  );
}
async function loadTaskEvents(projectId, job, host) {
  host.replaceChildren(el("p", { class: "view-loading" }, "正在读回该任务的事件…"));
  const data = await apiOrEmpty(
    `/projects/${projectId}/tasks/${encodeURIComponent(job)}/events`,
    { events: [], next_cursor: null }
  );
  const unread = shapeNotice(data);
  const offline = disconnectedNotice(data);
  if (unread || offline) {
    host.replaceChildren(stateBlock({
      kind: "unread",
      title: "事件未读回",
      weight: "neutral",
      producer: unread || (offline ? "未连接本机服务" : "") || "响应缺少 events 集合",
      next: '刷新重读；未读回时本页不会把"没有事件"当成"任务没有进展"。'
    }));
    return;
  }
  if (!data.events.length) {
    host.replaceChildren(el(
      "p",
      { class: "view-hint" },
      "该任务还没有事件记录：事件由服务在状态迁移时写入，空集合不等于失败。"
    ));
    return;
  }
  const last = data.events[data.events.length - 1];
  host.replaceChildren(
    el(
      "p",
      { class: "view-hint" },
      `最近确认点：${last.to_state}${last.from_state ? ` ← ${last.from_state}` : ""} · 第 ${last.attempt_no} 次尝试 · ${last.at}`
    ),
    el("ul", { class: "record-event-list" }, ...data.events.slice(-8).map((e) => el(
      "li",
      {},
      `${e.at} · 第 ${e.attempt_no} 次 · ${e.from_state ? `${e.from_state} → ` : ""}${e.to_state}`
    ))),
    data.next_cursor ? el(
      "p",
      { class: "muted" },
      `还有更早的事件未取回（游标 ${data.next_cursor}）：本页只读回最近 8 条。`
    ) : ""
  );
}
async function renderRecords(target) {
  await projectPickerPanel(
    target,
    viewLabel("records"),
    async (projectId) => recordsBody(projectId),
    el(
      "div",
      {},
      relatedViews("制作记录相关入口", [["#/executions", "执行历史与费用依据"], ["#/evidence", "打开项目证据"], ["#/handoffs?workCreate=1", "新建维护任务"]]),
      el("p", { class: "view-hint" }, "选择项目后，展开单条任务查看最近事件。取消请求不等于宿主已经确认。")
    )
  );
}
function runtimeObservation(data, unread) {
  const word = (section2, present, absent) => section2.table === "NOT_READ" || unread ? "未读回：没有问到，因此既不是占用也不是空闲" : section2.table === "ABSENT" ? absent : present;
  const held = (data.host_guard.rows ?? []).map((row) => `${String(row.host)}→${String(row.attempt_id)}`).join("、");
  const guardPresent = data.counts.hosts_held === 0 ? "表存在且为空：当前没有尝试持有宿主" : `当前 ${String(data.counts.hosts_held)} 个宿主被持有：${held}`;
  const quiescencePresent = `已记录 ${String((data.quiescence.rows ?? []).length)} 条，其中带回执 ${String(data.counts.attempts_quiescent_receipted ?? 0)} 条`;
  const reconciliationPresent = `开着 ${String(data.counts.reconciliations_open ?? 0)} 条。一条对账行只说明有人开了对账，不说明它查到了什么或修好了什么。`;
  const recoveryPresent = (data.recovery_protocol.rows ?? []).map((row) => `${String(row.attempt_id)}：${String(row.protocol)}`).join("、") || "表存在但没有行";
  const executionPresent = `读回 ${String((data.executions.rows ?? []).length)} 条，其中带回执 ${String(data.counts.executions_receipted ?? 0)} 条、有结果 ${String(data.counts.executions_with_result ?? 0)} 条。请求与结果正文不在这条投影里。`;
  const rows = [
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "宿主占用（native_host_guard_v1）"),
      el("small", {}, word(
        data.host_guard,
        guardPresent,
        "该状态库里没有这张表：这台服务从未记录过原生作业。"
      ))
    )),
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "静默确认（native_quiescence_v1）"),
      el("small", {}, word(
        data.quiescence,
        quiescencePresent,
        "没有这张表：从未记录过静默确认。"
      ))
    )),
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "对账（native_reconciliation_v1）"),
      el("small", {}, word(
        data.reconciliation,
        reconciliationPresent,
        "没有这张表：从未开过对账。"
      ))
    )),
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "恢复协议（native_recovery_protocol_v2）"),
      el("small", {}, word(data.recovery_protocol, recoveryPresent, "没有这张表。"))
    )),
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "执行记录与回执（native_execution_v1，仅本项目）"),
      el("small", {}, word(data.executions, executionPresent, "没有这张表。"))
    )),
    el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "占用预算"),
      el("span", { class: "tag neutral" }, "无该字段"),
      el("small", {}, ` ${data.budget_reason}`)
    ))
  ];
  for (const sentence of data.does_not_say) {
    rows.push(el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, "这条投影不说的内容"),
      el("small", {}, sentence)
    )));
  }
  return el(
    "div",
    { class: "panel" },
    el("h3", {}, "运行与恢复现场"),
    el(
      "p",
      { class: "view-hint" },
      "读的是 GET /api/projects/{id}/native-runtime —— 只读投影，不启动宿主、不排队、不取消；启动 / 取消仍是真实宿主副作用，本会话未获授权，所以这里不提供可点的动作。"
    ),
    el("ul", { class: "list" }, ...rows)
  );
}
function knowledgeNumber(value) {
  return typeof value === "number" ? String(value) : "未读回";
}
function knowledgeStateTag(className, word, fallback) {
  return word ? el("span", { class: className, lang: "en" }, word) : el("span", { class: className }, fallback);
}
function exportPanelRows(data) {
  const projection = (label2, version, extra) => el("small", {}, `${label2}：`, version ? el("span", { class: "value-mono" }, en(version)) : el("span", { class: "tag neutral" }, "未读回"), ` ${extra}`);
  const provenance = data.provenance ?? {};
  return [
    el(
      "p",
      { class: "view-hint" },
      el("span", { class: "tag ok" }, data.status ? en(data.status) : "状态未读回"),
      " 信封 ",
      data.schemaVersion ? el("span", { class: "value-mono" }, en(data.schemaVersion)) : el("span", { class: "tag neutral" }, "版本未读回"),
      ` · ${data.candidate_id ?? "候选 id 未读回"} · 第 ${data.revision === void 0 || data.revision === null ? "未读回" : String(data.revision)} 版`
    ),
    projection(
      "v2 导出文档",
      data.export?.schemaVersion,
      `载荷摘要 ${data.export?.payload_sha256 ?? "未读回"}`
    ),
    projection(
      "v1 投影",
      data.v1_projection?.schemaVersion,
      `source_id ${data.v1_projection?.source_id ?? "未读回"}（由提交者存下的两个编号拼接，本页不美化、不补全）`
    ),
    el(
      "small",
      {},
      `编号回显：job_id ${provenance.job_id ?? "未读回"}（`,
      en(provenance.job_id_state ?? "UNKNOWN"),
      `）· operation_id ${provenance.operation_id ?? "未读回"}（`,
      en(provenance.operation_id_state ?? "UNKNOWN"),
      "）。EXPLICITLY_UNUSED 是操作者显式声明的「不用」，USER_SUPPLIED 是被填进来的值；两者都不是本页面推断的。"
    ),
    el(
      "small",
      {},
      `来源修订 ${provenance.design_lab_sha ?? "未读回"} · freshness `,
      en(data.freshness ?? "UNKNOWN"),
      "（UNKNOWN 不等于 CURRENT）。"
    ),
    el(
      "small",
      {},
      "出站：",
      en(data.outbound?.transport ?? "未读回"),
      `；sent_count=${data.outbound?.sent_count === void 0 || data.outbound?.sent_count === null ? "未读回" : String(data.outbound.sent_count)}`,
      `；bytes=${data.outbound?.bytes === void 0 || data.outbound?.bytes === null ? "未读回" : String(data.outbound.bytes)}`,
      "。bytes 计的是这份文档被组装出来的字节，不是离开本机的字节——本服务没有传输通道。"
    ),
    ...data.does_not_say && data.does_not_say.length ? [el(
      "p",
      { class: "muted" },
      el("strong", {}, "这份导出文档不说的话："),
      ...data.does_not_say.map((line) => el("small", {}, line))
    )] : [el("small", {}, "服务未给出 does_not_say，因此本页无法说明这份导出文档不覆盖什么。")]
  ];
}
function knowledgeExportPanel(projectId) {
  const body = el(
    "div",
    { id: "knowledge-export-body" },
    el("p", { class: "muted" }, "尚未读回任何导出文档：点某一行候选上的「读回导出文档」。")
  );
  const select = async (candidateId) => {
    body.replaceChildren(el("p", { class: "view-loading" }, "正在读回导出文档…"));
    try {
      const data = await api(
        `/projects/${projectId}/knowledge-candidates/${encodeURIComponent(candidateId)}/export`
      );
      body.replaceChildren(...exportPanelRows(data));
    } catch (error) {
      const envelope = error.serviceEnvelope;
      body.replaceChildren(
        el(
          "p",
          {},
          el("span", { class: "tag warn" }, "导出被拒绝"),
          el("span", { class: "value-mono" }, ` ${candidateId}`)
        ),
        el("small", {}, `未读回：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "")),
        el("small", {}, "拒绝本身就是产品答案：它点名是哪道门拦住的（未批准、已撤销、权利门未 CHECKED 或审阅人是 agent）。本页不把它改写成一次空导出，也不自动重试。")
      );
    }
  };
  return {
    element: el(
      "div",
      { class: "panel", id: "knowledge-export-panel" },
      el("h3", {}, "导出文档（读回，不发送）"),
      el(
        "p",
        { class: "view-hint" },
        "这里走 GET …/knowledge-candidates/<id>/export：产出 v2 导出文档与 v1 投影两份出站文档，并原样回显存储中的两个编号。本服务没有 ArcheAxis 传输，outbound.transport 恒为 NOT_CONNECTED、sent_count 恒为 0，所以「读回导出文档」不等于「已经交给对方」。"
      ),
      body
    ),
    select
  };
}
function knowledgeCandidateRow(row, index, onExport) {
  const decisionClass = row.review_state === "PENDING_HUMAN_APPROVAL" ? "warn" : row.review_state === "REJECTED" ? "neutral" : row.export_ready ? "ok" : "neutral";
  const freshClass = row.freshness === "CURRENT" ? "ok" : row.freshness === "STALE" ? "warn" : "neutral";
  const revoked = row.revocation_state === "REVOKED";
  return el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, row.title ?? "标题未读回"),
      el("span", { class: "value-mono" }, row.candidate_id)
    ),
    knowledgeStateTag("tag " + decisionClass, row.review_state, "未读回"),
    knowledgeStateTag(
      "tag " + (revoked ? "warn" : "neutral"),
      revoked ? "REVOKED" : row.revocation_state,
      "未读回"
    ),
    knowledgeStateTag("tag " + freshClass, row.freshness, "UNKNOWN"),
    el(
      "span",
      { class: "tag " + (row.export_ready ? "ok" : "neutral") },
      row.export_ready ? "本地合同允许导出，未发送" : "导出被阻止"
    ),
    el(
      "small",
      {},
      `第 ${String(row.revision)} 版 · 类型 ${row.candidate_type ?? "未读回"} · 来源修订 ${row.source_design_lab_sha ?? "未读回"} · 权利门 ${row.rights_gate_state ?? "未读回"}` + (row.supersedes ? ` · 取代 ${row.supersedes}` : " · 不取代任何候选")
    ),
    el(
      "small",
      {},
      row.export_ready ? "export_ready=true 只表示本地合同允许导出；本服务没有 ArcheAxis 传输，因此没有发送任何内容。" : `不可导出：${row.export_blocked_by ?? "服务未给出原因"}`
    ),
    row.review_state === "PENDING_HUMAN_APPROVAL" ? el("small", {}, "尚无人工裁决：候选写入时固定为 PENDING_HUMAN_APPROVAL。") : el("small", {}, `裁决：${row.reviewer_id ?? "未署名"} @ ${row.reviewed_at ?? "未读回"}` + (revoked && row.revocation_reason ? ` · 撤销原因：${row.revocation_reason}` : "")),
    el(
      "button",
      {
        type: "button",
        class: "secondary",
        id: `knowledge-export-${String(index)}`,
        disabled: row.export_ready ? void 0 : "",
        onclick: () => onExport(row.candidate_id)
      },
      // 按钮文字带上"不发送"：一个只读回文档的动作如果被写成「导出」，就会被读成已经交付。
      row.export_ready ? "读回导出文档（不发送）" : "读回导出文档（本条被合同阻止）"
    ),
    row.payload_sha256 ? el("small", { class: "value-mono" }, `payload ${row.payload_sha256}`) : ""
  );
}
function knowledgeCreateForm(projectId, data, tasks2, reload, outcome) {
  const type = el("select", { class: "input", id: "knowledge-type" });
  for (const word of ["METHOD", "JURY_CORRECTION", "PRODUCTION_LESSON"]) {
    type.append(new Option(word, word));
  }
  const title = el("input", { class: "input", id: "knowledge-title", maxlength: "200" });
  const statement = el("textarea", {
    class: "input",
    id: "knowledge-statement",
    maxlength: "4000",
    "aria-label": "候选正文"
  });
  const appliesTo = el("input", {
    class: "input",
    id: "knowledge-applies-to",
    maxlength: "400",
    placeholder: "brand-identity, editorial-layout",
    "aria-label": "适用设计域，用逗号或空格分隔，至少一个"
  });
  const license = el("input", {
    class: "input",
    id: "knowledge-license",
    maxlength: "200",
    placeholder: "CC-BY-4.0 / project-internal / …"
  });
  const rights = el("select", { class: "input", id: "knowledge-rights" });
  rights.append(new Option("请选择权利门状态", ""));
  for (const word of ["UNCHECKED", "CHECKED", "BLOCKED"]) rights.append(new Option(word, word));
  const clientAsset = el("select", { class: "input", id: "knowledge-client-asset" });
  const thirdParty = el("select", { class: "input", id: "knowledge-third-party" });
  for (const select of [clientAsset, thirdParty]) {
    select.append(new Option("请选择", ""));
    select.append(new Option("不包含（false）", "false"));
    select.append(new Option("包含（true）", "true"));
  }
  const redaction = el("input", {
    class: "input",
    id: "knowledge-redaction",
    maxlength: "1000",
    placeholder: "包含客户素材时必填：说明如何脱敏"
  });
  const sha = el("input", {
    class: "input",
    id: "knowledge-source-sha",
    maxlength: "64",
    value: data.head_sha ?? "",
    placeholder: "40-64 位十六进制修订号"
  });
  const job = el("input", {
    class: "input",
    id: "knowledge-job",
    maxlength: "200",
    list: "knowledge-job-ids",
    placeholder: "产生这条经验的真实 job_id"
  });
  const operation = el("input", {
    class: "input",
    id: "knowledge-operation",
    maxlength: "200",
    placeholder: "产生这条经验的 operation_id（页面不推断）"
  });
  const jobMode = el("select", { class: "input", id: "knowledge-job-mode" });
  const operationMode = el("select", { class: "input", id: "knowledge-operation-mode" });
  for (const select of [jobMode, operationMode]) {
    select.append(new Option("请选择：填写编号，还是显式声明不使用", ""));
    select.append(new Option("我来填写", "fill"));
    select.append(new Option("不使用（发送字面量 UNUSED）", "unused"));
  }
  const syncProvenance = (mode, field2) => {
    field2.disabled = mode.value === "unused";
  };
  jobMode.onchange = () => syncProvenance(jobMode, job);
  operationMode.onchange = () => syncProvenance(operationMode, operation);
  const evidence = el("input", {
    class: "input",
    id: "knowledge-evidence",
    maxlength: "71",
    placeholder: "sha256:<64 位十六进制>"
  });
  const supersedes = el("select", { class: "input", id: "knowledge-supersedes" });
  supersedes.append(new Option("不替代：这是一条新的候选", ""));
  for (const candidate of data.candidates) {
    supersedes.append(new Option(
      `${candidate.candidate_id}（${candidate.review_state}）`,
      candidate.candidate_id
    ));
  }
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "knowledge-create-submit" },
    "记录一条待人工裁决的候选"
  );
  let candidateId = "";
  let lastFingerprint = "";
  submit.onclick = () => {
    void (async () => {
      const domains = appliesTo.value.split(/[,\n\s]+/).map((part) => part.trim()).filter(Boolean);
      const text2 = statement.value.trim();
      const name = title.value.trim();
      const provenanceError = (label2, mode, field2) => !mode.value ? `未声明 ${label2} 的来源：选「我来填写」或「不使用」，页面不替你选` : mode.value === "unused" && field2.value.trim() ? `${label2} 冲突：已选择「不使用」，但填写框里还有内容——清空它或改选「我来填写」，页面不会替你丢掉已经打进去的东西` : mode.value === "fill" && !field2.value.trim() ? `${label2} 为空：选了「我来填写」就得真的填；这次确实没有编号请改选「不使用」` : "";
      const jobError = provenanceError("job_id", jobMode, job);
      const operationError = provenanceError("operation_id", operationMode, operation);
      const jobId = jobMode.value === "unused" ? "UNUSED" : job.value.trim();
      const operationId = operationMode.value === "unused" ? "UNUSED" : operation.value.trim();
      const refusal = !name ? "标题为空" : !text2 ? "正文为空" : !domains.length ? "没有任何适用设计域" : !license.value.trim() ? "license_id 为空：权利门不允许一个空许可证" : !rights.value ? "未选择权利门状态" : !clientAsset.value ? "未声明是否包含客户素材（页面不默认 false）" : !thirdParty.value ? "未声明是否包含第三方素材（页面不默认 false）" : !/^[0-9a-f]{40,64}$/.test(sha.value.trim()) ? "来源修订不是 40-64 位小写十六进制" : jobError ? jobError : operationError ? operationError : !/^sha256:[0-9a-f]{64}$/.test(evidence.value.trim()) ? "evidence_sha256 必须是 sha256:<64 位小写十六进制>" : clientAsset.value === "true" && !redaction.value.trim() ? "声明包含客户素材时必须填写脱敏说明" : "";
      if (refusal) {
        outcome.textContent = `未提交：${refusal}。服务端未写入任何候选。`;
        return;
      }
      const payload = {
        candidate_type: type.value,
        source: {
          design_lab_sha: sha.value.trim(),
          job_id: jobId,
          operation_id: operationId,
          evidence_sha256: evidence.value.trim()
        },
        rights: {
          license_id: license.value.trim(),
          rights_gate_state: rights.value,
          contains_client_asset: clientAsset.value === "true",
          contains_third_party_asset: thirdParty.value === "true",
          redaction_note: redaction.value.trim() || null
        },
        payload: { title: name, statement: text2, applies_to: domains },
        // 合同要求 body 的顶层键集合完全一致；null 让服务用自己的时钟，
        // 而不是让浏览器时间冒充服务时间。
        created_at: null,
        revocation_entrypoint: "design-lab/knowledge/revoke"
      };
      const previous = supersedes.value;
      const fingerprint = JSON.stringify({ payload, previous });
      if (fingerprint !== lastFingerprint) {
        candidateId = "kc-" + Math.random().toString(16).slice(2, 34);
        lastFingerprint = fingerprint;
      }
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(
          `/projects/${projectId}/knowledge-candidates` + (previous ? `?supersedes=${encodeURIComponent(previous)}` : ""),
          { ...payload, candidate_id: candidateId }
        );
        await reload();
        outcome.textContent = "已记录一条候选；它仍是 PENDING_HUMAN_APPROVAL —— 批准需要下方由具名的人在场的裁决，写入动作本身不能提升它。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何候选。";
      } finally {
        submit.disabled = false;
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel knowledge-form" },
    el("h3", {}, "记录一条知识候选"),
    el(
      "p",
      { class: "view-hint" },
      "source 与 rights 的每个字段都指向一条真实记录或你的明确选择：页面不替你编 job_id、operation_id、来源修订或“是否包含客户素材”。两个编号各有三种说得过去的状态：写下来、显式选择「不使用」（服务端存字面量 UNUSED，读回报成 EXPLICITLY_UNUSED）、或什么都没选——最后一种会被拒，因为“没填”和“声明没有”不是同一件事。"
    ),
    el("label", {}, "类型", type),
    el("label", {}, "标题", title),
    el("label", {}, "正文（会被公开投影的陈述）", statement),
    el("label", {}, "适用设计域（至少一个）", appliesTo),
    el("label", {}, "许可证", license),
    el("label", {}, "权利门状态", rights),
    el("label", {}, "是否包含客户素材", clientAsset),
    el("label", {}, "是否包含第三方素材", thirdParty),
    el("label", {}, "脱敏说明（包含客户素材时必填）", redaction),
    el("label", {}, `来源修订（读回 HEAD：${data.head_sha ?? "UNKNOWN"}）`, sha),
    el("label", {}, "job_id 的来处", jobMode),
    el("label", {}, "job_id", job, el(
      "datalist",
      { id: "knowledge-job-ids" },
      ...tasks2.map((task) => el("option", { value: task.job_id }))
    )),
    el("label", {}, "operation_id 的来处", operationMode),
    el("label", {}, "operation_id", operation),
    el("label", {}, "证据摘要", evidence),
    el("label", {}, "取代哪条候选（只列读回中出现过的）", supersedes),
    submit
  );
}
function knowledgeReviewForm(projectId, data, reload, outcome) {
  const target = el("select", { class: "input", id: "knowledge-review-target" });
  for (const candidate of data.candidates) {
    target.append(new Option(
      `${candidate.candidate_id}（${candidate.review_state}）`,
      candidate.candidate_id
    ));
  }
  const decision = el("select", { class: "input", id: "knowledge-decision" });
  decision.append(new Option("APPROVE", "APPROVE"));
  decision.append(new Option("REJECT", "REJECT"));
  const reviewer = el("input", {
    class: "input",
    id: "knowledge-reviewer",
    maxlength: "200",
    placeholder: "裁决人姓名 / 标识（服务把它当作声称的身份）"
  });
  const note = el("textarea", { class: "input", id: "knowledge-note", maxlength: "2000" });
  const reason = el("textarea", { class: "input", id: "knowledge-reason", maxlength: "2000" });
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "knowledge-review-submit" },
    "记录人工裁决"
  );
  submit.onclick = () => {
    void (async () => {
      const id2 = target.value;
      const who = reviewer.value.trim();
      if (!id2) {
        outcome.textContent = "未提交：没有可裁决的候选。";
        return;
      }
      if (!who) {
        outcome.textContent = "未提交：裁决人未署名。服务端会拒绝一个没有名字的人工裁决。";
        return;
      }
      if (decision.value === "REJECT" && !reason.value.trim()) {
        outcome.textContent = "未提交：驳回必须说明原因（服务端同样拒绝 REASON_REQUIRED）。";
        return;
      }
      const body = {
        decision: decision.value,
        reviewer_id: who,
        reviewer_kind: "human",
        reviewed_at: (/* @__PURE__ */ new Date()).toISOString(),
        note: note.value.trim() || null,
        reason: decision.value === "REJECT" ? reason.value.trim() : null
      };
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/knowledge-candidates/${id2}/review`, body);
        await reload();
        outcome.textContent = decision.value === "APPROVE" ? "已记录批准。export_ready 若为真仍只表示本地合同允许导出：本服务没有 ArcheAxis 传输，这条候选没有被发送。" : "已记录驳回。被驳回的候选不会出现在导出投影里。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何裁决。";
      } finally {
        submit.disabled = false;
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel knowledge-form" },
    el("h3", {}, "人工裁决"),
    el(
      "p",
      { class: "view-hint" },
      '这是 Human Gate 的桌面入口：服务端只接受 reviewer_kind="human" 且带具名裁决人的请求，agent 无法在不署名的情况下批准。页面本身不做身份验证——名字和时间是你输入的声称，服务端无法证明这个人存在或真的审阅了内容。'
    ),
    el("label", {}, "候选", target),
    el("label", {}, "裁决", decision),
    el("label", {}, "裁决人", reviewer),
    el("label", {}, "备注（可选）", note),
    el("label", {}, "驳回原因（REJECT 必填）", reason),
    submit
  );
}
function knowledgeRevokeForm(projectId, data, reload, outcome) {
  const target = el("select", { class: "input", id: "knowledge-revoke-target" });
  for (const candidate of data.candidates) {
    target.append(new Option(
      `${candidate.candidate_id}（${candidate.revocation_state}）`,
      candidate.candidate_id
    ));
  }
  const reason = el("textarea", { class: "input", id: "knowledge-revoke-reason", maxlength: "2000" });
  const revokedBy = el("input", { class: "input", id: "knowledge-revoked-by", maxlength: "200" });
  const submit = el(
    "button",
    { type: "button", class: "secondary", id: "knowledge-revoke-submit" },
    "写入撤销回执"
  );
  submit.onclick = () => {
    void (async () => {
      if (!target.value) {
        outcome.textContent = "未提交：没有可撤销的候选。";
        return;
      }
      if (!reason.value.trim()) {
        outcome.textContent = "未提交：撤销必须说明原因。";
        return;
      }
      if (!revokedBy.value.trim()) {
        outcome.textContent = "未提交：撤销必须具名。";
        return;
      }
      const body = {
        reason: reason.value.trim(),
        revoked_by: revokedBy.value.trim(),
        revoked_at: null
      };
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/knowledge-candidates/${target.value}/revoke`, body);
        await reload();
        outcome.textContent = "已写入撤销回执并阻止导出。撤销不能撤回；如果此前已经有副本离开本机，本机撤销不能召回它（本服务没有传输，所以这里实际上没有发生过发送）。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何撤销。";
      } finally {
        submit.disabled = false;
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel knowledge-form" },
    el("h3", {}, "撤销与回执"),
    el(
      "p",
      { class: "view-hint" },
      "撤销只会阻止之后的导出，并留下一条本机回执；它不会改写既有裁决，也不会召回任何已经离开本机的副本。"
    ),
    el("label", {}, "候选", target),
    el("label", {}, "撤销原因", reason),
    el("label", {}, "申请人", revokedBy),
    submit
  );
}
async function knowledgePanel(projectId, tasks2) {
  const outcome = el("p", { class: "view-hint", id: "knowledge-outcome" }, "");
  const body = el(
    "div",
    { id: "knowledge-body" },
    el("p", { class: "view-loading" }, "正在读回知识候选…")
  );
  const exportPanel = knowledgeExportPanel(projectId);
  const panel = el(
    "div",
    { class: "panel", id: "knowledge-panel" },
    el("h3", {}, "知识回执与反馈（T16 / U09）"),
    el(
      "p",
      { class: "view-hint" },
      "这里读回本项目的 KnowledgeCandidate：写入固定为 PENDING_HUMAN_APPROVAL，只有下方具名的人工裁决能批准或驳回，撤销会留下本机回执。"
    ),
    el(
      "p",
      { class: "view-hint" },
      "没有建的那一半：本服务没有 ArcheAxis 传输 —— outbound.transport 是 NOT_CONNECTED，sent_count 的 0 表示从未发送，而不是一次失败的发送；export_ready 只表示本地合同允许导出，不代表送达或对方已接收。"
    ),
    body,
    outcome
  );
  const load = async () => {
    const data = await apiOrEmpty(
      `/projects/${projectId}/knowledge-candidates`,
      OFFLINE.knowledge
    );
    const shape = shapeNotice(data);
    const offline = disconnectedNotice(data);
    if (shape || offline) {
      body.replaceChildren(el(
        "p",
        { class: "error" },
        `${shape || offline}：这里的零值是占位，不是该项目的候选数。未读回时本页不提供裁决或撤销控件，避免对没有读到的记录动手。`
      ));
      return;
    }
    const rows = data.candidates.map((row, index) => knowledgeCandidateRow(
      row,
      index,
      (candidateId) => {
        void exportPanel.select(candidateId);
      }
    ));
    if (data.conflicts.length) {
      rows.push(el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `存储冲突（${data.conflicts.length}）`),
          el("small", {}, "读回仍然成功；这些是存储与合同之间的分歧，本页报告它们，但不修复、也不替服务选择一个解释。")
        )
      ));
      for (const conflict of data.conflicts) {
        rows.push(el(
          "li",
          { class: "list-item" },
          el("span", { class: "tag warn" }, en(conflict.kind ?? "未读回")),
          el("span", { class: "value-mono" }, conflict.candidate_id ?? "未读回"),
          el("small", {}, conflict.detail ?? "无可读详情")
        ));
      }
    }
    if (!rows.length) {
      rows.push(emptyLi(
        data,
        "本项目尚无知识候选",
        "记录一条候选后在此读回；未读回不等于本项目没有候选。"
      ));
    }
    const outbound = data.outbound;
    rows.push(el(
      "li",
      { class: "list-item" },
      el(
        "div",
        {},
        el("strong", {}, "本读回不说什么"),
        ...data.does_not_say.length ? data.does_not_say.map((line) => el("small", {}, line)) : [el("small", {}, "服务未给出 does_not_say，因此本页无法说明这份读回不覆盖什么。")]
      )
    ));
    body.replaceChildren(
      el(
        "p",
        { class: "view-hint" },
        `共 ${knowledgeNumber(data.candidate_count)} 条候选 · 待裁决 ${knowledgeNumber(data.pending_review_count)} · 已批准 ${knowledgeNumber(data.approved_count)} · 已驳回 ${knowledgeNumber(data.rejected_count)} · 已撤销 ${knowledgeNumber(data.revoked_count)} · 不可读取 ${knowledgeNumber(data.unreadable_count)} 条行 · 本地合同可导出 ${knowledgeNumber(data.export_ready_count)} 条。freshness 对照的 HEAD 是 ${data.head_sha ?? "UNKNOWN"}：UNKNOWN 不等于 CURRENT。`
      ),
      el(
        "p",
        { class: "muted" },
        "出站边界：",
        en(outbound.transport ?? "未读回"),
        " → ",
        en(outbound.destination ?? "未读回"),
        `；sent_count=${knowledgeNumber(outbound.sent_count)}；last_attempt_at=${outbound.last_attempt_at ?? "null"}。`,
        outbound.note ?? "服务未给出出站说明。"
      ),
      el("ul", { class: "list" }, ...rows),
      knowledgeCreateForm(projectId, data, tasks2, safeLoad, outcome),
      knowledgeReviewForm(projectId, data, safeLoad, outcome),
      knowledgeRevokeForm(projectId, data, safeLoad, outcome),
      exportPanel.element
    );
  };
  const safeLoad = async () => {
    try {
      await load();
    } catch (error) {
      body.replaceChildren(el("p", { class: "error" }, `知识回执未读回：${errMsg(error)}`));
    }
  };
  await safeLoad();
  return panel;
}
async function recordsBody(projectId) {
  const [data, runtime] = await Promise.all([
    apiOrEmpty(`/projects/${projectId}/tasks`, OFFLINE.tasks),
    apiOrEmpty(
      `/projects/${projectId}/native-runtime`,
      OFFLINE.nativeRuntime
    )
  ]);
  const runtimeUnread = shapeNotice(runtime) || disconnectedNotice(runtime);
  const wrap = el("div", {});
  const unread = shapeNotice(data);
  const offline = disconnectedNotice(data);
  const tasks2 = data.tasks;
  const counts = tasks2.reduce((acc, t) => {
    const key = taskTriage(t.attempt.state);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  wrap.replaceChildren(
    el(
      "div",
      { class: "panel" },
      el("h3", {}, `制作记录（${tasks2.length}）`),
      el(
        "p",
        { class: "view-hint" },
        unread ? `${unread}，因此这里的条数不能当作该项目的作业总数` : offline ? "作业台账未读回" : tasks2.length ? `按服务状态词分组：${Object.entries(counts).map(([k, v]) => `${TRIAGE_LABEL[k]} ${v}`).join(" · ")}。游标分页未展开：next_cursor 存在时本页会说明还有更多。` : "该项目当前没有作业记录。空列表是读回结果，不是失败，也不代表从未运行过。"
      ),
      data.next_cursor ? el(
        "p",
        { class: "muted", id: "records-more" },
        `还有更多：服务给了下一页游标 ${data.next_cursor}；本视图不自动续读，避免把未取回的条目算进分组计数。`
      ) : "",
      tasks2.length ? el("ul", { class: "list" }, ...tasks2.map((t) => taskRecordRow(projectId, t))) : el(
        "p",
        { class: "record-empty-note" },
        "R2 §7 的三条示例记录属于原型，不在这里出现：出现在读回面里的每一行都必须对应一条真实作业。"
      )
    ),
    el(
      "div",
      { class: "panel" },
      el("h3", {}, "这个入口现在能说什么、不能说什么"),
      el(
        "ul",
        { class: "list" },
        el(
          "li",
          { class: "list-item" },
          el("span", {}, "状态词"),
          el("span", { class: "tag info" }, "来自服务"),
          el("small", {}, ' attempt.state 逐词对照 config/state-vocabularies.json，OUTCOME_UNKNOWN 显示为"未知状态/待人工核对"，不并入失败。')
        ),
        el(
          "li",
          { class: "list-item" },
          el("span", {}, "领域标签"),
          el("span", { class: "tag neutral" }, "无该字段"),
          el("small", {}, " TaskRecord 不带领域；补它属 DL-FINAL-T06 的分类工作，不由界面按 kind 猜测。")
        ),
        el(
          "li",
          { class: "list-item" },
          el("span", {}, "接续到目标生成包"),
          el("span", { class: "tag ok" }, "已接线"),
          el("small", {}, " 只做地址跳转：不发出请求、不启动宿主，宿主与底图到那一页重选。简报字段不会自动变成包结构（属 DL-FINAL-T09/T10）。")
        ),
        el(
          "li",
          { class: "list-item" },
          el("span", {}, "启动 / 取消"),
          el("span", { class: "tag warn" }, "未接线"),
          el("small", {}, " 是真实宿主副作用，本会话无该授权；按钮禁用并说明原因，不画成可点。")
        )
      ),
      // DL-UI-U06: the observation half of run/observe/recover, over the tables the existing
      // action routes already write. It reads a second route, so the panel appears beside the
      // ledger rather than restating it.
      runtimeObservation(runtime, runtimeUnread),
      // DL-UI-U09: the knowledge readback plus the human decision/revocation controls that
      // already have routes and a store. Its first read also creates the knowledge tables,
      // so it is awaited here rather than racing the rest of the view.
      await knowledgePanel(projectId, tasks2)
    )
  );
  const dock = activityDock(tasks2);
  if (dock) wrap.append(dock);
  return wrap;
}
function activityDock(tasks2) {
  const live = tasks2.filter((t) => {
    const k = taskTriage(t.attempt.state);
    return k === "in_flight" || k === "needs_human";
  });
  if (!live.length) return null;
  return el(
    "div",
    {
      class: "activity-dock",
      id: "activity-dock",
      role: "status",
      "aria-label": "当前制作任务"
    },
    el("span", {}, `${live.length} 条作业仍在进行或待人工核对`),
    el("button", {
      type: "button",
      class: "secondary",
      onclick: () => {
        window.location.hash = "#/records";
      }
    }, "回到制作记录")
  );
}
function composeTargetPlan(asset, host) {
  const node = {
    id: "reference-raster",
    type: "raster",
    name: `${asset.id.slice(-8)} · ${asset.media_type}`,
    opacity: 1,
    bounds: { x: 0, y: 0, width: asset.width, height: asset.height },
    inferred: false,
    zOrder: 0,
    visible: true,
    // D02 (batch 22): this composer declares no explicit host fallback, and the
    // lowering contract refuses any node carrying `locked` ("unsupported
    // opacity/visibility/lock/blend; explicit fallback required"). Locking only the
    // Illustrator default made that host's default plan unreachable: the service
    // answered 400 INVALID_REQUEST before a job had ever been created, while
    // Photoshop passed only because the UI happened to send `false`. Both hosts now
    // compose an unlocked layer. The contract is NOT widened -- a `locked` node is
    // still refused downstream, and that refusal is pinned by a test.
    locked: false,
    blendMode: "normal",
    raster: {
      // 导入路由登记的就是这个完整 img-ID；raster.path 必须是它，不是本地路径。
      path: asset.id,
      crop: { x: 0, y: 0, width: asset.width, height: asset.height },
      alpha: 1,
      sourceMappings: []
    }
  };
  return {
    rir: {
      schemaVersion: "design-lab/reconstruction-ir/v1",
      canvas: { width: asset.width, height: asset.height, colorSpace: "srgb" },
      layers: [node]
    },
    textStyles: {}
  };
}
async function sha256Hex(bytes) {
  const digest2 = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest2)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function contentKey(parts) {
  return sha256Hex(new TextEncoder().encode(parts.join("\0")));
}
function readPlanReceipt(data) {
  return { id: data?.task?.job_id ?? "未给出任务号", state: data?.task?.state ?? "未读回" };
}
function planRefusal(error) {
  const envelope = error.serviceEnvelope;
  const code = typeof envelope?.["error"] === "string" ? envelope["error"] : "";
  if (code === "NATIVE_PLAN_IDEMPOTENCY_CONFLICT")
    return {
      // 409 is a CONFLICT, not a permission verdict: STATE_SPECS has a `conflict` kind for
      // exactly this, and `forbidden` (「无权进行」) would tell the operator to ask for access
      // when the real action is "do not reuse this key". The busy 409 below keeps `unknown`
      // because there the service decided nothing at all.
      kind: "conflict",
      title: "冲突：这个幂等键已经登记过别的内容",
      weight: "bad",
      producer: "POST /api/projects/{id}/native-plans 返回 NATIVE_PLAN_IDEMPOTENCY_CONFLICT（409）：同一把键下已有的目标包与本次提交的内容摘要不一致。",
      next: "不要换内容后复用同一个键重试——那正是这条冲突要拦的事。要么把本次改动当成新的一次排队（新键），要么放弃这次改动。服务端没有写入任何东西。"
    };
  if (code === "NATIVE_SUBMISSION_BUSY")
    return {
      kind: "unknown",
      title: "未排队：本机服务正忙",
      weight: "neutral",
      producer: "POST /api/projects/{id}/native-plans 返回 NATIVE_SUBMISSION_BUSY（409）：同一项目的上一次受理还没落账。",
      next: "这是可以重试的一次：等内容不同的排队会换键，重试同内容会沿用同一幂等键而不会产生第二份目标包。排队本身仍不等于宿主已启动。"
    };
  if (code === "NATIVE_PLAN_TOO_LARGE")
    return {
      kind: "error",
      title: "目标包超过受理上限",
      weight: "bad",
      producer: "POST /api/projects/{id}/native-plans 返回 NATIVE_PLAN_TOO_LARGE（413）：正文超过服务端 4,000,000 字节的硬上限。",
      next: "超限的是编排出来的目标包本身，不是网络。换一张更小的底图或减少节点；界面不会截断内容来凑进上限。"
    };
  if (code === "INVALID_NATIVE_KEY")
    return {
      kind: "error",
      title: "幂等键不合法",
      weight: "bad",
      producer: "POST /api/projects/{id}/native-plans 返回 INVALID_NATIVE_KEY（400）：键的形状不符合服务端要求。",
      // D01: the plan key is now the SHA-256 of (project, host, composed plan), i.e.
      // 64 lowercase hex chars -- always inside the service's allowed shape.
      next: "本页的键是 (项目 · 宿主 · 编排结果) 的 SHA-256（64 位十六进制），形状恒定合法；出现这条说明是界面自己发错了，不是用户填错，按代码排查生成处，不要让用户重填。"
    };
  if (code === "INVALID_NATIVE_PLAN")
    return {
      kind: "error",
      title: "目标包不符合合同",
      weight: "bad",
      producer: "POST /api/projects/{id}/native-plans 返回 INVALID_NATIVE_PLAN（400）：编排出的 RIR 或宿主字段没有通过合同校验。",
      next: "本页不替用户猜一个能过校验的值。核对宿主与底图是否仍在本项目的读回里；若两者都在，这是编排缺陷，按代码报修。"
    };
  if (!envelope)
    return {
      kind: "error",
      title: "请求没有到达服务端",
      weight: "bad",
      producer: `POST /api/projects/{id}/native-plans 没有拿到服务回复：${errMsg(error)}。没有回复不等于没有受理——本机可能已经写入，只是这条连接没等到答案。`,
      next: "先回「制作记录与待继续」看这次排队是否已经落账，再决定是否重试；直接重试同内容是安全的（同键），但不要在没核对前改内容重发。"
    };
  return {
    kind: "forbidden",
    title: "未受理",
    weight: "bad",
    producer: `POST /api/projects/{id}/native-plans 返回：${code || errMsg(error)}`,
    next: "按上面的原因修正目标包后重试；界面不会替你猜一个能通过校验的字段值。"
  };
}
function planComposer(projectId) {
  const hostSelect = el(
    "select",
    { class: "input", "aria-label": "目标宿主" },
    el("option", { value: "illustrator" }, "Illustrator / AI"),
    el("option", { value: "photoshop" }, "Photoshop / PSD")
  );
  const assetSelect = el(
    "select",
    { class: "input", "aria-label": "参考底图资产" },
    el("option", { value: "" }, "选择本项目已导入的资产")
  );
  const layerHost = el("div", { class: "plan-layer" });
  const preview2 = el("pre", { class: "mono plan-preview" }, "（选择资产后显示编排结果）");
  const outcome = el("div", { class: "plan-outcome" });
  const status = el(
    "p",
    { class: "view-hint", role: "status", "aria-live": "polite" },
    "提交只把目标生成包排队，不启动宿主，也不修改任何已交付版本。"
  );
  let assets = [];
  const recompute = () => {
    const asset = assets.find((a) => a.id === assetSelect.value);
    if (!asset) {
      preview2.textContent = "（还没有选择资产：没有真实底图就不编排，不给空画布填假尺寸）";
      layerHost.replaceChildren();
      return;
    }
    const composed = composeTargetPlan(asset, hostSelect.value);
    preview2.textContent = JSON.stringify(composed.rir, null, 2);
    layerHost.replaceChildren(el(
      "ul",
      { class: "list" },
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "底图 · 用户勾选，非推断"),
          el("small", {}, `${asset.id} · ${asset.media_type} · ${asset.width}×${asset.height} · 权利 ${asset.rights} · 版本 ${asset.version_id.slice(0, 12)}…`)
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "画布"),
          el("small", {}, `${String(composed.rir.canvas.width)}×${String(composed.rir.canvas.height)} · srgb（取自底图真实尺寸，不是页面臆造）`)
        )
      ),
      el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "结构 / 文字 / 路径节点"),
          el("small", {}, "本页不自动编排结构：桥已接通（POST …/assets/<img-ID>/analysis 与 `design-lab analyze` 两条生产入口），但本机没有合格的 OCR/分析后端可产出观测，把猜测画进节点就是假结构。观测由操作者提供，合格模型待 owner 裁定；文字与路径节点属 U05 剩余项与 DL-FINAL-T10。")
        )
      )
    ));
  };
  hostSelect.onchange = recompute;
  assetSelect.onchange = recompute;
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "plan-submit" },
    "排队这份目标生成包"
  );
  submit.onclick = () => {
    const asset = assets.find((a) => a.id === assetSelect.value);
    if (!asset) {
      status.textContent = "没有底图资产就不提交：本机服务要求 raster.path 指向已导入的完整 img-ID。";
      return;
    }
    submit.disabled = true;
    status.textContent = "正在提交…";
    void (async () => {
      const composed = composeTargetPlan(asset, hostSelect.value);
      try {
        const data = await api(
          `/projects/${projectId}/native-plans`,
          {
            host: hostSelect.value,
            rir: composed.rir,
            text_styles: composed.textStyles,
            idempotency_key: await contentKey([
              projectId,
              hostSelect.value,
              JSON.stringify(composed.rir),
              JSON.stringify(composed.textStyles)
            ])
          }
        );
        const receipt2 = readPlanReceipt(data);
        status.textContent = "";
        outcome.replaceChildren(
          el(
            "p",
            { class: "view-hint" },
            `已排队：${receipt2.id} · 状态 ${receipt2.state}`
          ),
          el(
            "p",
            { class: "view-hint" },
            "排队不等于完成：启动宿主与读回产物在任务面上是另一步，需要显式动作。"
          )
        );
      } catch (error) {
        status.textContent = "";
        outcome.replaceChildren(stateBlock(planRefusal(error)));
      } finally {
        submit.disabled = false;
      }
    })();
  };
  void (async () => {
    try {
      const data = await api(`/projects/${projectId}/assets`);
      assets = data.assets;
      assetSelect.replaceChildren(
        el("option", { value: "" }, "选择本项目已导入的资产"),
        ...assets.map((a) => el(
          "option",
          { value: a.id },
          `${a.id.slice(-8)} · ${a.media_type} · ${a.width}×${a.height}`
        ))
      );
      if (!assets.length) {
        assetSelect.setAttribute("disabled", "");
        status.textContent = "本项目还没有已导入资产；先在「输入与目标」导入 PNG/JPEG，没有底图就不编排。";
      }
    } catch (error) {
      assetSelect.replaceChildren(el("option", { value: "" }, "素材未读回"));
      outcome.replaceChildren(stateBlock({
        kind: "error",
        title: "素材未读回",
        weight: "bad",
        producer: `GET /api/projects/{id}/assets 返回：${errMsg(error)}`,
        next: "刷新重读；读不到资产时本页不会编排任何节点。"
      }));
    }
  })();
  return el(
    "div",
    { class: "intake-grid" },
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "目标包组成（来自已记录对象）"),
      el("label", {}, "目标宿主", hostSelect),
      el("label", {}, "底图资产", assetSelect),
      el("div", {}, layerHost),
      el(
        "p",
        { class: "uif-spec-note" },
        "编排规则只有一条：每个字段指向一条真实记录或你在本页的明确选择。权利位随资产一起显示，导入与读回不等于获得使用权。"
      )
    ),
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "提交与受理结果"),
      el("div", { class: "uif-row" }, submit),
      status,
      outcome,
      // U05 的验收写的是"普通用户无需JSON"，所以 RIR 不是这一屏的主面板：它是给要核对
      // 字节的人用的次级查看面，默认收起。内容仍然来自同一次编排，不是第二份台账。
      el(
        "details",
        { class: "plan-rir" },
        el("summary", {}, "查看将提交的 RIR（JSON，供核对）"),
        preview2
      )
    )
  );
}
async function renderPlan(target) {
  await projectPickerPanel(
    target,
    viewLabel("plan"),
    async (projectId) => planComposer(projectId),
    el(
      "p",
      { class: "view-hint" },
      "这一页替普通用户写 RIR：选择宿主与底图后，界面给出将要提交的完整目标包，你审阅的是编排结果而不是 JSON。"
    ),
    "本页会向本机服务提交一个排队任务；不启动宿主，不改动已交付版本。"
  );
}
function analysisPanel(projectId) {
  const layerHost = el("div", { class: "analysis-layer" });
  const correctionHost = el("div", { class: "analysis-correction" });
  const title = el("input", {
    class: "input",
    type: "text",
    maxlength: "120",
    id: "analysis-revision-title",
    placeholder: "修订后的方向标题"
  });
  const notes = el("input", {
    class: "input",
    type: "text",
    maxlength: "600",
    id: "analysis-revision-notes",
    placeholder: "表现备注（逗号分隔，可选）"
  });
  const colorMood = el("input", {
    class: "input",
    type: "text",
    maxlength: "120",
    id: "analysis-revision-color",
    placeholder: "色彩倾向（可选）"
  });
  const typeMood = el("input", {
    class: "input",
    type: "text",
    maxlength: "120",
    id: "analysis-revision-type",
    placeholder: "字体倾向（可选）"
  });
  const target = el(
    "select",
    { class: "input", "aria-label": "要修订的方向版本" },
    el("option", { value: "" }, "选择要修订的方向版本")
  );
  const status = el(
    "p",
    { class: "view-hint", role: "status", "aria-live": "polite" },
    "修订会追加一个新版本；被取代的旧版本只保留为历史，字节不被改写。"
  );
  const submit = el(
    "button",
    { type: "button", class: "primary-btn", id: "analysis-revise" },
    "保存为方向新版本"
  );
  const load = async () => {
    layerHost.replaceChildren(el("p", { class: "view-loading" }, "正在读回设计层…"));
    const data = await apiOrEmpty(
      `/projects/${projectId}/design-layer`,
      OFFLINE.designLayer
    );
    const layer = data.design_layer;
    const chosen = layer.chosen_direction;
    const brief = chosen ? layer.briefs.find((b) => b.brief_id === chosen.brief_id) ?? null : null;
    const binding = layer.active_binding;
    target.replaceChildren(
      el("option", { value: "" }, "选择要修订的方向版本"),
      ...layer.directions.map((d) => el(
        "option",
        { value: d.direction_id },
        `${d.title} · v${d.version}${d.superseded_by ? "（已被取代）" : " · 现行"}`
      ))
    );
    const rows = [
      el("li", { class: "list-item" }, el(
        "div",
        {},
        el("strong", {}, "现行方向"),
        el("small", {}, chosen ? `${chosen.title} · v${chosen.version} · 由 ${chosen.actor ?? "未记录操作者"} 选定` : "尚无现行方向：选择方向是人工判定，界面不替你选。")
      )),
      el("li", { class: "list-item" }, el(
        "div",
        {},
        el("strong", {}, "方法 / 偏好（方向自己的字段）"),
        el("small", {}, chosen ? `色彩 ${chosen.color_mood ?? "未声明"} · 字体 ${chosen.typography_mood ?? "未声明"} · 表现备注 ${(chosen.style_notes ?? []).join("、") || "未声明"}` : "无方向即无方法记录。")
      )),
      el("li", { class: "list-item" }, el(
        "div",
        {},
        el("strong", {}, "来源与知识引用"),
        el("small", {}, brief ? `简报《${brief.title}》v${brief.version} · 目标 ${brief.goals.join("、")} · 约束 ${brief.constraints ?? "无"} · 引用参考 ${brief.reference_asset_ids.length} 个 · spec ${brief.spec_sha256.slice(0, 12)}…` : "未读回：没有现行方向就没有可引用的简报版本。")
      )),
      el("li", { class: "list-item" }, el(
        "div",
        {},
        el("strong", {}, "设计系统契约"),
        el("small", {}, binding ? `${binding.design_system_name} · v${binding.version} · spec ${binding.spec_sha256.slice(0, 12)}… · 绑定于方向 ${binding.direction_id.slice(-8)}` + (binding.superseded_by ? "（该绑定已被更新版本取代）" : " · 现行") : "未绑定：绑定决定后续制作使用的契约，缺失时不假装沿用。")
      ))
    ];
    layerHost.replaceChildren(
      el("ul", { class: "list" }, ...rows),
      el(
        "div",
        { class: "analysis-gaps" },
        stateBlock({
          kind: "unknown",
          title: "已识别结构与推断",
          weight: "neutral",
          producer: "本页不列推断节点，缺的不是入口而是合格的观测来源：analysis/plan_to_rir 这座把平面分解 Plan 转成 RIR 节点的桥已接进两条生产入口（CLI `design-lab analyze` 与 POST …/assets/<img-ID>/analysis，均由 live HTTP 测试按 E2 实跑读回），但本机没有合格的 OCR/分析后端可产出观测（readiness 模型清单 QUALIFIED_LOCAL=0），检测推断的内容因此仍无处读回。",
          next: '接通那一半已完成；剩下的是 owner 裁定是否让某个本地模型合格，或维持"结构节点由人在目标生成包里逐项给出"。在观测有合格来源之前，本页不画任何推断节点，也不把空白读成"没有结构"。'
        }),
        capabilityCardHost("research-insights")
      ),
      ...shapeNoticeRows(data)
    );
    correctionHost.replaceChildren(
      el("label", {}, "要修订的方向版本", target),
      el("label", {}, "修订后的标题", title),
      el("label", {}, "表现备注", notes),
      el(
        "div",
        { class: "uif-row" },
        el("label", { class: "capability-filter" }, "色彩倾向", colorMood),
        el("label", { class: "capability-filter" }, "字体倾向", typeMood)
      ),
      el("div", { class: "uif-row" }, submit),
      status
    );
    submit.onclick = () => {
      if (!target.value) {
        status.textContent = "未选择方向版本：修订必须指明改的是哪一版，界面不替你挑。";
        return;
      }
      submit.disabled = true;
      status.textContent = "正在提交修订…";
      void (async () => {
        try {
          const data2 = await reviseDirection({
            owner: projectId,
            directionId: target.value,
            title: title.value,
            notes: (notes.value || "").split(",").map((n) => n.trim()).filter(Boolean),
            colorMood: colorMood.value.trim() || null,
            typeMood: typeMood.value.trim() || null
          });
          status.textContent = `已保存为版本 ${data2.direction.version}；旧版本只保留为历史。` + (data2.direction.chosen ? "选定结论随新版本带走，但设计系统绑定未跟随，需要在最新版本上重新绑定。" : "该方向未被选定，不涉及绑定。");
          await load();
        } catch (error) {
          status.textContent = "";
          layerHost.append(stateBlock({
            kind: "conflict",
            title: "修订未确认",
            weight: "bad",
            producer: `POST /api/projects/{id}/directions/{dir}/revisions 返回：${revisionHint(error)}`,
            next: "若是 STALE_REVISION，请在现行版本上重做这次修订；旧版本字节不会被改写。"
          }));
        } finally {
          submit.disabled = false;
        }
      })();
    };
  };
  void load();
  return el(
    "div",
    { class: "intake-grid" },
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "判断依据（读回，不重述）"),
      layerHost
    ),
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "本次纠正"),
      correctionHost
    )
  );
}
function capabilityCardHost(capabilityId) {
  const row = CAPABILITY_REGISTRY.find((c) => c.capabilityId === capabilityId);
  return row ? capabilityCard(row) : el("p", { class: "view-hint" }, `（能力登记表无 ${capabilityId} 这一条）`);
}
async function renderAnalysis(target) {
  await projectPickerPanel(
    target,
    viewLabel("analysis"),
    async (projectId) => analysisPanel(projectId),
    el(
      "p",
      { class: "view-hint" },
      "检查设计判断并就地纠正：这一面把方向、简报、绑定与缺口分开列出，推断内容必须标为推断，没有来源的部分直说没有来源。"
    ),
    "本页的修订会写入本机服务并追加新版本；不启动宿主，也不改已交付版本。"
  );
}
const PROMPT_TARGETS = ["image-generation", "video-generation", "3d"];
const REVERSAL_ASSET_ID = /^img-[0-9a-f]{64}$/;
function promptSourceProvenance(source) {
  if (source.kind === "stored") {
    const id2 = source.brief_id ?? source.direction_id ?? "身份未记录";
    const version = source.version === void 0 ? "版本未记录" : `v${source.version}`;
    return `存过字段原文 · ${id2} · ${version} · spec ${source.spec_sha256 ?? "未记录"}`;
  }
  if (source.kind === "framing") {
    return `本页框架句 · 规则：${source.rule ?? "未记录规则"}`;
  }
  return `来源类型 ${source.kind}（既不是 stored 也不是 framing，本页不重新标注）`;
}
function promptErrorDetail(error) {
  const envelope = error?.serviceEnvelope;
  const detail = envelope?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const lines = detail.filter((line) => typeof line === "string");
    return lines.length ? lines.join("；") : "（服务端返回了空的字段说明数组，没有给出可修正的字段）";
  }
  return "（本次回复没有携带 detail）";
}
function promptRefusal(error, route2) {
  const envelope = error.serviceEnvelope;
  const code = typeof envelope?.["error"] === "string" ? envelope["error"] : "";
  if (!envelope) {
    return stateBlock({
      kind: "error",
      title: "没有拿到服务端回复",
      weight: "bad",
      producer: `${route2} 没有返回可读的回复：${errMsg(error)}。没有回复不等于没有生成——这份文档不落库，但请求是否到达过只有服务端知道。`,
      next: "先确认本机设计服务仍在运行，再重新发起一次生成。装配是确定性的：同样的存过记录与同样的目标得到同一个 composition_id，所以重发同一份内容不会产生第二份文档。"
    });
  }
  return stateBlock({
    kind: "conflict",
    title: `未生成：${code || "服务端给出了一个本页没有名字的拒绝"}`,
    weight: "bad",
    producer: `${route2} 返回 ${code || errMsg(error)}；detail：${promptErrorDetail(error)}。本页不替你改字段来"过校验"，也不把这次拒绝显示成已生成。`,
    next: "按 detail 修正后再发起：版本已被取代就改选现行版本，方向不属于这份简报就换回它自己的方向，目标不在接受集合里就按括号里列出的族重选，观测为空就先补观测。"
  });
}
function promptHonestyBlocks(document2) {
  const unknownRows = document2.unknown.length ? document2.unknown.map((row) => el(
    "tr",
    {},
    el("th", { scope: "row" }, row.field),
    el("td", {}, row.reason)
  )) : [el("tr", {}, el(
    "td",
    { colspan: "2" },
    '这份文档没有列出任何 unknown 项；合同要求该列表非空，所以这一行应当当作缺陷去查生成处，而不是读成"没有不知道的"。'
  ))];
  return [
    el("h4", {}, "这份提示词不知道的东西（逐条带原因）"),
    el(
      "div",
      {
        class: "table-wrap",
        tabindex: "0",
        role: "region",
        "aria-label": "未知项表（可横向滚动）"
      },
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", { scope: "col" }, "字段"),
          el("th", { scope: "col" }, "为什么不知道")
        )),
        el("tbody", {}, ...unknownRows)
      )
    ),
    el("h4", {}, "这份文档没有说过的话（逐条来自服务端）"),
    ...document2.claims_not_made.map((line) => el("p", { class: "uif-spec-note" }, line)),
    el("h4", {}, "模型块（读回，不是本页的判定）"),
    el(
      "p",
      { class: "uif-spec-note" },
      `model.executed 读回为 ${String(document2.model.executed)}：没有模型运行过。model.selected 读回为 ${document2.model.selected === null ? "null（未选择任何模型）" : document2.model.selected}。合同层规定这两个字段在本仓当前能产出的每一份文档里都是这个形状，所以这里没有"已生成图像"或"模型已判定"可言。`
    ),
    el("p", { class: "uif-spec-note" }, `文档合同版本 ${document2.schemaVersion}。`)
  ];
}
function compositionReadbackPanel(readback, includeBody = true) {
  const doc = readback.document;
  const sectionRows = doc.sections.map((section2) => el(
    "tr",
    {},
    el("th", { scope: "row" }, section2.kind),
    el("td", {}, section2.text),
    el("td", {}, el("span", { class: "mono" }, promptSourceProvenance(section2.source)))
  ));
  return el(
    "div",
    { class: "row-card grid-stack" },
    el(
      "p",
      { class: "uif-spec-note" },
      "状态 ",
      en(readback.status),
      " · 文档摘要 ",
      el("span", { class: "mono" }, readback.document_sha256)
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      "装配身份 ",
      el("span", { class: "mono" }, doc.composition_id),
      "（同样的存过记录与同样的目标得到同一个 ID，所以这份读回可以重算并比对）"
    ),
    ...includeBody ? [
      el("h4", {}, "提示词正文（服务端原文）"),
      el("pre", { class: "mono plan-preview" }, doc.prompt_text)
    ] : [],
    el("h4", {}, `逐段出处（${doc.sections.length} 段）`),
    el(
      "div",
      {
        class: "table-wrap",
        tabindex: "0",
        role: "region",
        "aria-label": "提示词逐段出处表（可横向滚动）"
      },
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", { scope: "col" }, "段别"),
          el("th", { scope: "col" }, "正文"),
          el("th", { scope: "col" }, "出处（读回）")
        )),
        el("tbody", {}, ...sectionRows)
      )
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      `存过字段段落 ${doc.observed.length} 段，框架句 ${doc.framing.length} 段：前者每段带它自己那条记录的 spec_sha256，后者只带本页拥有的标注规则。`
    ),
    ...promptHonestyBlocks(doc)
  );
}
function reversalReadbackPanel(readback, includeBody = true) {
  const doc = readback.document;
  const layerRows = doc.layers.map((layer) => el(
    "tr",
    {},
    el("th", { scope: "row" }, el("span", { class: "mono" }, layer.id)),
    el("td", {}, layer.type),
    el("td", {}, layer.name),
    el("td", {}, `${layer.bounds.x}, ${layer.bounds.y} · ${layer.bounds.width}×${layer.bounds.height}`),
    el("td", {}, `${String(layer.confidence.score)} · ${layer.confidence.method}`)
  ));
  return el(
    "div",
    { class: "row-card grid-stack" },
    el(
      "p",
      { class: "uif-spec-note" },
      "状态 ",
      en(readback.status),
      " · 文档摘要 ",
      el("span", { class: "mono" }, readback.document_sha256)
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      "反推身份 ",
      el("span", { class: "mono" }, doc.reversal_id),
      " · 绑定字节 ",
      el("span", { class: "mono" }, doc.asset.sha256)
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      `观测模块 ${doc.observation.module || "（未填写）"} · 分解 ${doc.observation.decomposition_id || "未提供（服务端为本次观测派生了自己的分解身份）"} · RIR 摘要 ${doc.observation.rir_sha256} · 区域数 ` + String(doc.observation.object_count)
    ),
    ...includeBody ? [
      el("h4", {}, "反推正文（服务端原文）"),
      el("pre", { class: "mono plan-preview" }, doc.prompt_text)
    ] : [],
    el("h4", {}, `观测到的区域（${doc.layers.length} 个；置信度属于你提交的那个观测模块）`),
    el(
      "div",
      {
        class: "table-wrap",
        tabindex: "0",
        role: "region",
        "aria-label": "反推区域表（可横向滚动）"
      },
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          ...["节点 ID", "类型", "名称", "边界", "置信度 · 方法"].map((h) => el("th", { scope: "col" }, h))
        )),
        el("tbody", {}, ...layerRows)
      )
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      `绑定画布 ${doc.asset.width}×${doc.asset.height} · ${doc.asset.media_type} · 资产 ID `
    ),
    el("p", { class: "mono" }, doc.asset.id),
    ...promptHonestyBlocks(doc)
  );
}
function promptSelectPlaceholder(unread, count, noun, action) {
  return unread ? `未读回：${noun}未取回，不能断言为空` : count > 0 ? `选择${noun}（共 ${count} 项）` : `尚无${noun}：${action}`;
}
function promptReviewStateLabel(row) {
  switch (row.review_state) {
    case "ACCEPTED":
      return "已有人工接受";
    case "DECLINED":
      return "已有人工拒绝";
    case "NOT_CURRENT":
      return "签名描述的是另一份字节";
    case "UNREVIEWED":
      return "没人签过";
    default:
      return `状态未读回（${row.review_state ?? "字段缺失"}）`;
  }
}
function promptResultsBody(projectId, data, reload, flags, previousId) {
  const rows = Array.isArray(data.results) ? data.results : [];
  const offline = disconnectedNotice(data);
  function verified(row) {
    const doc = row?.document;
    return Boolean(row && !flags.resultsUnread && !offline && row.columns_match_document === true && row.executed === false && typeof row.result_id === "string" && /^(?:prompt|reversal)-[0-9a-f]{32}$/.test(row.result_id) && typeof row.content_sha256 === "string" && /^sha256:[0-9a-f]{64}$/.test(row.content_sha256) && Number.isSafeInteger(row.revision) && row.revision >= 1 && rows.filter((other) => other.result_id === row.result_id).length === 1 && doc && doc.project_id === projectId && doc.model?.executed === false && typeof doc.prompt_text === "string" && Array.isArray(doc.unknown) && Array.isArray(doc.claims_not_made) && (row.kind === "COMPOSITION" && doc.schemaVersion === "design-lab/prompt-composition/v1" && "composition_id" in doc && doc.composition_id === row.result_id && Array.isArray(doc.sections) && Array.isArray(doc.observed) && Array.isArray(doc.framing) || row.kind === "REVERSAL" && doc.schemaVersion === "design-lab/prompt-reversal/v1" && "reversal_id" in doc && doc.reversal_id === row.result_id && Array.isArray(doc.layers) && doc.asset && doc.observation));
  }
  const verifiedRows = rows.filter(verified);
  const target = el(
    "select",
    { class: "input", id: "prompt-review-result" },
    el("option", { value: "" }, rows.some(verified) ? "选择一条已存结果" : "没有可核验的固定正文"),
    ...rows.map((row) => el(
      "option",
      { value: row.result_id ?? "", disabled: verified(row) ? null : "" },
      `第 ${row.revision ?? "?"} 版 · ${row.kind ?? "类型未记录"} · ${(row.result_id ?? "身份未记录").slice(-8)} · ${promptReviewStateLabel(row)}`
    ))
  );
  const decision = el(
    "select",
    { class: "input", id: "prompt-review-decision" },
    el("option", { value: "ACCEPTED" }, "接受"),
    el("option", { value: "DECLINED" }, "拒绝")
  );
  const reviewer = el("input", {
    class: "input",
    id: "prompt-review-reviewer",
    type: "text",
    maxlength: "120",
    placeholder: "裁决人（你自己的名字，服务端要求具名）"
  });
  const note = el("textarea", { class: "input", id: "prompt-review-note", maxlength: "2000" });
  const status = el("p", { class: "view-hint", role: "status", "aria-live": "polite" }, "");
  const outcome = el("div", { class: "spaced-top" });
  const submit = el("button", {
    type: "button",
    class: "primary-btn",
    id: "prompt-review-submit",
    disabled: ""
  }, "记录人工签署");
  const preview2 = el(
    "section",
    { class: "panel", id: "prompt-fixed-preview" },
    el("p", { class: "view-hint" }, "请先选择并审阅固定结果；不会使用其他版本代替。")
  );
  function selected() {
    const matches = rows.filter((row) => row.result_id === target.value);
    return matches.length === 1 ? matches[0] : void 0;
  }
  let reviewing = false;
  const updatePreview = () => {
    const row = selected();
    submit.disabled = reviewing || !verified(row);
    if (!verified(row)) {
      preview2.replaceChildren(el("p", { class: "view-hint" }, "未读回可核验固定正文，不可签署或复制。"));
      return;
    }
    const doc = row.document;
    const copyStatus = el("p", { role: "status", class: "view-hint" });
    const copy = el("button", { class: "ghost-btn", type: "button", onclick: async () => {
      if (selected() !== row || !verified(row)) return;
      try {
        await navigator.clipboard.writeText(doc.prompt_text);
        copyStatus.textContent = "已复制所选固定版本正文，未发送至外部工具。";
      } catch (error) {
        copyStatus.textContent = "复制失败，可手动选择正文：" + errMsg(error);
      }
    } }, "复制固定正文");
    const readback = { status: "已存文档读回", document_sha256: row.content_sha256 };
    preview2.replaceChildren(
      el("div", { class: "section-head" }, el("h4", {}, `固定结果 · v${row.revision}`), copy),
      el("pre", { class: "mono plan-preview" }, doc.prompt_text),
      copyStatus,
      el(
        "details",
        { class: "advanced", id: "prompt-fixed-evidence" },
        el("summary", {}, "完整摘要、来源与证据边界"),
        "composition_id" in doc ? compositionReadbackPanel({ ...readback, document: doc }, false) : reversalReadbackPanel({ ...readback, document: doc }, false)
      )
    );
  };
  const initial = previousId === void 0 ? verifiedRows.length === 1 ? verifiedRows[0].result_id : "" : verifiedRows.some((row) => row.result_id === previousId) ? previousId : "";
  target.onchange = updatePreview;
  if (initial) {
    target.value = initial;
    updatePreview();
  }
  const reviewHistory = Array.isArray(data.reviews) ? data.reviews : null;
  const history = el(
    "details",
    { class: "advanced", id: "prompt-review-history" },
    el("summary", {}, "历史签署记录（不等同当前正文）"),
    ...reviewHistory === null || offline ? [el("p", { class: "view-hint" }, "历史签署未读回。")] : reviewHistory.length ? [el("ul", { class: "list" }, ...reviewHistory.map((row) => el("li", { class: "list-item" }, el(
      "div",
      {},
      el("strong", {}, `历史签署 #${row.review_revision ?? "?"} · ${row.decision ?? "状态未记录"}`),
      el("p", {}, `${row.reviewer ?? "裁决人未记录"} · ${row.reviewed_at ?? "时间未记录"}`),
      el("p", { class: "value-mono" }, row.result_id ?? "身份未记录"),
      el("p", { class: "value-mono" }, row.content_sha256 ?? "摘要未记录")
    ))))] : [el("p", { class: "view-hint" }, "未登记历史签署。")]
  );
  submit.onclick = () => {
    void (async () => {
      const fixed = selected();
      const who = reviewer.value.trim();
      if (reviewing || !verified(fixed)) {
        status.textContent = "未提交：所选固定正文无法核对。";
        return;
      }
      if (!who) {
        status.textContent = "未提交：裁决人未署名。服务端只接受具名的人工签署。";
        return;
      }
      const body = {
        decision: decision.value,
        reviewer: who,
        reviewer_kind: "human",
        reviewed_at: (/* @__PURE__ */ new Date()).toISOString(),
        note: note.value.trim() || null
      };
      reviewing = true;
      submit.disabled = true;
      target.disabled = true;
      status.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/prompt-results/${fixed.result_id}/review`, body);
        await reload();
        status.textContent = body.decision === "ACCEPTED" ? "已记录人工接受。接受只说明这个名字认领了这条摘要对应的字节：它没有导出、没有发送，也没有运行任何模型。" : "已记录人工拒绝。这条结果仍在库里——被拒绝本身也是留痕。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.replaceChildren(promptRefusal(
          error,
          "POST /api/projects/{id}/prompt-results/{result}/review"
        ));
        status.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何签署。";
      } finally {
        reviewing = false;
        target.disabled = false;
        submit.disabled = !verified(selected());
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel spaced-top", id: "prompt-results-panel" },
    el("h3", {}, "已存提示词结果"),
    ...flags.notice ? [el("p", { class: "view-hint" }, flags.notice)] : [],
    el(
      "p",
      { class: "view-hint" },
      `${flags.countUnread ? "结果数未读回" : `读回 ${data.result_count ?? 0} 条结果`}，${flags.acceptedUnread ? "接受数未读回" : `其中 ${data.accepted_count ?? 0} 条有人工接受`}` + (data.unreadable_count ? `；另有 ${data.unreadable_count} 行的文档读不出来` : "") + "。每条结果的身份就是文档自带的 ID：同样的存过记录与同样的目标重新装配，得到的是同一条，而不是第二份。"
    ),
    el("label", { class: "prompt-version-select" }, "固定版本", target),
    preview2,
    history,
    offline ? stateBlock({
      kind: "error",
      title: "没有读到服务端的结果清单",
      weight: "bad",
      producer: "GET /api/projects/{id}/prompt-results 没有返回可读回复。",
      next: "先确认本机设计服务仍在运行；这一面板不做本地清单，也不补一份内存里的假记录。"
    }) : el(
      "details",
      { class: "advanced", id: "prompt-all-versions" },
      el("summary", {}, "版本明细与签署状态"),
      el("div", { class: "table-wrap" }, el(
        "table",
        { class: "data" },
        el("thead", {}, el(
          "tr",
          {},
          el("th", {}, "修订"),
          el("th", {}, "类型"),
          el("th", {}, "身份尾号"),
          el("th", {}, "摘要尾号"),
          el("th", {}, "生成时间"),
          el("th", {}, "签署状态")
        )),
        el("tbody", {}, ...rows.map((row) => el(
          "tr",
          {},
          el("td", {}, String(row.revision ?? "未记录")),
          el("td", {}, row.kind ?? "未记录"),
          el("td", {}, (row.result_id ?? "未记录").slice(-8)),
          el("td", {}, (row.content_sha256 ?? "未记录").replace(/^sha256:/, "").slice(-8)),
          el("td", {}, row.created_at ?? "未记录"),
          el(
            "td",
            {},
            el("span", { lang: "en" }, row.review_state ?? "unreadable"),
            " · ",
            promptReviewStateLabel(row),
            row.review?.reviewer ? `（${row.review.reviewer} @ ${row.review.reviewed_at ?? "时间未读回"}）` : "",
            row.executed === true ? " · 这一行声称执行过模型：服务端不该发出这样的文档" : ""
          )
        )))
      ))
    ),
    ...rows.length || offline ? [] : [el(
      "p",
      { class: "view-hint" },
      flags.resultsUnread ? "results 字段未读回：这一屏不知道库里有没有结果，界面不替服务端填一个空清单。" : data.unreadable_count ? "已存结果无法核验：旧签署保留，但不可用旧版正文代替。" : '表里没有行：不是"没有可签的"，而是这台服务还没为该项目产出过提示词。'
    )],
    ...(data.does_not_say ?? []).map((line) => el("p", { class: "uif-spec-note" }, line)),
    el(
      "details",
      { class: "advanced", id: "prompt-human-signature" },
      el("summary", {}, "记录人工签署"),
      el(
        "div",
        { class: "uif-spec-block" },
        el("h3", {}, "人工签署（Human Gate 的桌面入口）"),
        el(
          "p",
          { class: "uif-spec-note" },
          '服务端只接受 reviewer_kind="human" 且具名的签署，页面因此不提供代理身份选项。名字与时间是你声称的，服务端不验证这个人是否真的看过内容；签署引用的是这条结果的 content_sha256，改了输入得到的是新文档与新摘要，旧签名不再描述现在这一份。'
        ),
        el("label", {}, "裁决", decision),
        el("label", {}, "裁决人", reviewer),
        el("label", {}, "备注（可选）", note),
        el("div", { class: "uif-row" }, submit),
        status,
        outcome
      )
    )
  );
}
async function promptIntelligencePanel(projectId) {
  const layerData = await apiOrEmpty(
    `/projects/${projectId}/design-layer`,
    OFFLINE.designLayer
  );
  const assetsData = await apiOrEmpty(
    `/projects/${projectId}/assets`,
    OFFLINE.assets
  );
  const layer = layerData.design_layer;
  const briefsUnread = Boolean(shapeFieldMissing(layerData, "design_layer.briefs") || disconnectedNotice(layerData));
  const assetsUnread = Boolean(shapeFieldMissing(assetsData, "assets") || disconnectedNotice(assetsData));
  const reversalAssets = assetsData.assets.filter((a) => REVERSAL_ASSET_ID.test(a.id));
  const resultsHost = el("div", { id: "prompt-results-host" });
  const reloadResults = async () => {
    const data = await apiOrEmpty(
      `/projects/${projectId}/prompt-results`,
      {}
    );
    const notice = shapeNotice(data);
    const previousId = resultsHost.querySelector("#prompt-review-result")?.value;
    resultsHost.replaceChildren(promptResultsBody(projectId, data, reloadResults, {
      notice,
      resultsUnread: shapeFieldMissing(data, "results"),
      countUnread: shapeFieldMissing(data, "result_count"),
      acceptedUnread: shapeFieldMissing(data, "accepted_count")
    }, previousId));
  };
  await reloadResults();
  const briefSelect = el(
    "select",
    { class: "input", id: "prompt-brief" },
    el("option", { value: "" }, promptSelectPlaceholder(
      briefsUnread,
      layer.briefs.length,
      "简报",
      "先在「输入与目标」建立这份项目的第一份简报"
    )),
    ...layer.briefs.map((brief) => el(
      "option",
      { value: brief.brief_id },
      `${brief.title} · v${brief.version} · ${brief.brief_id.slice(-8)}` + (brief.superseded_by ? "（已被取代，服务端会拒绝这次装配）" : "")
    ))
  );
  const directionSelect = el("select", { class: "input", id: "prompt-direction" });
  const targetSelect = el(
    "select",
    { class: "input", id: "prompt-target" },
    ...PROMPT_TARGETS.map((family) => el("option", { value: family }, family))
  );
  const composeOutcome = el("div", { class: "spaced-top", id: "prompt-compose-outcome" });
  const composeStatus = el("p", {
    class: "view-hint",
    id: "prompt-compose-status",
    role: "status",
    "aria-live": "polite"
  }, "");
  const composeButton = el("button", {
    type: "button",
    class: "primary-btn",
    id: "prompt-compose",
    disabled: layer.briefs.length ? null : ""
  }, "生成提示词并读回（同时存为一条可签署的结果）");
  const fillDirections = () => {
    const briefId = briefSelect.value;
    const rows = layer.directions.filter((d) => !briefId || d.brief_id === briefId);
    directionSelect.replaceChildren(
      el("option", { value: "" }, "不指定方向（只装配这份简报自己）"),
      ...rows.map((d) => el(
        "option",
        { value: d.direction_id },
        `${d.title} · v${d.version} · ${d.direction_id.slice(-8)}${d.chosen ? " · 已选定" : " · 未选定"}` + (d.superseded_by ? "（已被取代，服务端会拒绝）" : "")
      ))
    );
  };
  fillDirections();
  briefSelect.onchange = () => {
    fillDirections();
  };
  composeButton.onclick = () => {
    if (!briefSelect.value) {
      composeStatus.textContent = "未选择简报：装配必须有明确来源，界面不替你挑一份简报。";
      return;
    }
    composeButton.disabled = true;
    composeOutcome.replaceChildren();
    composeStatus.textContent = "正在提交并等待读回…";
    void (async () => {
      try {
        const readback = await api(
          `/projects/${projectId}/prompts`,
          {
            brief_id: briefSelect.value,
            direction_id: directionSelect.value || null,
            target: targetSelect.value
          }
        );
        composeStatus.textContent = "";
        composeOutcome.replaceChildren(compositionReadbackPanel(readback));
        await reloadResults();
      } catch (error) {
        composeStatus.textContent = "";
        composeOutcome.replaceChildren(promptRefusal(
          error,
          `POST /api/projects/{id}/prompts（目标 ${targetSelect.value}）`
        ));
      } finally {
        composeButton.disabled = !briefSelect.value;
      }
    })();
  };
  const assetSelect = el(
    "select",
    { class: "input", id: "prompt-reverse-asset" },
    el("option", { value: "" }, promptSelectPlaceholder(
      assetsUnread,
      reversalAssets.length,
      "可反推的图像资产",
      "先在「输入与目标」导入 PNG/JPEG；没有存过的字节就没有可绑定的反推"
    )),
    ...reversalAssets.map((a) => el(
      "option",
      { value: a.id },
      `${a.id.slice(-8)} · ${a.media_type} · ${a.width}×${a.height} · 权利 ${a.rights}`
    ))
  );
  const moduleInput = el("input", {
    class: "input",
    id: "prompt-observation-module",
    type: "text",
    maxlength: "120",
    placeholder: "观测模块名（来自你的观测来源）"
  });
  const decompositionInput = el("input", {
    class: "input",
    id: "prompt-decomposition",
    type: "text",
    maxlength: "120",
    placeholder: "decomposition_id（留空表示没有）"
  });
  const detectionsInput = el("textarea", {
    class: "input",
    id: "prompt-detections",
    rows: "10",
    spellcheck: "false",
    "aria-label": "detections 观测数组 JSON"
  }, "[]");
  const reverseOutcome = el("div", { class: "spaced-top" });
  const reverseStatus = el("p", {
    class: "view-hint",
    role: "status",
    "aria-live": "polite"
  }, "");
  const reverseButton = el("button", {
    type: "button",
    class: "primary-btn",
    id: "prompt-reverse",
    disabled: reversalAssets.length ? null : ""
  }, "按这些观测生成反推并读回");
  reverseButton.onclick = () => {
    if (!assetSelect.value) {
      reverseStatus.textContent = "未选择资产：反推必须绑定一条已存字节，界面不替你猜一张图。";
      return;
    }
    let detections;
    try {
      detections = JSON.parse(detectionsInput.value);
    } catch (error) {
      reverseStatus.textContent = `正文不是合法 JSON（界面本地检查，未提交，服务端未收到任何请求）：${errMsg(error)}`;
      return;
    }
    if (!Array.isArray(detections)) {
      reverseStatus.textContent = "detections 必须是数组（界面本地检查，未提交）：空数组由服务端作为 NO_OBSERVATIONS 拒绝，非数组由服务端作为字段校验失败拒绝，两种都不该由界面替用户改成能过校验的形状。";
      return;
    }
    reverseButton.disabled = true;
    reverseOutcome.replaceChildren();
    reverseStatus.textContent = "正在提交并等待读回…";
    void (async () => {
      try {
        const readback = await api(
          `/projects/${projectId}/assets/${assetSelect.value}/prompt-reversal`,
          {
            module: moduleInput.value,
            detections,
            decomposition_id: decompositionInput.value.trim() || null
          }
        );
        reverseStatus.textContent = "";
        reverseOutcome.replaceChildren(reversalReadbackPanel(readback));
        await reloadResults();
      } catch (error) {
        reverseStatus.textContent = "";
        reverseOutcome.replaceChildren(promptRefusal(
          error,
          "POST /api/projects/{id}/assets/{img-ID}/prompt-reversal"
        ));
      } finally {
        reverseButton.disabled = !assetSelect.value;
      }
    })();
  };
  return el(
    "div",
    { class: "grid-stack prompt-workspace" },
    el(
      "div",
      { class: "prompt-actions intake-grid" },
      el(
        "details",
        { class: "advanced", id: "prompt-compose-action" },
        el("summary", {}, "＋ 装配新提示词"),
        el(
          "div",
          { class: "uif-spec-block" },
          el("h3", {}, "装配提示词（只读已存记录）"),
          el(
            "p",
            { class: "uif-spec-note" },
            "每一句要么是某条存过字段的原文（带它自己的 spec_sha256），要么是本页的框架句（带规则名）。本页不推断画面内容：没有存过的受众、色板、情绪一律不出现在正文里，而是进 unknown 并说明为什么不知道。"
          ),
          el("label", {}, "简报", briefSelect),
          el("label", {}, "方向（可留空）", directionSelect),
          el("label", {}, "目标", targetSelect),
          el("div", { class: "uif-row" }, composeButton),
          composeStatus,
          composeOutcome
        )
      ),
      el(
        "details",
        { class: "advanced", id: "prompt-reverse-action" },
        el("summary", {}, "＋ 根据观测反推提示词"),
        el(
          "div",
          { class: "uif-spec-block" },
          el("h3", {}, "反推提示词（观测由你提供）"),
          el(
            "p",
            { class: "uif-spec-note" },
            "本仓没有合格的本地视觉后端（readiness 雷达 QUALIFIED_LOCAL=0，每条目 default_enabled 为 false），所以没有任何代码读过这些像素。正文里的文字与几何全部来自你在下面粘贴的观测，连同它们的置信度一起带出，不会被重新标注成本产品的观察。"
          ),
          el("label", {}, "资产", assetSelect),
          el("label", {}, "观测模块", moduleInput),
          el("label", {}, "detections（JSON 数组）", detectionsInput),
          el("label", {}, "decomposition_id（可留空）", decompositionInput),
          el("div", { class: "uif-row" }, reverseButton),
          reverseStatus,
          reverseOutcome
        )
      )
    ),
    resultsHost,
    el(
      "p",
      { class: "uif-spec-note" },
      "本页写两条生成路由，两条都会把产出的文档存成一条可寻址的结果：装配返回的文档由存过记录推导，重发同一份请求得到同一个 ID，因此得到的是同一条结果而不是第二份；反推返回的文档绑定该资产的 sha256 与本次观测的 RIR 摘要。两者都不含模型执行与宿主调用，人工验收是已存结果区域内另一次具名写入，不是生成这一步的副作用。"
    ),
    ...assetsData.assets.length > reversalAssets.length ? [el(
      "p",
      { class: "view-hint" },
      `本项目读回 ${assetsData.assets.length} 项资产，其中 ${reversalAssets.length} 项是这条反推路由接受的图像资产身份（img- 前缀加 64 位十六进制）；其余身份这条路由不接受，本页不列出来让人误以为可以反推。`
    )] : [],
    ...shapeNoticeRows(layerData, assetsData)
  );
}
async function renderPromptIntelligence(target) {
  await projectPickerPanel(
    target,
    viewLabel("prompt-intelligence"),
    async (projectId) => promptIntelligencePanel(projectId),
    el(
      "div",
      {},
      relatedViews("提示词工程相关入口", [["#/knowledge?scope=prompt", "提示词库 · 可复用资产与修订"], ["#/brand-systems", "查看品牌登记版本"]]),
      el("p", { class: "view-hint" }, "当前为项目提示词工程：装配、反推、固定版本与人工记录。不运行模型。")
    ),
    "本页向本机服务提交生成请求并把产出存为一条结果（只写本机状态库，不外发）；签署同样只写本机，不导出、不发送，也不修改任何已交付版本。"
  );
}
function modelPlacementLine(counts) {
  const entries = Object.entries(counts);
  return entries.length ? entries.map(([kind, value]) => `${kind} ${String(value)}`).join(" · ") : "位置分布未读回";
}
async function modelSelectionPanel(projectId, candidates) {
  const read = await apiOrEmpty(
    `/projects/${projectId}/model-selection`,
    {}
  );
  const state = read.state ?? null;
  const selection = read.selection ?? null;
  const unread = state === void 0 || state === null;
  const modelSelect = el(
    "select",
    { class: "input", id: `ms-model-${projectId}` },
    el("option", { value: "" }, candidates.length ? "选择候选（来自读回）" : "候选未读回"),
    ...candidates.map((row) => el(
      "option",
      { value: row.model_id },
      `${row.model_id} · ${row.family} · ${row.placement ?? "未记录"} · ${row.radar_state}`
    ))
  );
  const kindSelect = el(
    "select",
    { class: "input", id: `ms-kind-${projectId}` },
    el("option", { value: "" }, "谁在做这次选择（必选）"),
    el("option", { value: "human" }, "我本人（human）"),
    el("option", { value: "agent" }, "代理（agent）")
  );
  const status = el("p", { class: "view-hint", role: "status", "aria-live": "polite" }, "");
  const outcome = el("div", { class: "spaced-top" });
  const submit = async (body) => {
    const kind = kindSelect.value;
    if (!kind) {
      status.textContent = "未记录：先说明是谁在做这次选择（界面本地检查，未提交）。";
      return;
    }
    if (body.model_id === null && !body.declared_unused) {
      status.textContent = "未记录：要么选一个候选，要么显式选择「不使用」（界面本地检查，未提交）。";
      return;
    }
    status.textContent = "正在提交并等待读回…";
    outcome.replaceChildren();
    try {
      const written = await api(
        `/projects/${projectId}/model-selection/choose`,
        {
          model_id: body.model_id,
          declared_unused: body.declared_unused,
          actor: "workbench-operator",
          actor_kind: kind
        }
      );
      status.textContent = "";
      outcome.replaceChildren(el(
        "p",
        { class: "view-hint" },
        `已记录 rev${String(written.revision_count)} · ${written.replayed ? "与上一条相同，未追加新修订" : "新修订已追加"} · 状态 ` + en(String(written.state))
      ));
      outcome.append(await modelSelectionPanel(projectId, candidates));
    } catch (error) {
      status.textContent = "";
      outcome.replaceChildren(promptRefusal(
        error,
        `POST /api/projects/{id}/model-selection/choose`
      ));
    }
  };
  const chooseButton = el(
    "button",
    {
      type: "button",
      class: "primary-btn",
      id: `ms-choose-${projectId}`,
      disabled: candidates.length ? null : ""
    },
    "记录这次选择"
  );
  chooseButton.onclick = () => void submit({
    model_id: modelSelect.value || null,
    declared_unused: false
  });
  const declineButton = el("button", {
    type: "button",
    class: "ghost-btn",
    id: `ms-decline-${projectId}`
  }, "不使用模型（显式记录）");
  declineButton.onclick = () => void submit({ model_id: null, declared_unused: true });
  const stateLine = unread ? "当前选择未读回：这次 GET 没有带回 state，本页不猜。" : state === "NEVER_ASKED" ? '当前状态 NEVER_ASKED：这个项目还没人被问过，既不是"已选择不使用"，也不是"没有答案"。' : state === "DECLINED" ? `当前状态 DECLINED：操作者显式记录了「不使用」${selection ? `（rev${String(selection.revision)} · ${selection.actor_kind} · ${selection.recorded_at}）` : ""}。这是决定，不是缺数据。` : `当前状态 CHOSEN：${selection?.model_id ?? "未记录"} · rev${String(selection?.revision ?? 0)} · 由 ${selection?.actor_kind ?? "未记录"}「${selection?.actor ?? "未记录"}」记录于 ${selection?.recorded_at ?? "未记录"}。快照（选择当时目录的说法）：${selection?.snapshot?.placement ?? "未记录"} / ${selection?.snapshot?.radar_state ?? "未记录"} / ${selection?.snapshot?.machine_state ?? "未记录"} / 权重摘要 ${String(selection?.snapshot?.weights_recorded ?? 0)} 条 / qualified_local ${String(selection?.snapshot?.qualified_local ?? false)}。`;
  return el(
    "div",
    { class: "grid-stack" },
    el("p", { class: "view-hint" }, stateLine),
    ...shapeNoticeRows(read),
    ...typeof read.revision_count === "number" ? [el(
      "p",
      { class: "view-hint" },
      `决策路径共 ${String(read.revision_count)} 个修订；改主意是追加新修订，不覆盖旧决定。`
    )] : [],
    el(
      "div",
      { class: "uif-row" },
      el("label", { class: "capability-filter" }, "候选（来自读回）", modelSelect),
      el("label", { class: "capability-filter" }, "谁在做这次选择", kindSelect),
      chooseButton,
      declineButton
    ),
    status,
    outcome,
    ...Array.isArray(read.does_not_say) ? read.does_not_say.map((line) => el("p", { class: "uif-spec-note" }, line)) : []
  );
}
async function renderModelSelection(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回模型目录…"));
  const catalog = await apiOrEmpty("/models", OFFLINE.models);
  const caps = await apiOrEmpty("/capabilities", OFFLINE.capabilities);
  const env = await apiOrEmpty("/environment", OFFLINE.environment);
  const offline = Boolean(disconnectedNotice(catalog));
  const modelsUnread = offline || shapeFieldMissing(catalog, "models");
  const selectionUnread = offline || shapeFieldMissing(catalog, "selection");
  const countsUnread = offline || shapeFieldMissing(catalog, "counts");
  const families = Array.from(new Set(catalog.models.map((row) => row.family ?? ""))).filter((value) => value !== "").sort();
  const familyFilter = el(
    "select",
    {
      class: "input",
      id: "model-family",
      "aria-label": "按读回的族过滤候选"
    },
    el("option", { value: "" }, families.length ? "全部族" : "族未读回"),
    ...families.map((family) => el("option", { value: family }, family))
  );
  const modelTable = el("div", {
    class: "table-wrap",
    tabindex: "0",
    role: "region",
    "aria-label": "模型候选读回表（可横向滚动）"
  });
  const MODEL_COLUMNS = [
    "候选",
    "族",
    "来源位置",
    "radar 状态",
    "机器状态",
    "许可 · 商用位",
    "默认启用",
    "权重摘要数",
    "阻塞原因"
  ];
  const WEIGHTS_STATE_LABELS = {
    RECORDED: "已登记摘要",
    REGISTERED_NONE: "登记为空",
    UNSTATED: "未说明"
  };
  const paint2 = () => {
    const keep = familyFilter.value;
    const rows = catalog.models.filter((row) => !keep || (row.family ?? "") === keep);
    if (!rows.length) {
      modelTable.replaceChildren(el(
        "table",
        { class: "table" },
        el("tbody", {}, el("tr", {}, emptyTd(
          catalog,
          modelsUnread ? "未读回" : "本目录无模型候选行",
          modelsUnread ? "GET /api/models 没有把 models 带回来，本页不补任何名字。" : "这份读回里一行都没有；服务端在目录为空时本身会拒绝并命名原因，所以这一行值得核对生成处。",
          MODEL_COLUMNS.length
        )))
      ));
      return;
    }
    modelTable.replaceChildren(
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          ...MODEL_COLUMNS.map((h) => el("th", { scope: "col" }, h))
        )),
        el("tbody", {}, ...rows.map((row) => el(
          "tr",
          {},
          el("th", { scope: "row" }, row.model_id),
          el("td", {}, row.family ?? "未记录"),
          el("td", {}, row.placement ? en(row.placement) : "未记录"),
          el("td", {}, en(row.radar_state ?? "未记录")),
          el("td", {}, row.machine_state ? en(row.machine_state) : "未记录"),
          el("td", {}, row.license_id ?? "未记录许可"),
          el("td", {}, String(row.default_enabled)),
          el("td", {}, `${String(row.weights_recorded)} · ${row.weights_state ? WEIGHTS_STATE_LABELS[row.weights_state] ?? "未识别状态" : "未记录"}`),
          el("td", {}, row.blocking_reason ?? "（无记录）")
        )))
      )
    );
  };
  familyFilter.onchange = paint2;
  paint2();
  const endpointColumns = [
    "提供方",
    "端点引用",
    "能力（读回）",
    "local_first",
    "许可",
    "许可风险",
    "证据级"
  ];
  const endpointRows = catalog.endpoints.length ? catalog.endpoints.map((row) => el(
    "tr",
    {},
    el("th", { scope: "row" }, row.provider_id),
    el("td", {}, el("span", { class: "mono" }, row.endpoint_ref ?? "未记录")),
    el("td", {}, (row.capabilities ?? []).join("、") || "未记录"),
    el("td", {}, row.local_first === null ? "未记录" : String(row.local_first)),
    el("td", {}, row.license ?? "未记录许可"),
    el("td", {}, row.license_risk ? en(row.license_risk) : "未记录"),
    el("td", {}, row.evidence_level ? en(row.evidence_level) : "未记录")
  )) : [el("tr", {}, emptyTd(
    catalog,
    shapeFieldMissing(catalog, "endpoints") ? "未读回" : "本目录无端点行",
    shapeFieldMissing(catalog, "endpoints") ? "GET /api/models 没有把 endpoints 带回来。" : "provider 登记里没有可读的端点行。",
    endpointColumns.length
  ))];
  const cacheRoot = env.roots["model_cache"];
  const modelsInLibrary = caps.capabilities.filter((row) => row.kind === "model").length;
  const head = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "模型选择"),
      // 「不维护名单 / 不写死族名 / 不显示未读回资格」是实现约束，读者在屏上看不出差别；
      // 真正容易被误读的是最后那半句——记下选择不等于加载或发送。
      el("p", {}, "服务端登记的模型候选与可调用端点。记下选择只是记录，不代表加载或发送。")
    ),
    el("div", { class: "page-actions" })
  );
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const projectSelect = el(
    "select",
    { class: "input", id: "model-selection-project" },
    el("option", { value: "" }, projects2.projects.length ? "选择项目" : "尚无项目"),
    ...projects2.projects.map((row) => el(
      "option",
      { value: row.id },
      `${row.name} · ${row.id.slice(-8)}`
    ))
  );
  const selectionHost = el(
    "div",
    { class: "panel" },
    el("h3", {}, "本项目的选择（读回 + 记录）"),
    el("p", { class: "view-hint" }, "先选一个项目：选择是记在项目上的，不是一个全局开关。")
  );
  const loadSelection = async () => {
    if (!projectSelect.value) {
      selectionHost.replaceChildren(
        el("h3", {}, "本项目的选择（读回 + 记录）"),
        el(
          "p",
          { class: "view-hint" },
          projects2.projects.length ? "未选择项目：本页不替操作者挑一个项目来记录选择。" : "尚无项目可读回：没有项目就没有可记录选择的作用域。"
        )
      );
      return;
    }
    selectionHost.replaceChildren(
      el("h3", {}, "本项目的选择（读回 + 记录）"),
      el("p", { class: "view-loading" }, "正在读回当前选择…")
    );
    selectionHost.append(await modelSelectionPanel(projectSelect.value, catalog.models));
  };
  projectSelect.onchange = () => void loadSelection();
  void loadSelection();
  const choicePanel = el(
    "div",
    { class: "panel" },
    el("label", { class: "capability-filter" }, "项目（选择记在这个项目上）", projectSelect),
    selectionHost
  );
  const candidatePanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, `模型候选（读回 ${modelsUnread ? "未读回" : String(catalog.models.length)} 行）`),
    el(
      "p",
      { class: "view-hint" },
      countsUnread ? `${disconnectedNotice(catalog) || shapeNotice(catalog)}，所以本页不显示任何计数` : `合格本地模型 ${String(catalog.counts.qualified_local)} · default_enabled 为 true ${String(catalog.counts.default_enabled_true)} · 有权重摘要 ${String(catalog.counts.weights_recorded)} · 来源位置 ${modelPlacementLine(catalog.counts.placement)}。这些数是从登记里数出来的，不是本页判定的：本目录不为任何一行提升资格。`
    ),
    el("label", { class: "capability-filter" }, "族（取自读回值）", familyFilter),
    modelTable
  );
  const joinLine = shapeFieldMissing(catalog, "join") || offline ? "合并关系未读回：本次读回没有带回 join，所以本页不说两份清单是什么关系。" : `合并关系读回为 join.key ${catalog.join.key === null ? "null（服务端自己给的）" : catalog.join.key ?? "未记录"}。原因原文：${catalog.join.reason || "（本次读回没有带原因）"}`;
  const endpointPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, `可调用端点（读回 ${shapeFieldMissing(catalog, "endpoints") || offline ? "未读回" : String(catalog.endpoints.length)} 行）`),
    el(
      "div",
      {
        class: "table-wrap",
        tabindex: "0",
        role: "region",
        "aria-label": "可调用端点读回表（可横向滚动）"
      },
      el(
        "table",
        { class: "table" },
        el("thead", {}, el(
          "tr",
          {},
          ...endpointColumns.map((h) => el("th", { scope: "col" }, h))
        )),
        el("tbody", {}, ...endpointRows)
      )
    ),
    el("p", { class: "view-hint" }, joinLine),
    el(
      "p",
      { class: "view-hint" },
      "这两张表来自同一次 GET /api/models。把它们合成一张会造出一层数据不支持的关系，而那正是本项目点名的失败形状，所以本页永远分列。"
    )
  );
  const ruleLines = selectionUnread ? [el(
    "p",
    { class: "uif-spec-note" },
    "规则列表未读回：本次读回没有带回 selection.rules，本页不替它写规则。"
  )] : catalog.selection.rules.map((rule) => el("p", { class: "uif-spec-note" }, rule));
  const claimLines = shapeFieldMissing(catalog, "claims_not_made") || offline ? [el(
    "p",
    { class: "uif-spec-note" },
    "claims_not_made 未读回：本页不替服务端编它没说过的话。"
  )] : catalog.claims_not_made.map((line) => el("p", { class: "uif-spec-note" }, line));
  const selectionPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, "选择在这里意味着什么"),
    el(
      "p",
      { class: "view-hint" },
      selectionUnread ? `${disconnectedNotice(catalog) || shapeNotice(catalog)}，所以本页不显示 transport 或 executed 的值，也不按记忆写一个。` : '本页不锁定模型：选择是一次被记录的动作，不改变任何一行的合格状态，而本仓没有把素材送到任何地方的通道，所以这里没有"已应用"可说。'
    ),
    selectionUnread ? el(
      "p",
      { class: "view-hint" },
      "selection.mode / transport / executed 三个值本次没有读回，所以这里不显示它们，也不按仓内记忆写一个。"
    ) : el(
      "p",
      { class: "view-hint" },
      "selection.mode ",
      en(catalog.selection.mode || "未记录"),
      " · selection.transport ",
      en(catalog.selection.transport || "未记录"),
      " · selection.executed ",
      String(catalog.selection.executed),
      "（三个值都取自读回）"
    ),
    el(
      "p",
      { class: "uif-spec-note" },
      '「记录这次选择」写的是 POST /api/projects/<id>/model-selection/choose：它把"谁在什么时候选了哪个"记在**这个项目**上，提示词文档随后会原样带出这条选择（model.selected），但 model.executed 恒为 false —— 记录不等于加载、不等于推理、不等于发送。改主意是追加新修订，旧修订仍是证据。'
    ),
    el("h4", {}, "选择规则（逐条来自服务端）"),
    ...ruleLines,
    el("h4", {}, "这份目录没有说过的话（逐条来自服务端）"),
    ...claimLines
  );
  const libraryUnread = Boolean(disconnectedNotice(caps)) || shapeFieldMissing(caps, "capabilities");
  const crossPanel = el(
    "div",
    { class: "panel" },
    el("h3", {}, "旁证：能力库投影与环境路径事实"),
    el(
      "p",
      { class: "view-hint" },
      libraryUnread ? `${disconnectedNotice(caps) || shapeNotice(caps)}，所以本页不给出旁证行数` : `GET /api/capabilities 读回 ${caps.counts.total} 条，其中 kind 为 model 的 ${String(modelsInLibrary)} 条；来源标注 ${Object.entries(caps.sources).map(([key, value]) => `${key}=${value}`).join(" · ") || "未提供"}。那是同一批登记在能力库里的投影，本页用它做旁证而不是当第二个权威：服务自己的说法是 ${caps.unmeasuredMeans}。`
    ),
    el("h4", {}, "与模型有关的路径事实"),
    el(
      "p",
      { class: "view-hint" },
      "路径诊断状态 ",
      disconnectedNotice(env) || !env.status ? "未读回" : en(env.status),
      "；" + (cacheRoot && cacheRoot.path ? `模型缓存根 ${cacheRoot.path} · 归属 ${cacheRoot.ownership ?? "未记录"} · 可写 ${String(cacheRoot.writable)}` : "模型缓存根未读回：这条响应里没有可读的 model_cache，本页不猜一个路径。")
    ),
    el(
      "p",
      { class: "view-hint" },
      "本机运行、真实推理、资格判定与许可接受都在别处取证：本页不安装、不取证、不代签许可，也不把目录里的行数说成可用模型数。"
    )
  );
  target.replaceChildren(
    head,
    candidatePanel,
    endpointPanel,
    choicePanel,
    selectionPanel,
    crossPanel,
    ...shapeNoticeRows(catalog, caps, env, projects2)
  );
}
const BAND_MS = 150;
const MAGNET_PX = 3;
const TILT_DEG = 4;
function motionMode() {
  if (typeof window === "undefined" || typeof document === "undefined") return "static";
  let requested = false;
  try {
    requested = new URLSearchParams(window.location.search).get("motion") === "enhanced";
  } catch {
    requested = false;
  }
  if (!requested) return "static";
  return reducedMotion() ? "static" : "enhanced";
}
function reducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}
function move(el2, x, y, extra) {
  el2.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${extra}`;
}
function slideReveal(el2) {
  el2.style.transform = "translate3d(0,10px,0)";
  requestAnimationFrame(() => {
    el2.style.transition = `transform ${BAND_MS}ms cubic-bezier(.2,0,0,1)`;
    el2.style.transform = "";
    setTimeout(() => {
      el2.style.transition = "";
    }, BAND_MS + 40);
  });
}
const PARTICLE_COUNT = 24;
const PARTICLE_INKS = ["#EEF2F5", "#17212B"];
function seeded(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
function mountAmbientParticles(doc, live) {
  const app = doc.querySelector(".app");
  if (!app) return "no-app-host";
  const existing = doc.querySelector("canvas.motion-particles");
  const canvas = existing || doc.createElement("canvas");
  if (!existing) {
    canvas.className = "motion-particles";
    canvas.setAttribute("aria-hidden", "true");
    app.insertBefore(canvas, app.firstChild);
  }
  const box = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(box.width * dpr));
  canvas.height = Math.max(1, Math.round(box.height * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return "no-2d-context";
  const draw = (phase) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const x = (seeded(i) + phase * (0.02 + seeded(i + 99) * 0.05)) % 1;
      const y = (seeded(i + 7) + phase * 0.01) % 1;
      const r = (2 + seeded(i + 31) * 5) * dpr;
      ctx.globalAlpha = 0.1 + seeded(i + 53) * 0.12;
      ctx.fillStyle = PARTICLE_INKS[i % PARTICLE_INKS.length];
      ctx.beginPath();
      ctx.arc(x * canvas.width, y * canvas.height, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  draw(0);
  if (!live) return "static";
  const step = (now) => {
    draw(now / 12e3);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return "live";
}
function particleMode() {
  try {
    const wanted = new URLSearchParams(window.location.search).get("particles");
    if (wanted === "live" || wanted === "static") return wanted;
  } catch {
  }
  return "off";
}
const MAGNETIC_SELECTOR = ".ghost-btn,.primary-btn,.danger-btn,.stage-nav-btn,.nav button";
const TILT_SELECTOR = ".row-card,.capability-card,.panel";
const REVEAL_SELECTOR = "#tp-verdicts>*,.list-item,.row-card,.grid-stack>*";
function delegate(root, selector, onTarget, onLeave) {
  let current = null;
  let queued = false;
  let pending = null;
  const paint2 = () => {
    queued = false;
    if (!pending) return;
    onTarget(pending[0], pending[1], pending[2]);
  };
  root.addEventListener("pointermove", (event) => {
    const target = event.target && event.target.closest ? event.target.closest(selector) : null;
    const host = target;
    if (!host) {
      if (current && onLeave) onLeave(current);
      current = null;
      pending = null;
      return;
    }
    if (current !== host) {
      if (current && onLeave) onLeave(current);
      current = host;
      host.style.willChange = "transform";
    }
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height) return;
    pending = [host, event, box];
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint2);
    }
  }, { passive: true });
  root.addEventListener("pointerleave", () => {
    if (current && onLeave) onLeave(current);
    current = null;
    pending = null;
  }, { passive: true });
}
function mountEnhancedMotion(root) {
  const scope = root.body ? root : root;
  const hostsOf = (selector) => {
    try {
      return Array.from(scope.querySelectorAll(selector));
    } catch {
      return [];
    }
  };
  const mode = motionMode();
  if (mode !== "enhanced") {
    return { mode: "static", magnetic: 0, tilt: 0, revealed: 0, particles: "off" };
  }
  const doc = scope;
  try {
    doc.documentElement.dataset.motion = "enhanced";
  } catch {
  }
  delegate(doc, MAGNETIC_SELECTOR, (el2, event, box) => {
    move(
      el2,
      (event.clientX - box.left - box.width / 2) / box.width * MAGNET_PX,
      (event.clientY - box.top - box.height / 2) / box.height * MAGNET_PX,
      ""
    );
  }, (el2) => {
    move(el2, 0, 0, "");
    el2.style.willChange = "";
  });
  delegate(doc, TILT_SELECTOR, (el2, event, box) => {
    el2.style.transform = `perspective(900px) rotateX(${(-(event.clientY - box.top - box.height / 2) / box.height * TILT_DEG).toFixed(2)}deg) rotateY(${((event.clientX - box.left - box.width / 2) / box.width * TILT_DEG).toFixed(2)}deg)`;
  }, (el2) => {
    el2.style.transform = "";
    el2.style.willChange = "";
  });
  const revealed = hostsOf(REVEAL_SELECTOR);
  revealed.forEach(slideReveal);
  const wanted = particleMode();
  const particles = wanted === "off" ? "off" : mountAmbientParticles(doc, wanted === "live");
  return {
    mode,
    magnetic: hostsOf(MAGNETIC_SELECTOR).length,
    tilt: hostsOf(TILT_SELECTOR).length,
    revealed: revealed.length,
    particles
  };
}
byId("design-brief-form").onsubmit = (event) => {
  event.preventDefault();
  void submitBrief().catch((e) => setStatus(errMsg(e), true));
};
byId("brief-revision-form").onsubmit = (event) => {
  event.preventDefault();
  void submitBriefRevision().catch((e) => setStatus(errMsg(e), true));
};
byId("direction-revision-form").onsubmit = (event) => {
  event.preventDefault();
  void submitDirectionRevision().catch((e) => setStatus(errMsg(e), true));
};
byId("design-direction-form").onsubmit = (event) => {
  event.preventDefault();
  void submitDirection().catch((e) => setStatus(errMsg(e), true));
};
byId("design-system-bind").onclick = () => {
  void bindDesignSystem().catch((e) => setStatus(errMsg(e), true));
};
function devBypassEnabled() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (typeof document.querySelectorAll === "function" && document.querySelectorAll('script[src*="@vite/client"]').length > 0) return true;
  try {
    const qs = window.location.search;
    if (typeof qs === "string" && qs.includes("dev=1")) return true;
  } catch {
  }
  return false;
}
if (typeof document !== "undefined" && document.body !== void 0 && typeof window !== "undefined" && devBypassEnabled() && document.__dlShellMounted !== true) {
  document.__dlShellMounted = true;
  mountAppShell();
} else if (typeof document !== "undefined" && document.body !== void 0 && typeof window !== "undefined" && document.getElementById("login") !== null && document.__dlShellMounted !== true) {
  document.__dlShellMounted = true;
  mountAppShell();
}
if (typeof document !== "undefined" && document.body !== void 0 && devBypassEnabled()) {
  const loginEl = document.getElementById("login");
  const workspaceEl = document.getElementById("workspace");
  const connEl = document.getElementById("connection");
  if (loginEl) loginEl.hidden = true;
  if (workspaceEl) {
    workspaceEl.hidden = false;
  }
  if (connEl) connEl.textContent = "未连接 · 本地浏览模式";
}
if (typeof window !== "undefined" && document.body?.dataset.localSession === "auto" && !devBypassEnabled()) void connectLocalService();
if (typeof document !== "undefined" && document.body !== void 0) {
  mountEnhancedMotion(document);
}
