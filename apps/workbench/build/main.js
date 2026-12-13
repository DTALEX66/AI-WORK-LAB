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
const shortId = (id) => id.slice(-8);
function versionOf(id, versions) {
  const known = versions.get(id);
  return known === void 0 ? `未知版本（${shortId(id)}）` : `版本 ${known}（${shortId(id)}）`;
}
function versionState(supersededBy, versions) {
  return supersededBy === null ? "当前" : `已取代 → ${versionOf(supersededBy, versions)}`;
}
function rowButton(label, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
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
function info(id) {
  const li = document.createElement("li");
  li.id = id;
  li.className = "empty";
  li.textContent = "尚未绑定设计系统。";
  return li;
}
async function refreshDesign() {
  if (!project) return;
  const current = epoch;
  const request = ++designRequest;
  setStatus("正在读取设计层：Brief / Direction / DesignSystem…");
  const data = await api(`/projects/${project}/design-layer`).catch((error) => {
    if (current !== epoch || request !== designRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== designRequest) return;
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
function splitList(raw, maxLen, label) {
  const items = raw ? raw.split(",").map((value) => value.trim()).filter(Boolean) : [];
  if (items.some((item) => item.length > maxLen)) throw new Error(`${label}每项不能超过 ${maxLen} 个字符`);
  return items;
}
function loadBriefRevision(brief, focusForm = true) {
  revisionBriefTarget = brief;
  const boxes = Array.from(document.querySelectorAll('input[name="reference-asset"]'));
  const known = new Set(boxes.map((box) => box.value));
  for (const box of boxes) box.checked = brief.reference_asset_ids.includes(box.value);
  revisionBriefCarried = brief.reference_asset_ids.filter((id) => !known.has(id));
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
  const request = ++briefLineageRequest;
  setStatus("正在读取简报版本链…");
  const data = await api(`/projects/${owner}/briefs/${briefId}/lineage`).catch((error) => {
    if (current !== epoch || request !== briefLineageRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== briefLineageRequest) return;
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
  const request = ++directionLineageRequest;
  setStatus("正在读取方向版本链…");
  const data = await api(`/projects/${owner}/directions/${directionId}/lineage`).catch((error) => {
    if (current !== epoch || request !== directionLineageRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== directionLineageRequest) return;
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
const byId = (id) => document.getElementById(id);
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
const setStatus = (text, error = false) => {
  const el2 = byId("status");
  el2.textContent = text;
  el2.classList.toggle("error", error);
  const main = typeof document.querySelector === "function" ? document.querySelector("body > main") : null;
  if (main && main.hidden) {
    const live = document.querySelector(".sr-status");
    if (live) live.textContent = text;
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
  const generation = isWrite || options.sessionRead ? null : currentGeneration();
  const requestToken = token;
  if (generation) generation.signal.addEventListener("abort", cancel, { once: true });
  options.signal?.addEventListener("abort", cancel, { once: true });
  let response;
  let bodySeen = false;
  let status = 0;
  let value;
  try {
    response = await fetch("/api" + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + requestToken, ...body ? { "Content-Type": "application/json" } : {} },
      ...body ? { body: JSON.stringify(body) } : {},
      cache: "no-store",
      signal: controller.signal
    });
    bodySeen = true;
    status = response.status;
    value = await response.json();
    if (controller.signal.aborted) throw new Error("READ_SCOPE_ENDED");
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
    if (isWrite && options.reconcileOnTransportLoss && (!bodySeen || status >= 500 || status < 400))
      throw new WriteOutcomeUnknownError("未收到本机软件的完整回执，结果待核对。");
    if (bodySeen) {
      throw new Error(`服务回复无法解析（HTTP ${status}，${errMsg(error)}）`);
    }
    throw new Error(`无法连接本机设计服务（${errMsg(error)}）`);
  } finally {
    clearTimeout(timer);
    generation?.signal.removeEventListener("abort", cancel);
    options.signal?.removeEventListener("abort", cancel);
  }
  if (response.status === 401 && token === requestToken) dropSession();
  if (!response.ok) {
    if (isWrite && options.reconcileOnTransportLoss && status >= 500)
      throw new WriteOutcomeUnknownError("本机服务未确认此次执行结果，结果待核对。");
    if (value.error === "PROJECT_PATH_TOO_LONG")
      throw new Error("项目路径过长，Windows 无法保存。请将项目放在较短的目录后重试。");
    const failure = new Error(value.error || "SERVICE_ERROR");
    failure.serviceEnvelope = value;
    throw failure;
  }
  return value;
}
function setListNotice(listId, text) {
  const list = byId(listId);
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text;
  list.replaceChildren(li);
}
function button(list, label, action) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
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
  for (const id of [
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
    byId(id).replaceChildren();
  byId("recent-plans-info").textContent = "未选项目，因此这一列没有读过任何方案。";
  resetDesignRevision();
  for (const id of ["preview", "retry-import", "more-tasks", "more-events", "more-native"]) byId(id).hidden = true;
  byId("preview").removeAttribute("src");
  byId("preview-empty").hidden = false;
  byId("asset-info").textContent = "";
}
async function projects(options, ownsResponse = () => true) {
  const data = await api("/projects", void 0, options);
  if (!ownsResponse()) return;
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
  const request = ++eventRequest;
  if (!append) {
    eventJob = job;
    eventCursor = null;
    byId("events").replaceChildren();
    byId("more-events").hidden = true;
  }
  const data = await api(
    `/projects/${owner}/tasks/${job}/events` + (append && eventCursor !== null ? `?after=${eventCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request !== eventRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== eventRequest) return;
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
  const request = ++taskRequest;
  const data = await api(
    `/projects/${owner}/tasks` + (append && taskCursor ? `?after=${taskCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request !== taskRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== taskRequest) return;
  if (!append) byId("tasks").replaceChildren();
  for (const task of data.tasks) {
    button("tasks", `${task.kind} · ${task.state} · attempt ${task.attempt.attempt_no} · ${task.job_id.slice(-12)}`, () => loadEvents(task.job_id));
    if (task.kind.endsWith("-native") && task.attempt.state === "RECEIPTED")
      button("tasks", `导出交付包 · ${task.job_id.slice(-12)} · rights/质量待审`, () => exportBundle(task));
    if (["illustrator-native", "photoshop-native"].includes(task.kind) && task.attempt.state === "RECEIPTED")
      button("tasks", `修改对象 · ${task.job_id.slice(-12)}`, async () => {
        if (current !== epoch) return;
        patchSource = { owner, job: task.job_id, attempt: task.attempt.attempt_id };
        byId("patch-source").textContent = `来源 ${task.job_id} · ${task.attempt.attempt_id}。将在新副本修改，不覆盖原件。`;
      });
    if (task.kind.endsWith("-native") && ["PENDING", "RUNNING", "OUTCOME_UNKNOWN"].includes(task.attempt.state))
      button("tasks", `请求取消 · ${task.job_id.slice(-12)}`, () => cancelTask(task));
    if (task.kind.endsWith("-native") && task.attempt.state === "PENDING")
      button("tasks", `启动任务 · ${task.job_id.slice(-12)}`, () => startTask(task));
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
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
  if (digest !== data.bundle.sha256 || bytes.byteLength !== data.bundle.byte_size) throw new Error("BUNDLE_HASH_MISMATCH");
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
  const request = ++previewRequest;
  const data = await api(`/projects/${project}/assets/${assetId}/content`).catch((error) => {
    if (current !== epoch || request !== previewRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== previewRequest) return;
  if (!["image/png", "image/jpeg"].includes(data.asset.media_type)) throw new Error("UNSUPPORTED_PREVIEW");
  byId("preview").src = `data:${data.asset.media_type};base64,${data.content_base64}`;
  byId("preview").hidden = false;
  byId("preview-empty").hidden = true;
  byId("asset-info").textContent = `${data.asset.width} × ${data.asset.height} · rights: ${data.asset.rights} · ${data.asset.sha256}`;
}
async function refresh() {
  if (!project) return;
  const current = epoch;
  const request = ++refreshRequest;
  setStatus("正在读取项目资产与任务…");
  const result = await Promise.all([api(`/projects/${project}/assets`), tasks(), nativeAssets(), recentPlans()]).catch((error) => {
    if (current !== epoch || request !== refreshRequest) return null;
    throw error;
  });
  if (!result || current !== epoch || request !== refreshRequest) return;
  const [data] = result;
  byId("assets").replaceChildren();
  for (const asset of data.assets)
    button("assets", `${asset.width} × ${asset.height} · ${asset.media_type} · ${asset.id.slice(-10)}`, () => preview(asset.id));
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
  const request = ++plansRequest;
  let data;
  try {
    data = await api(
      `/projects/${owner}/assistance-plans?limit=${RECENT_PLANS_LIMIT}`
    );
  } catch (error) {
    if (current !== epoch || request !== plansRequest) return;
    list.replaceChildren();
    info2.textContent = `最近方案没读到：${errMsg(error)}。这不代表这个项目没有方案。`;
    return;
  }
  if (current !== epoch || request !== plansRequest || owner !== project) return;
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
  for (const id of assetIds) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.name = "reference-asset";
    box.value = id;
    box.checked = selected.has(id);
    label.append(box, document.createTextNode(" " + id));
    li.append(label);
    picker.append(li);
  }
}
function selectedReferences() {
  return Array.from(document.querySelectorAll('input[name="reference-asset"]:checked')).map((el2) => el2.value);
}
async function verifyNative(asset) {
  const current = epoch;
  const owner = project;
  const request = ++verificationRequest;
  byId("native-info").textContent = "正在读取原生文件并校验 hash…";
  const data = await api(`/projects/${owner}/native-assets/${asset.id}/verify`).catch((error) => {
    if (current !== epoch || request !== verificationRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== verificationRequest) return;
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
  const request = ++nativeRequest;
  const data = await api(
    `/projects/${owner}/native-assets` + (append && nativeCursor ? `?after=${nativeCursor}` : "")
  ).catch((error) => {
    if (current !== epoch || request !== nativeRequest) return null;
    throw error;
  });
  if (!data || current !== epoch || request !== nativeRequest) return;
  if (!append) byId("native-assets").replaceChildren();
  for (const asset of data.assets)
    button("native-assets", `校验 ${asset.kind.toUpperCase()} · v${asset.version_no} · ${asset.version_id} · 数据库记录`, () => verifyNative(asset));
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
async function connectLocalService(submittedToken = "") {
  const generation = ++connectGeneration;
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
    await projects({ sessionRead: true }, () => generation === connectGeneration && token === submittedToken);
    if (generation !== connectGeneration || token !== submittedToken) return;
    connected = true;
    byId("login").hidden = true;
    byId("workspace").hidden = false;
    byId("connection").textContent = "本机已连接";
    setStatus("选择或新建项目。");
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function")
      window.dispatchEvent(new Event("hashchange"));
    if (project) {
      resetProject();
      void Promise.all([refresh(), loadDesignSystems(), refreshDesign()]).catch((error) => setStatus(`已连接，项目读回失败：${errMsg(error)}`, true));
    }
  } catch (error) {
    if (generation !== connectGeneration || token && token !== submittedToken) return;
    dropSession();
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function")
      window.dispatchEvent(new Event("hashchange"));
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
function en(text) {
  return el("span", { lang: "en" }, text);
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
      if (live[key] === null || typeof live[key] !== "object") {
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
const blockerLabels = {
  MISSING_MATERIAL: "缺材料",
  AWAITING_DECISION: "等决策",
  EXTERNAL_DEPENDENCY: "外部依赖",
  OTHER: "其他"
};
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
const evidenceRoles = {
  historical_missing: "历史原件缺失",
  historical_unverified: "历史原件未核实",
  historical_declared: "声明为历史原件",
  current_rerun: "本次重新生成（不是历史原件）"
};
function latestOrdinaryReviewByRow(result) {
  const current = /* @__PURE__ */ new Map();
  for (const record of result.verifications ?? []) {
    const index = record.checks?.evidence_index;
    if (record.checks?.ordinary_source_review && Number.isInteger(index) && index !== void 0 && index >= 0 && index < (result.raw.evidence?.length ?? 0)) current.set(index, record);
  }
  return current;
}
const ordinaryReviewLabels = {
  SUPPORTS_CLAIM: "支持该条来源声明",
  INSUFFICIENT: "材料不足",
  CONTRADICTS_CLAIM: "所见材料与来源声明矛盾"
};
const CAD_EXPORT_HINTS = "awl:local-cad-export-hints:v1";
const pendingCadExports = /* @__PURE__ */ new Map();
try {
  const raw = sessionStorage.getItem(CAD_EXPORT_HINTS);
  const rows = raw && raw.length < 8192 ? JSON.parse(raw) : null;
  if (Array.isArray(rows)) for (const row of rows.slice(0, 8)) {
    if (Array.isArray(row) && typeof row[0] === "string" && row[0].length <= 640 && typeof row[1] === "string" && /^[0-9a-f]{32}$/.test(row[1]))
      pendingCadExports.set(row[0], { id: row[1], ready: false, restored: true });
  }
} catch {
}
function saveCadExportHints() {
  try {
    sessionStorage.setItem(CAD_EXPORT_HINTS, JSON.stringify(
      Array.from(pendingCadExports, ([scope, hint]) => [scope, hint.id])
    ));
  } catch {
  }
}
function forgetCadExportHint(scope) {
  if (pendingCadExports.delete(scope)) saveCadExportHints();
}
const awaitingNative = /* @__PURE__ */ new Map();
function startingHost(value) {
  return value === "Blender" || value === "FreeCAD" ? value : void 0;
}
const field = (name, input) => el("label", { class: "handoff-field" }, name, input);
const textBox = (placeholder, max = 2e3) => el("textarea", { placeholder, maxlength: max, rows: 2 });
const needed = (value, message) => {
  if (!value.trim()) throw new Error(message);
  return value.trim();
};
const section = (label, ...nodes) => el("section", { class: "handoff-card" }, el("h3", {}, label), ...nodes);
const fold = (label, ...nodes) => el("details", { class: "handoff-card" }, el("summary", {}, label), ...nodes);
const option = (value, label) => el("option", { value }, label);
const pageLink = (project2, task = "", create = false) => "#/handoffs?" + new URLSearchParams({
  project: project2,
  ...task ? { task } : {},
  ...create ? { create: "1" } : {}
}).toString();
const recordLink = (project2, record) => "#/handoffs?" + new URLSearchParams({ project: project2, record }).toString();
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
  const current = task.results.find((result) => result.attempt_id === attempt?.attempt_id);
  const change = current?.verifications.filter((row) => row.checks?.revision_requested).at(-1);
  const technical = current?.verifications.filter((row) => row.axis === "technical").at(-1);
  const finished = taskIsClosed(task);
  let nextStep = "查看当前尝试的记录。";
  if (finished) nextStep = "可查看历次交付。";
  else if (change) nextStep = "根据退回意见，生成下一轮任务包。";
  else if (current && technical?.outcome === "FAIL") nextStep = "查看核验失败原因，再决定复核或退回修改。";
  else if (current && technical?.outcome !== "PASS") nextStep = "运行当前返回版本的技术核验。";
  else if (current && task.acceptance.professional_required) nextStep = "登记评阅人的签字，或退回修改。";
  else if (!attempt || attempt.execution_state === "PREPARED") nextStep = "生成任务包，准备人工交接。";
  else if (attempt.execution_state === "WAITING_HANDOFF") nextStep = "下载任务包，交给执行者后确认交接。";
  else if (attempt.execution_state === "HANDOFF_DECLARED") nextStep = "收到原件后，导入文件并填写交付说明。";
  return { attempt, current, change, technical, finished, nextStep };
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
const queueLabels = {
  all: "本页全部",
  takeover: "项目接手建议",
  authorize: "待授权",
  handoff: "待准备或交接",
  awaiting_ack: "接收回应未登记",
  awaiting_result: "已登记回应，待收结果",
  external: "其他交接待回执",
  review: "待核验",
  rework: "待复核或返工",
  overdue: "跟进已逾期",
  today_follow: "截至今天需跟进",
  local_blocked: "有本机阻塞",
  closed: "已结束",
  stopped: "已停止跟进（未验收）",
  unknown: "状态未确认"
};
const isQueuePhase = (value) => typeof value === "string" && value !== "all" && Object.hasOwn(queueLabels, value);
function governanceQuery(params) {
  const projects2 = params.getAll("governanceProject"), actions = params.getAll("governanceAction");
  return projects2.length === 1 && /^[a-f0-9]{32}$/.test(projects2[0]) && actions.length === 1 && isQueuePhase(actions[0]) ? { project: projects2[0], action: actions[0] } : null;
}
const governanceParams = (query) => new URLSearchParams({
  governanceProject: query.project,
  governanceAction: query.action
});
const governanceLink = (query) => "#/current-work" + (query ? "?" + governanceParams(query).toString() : "");
function linkedDependency(task, attempt, blocker, observe) {
  const dependency = blocker.dependency_task_id;
  if (blocker.decision !== "SET" || blocker.category !== "EXTERNAL_DEPENDENCY" || !dependency || !/^[a-f0-9]{32}$/.test(dependency) || dependency === task.task_id) return [];
  const details = el("div", { "aria-live": "polite" });
  const read = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
    read.disabled = true;
    details.textContent = "正在读回该依赖任务…";
    observe?.(null);
    const get = (id, basis = false) => api("/v1/tasks/" + encodeURIComponent(id) + (basis ? "?view=ordinary-dependency-basis" : ""));
    const valid = (origin) => origin.task_id === task.task_id && origin.project_id === task.project_id && origin.lifecycle === "ACTIVE" && origin.current_attempt_id === attempt.attempt_id && origin.attempts.some((a) => a.attempt_id === attempt.attempt_id && a.revision === attempt.revision && a.ordinary_blockers?.at(-1)?.dependency_task_id === dependency);
    try {
      const [fresh, target] = await Promise.all([get(task.task_id), get(dependency, !!observe)]);
      if (!valid(fresh) || target.task_id !== dependency || target.project_id !== task.project_id || !isWorkRecord(target) || !Object.hasOwn(lifecycleLabels, target.lifecycle)) throw new Error();
      let progress = lifecycleLabels[target.lifecycle];
      const targetAttempt = target.attempts?.find((a) => a.attempt_id === target.current_attempt_id);
      const targetBlocker = targetAttempt?.ordinary_blockers?.at(-1);
      if (target.lifecycle === "ACTIVE") {
        if (!targetAttempt && target.current_attempt_id) throw new Error();
        if (targetBlocker?.decision === "SET" && targetBlocker.binding_sha256 === targetAttempt?.pack_ref?.binding_sha256)
          progress = "依赖自身仍有本机阻塞";
        else if (targetAttempt?.execution_state === "RESULT_RECEIVED") progress = "已登记依赖结果，尚未确认完成";
        else progress = "仍在跟进，尚未确认完成";
      }
      if (target.lifecycle === "ARCHIVED") progress = "已归档，不等于依赖已解决";
      if (target.lifecycle === "COMPLETED") {
        const support = await api("/v1/tasks/" + dependency + "/completion");
        progress = support?.supported === true ? "完成依据已确认" : "历史完成 · 当前完成依据不足";
        if (!valid(await get(task.task_id))) throw new Error();
      }
      if (observe) {
        if (!target.dependency_basis_sha256 || !/^[a-f0-9]{64}$/.test(target.dependency_basis_sha256)) throw new Error();
        observe(target.dependency_basis_sha256);
      }
      details.replaceChildren(
        el("a", { href: recordLink(task.project_id, target.task_id) }, target.title),
        el("p", {}, "依赖任务：" + progress + "。此处只读，不表示当前任务已经解阻塞。")
      );
    } catch {
      details.textContent = "依赖或本轮记录已变化，或未确认属于本项目；请刷新后重新核对。";
    } finally {
      read.disabled = false;
    }
  } }, "查看依赖任务当前状态");
  return [el("p", {}, "已关联同项目依赖。依赖结束也不会自动解除本轮阻塞。"), read, details];
}
function dueThroughToday(due, now) {
  const parts = /^([0-9]{4}-[0-9]{2}-[0-9]{2})T[0-9]{2}:[0-9]{2}([+-])([0-9]{2}):(00|15|30|45)$/.exec(due?.due_local ?? "");
  if (!parts || due?.decision !== "SET" || !due.due_utc || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(due.due_utc)) return void 0;
  const stamp = Date.parse(due.due_utc);
  const offset = (Number(parts[3]) * 60 + Number(parts[4])) * (parts[2] === "-" ? -1 : 1);
  if (!Number.isFinite(stamp) || Date.parse(due.due_local) !== stamp || offset < -720 || offset > 840) return void 0;
  const today = new Date(now + offset * 6e4).toISOString().slice(0, 10);
  return parts[1] <= today ? stamp : void 0;
}
function resolveTakeoverBasis(task, kind, seenAt) {
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  if (task.lifecycle !== "ACTIVE" || !attempt || attempt.pack_ref?.flavor !== "ordinary_work_brief") return null;
  const binding = attempt.pack_ref.binding_sha256;
  if (!binding) return null;
  if (kind === "today_follow") {
    const hand = attempt.handoff, due = hand?.local_follow_ups?.at(-1);
    const deadline = dueThroughToday(due, seenAt);
    if (attempt.execution_state !== "HANDOFF_DECLARED" || hand?.binding_sha256 !== binding || hand.local_withdrawal || !hand.declared_at || !hand.claimed_recipient || deadline === void 0) return null;
    const ack = hand.recipient_acknowledgment;
    if (ack && (ack.evidence_status !== "USER_REPORTED" || ack.recorded_by !== "local-session" || !ack.recorded_at || ack.recipient !== hand.claimed_recipient || ack.binding_sha256 !== binding || ack.declaration_at !== hand.declared_at || ack.recipient_identity_verified !== false || ack.recipient_signature_verified !== false)) return null;
    return [
      el("h4", {}, deadline <= seenAt ? "本轮跟进已逾期" : "本轮跟进今天到期"),
      el("p", {}, "登记跟进时间：", el("time", { datetime: due.due_utc }, due.due_local.replace("T", " "))),
      el("p", {}, "声明交接对象：" + hand.claimed_recipient + "（未验证身份）"),
      ...hand.actor ? [el("small", {}, "声明登记者：" + hand.actor)] : [],
      el("p", {}, ack ? "已登记接收回应，目前等待结果回执；收到再登记。" : "接收回应尚未登记，先人工核对是否已见回应；不要凭此推定对方已收到。")
    ];
  }
  if (kind === "followup") {
    const declaration = attempt.handoff, due = declaration?.local_follow_ups?.at(-1);
    if (attempt.execution_state !== "HANDOFF_DECLARED" || declaration?.binding_sha256 !== binding || declaration.local_withdrawal || due?.decision !== "SET" || !due.due_local || !due.due_utc || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(due.due_utc) || !(Date.parse(due.due_utc) <= seenAt)) return null;
    return [el("h4", {}, "本轮跟进已逾期"), el(
      "p",
      {},
      "登记的本机跟进时间：",
      el("time", { datetime: due.due_utc }, due.due_local.replace("T", " "))
    ), el("small", {}, "登记时间：" + due.recorded_at)];
  }
  if (kind === "blocker") {
    const blocker = attempt.ordinary_blockers?.at(-1);
    if (!["WAITING_HANDOFF", "HANDOFF_DECLARED", "RESULT_RECEIVED"].includes(attempt.execution_state) || blocker?.decision !== "SET" || blocker.binding_sha256 !== binding || !blocker.category || !Object.hasOwn(blockerLabels, blocker.category)) return null;
    return [el("h4", {}, blockerLabels[blocker.category]), el("p", {}, blocker.reason), el("small", {}, "登记时间：" + blocker.recorded_at), ...linkedDependency(task, attempt, blocker)];
  }
  const result = task.results.filter((row) => row.attempt_id === attempt.attempt_id).at(-1);
  if (attempt.execution_state !== "RESULT_RECEIVED" || result?.raw.schema !== "awl/ordinary-receipt/v1") return null;
  const conflicts = [...latestOrdinaryReviewByRow(result)].filter(([, review]) => review.checks.ordinary_source_review === "CONTRADICTS_CLAIM");
  if (kind === "conflict" && !conflicts.length || kind === "receipt" && conflicts.length) return null;
  return [
    el("h4", {}, kind === "conflict" ? "本轮来源矛盾声明" : "本轮回执 · 来源待核验"),
    el("p", {}, result.raw.summary || "未提供结果说明。"),
    el("small", {}, "回执 SHA-256：" + result.content_sha256),
    ...conflicts.length ? [el("ul", {}, ...conflicts.map(([index, review]) => el(
      "li",
      {},
      el("strong", {}, "证据 " + (index + 1) + " · " + result.raw.evidence[index].label),
      el("p", {}, review.detail),
      el("small", {}, "复核记录：" + review.verification_id)
    )))] : []
  ];
}
function takeoverToken(task, kind, seenAt) {
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  if (!attempt || !resolveTakeoverBasis(task, kind, seenAt)) return null;
  return [task.task_id, attempt.attempt_id, task.revision, attempt.revision, kind].join(".");
}
function renderTakeoverBasis(task, params, workControls) {
  const tokens = params.getAll("takeoverBasis");
  if (!tokens.length) return null;
  const governance = governanceQuery(params);
  const match = tokens.length === 1 && /^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.(followup|today_follow|blocker|conflict|receipt)$/.exec(tokens[0]);
  const kind = match ? match[1] : null;
  const now = Date.now();
  const evidence = governance?.project === task.project_id && (governance.action === "takeover" || governance.action === "local_blocked" && kind === "blocker" || governance.action === "today_follow" && kind === "today_follow") && kind && takeoverToken(task, kind, now) === tokens[0] ? resolveTakeoverBasis(task, kind, now) : null;
  const round = task.attempts.findIndex((row) => row.attempt_id === task.current_attempt_id) + 1;
  return el(
    "section",
    { class: "handoff-card", "aria-label": "接手依据", tabindex: "-1" },
    el("h3", {}, "接手依据"),
    ...evidence ? [
      el("small", {}, "第 " + round + " 轮 · 当前记录"),
      ...evidence,
      el("p", {}, "仅供人工核对，不登记交接、不执行或判定验收。"),
      ...kind === "today_follow" && workControls ? [el("button", { type: "button", class: "ghost-btn", onclick: () => {
        const options = workControls.querySelector("details[data-today-followup]");
        if (options) {
          options.open = true;
          options.querySelector("summary")?.focus();
        }
      } }, "查看本轮跟进选项")] : []
    ] : [el("p", {}, "原队列依据已变化，或链接不属于本任务当前轮。未定位旧依据；请返回项目治理重新查找。")]
  );
}
function ordinaryStoppedBasis(task) {
  if (task.kind !== "work" || task.lifecycle !== "ARCHIVED") return null;
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  const result = task.results.at(-1);
  if (attempt?.execution_state !== "RESULT_RECEIVED" || attempt.pack_ref?.flavor !== "ordinary_work_brief" || result?.attempt_id !== attempt.attempt_id || result.raw.schema !== "awl/ordinary-receipt/v1" || !Array.isArray(result.raw.evidence) || !Array.isArray(result.verifications)) return null;
  const decision = result.verifications.filter((row) => row.checks?.ordinary_disposition).at(-1);
  if (decision?.checks.ordinary_disposition !== "STOP_WITHOUT_ACCEPTANCE") return null;
  const reviews = latestOrdinaryReviewByRow(result);
  const missing = result.raw.evidence.filter((row) => row.role === "historical_missing" || row.role === "historical_unverified").length;
  const conflicts = [...reviews.values()].filter((row) => row.checks.ordinary_source_review === "CONTRADICTS_CLAIM").length;
  const unread = result.raw.evidence.length - reviews.size;
  const token2 = [
    task.task_id,
    attempt.attempt_id,
    task.revision,
    attempt.revision,
    result.result_id,
    decision.verification_id,
    result.verifications.at(-1)?.verification_id
  ].join(".");
  return { attempt, result, decision, missing, conflicts, unread, token: token2 };
}
function selectedStoppedBasis(task, params) {
  const values = params.getAll("restoreFromStop");
  const scope = governanceQuery(params);
  if (values.length !== 1 || scope?.project !== task.project_id || scope.action !== "stopped" || params.has("takeoverBasis") || params.has("governanceEvidence") || !/^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.[a-f0-9]{32}\.[a-f0-9]{32}\.[a-f0-9]{32}$/.test(values[0])) return null;
  const basis = ordinaryStoppedBasis(task);
  return basis?.token === values[0] ? basis : null;
}
function ordinaryEvidenceReadback(task) {
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  if (task.lifecycle !== "ACTIVE" || attempt?.execution_state !== "RESULT_RECEIVED" || attempt.pack_ref?.flavor !== "ordinary_work_brief") return null;
  const result = task.results.filter((row) => row.attempt_id === attempt.attempt_id).at(-1);
  if (result?.raw.schema !== "awl/ordinary-receipt/v1" || !Array.isArray(result.raw.evidence) || !Array.isArray(result.verifications) || result.raw.evidence.length > 32) return null;
  const reviews = latestOrdinaryReviewByRow(result);
  const lastByte = /* @__PURE__ */ new Map();
  for (const record of result.verifications) {
    const index = record.checks?.evidence_index;
    if (typeof record.checks?.ordinary_byte_match === "boolean" && Number.isInteger(index)) lastByte.set(index, record);
  }
  const marker = [
    task.task_id,
    attempt.attempt_id,
    task.revision,
    attempt.revision,
    result.result_id,
    result.verifications.at(-1)?.verification_id ?? "none"
  ].join(".");
  return result.raw.evidence.map((row, index) => ({
    row,
    index,
    review: reviews.get(index),
    byte: lastByte.get(index),
    token: marker + "." + index,
    receipt: result.content_sha256,
    resultId: result.result_id
  }));
}
const evidenceStatus = (entry) => entry.review?.checks?.ordinary_source_review ? "人工声明：" + ordinaryReviewLabels[entry.review.checks.ordinary_source_review] : "还没有人工来源复核";
const byteStatus = (entry) => entry.byte ? "字节核对" + (entry.byte.checks.ordinary_byte_match ? "一致" : "不一致") : "未核对文件字节";
function exactSampleMismatch(entry) {
  const checked = entry.byte;
  const observed = checked?.checks.observed_sha256;
  return checked?.checks.ordinary_byte_match === false && checked.subject_fingerprint === entry.receipt && checked.checks.declared_sha256 === entry.row.sha256 && /^[0-9a-f]{64}$/.test(entry.row.sha256 ?? "") && typeof observed === "string" && /^[0-9a-f]{64}$/.test(observed) && observed !== entry.row.sha256;
}
function selectedGovernanceEvidence(task, params) {
  const tokens = params.getAll("governanceEvidence");
  const query = governanceQuery(params);
  const valid = tokens.length === 1 && !params.has("takeoverBasis") && !params.has("restoreFromStop") && /^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.[a-f0-9]{32}\.(?:[a-f0-9]{32}|none)\.(?:[0-9]|[12][0-9]|3[01])$/.test(tokens[0]);
  if (!valid || query?.project !== task.project_id || !["review", "takeover"].includes(query.action)) return void 0;
  const entry = ordinaryEvidenceReadback(task)?.find((row) => row.token === tokens[0]);
  return entry && (query.action === "review" || exactSampleMismatch(entry)) ? entry : void 0;
}
function renderGovernanceEvidence(params, entry, returnToTask) {
  if (!params.has("governanceEvidence")) return null;
  return el(
    "section",
    { class: "handoff-card", "aria-label": "本轮证据定位", tabindex: "-1" },
    el("h3", {}, "本轮证据定位"),
    ...entry ? [
      el("h4", {}, "证据 " + (entry.index + 1) + " · " + entry.row.label),
      el("p", {}, evidenceRoles[entry.row.role] ?? "来源类型未读回"),
      el("p", {}, byteStatus(entry)),
      el("p", {}, evidenceStatus(entry)),
      ...entry.row.reason ? [el("p", {}, entry.row.reason)] : [],
      ...entry.row.source_event ? [el("p", {}, "声明出处：" + entry.row.source_event)] : [],
      ...entry.review ? [el("p", {}, entry.review.detail)] : [],
      el("small", {}, "回执 SHA-256：" + entry.receipt),
      el("p", {}, "仅供核对：文件字节、来源声明和工程验收是不同事项。"),
      ...!entry.row.sha256 ? [el("p", {}, "本条证据未登记文件摘要，不提供字节核对。")] : []
    ] : [el("p", {}, "原待核验证据已变化或不属于本任务当前轮。请返回项目治理重新查找；未定位旧证据。")],
    el("a", { href: returnToTask }, "打开任务的当前记录")
  );
}
function nativeReviewSignal(task) {
  if (task.kind !== "design" || task.lifecycle !== "ACTIVE") return null;
  const attempt = task.attempts.find((row) => row.attempt_id === task.current_attempt_id);
  if (attempt?.execution_state !== "RESULT_RECEIVED" || attempt.pack_ref?.flavor !== "design_task_pack") return null;
  const result = task.results.filter((row) => row.attempt_id === attempt.attempt_id).at(-1);
  const native = result?.raw.returnedNative, receipt = result?.raw.controlReceipt;
  const host = receipt?.host;
  if (!result || !native || !result.raw.returnedAsset || !Array.isArray(result.verifications) || !receipt || receipt.result_sha256 !== native.sha256 || !/^sha256:[a-f0-9]{64}$/.test(native.sha256) || !["Blender", "FreeCAD", "Inkscape"].includes(host ?? "")) return null;
  if (result.verifications.some((v) => v.checks?.revision_requested)) return null;
  const technical = result.verifications.filter((v) => v.axis === "technical").at(-1);
  const professional = result.verifications.filter((v) => v.axis === "professional").at(-1);
  let label, next;
  if (technical?.outcome === "FAIL") {
    label = "上次技术核验失败";
    next = "查看原因和这一版原件，再决定复核或退回。";
  } else if (technical?.outcome === "BLOCKED" || technical?.outcome === "PASS" && technical.current_validity !== "CURRENT") {
    label = "当前技术依据未确认";
    next = "核对这一版绑定与报告，再决定是否重新核验。";
  } else if (technical?.outcome !== "PASS") {
    label = "本轮原件待技术核验";
    next = "打开这一版原件，人工选择是否运行技术核验。";
  } else if (task.acceptance.professional_required && professional?.outcome !== "PASS") {
    label = "本轮原件待人工审阅";
    next = "技术核验已登记通过；先查看原件，再由实际评阅人决定是否退回或办理验收。";
  } else return null;
  const token2 = [
    task.task_id,
    attempt.attempt_id,
    task.revision,
    attempt.revision,
    result.result_id,
    result.verifications.at(-1)?.verification_id ?? "none"
  ].join(".");
  return { attempt, result, native, host, label, next, technical, token: token2, version: task.results.indexOf(result) + 1 };
}
function nativeReviewQueue(projects2) {
  const registered = projects2.filter((row) => row.source === "design");
  const select = el("select", {}, option("", "选择设计项目"), ...registered.map((row) => option(row.project_id, row.display_name)));
  const status = el("p", { role: "status" }), readout = el("div");
  let tasks2 = null, checked = 0, unread = 0, busy2 = false;
  let records = [];
  const run = el("button", { type: "button", class: "ghost-btn", onclick: () => void read(false) }, "查看项目原件待审");
  const more = el("button", { type: "button", class: "ghost-btn", onclick: () => void read(true) }, "继续查该项目原件");
  const pageHash = new URLSearchParams(window.location.hash.split("?")[1]);
  const restored = pageHash.getAll("nativeReviewProject");
  if (restored.length === 1 && registered.some((row) => row.project_id === restored[0])) select.value = restored[0];
  function update() {
    select.disabled = busy2;
    run.disabled = busy2 || !select.value;
    more.hidden = !tasks2 || checked >= tasks2.length;
    more.disabled = busy2;
  }
  function clear() {
    tasks2 = null;
    records = [];
    checked = unread = 0;
    readout.replaceChildren();
    status.textContent = "";
    update();
  }
  select.onchange = clear;
  update();
  async function read(resume) {
    const pid = select.value;
    if (busy2 || !registered.some((row) => row.project_id === pid)) return;
    if (!resume) clear();
    busy2 = true;
    update();
    status.textContent = "正在读回本项目本轮原件…";
    try {
      if (tasks2 === null) {
        const scoped = await api("/v1/tasks?project_id=" + encodeURIComponent(pid));
        if (!Array.isArray(scoped?.tasks) || scoped.tasks.some((row) => row.project_id !== pid || !/^[a-f0-9]{32}$/.test(row.task_id)) || new Set(scoped.tasks.map((row) => row.task_id)).size !== scoped.tasks.length) throw new Error();
        tasks2 = scoped.tasks.filter((row) => row.kind === "design" && !taskIsClosed(row));
      }
      const stop = Math.min(checked + 32, tasks2.length);
      while (checked < stop) {
        const part = tasks2.slice(checked, Math.min(checked + 8, stop));
        const results = await Promise.all(part.map(async (row) => {
          try {
            const task = await api("/v1/tasks/" + encodeURIComponent(row.task_id));
            if (task.task_id !== row.task_id || task.project_id !== pid || task.kind !== "design" || !Object.hasOwn(lifecycleLabels, task.lifecycle) || !Array.isArray(task.results) || !Array.isArray(task.attempts) || task.current_attempt_id && !task.attempts.some((a) => a.attempt_id === task.current_attempt_id)) throw new Error();
            return { row, signal: nativeReviewSignal(task) };
          } catch {
            return null;
          }
        }));
        for (const record of results) {
          if (!record) unread++;
          else if (record.signal) records.push({ title: record.row.title, id: record.row.task_id, signal: record.signal });
        }
        checked += part.length;
      }
      status.textContent = "已检查 " + checked + " / " + tasks2.length + " 个未结束的设计任务；未检查 " + (tasks2.length - checked) + " 个，未确认 " + unread + " 个。当前已找到 " + records.length + " 份待处理原件。";
      readout.replaceChildren(...records.length ? [
        el(
          "ul",
          { class: "list", "aria-label": "当前设计原件待办" },
          ...records.slice(0, 64).map(({ title, id, signal }) => el(
            "li",
            { class: "list-item" },
            el(
              "div",
              {},
              el("strong", {}, title),
              el("small", {}, signal.host + " · 原件版本 v" + signal.version + " · " + signal.label),
              el("small", {}, signal.next)
            ),
            el("a", {
              href: pageLink(pid, id) + "&nativeReview=" + encodeURIComponent(signal.token),
              "aria-label": "定位本轮设计原件 · " + title
            }, "定位本轮原件")
          ))
        ),
        ...records.length > 64 ? [el("p", {}, "只展示前 64 份；其他记录仍可在项目任务中逐一查看。")] : []
      ] : [el("p", {}, "在已检查的记录中，没有确认需要处理的原件。")]);
    } catch {
      clear();
      status.textContent = "项目任务未完整读回，不能报告没有待处理原件。";
    } finally {
      busy2 = false;
      update();
    }
  }
  return el(
    "section",
    { class: "panel", "aria-label": "项目设计原件待审" },
    el("h3", {}, "项目设计原件待审"),
    el("p", {}, "查看当前已收回的 Blender、FreeCAD 和 Inkscape 原件。还没有产物或已退回的历史版不作为待审；每次最多检查 32 条，不运行软件、不验收。"),
    field("原件待审项目", select),
    run,
    more,
    status,
    readout
  );
}
async function renderGovernanceLedger() {
  const entryHash = window.location.hash;
  const restored = entryHash.split("?")[0] === "#/current-work" ? governanceQuery(new URLSearchParams(entryHash.split("?")[1])) : null;
  const body = el("div", { "aria-busy": "true" });
  const view = el(
    "section",
    { class: "panel", "aria-label": "工作流治理" },
    el("h3", {}, "工作流治理"),
    el("p", {}, "普通工作、维护和改进的治理待办。由你决定怎么处理；这里不会执行任务或发送交接。"),
    body
  );
  try {
    let takeover = function(row) {
      if (row.phase === "unknown" || row.phase === "closed") return null;
      if (row.overdueAt !== void 0) return { rank: 1, basis: "followup", reason: "本机跟进已逾期，先核对该轮实际进展" };
      if (row.blockerCategory === "AWAITING_DECISION") return { rank: 2, basis: "blocker", reason: "本轮明确等人工决策，打开任务查看需要决定什么" };
      if (row.sourceConflict) return { rank: 3, basis: "conflict", reason: "本轮有来源异议，先核对回执和证据" };
      if (row.byteMismatch) return { rank: 3, reason: "本轮所选文件字节不一致，先核对所选样本与本轮声明" };
      if (row.phase === "rework") return { rank: 3, reason: "核验或任务包有问题，先确认卡点和是否需要返工" };
      if (row.phase === "review") return { rank: 4, basis: "receipt", reason: "本轮结果已收，待核验证据" };
      if (row.blocked) return { rank: 5, basis: "blocker", reason: "本轮有人工阻塞，先核对卡点和解除条件" };
      if (row.phase === "authorize") return { rank: 6, reason: "尚待授权，只能查看和核对已有授权" };
      if (row.phase === "handoff") return { rank: 7, reason: "待准备或人工交接，先确认有无可用的本轮交接单" };
      if (row.phase === "awaiting_ack") return { rank: 8, reason: "已声明交接，接收回应未登记" };
      if (row.phase === "awaiting_result" || row.phase === "external") return { rank: 9, reason: "等本轮结果回执" };
      return null;
    }, compareTakeover = function(a, b) {
      const rankA = takeover(a)?.rank ?? 99, rankB = takeover(b)?.rank ?? 99;
      return rankA - rankB || (rankA === 1 ? (a.overdueAt ?? 0) - (b.overdueAt ?? 0) : 0) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") || a.taskId.localeCompare(b.taskId);
    }, show = function() {
      const key = select.value;
      const visible = rows.filter((row) => qualifies(row, key)).sort(key === "today_follow" ? byToday : byUrgency);
      status.textContent = "第 " + (page + 1) + " / " + total + " 页 · 共 " + choices.length + " 条任务 · 本页显示 " + visible.length + " / " + rows.length + " 条";
      shown.replaceChildren(visible.length ? el("ul", { class: "list", "aria-label": "治理待办记录" }, ...visible.map((row) => row.node)) : el("p", {}, "本页没有符合筛选的记录。其他页未计入此筛选。"));
    }, filtered = function() {
      const choice = actionPick.value;
      const items = scanned.filter((row) => qualifies(row, choice));
      return choice === "overdue" ? items.sort(byUrgency) : choice === "today_follow" ? items.sort(byToday) : choice === "takeover" ? items.sort(compareTakeover) : items;
    }, showSearch = function(count = 0) {
      searchButton.disabled = busy2 || !projectPick.value;
      continueButton.hidden = candidates === null || scanned.length === candidates.length;
      continueButton.disabled = busy2;
      projectPick.disabled = actionPick.disabled = busy2;
      priorMatch.hidden = nextMatch.hidden = count <= size;
      priorMatch.disabled = busy2 || resultPage <= 0;
      nextMatch.disabled = busy2 || (resultPage + 1) * size >= count;
    }, overviewCell = function(key, suffix) {
      const value = scanned.filter((row) => qualifies(row, key)).length;
      return el("li", {}, el(
        "button",
        {
          type: "button",
          class: "ghost-btn",
          "aria-label": "查看项目 · " + queueLabels[key],
          ...busy2 ? { disabled: "" } : {},
          onclick: () => {
            if (!busy2) {
              actionPick.value = key;
              chooseAction();
            }
          }
        },
        queueLabels[key] + "：" + value + suffix
      ));
    }, paintSearch = function() {
      const matches = filtered();
      showSearch(matches.length);
      if (candidates === null) return;
      const remaining = candidates.length - scanned.length, unknown = scanned.filter((row) => row.phase === "unknown").length;
      const prefix = "已检查 " + scanned.length + " / " + candidates.length + " 条 · 匹配 " + matches.length + " 条 · 状态未确认 " + unknown + " 条";
      searchStatus.textContent = prefix + (busy2 ? " · 正在查找…" : remaining ? " · 还有 " + remaining + " 条未检查" : unknown ? " · 已检查全部任务，未确认的记录不计入已确认的待办" : " · 本次查询已检查全部任务");
      const project2 = projects2.get(projectPick.value);
      const suffix = remaining || unknown ? "（已确认）" : "";
      const queueCount = scanned.filter((row) => takeover(row) !== null).length;
      const shownEvidence = matches.reduce((n, row) => n + (row.ordinaryEvidence?.length ?? 0), 0);
      const sourceReviewed = matches.reduce((n, row) => n + (row.ordinaryEvidence?.filter((entry) => !!entry.review).length ?? 0), 0);
      const evidenceToggle = el(
        "button",
        {
          type: "button",
          class: "ghost-btn",
          "aria-expanded": String(evidenceExpanded),
          onclick: () => {
            evidenceExpanded = !evidenceExpanded;
            paintSearch();
            overviewData.querySelector("[aria-expanded]")?.focus();
          }
        },
        evidenceExpanded ? "收起本页证据" : "展开本页待核验证据"
      );
      const takeoverButton = el("button", {
        type: "button",
        class: "ghost-btn",
        ...busy2 ? { disabled: "" } : {},
        onclick: () => {
          if (!busy2) {
            actionPick.value = "takeover";
            chooseAction();
          }
        }
      }, "查看项目接手顺序");
      overviewData.replaceChildren(
        el("p", {}, project2.display_name + " · " + (candidates.length === 0 ? "本项目没有工作、维护或改进任务" : "已检查 " + scanned.length + " / " + candidates.length + " 条；未检查 " + remaining + " 条，阶段未确认 " + unknown + " 条。")),
        ...candidates.length > 0 ? [
          el("ul", { "aria-label": "项目主阶段" }, ...[
            "handoff",
            "authorize",
            "awaiting_ack",
            "awaiting_result",
            "external",
            "review",
            "rework",
            "closed",
            "unknown"
          ].map((key) => overviewCell(key, key === "unknown" ? "" : suffix))),
          el("ul", { "aria-label": "可重叠的项目关注项" }, overviewCell("today_follow", suffix), overviewCell("overdue", suffix), overviewCell("local_blocked", suffix), overviewCell("stopped", suffix)),
          takeoverButton,
          ...actionPick.value === "today_follow" ? [el("p", {}, "只列尚待回应或回执且已登记时间的当前轮；截至各自登记时区的今天。逾期优先，按到期时间排序。范围以本次查找的时间为准，不发送提醒。")] : [],
          ...actionPick.value === "review" ? [
            el("p", {}, "已读回普通任务证据 " + shownEvidence + " 条，已有人工来源声明 " + sourceReviewed + " 条。维护核验不计入该证据明细；未检查或未确认不作推定。"),
            ...shownEvidence ? [evidenceToggle] : []
          ] : [],
          ...actionPick.value === "takeover" ? [el("p", {}, "接手顺序只排已读回的 " + queueCount + " 条待处理：先逾期（最早到期优先），再等人工决策、证据异议或返工、待核验、其他阻塞、待授权、待交接、等待回应或结果。同层其余按任务最近更新排序。不推荐未知或已结束的任务，也不授予执行权限。")] : []
        ] : []
      );
      const query = { project: projectPick.value, action: actionPick.value };
      const visible = matches.slice(resultPage * size, (resultPage + 1) * size).map((row) => {
        const item = row.node.cloneNode(true);
        const link = item.querySelector("a");
        if (link && row.projectId === query.project) link.href += "&" + governanceParams(query).toString();
        if (query.action === "today_follow" && link && row.projectId === query.project && row.basis.today_follow) {
          item.append(
            el("small", {}, row.overdueAt !== void 0 ? "已经逾期 · 优先核对" : "今天到期 · 尚未逾期"),
            el("a", {
              href: link.href + "&takeoverBasis=" + encodeURIComponent(row.basis.today_follow),
              "aria-label": "查看今天的跟进依据 · " + link.textContent
            }, "查看本轮跟进依据")
          );
        }
        if (query.action === "stopped" && link && row.projectId === query.project && row.stopped) {
          item.append(
            el("small", {}, "缺失/未核实原件 " + row.stopped.missing + " · 当前来源异议 " + row.stopped.conflicts),
            el("a", {
              href: link.href + "&restoreFromStop=" + encodeURIComponent(row.stopped.token),
              "aria-label": "查看本轮停止原因 · " + link.textContent
            }, "查看停止原因与恢复选项")
          );
        }
        if ((query.action === "review" || query.action === "takeover") && link && row.projectId === query.project && row.byteMismatch)
          item.append(el("a", {
            href: link.href + "&governanceEvidence=" + encodeURIComponent(row.byteMismatch.token),
            "aria-label": "查看本轮字节不一致依据 · " + link.textContent
          }, "查看本轮字节不一致依据"));
        if (query.action === "review" && evidenceExpanded && link && row.projectId === query.project) {
          if (row.ordinaryEvidence?.length) item.append(el(
            "ol",
            { "aria-label": "本轮证据明细" },
            ...row.ordinaryEvidence.map((entry) => el(
              "li",
              {},
              el("a", {
                href: link.href + "&governanceEvidence=" + encodeURIComponent(entry.token),
                "aria-label": "定位证据 " + (entry.index + 1) + " · " + entry.row.label + " · " + link.textContent
              }, entry.row.label),
              el("small", {}, [evidenceRoles[entry.row.role] ?? "来源类型未读回", byteStatus(entry), evidenceStatus(entry)].join(" · "))
            ))
          ));
          else item.append(el("small", {}, "没有读回本任务的常规证据明细；请打开任务查看对应核验。"));
        }
        if (query.action === "local_blocked" && link && row.projectId === query.project && row.basis.blocker)
          item.append(el("a", {
            href: link.href + "&takeoverBasis=" + encodeURIComponent(row.basis.blocker),
            "aria-label": "查看本轮阻塞依据 · " + link.textContent
          }, "查看本轮阻塞依据"));
        if (query.action === "takeover") {
          const recommendation = takeover(row);
          if (recommendation) {
            const basis = recommendation.basis && row.basis[recommendation.basis];
            item.append(el("p", { class: "handoff-mark-hint" }, "排序理由：" + recommendation.reason));
            if (basis && link && row.projectId === query.project) item.append(el("a", {
              href: link.href + "&takeoverBasis=" + encodeURIComponent(basis),
              "aria-label": "查看本轮接手依据 · " + link.textContent
            }, "查看本轮接手依据"));
          }
        }
        return item;
      });
      searchRows.replaceChildren(...visible.length ? [el("ul", { class: "list", "aria-label": "项目匹配结果" }, ...visible)] : [el("p", {}, busy2 || remaining || unknown ? "暂未找到已确认的匹配；仍有记录未检查或未确认。" : "所选项目无匹配记录。")]);
    }, clearSearch = function() {
      candidates = null;
      scanned = [];
      resultPage = 0;
      seenAt = 0;
      evidenceExpanded = false;
      searchStatus.textContent = "";
      overviewData.replaceChildren();
      searchRows.replaceChildren();
      showSearch();
    }, updateQuery = function() {
      const project2 = projectPick.value, action = actionPick.value;
      if (window.location.hash.split("?")[0] === "#/current-work" && typeof window.history?.replaceState === "function") {
        const next = projects2.has(project2) && isQueuePhase(action) ? governanceLink({ project: project2, action }) : governanceLink();
        window.history.replaceState(window.history.state, "", next);
      }
    }, chooseAction = function() {
      resultPage = 0;
      updateQuery();
      paintSearch();
    };
    const [registry, ledger] = await Promise.all([
      api("/v1/projects"),
      api("/v1/tasks")
    ]);
    if (!Array.isArray(registry?.unified) || !Array.isArray(ledger?.tasks))
      throw new Error("TASK_GOVERNANCE_READBACK_INCOMPLETE");
    const projects2 = new Map(registry.unified.map((row) => [row.project_id, row]));
    view.append(nativeReviewQueue(registry.unified));
    const choices = ledger.tasks.filter(isWorkRecord).sort((a, b) => Number(taskIsClosed(a)) - Number(taskIsClosed(b)) || (b.updated_at ?? "").localeCompare(a.updated_at ?? "") || a.task_id.localeCompare(b.task_id));
    async function readRow(brief, seenAt2 = Date.now()) {
      const project2 = projects2.get(brief.project_id);
      let phase = "unknown", stage = "状态未读回", next = "打开记录复查。", round = "", actor = "", found = 0;
      let follow, overdueAt, todayAt, blocker, sourceConflict = false;
      const basis = {};
      let ordinaryEvidence = null;
      let stopped = null;
      let byteMismatch;
      function mark(key, name, instruction) {
        phase = key;
        stage = name;
        next = instruction;
      }
      try {
        const task = await api("/v1/tasks/" + encodeURIComponent(brief.task_id));
        if (task?.task_id !== brief.task_id || task.project_id !== brief.project_id || task.kind !== brief.kind || !Object.hasOwn(lifecycleLabels, task.lifecycle) || !Array.isArray(task.attempts) || !Array.isArray(task.results)) throw new Error();
        const index = task.attempts.findIndex((row) => row.attempt_id === task.current_attempt_id);
        const attempt = task.attempts[index];
        const results = attempt ? task.results.filter((result) => result.attempt_id === attempt.attempt_id) : [];
        if (attempt) {
          round = "第 " + (index + 1) + " 轮";
          const hand = attempt.handoff;
          if (hand?.actor) actor = "声明登记者：" + hand.actor + (hand.channel ? " · " + hand.channel : "");
          found = results.length;
          const latest = attempt.ordinary_blockers?.at(-1);
          if (task.lifecycle === "ACTIVE" && ["WAITING_HANDOFF", "HANDOFF_DECLARED", "RESULT_RECEIVED"].includes(attempt.execution_state) && attempt.pack_ref?.flavor === "ordinary_work_brief" && latest?.decision === "SET" && latest.binding_sha256 === attempt.pack_ref.binding_sha256 && latest.category && Object.hasOwn(blockerLabels, latest.category)) {
            blocker = latest;
          }
        }
        if (task.lifecycle === "COMPLETED") {
          mark("unknown", "历史完成 · 当前依据未读回", "打开记录，核对完成依据。");
          const completion = await api("/v1/tasks/" + encodeURIComponent(task.task_id) + "/completion");
          if (completion?.supported === true) mark("closed", "完成依据已确认", "可查看历次交付和核验。");
          else if (completion?.supported === false) mark("closed", "历史完成 · 当前依据不足", "查看依据不足的原因；不要把历史标记当作当前通过。");
        } else if (taskIsClosed(task)) {
          stopped = ordinaryStoppedBasis(task);
          if (stopped)
            mark("closed", "已停止跟进 · 未验收", "查看原停止原因与仍缺证据，由你决定是否恢复跟进。");
          else mark("closed", terminalLabels[task.lifecycle], "可查看历史记录。");
        } else if (!attempt) {
          if (task.current_attempt_id) mark("unknown", "当前轮次未读回", "打开记录复查。");
          else mark("handoff", "尚未开始交接", "打开记录，准备交接单或维护任务包。");
        } else if (attempt.execution_state === "PREPARED") {
          if (attempt.idempotency_key?.startsWith("ordinary-redeclare:"))
            mark("handoff", "旧声明已在本机撤回 · 待准备新交接单", "没有通知接收方；先生成本轮新交接单。");
          else mark("handoff", "待生成任务包", "准备本轮交接单或任务包。");
        } else if (attempt.execution_state === "WAITING_HANDOFF") {
          if (attempt.pack_ref?.flavor === "ordinary_work_brief") mark("handoff", "交接单已准备 · 待人工交接", "复制或下载交接单，实际交出后再登记。");
          else if (attempt.pack_plan_id) {
            mark("unknown", "等待交接 · 授权状态未读回", "打开记录核对任务包。");
            const pack = await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "?view=manual-pack");
            if (pack?.status === "WAITING_APPROVAL") mark("authorize", "待授权", "在记录里登记已有授权编号。");
            else if (pack?.status === "BLOCKED") mark("rework", "任务包受阻", "打开记录查看任务包受阻原因。");
            else if (pack?.status === "APPROVED") mark("handoff", "已授权 · 待人工交接", "实际交出任务包后，再登记交接和目标版本。");
          }
        } else if (attempt.execution_state === "HANDOFF_DECLARED") {
          if (attempt.pack_ref?.flavor === "ordinary_work_brief") {
            const declaration = attempt.handoff;
            const ack = declaration?.recipient_acknowledgment;
            const binding = attempt.pack_ref.binding_sha256;
            if (!binding || declaration?.binding_sha256 !== binding || !declaration.claimed_recipient || !declaration.declared_at) {
              mark("unknown", "当前交接声明未读回或无法绑定", "打开记录复查，不推定对方已接收。");
            } else if (ack === void 0) {
              mark(
                "awaiting_ack",
                "已声明交接 · 接收回应未登记",
                "如实际看到对方回应，可登记出处。若已收到本轮结果，也可直接导入。"
              );
            } else if (ack?.evidence_status === "USER_REPORTED" && ack.recorded_by === "local-session" && ack.recipient === declaration.claimed_recipient && ack.binding_sha256 === binding && ack.declaration_at === declaration.declared_at && !!ack.recorded_at && ack.recipient_identity_verified === false && ack.recipient_signature_verified === false) {
              mark(
                "awaiting_result",
                "已登记对方回应（未认证） · 等结果回执",
                "打开记录查看本轮的回应出处。回应不代表执行或验收；收到本轮结果后再导入。"
              );
            } else {
              mark("unknown", "对方回应记录无法绑定本轮", "打开记录复查；不计为已登记回应。");
            }
            const candidate = declaration?.local_follow_ups?.at(-1);
            if (task.lifecycle === "ACTIVE" && candidate?.decision === "SET" && candidate.due_utc && candidate.due_local && /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(candidate.due_utc) && declaration?.binding_sha256 === binding && !declaration?.local_withdrawal) {
              const stamp = Date.parse(candidate.due_utc);
              if (Number.isFinite(stamp)) {
                follow = candidate;
                if (stamp <= seenAt2) overdueAt = stamp;
                todayAt = dueThroughToday(candidate, seenAt2);
              }
            }
          } else mark("external", "已声明交接 · 等回执", "此类交接不区分接收回应；收到对应本轮结果后再导入。");
        } else if (attempt.execution_state === "RESULT_RECEIVED") {
          const result = results.at(-1);
          if (result?.raw?.schema === "awl/ordinary-receipt/v1") {
            ordinaryEvidence = ordinaryEvidenceReadback(task);
            const pinned = result.raw;
            if (pinned.attempt_id === attempt.attempt_id && pinned.binding_sha256 && pinned.binding_sha256 === attempt.pack_ref?.binding_sha256)
              byteMismatch = ordinaryEvidence?.find(exactSampleMismatch);
            const reviews = latestOrdinaryReviewByRow(result);
            const conflict = [...reviews.values()].some((row) => row.checks.ordinary_source_review === "CONTRADICTS_CLAIM");
            sourceConflict = conflict;
            const priorConflict = result.verifications?.some((row) => row.checks?.ordinary_source_review === "CONTRADICTS_CLAIM");
            mark(
              "review",
              conflict ? "有来源矛盾待核对 · 未验收" : priorConflict ? "有较早来源矛盾记录 · 来源未独立核验" : reviews.size ? "有人工来源复核记录 · 来源未独立核验" : "已登记结果 · 来源未核验",
              byteMismatch ? "先核对所选样本和本轮声明；字节不一致不是来源矛盾或验收。" : "查看各条证据和复核说明；不等于签收或任务完成。"
            );
          } else if (result && Array.isArray(result.verifications)) {
            const review = result.verifications.filter((row) => row.axis === "technical").at(-1);
            if (review?.outcome === "FAIL") mark("rework", "核验未通过", "查看失败证据，复核本轮或发起下一轮返工。");
            else if (review?.outcome === "BLOCKED") mark("review", "技术核验受阻", "打开记录，查看核验受阻原因。");
            else if (review?.outcome === "PASS") mark("review", "技术核验通过 · 完成待确认", "查看当前完成依据，不自动登记通过。");
            else mark("review", "待技术核验", "在记录中核验本轮结果。");
          } else mark("unknown", "结果记录未读回", "打开记录重新核对。");
        }
        for (const kind of ["followup", "today_follow", "blocker", "conflict", "receipt"]) {
          const token2 = takeoverToken(task, kind, seenAt2);
          if (token2) basis[kind] = token2;
        }
      } catch {
      }
      const detailHref = project2 && recordLink(project2.project_id, brief.task_id);
      const link = detailHref ? el("a", { href: detailHref }, brief.title) : el("strong", {}, brief.title);
      return {
        phase,
        projectId: brief.project_id,
        taskId: brief.task_id,
        overdueAt,
        todayAt: basis.today_follow ? todayAt : void 0,
        updatedAt: brief.updated_at,
        blocked: !!blocker,
        blockerCategory: blocker?.category,
        sourceConflict,
        basis,
        ordinaryEvidence,
        stopped,
        byteMismatch,
        node: el("li", { class: "list-item" }, el(
          "div",
          {},
          link,
          el("small", {}, [project2?.display_name ?? "项目未读回", round, stage].filter(Boolean).join(" · ")),
          ...byteMismatch ? [el("small", {}, "所选文件字节不一致 · 未验收")] : [],
          ...actor ? [el("small", {}, actor)] : [],
          ...blocker?.category ? [el("small", {}, "本机阻塞 · " + blockerLabels[blocker.category] + " · 打开任务查看原因")] : [],
          ...follow?.due_local ? [el(
            "small",
            {},
            overdueAt !== void 0 ? "跟进已逾期 · " : "本机跟进时间 · ",
            el("time", { datetime: follow.due_utc }, follow.due_local.replace("T", " "))
          )] : [],
          ...found ? [el("small", {}, "本轮已登记 " + found + " 份结果，打开记录查看证据。")] : [],
          el("small", {}, "下一步：" + next)
        ))
      };
    }
    const size = 8;
    const total = Math.ceil(choices.length / size);
    let page = 0;
    let rows = [];
    const qualifies = (row, key) => key === "all" || (key === "stopped" ? row.stopped !== null : key === "overdue" ? row.overdueAt !== void 0 : key === "today_follow" ? row.todayAt !== void 0 : key === "local_blocked" ? row.blocked : key === "takeover" ? takeover(row) !== null : row.phase === key);
    const byUrgency = (a, b) => (a.overdueAt ?? Number.MAX_SAFE_INTEGER) - (b.overdueAt ?? Number.MAX_SAFE_INTEGER);
    const byToday = (a, b) => (a.todayAt ?? Number.MAX_SAFE_INTEGER) - (b.todayAt ?? Number.MAX_SAFE_INTEGER) || a.taskId.localeCompare(b.taskId);
    const status = el("p", { "role": "status" });
    const shown = el("div");
    const select = el("select", { onchange: show });
    const back = el("button", { type: "button", class: "ghost-btn", onclick: () => loadPage(page - 1) }, "上一页");
    const forward = el("button", { type: "button", class: "ghost-btn", onclick: () => loadPage(page + 1) }, "下一页");
    async function loadPage(target) {
      if (target < 0 || target >= total) return;
      page = target;
      body.setAttribute("aria-busy", "true");
      back.disabled = forward.disabled = select.disabled = true;
      shown.replaceChildren();
      status.textContent = "正在读取第 " + (target + 1) + " 页…";
      rows = await Promise.all(choices.slice(target * size, (target + 1) * size).map((row) => readRow(row)));
      const selected = select.value || "all";
      select.replaceChildren(...Object.entries(queueLabels).filter(([key]) => key !== "takeover").map(([key, name]) => option(key, name + "（" + (key === "all" ? rows.length : rows.filter((row) => qualifies(row, key)).length) + "）")));
      select.value = selected;
      show();
      back.disabled = page === 0;
      forward.disabled = page + 1 >= total;
      select.disabled = false;
      body.setAttribute("aria-busy", "false");
    }
    if (choices.length) body.append(
      el("p", {}, "这里的筛选和计数仅针对当前页；已读回的逾期跟进优先。"),
      field("本页按下一步筛选", select),
      back,
      forward,
      status,
      shown
    );
    else body.append(el("p", {}, "当前没有工作、维护或改进任务记录。仍可核对所选项目的范围。"));
    const projectPick = el(
      "select",
      {},
      option("", "请选择项目"),
      ...registry.unified.map((project2) => option(project2.project_id, project2.display_name))
    );
    const actionPick = el("select", {}, ...Object.entries(queueLabels).filter(([key]) => key !== "all").map(([key, label]) => option(key, label)));
    const retained = restored && projects2.has(restored.project) ? restored : null;
    projectPick.value = retained?.project ?? "";
    actionPick.value = retained?.action ?? "rework";
    const searchStatus = el("p", { "role": "status" });
    const overview = el("section", { "aria-label": "项目队列概览" }, el("h4", {}, "项目队列概览"));
    const overviewData = el("div");
    overview.append(el("p", {}, "主阶段互斥；逾期和人工阻塞可以与阶段及彼此重叠。每次读回最多 32 条，未读取不计零。不会发送或执行任务。"), overviewData);
    const searchRows = el("div");
    const search = el(
      "fieldset",
      {},
      el("legend", {}, "按项目查治理待办"),
      el("p", {}, "跨页面查所选项目。概览与各事项共用本次逐条读回，不是实时快照。"),
      field("查询项目", projectPick),
      field("查询事项", actionPick)
    );
    let candidates = null, scanned = [], resultPage = 0, busy2 = false, seenAt = 0, evidenceExpanded = false;
    const searchButton = el("button", { type: "button", class: "ghost-btn", onclick: () => scan(false) }, "查找项目待办");
    const continueButton = el("button", { type: "button", class: "ghost-btn", onclick: () => scan(true) }, "继续查未检查任务");
    const priorMatch = el("button", { type: "button", class: "ghost-btn", onclick: () => {
      resultPage--;
      paintSearch();
    } }, "上一页匹配");
    const nextMatch = el("button", { type: "button", class: "ghost-btn", onclick: () => {
      resultPage++;
      paintSearch();
    } }, "下一页匹配");
    async function scan(resume) {
      const pid = projectPick.value;
      if (busy2 || !projects2.has(pid) || !isQueuePhase(actionPick.value)) return;
      if (!resume) clearSearch();
      busy2 = true;
      showSearch();
      searchStatus.textContent = "正在读取所选项目…";
      try {
        if (candidates === null) {
          const scoped = await api("/v1/tasks?" + new URLSearchParams({ project_id: pid }).toString());
          if (!Array.isArray(scoped?.tasks) || scoped.tasks.some((row) => row.project_id !== pid || !/^[a-f0-9]{32}$/.test(row.task_id)) || new Set(scoped.tasks.map((row) => row.task_id)).size !== scoped.tasks.length) throw new Error();
          seenAt = Date.now();
          candidates = scoped.tasks.filter(isWorkRecord).sort((a, b) => Number(taskIsClosed(a)) - Number(taskIsClosed(b)) || (b.updated_at ?? "").localeCompare(a.updated_at ?? "") || a.task_id.localeCompare(b.task_id));
        }
        const stop = Math.min(scanned.length + 32, candidates.length);
        while (scanned.length < stop && search.isConnected) {
          const batch = await Promise.all(candidates.slice(scanned.length, Math.min(stop, scanned.length + size)).map((row) => readRow(row, seenAt)));
          if (!search.isConnected) return;
          scanned.push(...batch);
          paintSearch();
        }
      } catch {
        clearSearch();
        searchStatus.textContent = "所选项目未读回，不能确认是否还有待办。";
      } finally {
        busy2 = false;
        paintSearch();
      }
    }
    projectPick.onchange = () => {
      clearSearch();
      updateQuery();
    };
    actionPick.onchange = chooseAction;
    if (retained) searchStatus.textContent = "已恢复查询条件，未载入旧结果。点击查找重新读取。";
    search.append(searchButton, continueButton, searchStatus, overview, searchRows, priorMatch, nextMatch);
    showSearch();
    body.prepend(search);
    await loadPage(0);
  } catch {
    body.replaceChildren(el("p", { class: "error" }, "工作流治理台账未读回，不代表没有任务。"));
  } finally {
    body.setAttribute("aria-busy", "false");
  }
  return view;
}
function handoffQueue() {
  const queue = el("div", { "aria-live": "polite" });
  const records = el("div", { "aria-live": "polite" });
  const load = el("button", { type: "button", class: "ghost-btn", onclick: refreshQueue }, "刷新跨项目待办");
  async function refreshQueue() {
    load.disabled = true;
    queue.replaceChildren(el("p", {}, "正在读取交接待办…"));
    records.replaceChildren(el("p", {}, "正在读取工作任务…"));
    try {
      const [registry, ledger] = await Promise.all([
        api("/v1/projects"),
        api("/v1/tasks")
      ]);
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks))
        throw new Error("服务返回的项目或任务列表不完整。");
      const designProjects = registry.unified.filter((project2) => project2.source === "design");
      const projectById = new Map(registry.unified.map((project2) => [project2.project_id, project2]));
      const workRows = ledger.tasks.filter(isWorkRecord).reverse();
      records.replaceChildren(workRows.length ? el("ul", { class: "list" }, ...workRows.map((task) => {
        const project2 = projectById.get(task.project_id);
        return el("li", { class: "list-item" }, el(
          "div",
          {},
          project2 ? el("a", { href: recordLink(project2.project_id, task.task_id) }, task.title) : el("strong", {}, task.title),
          el("small", {}, `${project2?.display_name ?? "项目未读回"} · ${taskKinds[task.kind]} · ${task.lifecycle === "COMPLETED" ? "已记录完成 · 查看依据" : lifecycleLabels[task.lifecycle] ?? task.lifecycle}`)
        ));
      })) : el("p", {}, "当前没有工作、维护或改进任务记录。"));
      const byProject = /* @__PURE__ */ new Map();
      for (const task of ledger.tasks) {
        if (task.kind !== "design" || taskIsClosed(task)) continue;
        const rows = byProject.get(task.project_id) ?? [];
        rows.push(task);
        byProject.set(task.project_id, rows);
      }
      const orderedProjects = [...designProjects].sort((left, right) => Number(byProject.has(right.project_id)) - Number(byProject.has(left.project_id)));
      queue.replaceChildren(orderedProjects.length ? el("div", {}, ...orderedProjects.map((project2) => {
        const tasks2 = byProject.get(project2.project_id) ?? [];
        tasks2.sort((left, right) => (right.updated_at ?? "").localeCompare(left.updated_at ?? ""));
        return el(
          "section",
          {},
          el("h4", {}, el("a", { href: pageLink(project2.project_id) }, project2.display_name)),
          tasks2.length ? el("ul", { class: "list" }, ...tasks2.map((task) => queueTask(project2, task))) : el(
            "p",
            {},
            "此项目当前没有交接待办。 ",
            el("a", { href: pageLink(project2.project_id, "", true) }, "新建交接任务")
          )
        );
      })) : el("p", {}, "当前没有登记的设计项目。"));
    } catch (error) {
      queue.replaceChildren(el("p", {}, "交接待办未读回。" + errMsg(error)));
      records.replaceChildren(el("p", {}, "工作任务未读回。" + errMsg(error)));
    } finally {
      load.disabled = false;
    }
  }
  void refreshQueue();
  return el(
    "div",
    {},
    el("section", { class: "panel" }, el("h3", {}, "设计交接待办"), load, queue),
    el("section", { class: "panel" }, el("h3", {}, "工作与维护记录"), records)
  );
}
function downloadFile(blob, filename) {
  const href = URL.createObjectURL(blob);
  const link = el("a", { href, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 3e4);
}
function workTaskForm(projects2, requested) {
  const available = projects2.filter((project2) => project2.source === "work");
  const projectPick = el(
    "select",
    { "aria-label": "工作项目" },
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
    field("复现与材料", materials),
    field("维护验收要求", delivery),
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
  } }, controls, status);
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
      available.push(project2);
      projectPick.append(option(project2.project_id, project2.display_name));
      projectPick.value = project2.project_id;
      status.textContent = "工作项目已登记。";
      if (verifierSettings.open) void loadVerifier();
      newProject.open = false;
    } catch (error) {
      status.textContent = errMsg(error);
    } finally {
      controls.disabled = false;
      register.disabled = false;
    }
  } }, "登记工作项目");
  const newProject = fold("登记本机工作项目", field("工作项目名称", projectName), field("本机项目目录", projectRoot), register);
  newProject.open = !available.length;
  const staleGuidance = {
    PROJECT_ROOT_UNAVAILABLE: "原项目目录找不到。把目录放回原位置，或登记移动后的目录为新项目。旧任务包保持不变。",
    PROJECT_ROOT_CHANGED: "登记路径现在指向不同的项目目录。请恢复原目录，或把新目录登记为新项目。旧任务包保持不变。",
    VERIFIER_FILE_UNAVAILABLE: "检查脚本找不到或无法读取。恢复原脚本，或填写项目内另一个脚本的路径，再预览并确认。",
    VERIFIER_CONTENT_CHANGED: "脚本内容已变更。要采用新版本，请先预览并核对新的 SHA-256，再确认登记。旧任务包仍保留原版本。",
    VERIFIER_SETTING_INVALID: "这条登记无法读取。可以清除后重新预览并确认；旧任务包不受影响。"
  };
  const verifierPath = el("input", { maxlength: 255, placeholder: "例如 checks/verify.py" });
  const verifierStatus = el("p", { role: "status", "aria-live": "polite" });
  let preview2 = null;
  const endpoint = (pid) => "/v1/projects/" + encodeURIComponent(pid) + "/work-verifier";
  const save = el("button", { type: "button", disabled: true }, "确认登记");
  const clear = el("button", { type: "button", disabled: true }, "清除登记");
  const check = el("button", { type: "button", disabled: true }, "预览检查入口");
  const newRoot = el("button", { type: "button", hidden: true }, "打开新项目登记");
  newRoot.addEventListener("click", () => {
    newProject.open = true;
    projectRoot.focus();
  });
  let generation = 0;
  async function loadVerifier() {
    const gen = ++generation;
    const pid = projectPick.value;
    preview2 = null;
    save.disabled = true;
    clear.disabled = true;
    check.disabled = true;
    verifierPath.disabled = true;
    newRoot.hidden = true;
    verifierPath.value = "";
    verifierStatus.textContent = pid ? "正在读取项目登记…" : "请先选择工作项目。";
    if (!pid) return;
    try {
      const v = await api(endpoint(pid));
      if (gen !== generation) return;
      verifierPath.value = v.entry?.path ?? "";
      clear.disabled = v.state === "UNSET";
      const reason = v.stale_reason ?? "";
      const rootUnavailable = v.state === "STALE" && (reason === "PROJECT_ROOT_UNAVAILABLE" || reason === "PROJECT_ROOT_CHANGED");
      check.disabled = rootUnavailable;
      verifierPath.disabled = rootUnavailable;
      newRoot.hidden = !rootUnavailable;
      verifierStatus.textContent = v.state === "REGISTERED" ? "已登记，只供人工运行。SHA-256 " + v.entry?.sha256 : v.state === "STALE" ? staleGuidance[reason] ?? "这条登记已失效。请核对项目目录和脚本后重新登记。" : "尚未登记。";
    } catch (error) {
      if (gen === generation) verifierStatus.textContent = errMsg(error);
    }
  }
  const verifierSettings = fold(
    "工作项目的检查入口",
    el("p", {}, "选择一个项目并登记其目录内无需参数的 Python 检查脚本。工作台只核对文件摘要，不运行脚本；登记只用于新生成的任务包。"),
    field("项目内相对路径", verifierPath),
    el("div", {}, check, save, clear, newRoot),
    verifierStatus
  );
  projectPick.addEventListener("change", () => {
    void loadVerifier();
  });
  verifierSettings.addEventListener("toggle", () => {
    if (verifierSettings.open) void loadVerifier();
  });
  verifierPath.addEventListener("input", () => {
    ++generation;
    preview2 = null;
    save.disabled = true;
  });
  check.addEventListener("click", async () => {
    const gen = ++generation;
    const project2 = projectPick.value;
    const path = verifierPath.value.trim();
    preview2 = null;
    save.disabled = true;
    if (!project2 || !path) {
      verifierStatus.textContent = "请先选择工作项目并填写相对路径。";
      return;
    }
    try {
      const v = await api(endpoint(project2), { path, expected_sha256: null });
      if (gen !== generation || !v.entry) return;
      preview2 = { project: project2, ...v.entry };
      save.disabled = false;
      verifierStatus.textContent = "尚未登记。请核对 " + v.entry.path + " · SHA-256 " + v.entry.sha256;
    } catch (error) {
      if (gen === generation) verifierStatus.textContent = errMsg(error);
    }
  });
  save.addEventListener("click", async () => {
    const chosen = preview2;
    if (!chosen || chosen.project !== projectPick.value || chosen.path !== verifierPath.value.trim()) return;
    const gen = ++generation;
    preview2 = null;
    save.disabled = true;
    try {
      await api(endpoint(chosen.project), { path: chosen.path, expected_sha256: chosen.sha256 });
      if (gen === generation) await loadVerifier();
    } catch (error) {
      if (gen === generation) verifierStatus.textContent = errMsg(error);
    }
  });
  clear.addEventListener("click", async () => {
    const project2 = projectPick.value;
    if (!project2) return;
    const gen = ++generation;
    preview2 = null;
    save.disabled = true;
    clear.disabled = true;
    try {
      await api(endpoint(project2), { path: null, expected_sha256: null });
      if (gen === generation) await loadVerifier();
    } catch (error) {
      if (gen === generation) verifierStatus.textContent = errMsg(error);
    }
  });
  return el("div", { class: "handoff-page" }, el(
    "div",
    { class: "page-head" },
    el("h2", {}, "新建维护任务"),
    el("a", { href: "#/dashboard" }, "返回总览")
  ), newProject, form, verifierSettings);
}
function ordinaryReceiptEditor(task, attempt, binding, action) {
  let receiptLocked = false, checking = false, submit;
  let pendingReceipt;
  let syncLegacy = () => {
  };
  const recoveryText = el("p", { "aria-live": "polite" }, "如果提交答复不明确，先核对本轮实际记录，不要重复提交。");
  const recoveryLink = el("div");
  const reconcile = el("button", { type: "button", class: "ghost-btn", onclick: () => void checkCurrent() }, "核对本轮实际登记状态");
  const recovery = el("section", { "aria-label": "本轮登记恢复" }, el("h5", {}, "本轮登记恢复"), reconcile, recoveryText, recoveryLink);
  function updateRecovery() {
    if (submit) submit.disabled = receiptLocked || checking;
    syncLegacy(receiptLocked || checking);
    reconcile.disabled = checking;
    updateDraft();
  }
  function currentLink(label) {
    const from = governanceQuery(new URLSearchParams(window.location.hash.split("?")[1]));
    const href = recordLink(task.project_id, task.task_id) + (from?.project === task.project_id ? "&" + governanceParams(from).toString() : "");
    recoveryLink.replaceChildren(el("a", { href, onclick: (event) => {
      if (window.location.hash === href) {
        event.preventDefault();
        window.dispatchEvent(new Event("hashchange"));
      }
    } }, label), el("small", {}, "打开已确认记录不会把此页未提交文字转入另一轮。"));
  }
  function matchReceipt(left, right) {
    const obj = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : null;
    const a = obj(left), b = obj(right);
    if (!a || !b || Object.keys(a).length !== Object.keys(b).length) return false;
    return Object.keys(a).every((key) => key === "evidence" ? Array.isArray(a.evidence) && Array.isArray(b.evidence) && a.evidence.length === b.evidence.length && a.evidence.every((row, i) => matchReceipt(row, b.evidence[i])) : typeof a[key] === "string" && a[key] === b[key]);
  }
  async function checkCurrent() {
    if (checking) return;
    checking = true;
    receiptLocked = true;
    updateRecovery();
    recoveryText.textContent = "正在只读核对本任务当前轮…";
    recoveryLink.replaceChildren();
    try {
      const fresh = await api("/v1/tasks/" + encodeURIComponent(task.task_id));
      if (fresh?.task_id !== task.task_id || fresh.project_id !== task.project_id || fresh.kind !== "work" || !Object.hasOwn(lifecycleLabels, fresh.lifecycle) || !Array.isArray(fresh.attempts) || !Array.isArray(fresh.results))
        throw new Error();
      const old = fresh.attempts.find((a) => a.attempt_id === attempt.attempt_id);
      if (old?.pack_ref?.binding_sha256 !== binding) throw new Error();
      const current = fresh.attempts.find((a) => a.attempt_id === fresh.current_attempt_id);
      if (!current) throw new Error();
      if (current.attempt_id !== attempt.attempt_id) {
        const changedRound = fresh.attempts.indexOf(current) + 1;
        recoveryText.textContent = (old.execution_state === "HANDOFF_WITHDRAWN" ? "原交接已在本机撤回；" : "任务已切换到其他尝试；") + "当前为第 " + changedRound + " 轮。此页保留旧输入，不能登记到新轮。";
        currentLink("打开当前第 " + changedRound + " 轮");
        return;
      }
      const received = fresh.results.filter((r) => r.attempt_id === attempt.attempt_id).at(-1);
      const body = received?.raw;
      if (current.execution_state === "RESULT_RECEIVED" && received && body?.schema === "awl/ordinary-receipt/v1" && body.attempt_id === attempt.attempt_id && body.binding_sha256 === binding && /^[a-f0-9]{32}$/.test(received.result_id) && /^[a-f0-9]{64}$/.test(received.content_sha256)) {
        recoveryText.textContent = matchReceipt(body, pendingReceipt) ? "已确认刚才的回执内容已登记，不要重发。登记不代表来源已核验或通过验收。" : "已确认本轮有权威回执；此页其他输入不能替代它。登记不代表已验收。";
        currentLink("打开已登记的本轮记录");
        recoveryLink.append(el("small", {}, "回执 SHA-256：" + received.content_sha256));
        return;
      }
      if (current.execution_state !== "HANDOFF_DECLARED" || fresh.lifecycle !== "ACTIVE" || received) throw new Error();
      if (current.revision !== attempt.revision) {
        recoveryText.textContent = "仍是同一轮，但交接登记后来有变化。请重新打开任务核对；此页输入尚未改动。";
        currentLink("重新打开本轮任务");
        return;
      }
      recoveryText.textContent = "本次读回未发现本轮已登记回执。此页输入未改动；你可核对后决定是否重新登记。系统没有重试。";
      pendingReceipt = void 0;
      receiptLocked = false;
      void readDraft();
    } catch {
      recoveryText.textContent = "未能确认本轮登记状态（可能是本机服务没有回应）。这不是提交失败；输入仍在，请再次核对，勿重复提交。";
    } finally {
      checking = false;
      updateRecovery();
    }
  }
  function receiptError(error, document2) {
    const code = errMsg(error);
    if (error instanceof WriteOutcomeUnknownError || /ATTEMPT_CHANGED|BINDING_CHANGED|RESULT_ROUND|ATTEMPT_STATE|ATTEMPT_HAS_NO_PACK_REF/.test(code)) {
      pendingReceipt = document2;
      receiptLocked = true;
      updateRecovery();
      recoveryText.textContent = "本轮登记状态需要核对，先只读确认，不自动再次提交。";
      void checkCurrent();
      return new Error(error instanceof WriteOutcomeUnknownError ? "没有收到确认答复；请查看本轮登记恢复。" : "本轮交接记录已变化，未登记。请重新查看当前任务。");
    }
    return error instanceof Error ? error : new Error(code);
  }
  const summary = el("input", { type: "text", maxlength: 1e3 });
  const list = el("div", { "aria-label": "本轮证据条目" });
  const entries = [];
  const add = el("button", { type: "button", class: "ghost-btn", onclick: () => append(true) }, "添加一条证据");
  function append(focus) {
    if (entries.length >= 32) return;
    const label = el("input", { type: "text", maxlength: 160 }), reason = el("input", { type: "text", maxlength: 400 });
    const event = el("input", { type: "text", maxlength: 160 }), hash = el("input", { type: "text", maxlength: 64, spellcheck: "false" });
    const role = el(
      "select",
      {},
      option("", "请选择来源类型"),
      ...Object.entries(evidenceRoles).map(([key, name]) => option(key, name))
    );
    const missing = el("div", {}, field("缺失或未核实的原因", reason));
    const sample = el("input", { type: "file" });
    const hashStatus = el("small", { "aria-live": "polite" });
    let calculation = 0;
    const fromFile = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
      const selected = sample.files?.[0];
      if (!selected || selected.size > 1024 * 1024) {
        hashStatus.textContent = "请选不超过 1 MiB 的文件。";
        return;
      }
      const nonce = ++calculation;
      try {
        const hex = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", await selected.arrayBuffer())),
          (byte) => byte.toString(16).padStart(2, "0")
        ).join("");
        if (nonce === calculation && sample.files?.[0] === selected) {
          hash.value = hex;
          sample.value = "";
          hashStatus.textContent = "摘要已填入。没有上传文件，也不证明来源。";
        }
      } catch {
        if (nonce === calculation) hashStatus.textContent = "无法计算文件摘要。";
      }
    } }, "只在本机计算摘要");
    sample.addEventListener("change", () => {
      ++calculation;
      hashStatus.textContent = "";
    });
    hash.addEventListener("input", () => {
      ++calculation;
      hashStatus.textContent = "";
    });
    const sourced = el(
      "div",
      {},
      field("来源事件或出处编号", event),
      field("声明文件的 SHA-256", hash),
      field("选文件计算摘要（可选）", sample),
      fromFile,
      hashStatus
    );
    const legend = el("legend", {}, "证据 " + (entries.length + 1));
    const root = el("fieldset", {}, legend, field("证据名称", label), field("证据来源类型", role), missing, sourced);
    const entry = { root, label, role, reason, event, hash, legend };
    function show() {
      missing.hidden = role.value !== "historical_missing" && role.value !== "historical_unverified";
      sourced.hidden = role.value !== "historical_declared" && role.value !== "current_rerun";
    }
    role.addEventListener("change", () => {
      ++calculation;
      sample.value = "";
      hashStatus.textContent = "";
      show();
    });
    show();
    root.append(el("button", { type: "button", class: "ghost-btn", onclick: () => {
      if (entries.length <= 1) return;
      entries.splice(entries.indexOf(entry), 1);
      root.remove();
      entries.forEach((row, i) => row.legend.textContent = "证据 " + (i + 1));
      add.disabled = false;
      add.focus();
    } }, "移除此证据"));
    entries.push(entry);
    list.append(root);
    add.disabled = entries.length >= 32;
    if (focus) label.focus();
  }
  append(false);
  const scope = { project_id: task.project_id, task_id: task.task_id, binding_sha256: binding };
  const draftEndpoint = "/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/ordinary-receipt-draft";
  const draftStatus = el("p", { "aria-live": "polite" }, "正在读取本轮草稿状态…");
  let snapshot = null, loadedVersion = null, pending = false;
  const refreshDraft = el("button", { type: "button", class: "ghost-btn", onclick: () => void readDraft() }, "重新查看本机草稿");
  const restoreDraft = el("button", { type: "button", class: "ghost-btn", onclick: () => {
    if (pending || receiptLocked || checking || !snapshot?.draft) return;
    const packet = snapshot.draft;
    const fields = packet.fields;
    if (typeof fields?.summary !== "string" || !Array.isArray(fields.rows) || !fields.rows.length || fields.rows.length > 32) {
      draftStatus.textContent = "本机草稿内容未完整读回，不会替换当前输入。";
      return;
    }
    const keys = ["label", "role", "reason", "event", "hash"];
    if (fields.rows.some((row) => !row || keys.some((key) => typeof row[key] !== "string") || row.role !== "" && !Object.hasOwn(evidenceRoles, row.role))) {
      draftStatus.textContent = "本机草稿内容未完整读回，不会替换当前输入。";
      return;
    }
    summary.value = fields.summary;
    entries.splice(0, entries.length);
    list.replaceChildren();
    for (const row of fields.rows) {
      append(false);
      const entry = entries.at(-1);
      for (const key of keys) entry[key].value = row[key];
      entry.role.dispatchEvent(new Event("change"));
    }
    loadedVersion = snapshot.version;
    draftStatus.textContent = packet.attempt_revision !== attempt.revision ? "已恢复同一轮的早期草稿。交接记录后来有变化，请逐项核对后再决定是否登记。" : "已恢复本轮草稿；你仍需明确登记，草稿不会提交。";
    updateDraft();
    summary.focus();
  } }, "恢复本机草稿");
  const saveDraft = el("button", { type: "button", class: "ghost-btn", onclick: () => void saveLocal(false) }, "保存本机草稿");
  const discardDraft = el("button", { type: "button", class: "ghost-btn", onclick: () => void saveLocal(true) }, "删除已保存草稿");
  function updateDraft() {
    refreshDraft.disabled = pending || receiptLocked;
    restoreDraft.disabled = pending || receiptLocked || !snapshot?.draft;
    discardDraft.disabled = pending || receiptLocked || !snapshot?.draft || snapshot?.attempt_revision !== attempt.revision;
    saveDraft.disabled = pending || receiptLocked || !snapshot || snapshot.attempt_revision !== attempt.revision || !!snapshot.draft && loadedVersion !== snapshot.version;
  }
  function verifyDraft(received) {
    if (received?.task_id !== scope.task_id || received.project_id !== scope.project_id || received.attempt_id !== attempt.attempt_id || received.binding_sha256 !== binding || !Number.isSafeInteger(received.version) || received.version < 0 || !Number.isSafeInteger(received.attempt_revision) || received.attempt_revision < 1)
      throw new Error("ORDINARY_DRAFT_SCOPE_CHANGED");
    return received;
  }
  async function readDraft() {
    if (pending) return;
    pending = true;
    updateDraft();
    try {
      snapshot = verifyDraft(await api(draftEndpoint + "?" + new URLSearchParams(scope).toString()));
      draftStatus.textContent = snapshot.attempt_revision !== attempt.revision ? "本轮的交接记录已变化。请重新打开任务；当前表单文字未动。" : snapshot.draft ? "本轮有已保存的草稿。恢复会替换此页当前输入；不登记结果。" : "本轮没有已保存草稿。";
    } catch {
      snapshot = null;
      loadedVersion = null;
      draftStatus.textContent = "未能确认本轮草稿状态；输入未改动。";
    } finally {
      pending = false;
      updateDraft();
    }
  }
  function draftFields() {
    return { summary: summary.value, rows: entries.map((entry) => ({
      label: entry.label.value,
      role: entry.role.value,
      reason: entry.reason.value,
      event: entry.event.value,
      hash: entry.hash.value
    })) };
  }
  async function hasUnsavedFields() {
    const fields = draftFields();
    const pristine = fields.summary === "" && fields.rows.length === 1 && Object.values(fields.rows[0]).every((value) => value === "");
    if (pristine) return false;
    if (pending || receiptLocked || checking || loadedVersion === null) return true;
    try {
      const fresh = verifyDraft(await api(draftEndpoint + "?" + new URLSearchParams(scope).toString()));
      const saved = fresh.draft?.fields;
      const visible = draftFields();
      return !saved || loadedVersion !== fresh.version || fresh.attempt_revision !== attempt.revision || visible.summary !== saved.summary || visible.rows.length !== saved.rows.length || visible.rows.some((row, index) => {
        const prior = saved.rows[index];
        return !prior || ["label", "role", "reason", "event", "hash"].some((key) => row[key] !== prior[key]);
      });
    } catch {
      return true;
    }
  }
  async function saveLocal(discard) {
    const prior = snapshot;
    if (pending || receiptLocked || checking || !prior || prior.attempt_revision !== attempt.revision || !discard && prior.draft && loadedVersion !== prior.version) return;
    pending = true;
    updateDraft();
    const draft = discard ? null : draftFields();
    const payload = { ...scope, expected_attempt_revision: attempt.revision, expected_version: prior.version, draft };
    try {
      if (new TextEncoder().encode(JSON.stringify(payload)).length > 65536) {
        draftStatus.textContent = "草稿超过本机保存上限；没有保存，输入仍在。";
        return;
      }
      snapshot = verifyDraft(await api(draftEndpoint, payload, { reconcileOnTransportLoss: true }));
      loadedVersion = discard ? null : snapshot.version;
      draftStatus.textContent = discard ? "已删除保存的草稿；此页输入没有修改。" : "本轮草稿已保存在本机；未登记结果。";
    } catch (error) {
      const code = errMsg(error);
      if (/ORDINARY_DRAFT_VERSION_CHANGED|ORDINARY_DRAFT_SCOPE_CHANGED/.test(code)) {
        snapshot = null;
        loadedVersion = null;
        draftStatus.textContent = "其他窗口或本轮状态有变化，未覆盖草稿。保留此页输入；请重新查看本机草稿。";
        if (code.includes("ORDINARY_DRAFT_SCOPE_CHANGED")) {
          receiptLocked = true;
          updateRecovery();
          void checkCurrent();
        }
      } else {
        snapshot = null;
        loadedVersion = null;
        draftStatus.textContent = "草稿没有确认保存；输入仍在。请重新查看本机草稿。";
      }
    } finally {
      pending = false;
      updateDraft();
    }
  }
  const draftControls = el(
    "fieldset",
    { "aria-label": "本机回执草稿" },
    el("legend", {}, "本机回执草稿"),
    el("p", {}, "只有点击保存才会把文字留在这个工作区。不会保存文件内容、发送草稿或把它当作已登记结果。"),
    saveDraft,
    restoreDraft,
    discardDraft,
    refreshDraft,
    draftStatus
  );
  void readDraft();
  submit = action("登记这份本轮回执", async () => {
    if (receiptLocked || checking) throw new Error("请先核对本轮实际登记状态。");
    const status = needed(summary.value, "请填写实际收到的结果摘要。");
    const events = /* @__PURE__ */ new Set();
    const evidence = entries.map((row, i) => {
      const prefix = "第 " + (i + 1) + " 条证据：";
      const label = needed(row.label.value, prefix + "请填写名称。");
      const role = row.role.value;
      if (role === "historical_missing" || role === "historical_unverified") {
        return { label, role, reason: needed(row.reason.value, prefix + "请说明缺失或未核实的原因。") };
      }
      if (role !== "historical_declared" && role !== "current_rerun") throw new Error(prefix + "请选择来源类型。");
      const source_event = needed(row.event.value, prefix + "请填写来源事件或出处编号。");
      if (events.has(source_event)) throw new Error(prefix + "来源事件编号与其他条目重复。");
      events.add(source_event);
      const sha256 = row.hash.value.trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error(prefix + "请填写有效的 64 位 SHA-256。");
      return { label, role, source_event, sha256 };
    });
    const payload = {
      result: {
        schema: "awl/ordinary-receipt/v1",
        attempt_id: attempt.attempt_id,
        binding_sha256: binding,
        summary: status,
        evidence
      },
      data_origin: attempt.data_origin,
      expected_attempt_revision: attempt.revision
    };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 65536)
      throw new Error("本轮回执超过 64 KiB，请缩短证据说明。");
    try {
      await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/results", payload, { reconcileOnTransportLoss: true });
    } catch (error) {
      throw receiptError(error, payload.result);
    }
  });
  const node = el(
    "section",
    { "aria-label": "填写本轮结果回执" },
    el("h4", {}, "填写本轮结果回执"),
    el("p", {}, "不用编辑 JSON。按实际收到的情况逐项登记；未知或缺失要标明。登记不代表字节已核对、来源已认证或工作已验收。"),
    field("本轮结果摘要", summary),
    list,
    add,
    draftControls,
    submit,
    recovery
  );
  return {
    node,
    receiptError,
    bindLegacy(button2) {
      syncLegacy = (value) => {
        button2.disabled = value;
      };
      updateRecovery();
    },
    isLocked: () => receiptLocked || checking,
    hasUnsavedFields
  };
}
function currentOrdinaryReworkBasis(task) {
  if (task.kind !== "work" || task.lifecycle !== "ACTIVE") return null;
  const current = task.attempts.find((value) => value.attempt_id === task.current_attempt_id);
  const key = current?.idempotency_key?.match(/^ordinary-rework:([0-9a-f]{32})$/);
  if (!current || !key || !["PREPARED", "WAITING_HANDOFF", "HANDOFF_DECLARED"].includes(current.execution_state)) return null;
  const region = el("section", { class: "handoff-card", "aria-label": "本轮返工依据" }, el("h3", {}, "本轮返工依据"));
  const source = task.results.find((row) => row.result_id === key[1]);
  const note = source?.verifications.find((row) => row.verification_id === current.base_fingerprint);
  const currentIndex = task.attempts.indexOf(current);
  const previous = task.attempts.findIndex((value) => value.attempt_id === source?.attempt_id);
  if (!source || source.raw.schema !== "awl/ordinary-receipt/v1" || !note || previous < 0 || previous >= currentIndex || note.checks?.ordinary_rework_requested !== true || note.subject_fingerprint !== source.content_sha256 || !/^[0-9a-f]{64}$/.test(source.content_sha256) || typeof note.detail !== "string" || !note.detail.trim()) {
    region.append(el("p", {}, "未能读回本轮对应的退回依据；未引用其他轮次。"));
    return region;
  }
  region.append(
    el("p", {}, "第 " + (currentIndex + 1) + " 轮 · 依据第 " + (previous + 1) + " 轮退回记录"),
    el("p", { style: "white-space:pre-wrap;" }, note.detail),
    el("p", {}, "这是已登记的返工原因，不代表已发送、已执行或已验收。"),
    fold(
      "查看原回执指纹",
      el("small", {}, "原回执 SHA-256：" + source.content_sha256),
      el("small", {}, "退回记录：" + note.verification_id)
    )
  );
  return region;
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
  const action = (label, run, refresh2 = true) => el("button", {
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
  }, label);
  if (!finished && (!attempt || attempt.execution_state === "PREPARED")) {
    if (task.kind === "work" && !attempt?.idempotency_key?.startsWith("work-rework:"))
      controls.append(
        el("p", {}, "常规工作不用先登记故障。需要按故障证据核验时，仍可生成维护任务包。"),
        action("生成常规交接单", async () => {
          const prepared = attempt ?? await api(
            `/v1/tasks/${task.task_id}/attempts`,
            { idempotency_key: "initial-ordinary-handoff" }
          );
          await api("/v1/attempts/" + encodeURIComponent(prepared.attempt_id) + "/pack", { manual: true, ordinary_brief: true });
        })
      );
    if (!attempt?.idempotency_key?.startsWith("ordinary-rework:") && !attempt?.idempotency_key?.startsWith("ordinary-redeclare:"))
      controls.append(action("生成维护任务包", async () => {
        const prepared = attempt ?? await api(
          `/v1/tasks/${task.task_id}/attempts`,
          { idempotency_key: "initial-work-handoff" }
        );
        await api(`/v1/attempts/${prepared.attempt_id}/pack`, { manual: true });
      }));
    return controls;
  }
  if (attempt?.pack_ref?.flavor === "ordinary_work_brief") {
    const endpoint2 = "/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "?view=ordinary-brief";
    const pinned = attempt.pack_ref.binding_sha256;
    controls.append(el("p", {}, "常规交接单只供人工交付，不会发送或启动任务。"));
    if (!finished && task.lifecycle === "ACTIVE" && ["WAITING_HANDOFF", "HANDOFF_DECLARED", "RESULT_RECEIVED"].includes(attempt.execution_state)) {
      let depVisibility = function() {
        choices.hidden = kind.value !== "EXTERNAL_DEPENDENCY";
      };
      const active = attempt.ordinary_blockers?.at(-1);
      const open = active?.decision === "SET" && active.binding_sha256 === pinned;
      const kind = el("select", {}, option("", "选择阻塞类型"), ...Object.entries(blockerLabels).map(([id, label]) => option(id, label)));
      const reason = el("textarea", { rows: 2, maxlength: 1200, placeholder: "写清卡在哪里、下一步要等什么；不要输入凭据。" });
      const clear = el("input", { maxlength: 1200 });
      let dependencyBasis = null;
      const dependency = el("select", {}, option("", "不关联任务"));
      const choices = el("div", {}, field("同项目依赖任务（可选）", dependency));
      const depStatus = el("p", { role: "status" });
      const refreshChoices = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
        refreshChoices.disabled = true;
        try {
          const out = await api("/v1/tasks?project_id=" + encodeURIComponent(task.project_id));
          if (!Array.isArray(out.tasks) || out.tasks.some((row) => row.project_id !== task.project_id)) throw new Error();
          const candidates = out.tasks.filter((row) => row.task_id !== task.task_id && isWorkRecord(row) && /^[a-f0-9]{32}$/.test(row.task_id)).reverse();
          const old = dependency.value;
          const shown = candidates.slice(0, 48);
          const selected = candidates.find((row) => row.task_id === old);
          if (selected && !shown.some((row) => row.task_id === old)) shown.unshift(selected);
          dependency.replaceChildren(option("", "不关联任务"), ...shown.map((row) => option(row.task_id, row.title)));
          if (selected) dependency.value = selected.task_id;
          depStatus.textContent = candidates.length > shown.length ? "只列最近 48 项及本轮已关联任务。" : "已读取同项目工作任务。";
        } catch {
          depStatus.textContent = "同项目依赖未读回；可保留已有关系或重新查找。";
        } finally {
          refreshChoices.disabled = false;
        }
      } }, "读取同项目任务");
      if (open && active.category) kind.value = active.category;
      if (open && active.dependency_task_id) {
        dependency.append(option(active.dependency_task_id, "保留已登记的依赖"));
        dependency.value = active.dependency_task_id;
      }
      kind.addEventListener("change", depVisibility);
      depVisibility();
      choices.append(refreshChoices, depStatus);
      const submit = async (decision, category, why) => {
        try {
          await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/ordinary-local-blocker", {
            task_id: task.task_id,
            binding_sha256: pinned,
            expected_revision: attempt.revision,
            decision,
            category,
            reason: why,
            dependency_task_id: decision === "SET" && category === "EXTERNAL_DEPENDENCY" ? dependency.value || null : null,
            ...decision === "CLEAR" && active?.dependency_task_id ? { expected_dependency_basis_sha256: dependencyBasis } : {}
          });
        } catch (error) {
          const code = errMsg(error);
          if (code.includes("ORDINARY_BLOCKER_STALE") || code.includes("ORDINARY_BLOCKER_SCOPE_CHANGED"))
            throw new Error("本轮记录已变化，未保存。请刷新后重新核对。");
          if (code.includes("ORDINARY_BLOCKER_DEPENDENCY_BASIS_CHANGED")) {
            dependencyBasis = null;
            throw new Error("依赖任务在你查看后有变化，未解除阻塞。请先重新查看其当前状态，再决定。");
          }
          if (code.includes("ORDINARY_BLOCKER_DEPENDENCY_SCOPE_CHANGED"))
            throw new Error("这项依赖不属于本项目的其他工作任务，未登记。");
          if (code.includes("ORDINARY_BLOCKER_LIMIT"))
            throw new Error("本轮阻塞历史已达上限；仍可解除当前记录。");
          throw error;
        }
      };
      const foldout = fold(
        "本轮人工阻塞",
        el("p", {}, "记录卡在哪里，便于接手的人看到。只影响本机治理看板，不会暂停外部任务、发送消息或变更验收。"),
        ...open && active.category ? [el("p", {}, "当前：" + blockerLabels[active.category] + " · " + active.reason)] : [],
        ...open ? linkedDependency(task, attempt, active, (fingerprint) => {
          dependencyBasis = fingerprint;
        }) : [],
        field("阻塞类型", kind),
        choices,
        field("阻塞原因或等待条件", reason),
        action(open ? "更新本轮阻塞" : "登记本轮阻塞", async () => {
          if (!Object.hasOwn(blockerLabels, kind.value)) throw new Error("请选择阻塞类型。");
          await submit("SET", kind.value, needed(reason.value, "请写明阻塞的原因或等待条件。"));
        }),
        ...open ? [
          ...active.dependency_task_id ? [el("p", {}, "解除关联阻塞前，先查看依赖任务当前状态。系统保留你据此做决定的记录，不会替你验收依赖。")] : [],
          field("解除阻塞的依据", clear),
          action("解除本轮阻塞", async () => {
            if (active.dependency_task_id && !dependencyBasis) throw new Error("先查看依赖任务当前状态，才能解除关联阻塞。");
            await submit("CLEAR", null, needed(clear.value, "请写明为什么现在可以继续。"));
          })
        ] : []
      );
      controls.append(foldout);
    }
    const claimed = attempt.handoff?.claimed_recipient;
    const ack = attempt.handoff?.recipient_acknowledgment;
    let activeReceipt;
    if (!finished && claimed && !ack && ["HANDOFF_DECLARED", "RESULT_RECEIVED"].includes(attempt.execution_state)) {
      const reference = el("input", { maxlength: 500, placeholder: "例如回复时间和对应消息编号；不用粘贴私信内容" });
      controls.append(section(
        "接收方回应（可选）",
        el("p", {}, "原交接对象：" + claimed + "。只有实际看到对方回应后才登记；不代表对方已执行或签字。"),
        field("回应出处或编号", reference),
        action("登记我看到的接收回应", async () => {
          if (await activeReceipt?.hasUnsavedFields())
            throw new Error("本轮回执还有未保存的输入。先保存本机草稿，再登记接收回应；不会自动登记回执。");
          await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/recipient-acknowledgments", {
            binding_sha256: pinned,
            expected_revision: attempt.revision,
            recipient: claimed,
            response_reference: needed(reference.value, "请填写实际看到的回应出处或编号。")
          });
        })
      ));
    }
    if (!finished && claimed && !ack && attempt.execution_state === "HANDOFF_DECLARED") {
      const reason = el("input", { maxlength: 1200 });
      controls.append(fold(
        "撤回误登记的交接声明",
        el("p", {}, "只撤回本机记录，不会联系接收方或取消外部交付。旧声明留作历史；新一轮使用新交接单，旧回执不能导入。"),
        field("为什么撤回本机声明", reason),
        action("撤回本机声明并准备新一轮", async () => {
          const why = needed(reason.value, "请写明撤回原因。");
          try {
            await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/ordinary-handoff-withdrawals", {
              binding_sha256: pinned,
              expected_revision: attempt.revision,
              reason: why
            });
          } catch (error) {
            const code = errMsg(error);
            if (code.includes("ORDINARY_WITHDRAW_HAS_RESPONSE_OR_RESULT"))
              throw new Error("这轮已登记回应或结果，不能撤回；请刷新任务。");
            if (code.includes("ORDINARY_WITHDRAW_SCOPE_CHANGED") || code.includes("ORDINARY_WITHDRAW_STATE_CHANGED"))
              throw new Error("交接声明已变化，未撤回。请刷新任务。");
            throw error;
          }
        })
      ));
    }
    if (!finished && claimed && attempt.execution_state === "HANDOFF_DECLARED") {
      const history = attempt.handoff?.local_follow_ups ?? [];
      const current = history.at(-1);
      const date = el("input", { type: "datetime-local", "aria-label": "本机跟进日期时间", value: current?.due_local?.slice(0, 16) ?? "" });
      const zone = el("input", {
        type: "text",
        maxlength: 6,
        placeholder: "例如 +08:00",
        "aria-label": "本机跟进 UTC 偏移",
        value: current?.due_local?.slice(16) ?? ""
      });
      const save = async (due) => {
        try {
          await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/ordinary-follow-up", {
            binding_sha256: pinned,
            expected_revision: attempt.revision,
            due_local: due
          });
        } catch (error) {
          const code = errMsg(error);
          if (code.includes("ORDINARY_FOLLOW_UP_DATE_RANGE")) throw new Error("跟进时间须在过去 90 天至未来 366 天内。");
          if (code.includes("ORDINARY_FOLLOW_UP_DATE_INVALID")) throw new Error("日期或 UTC 偏移无效（如 +08:00）。");
          if (code.includes("ORDINARY_FOLLOW_UP_STALE") || code.includes("ORDINARY_FOLLOW_UP_SCOPE_CHANGED"))
            throw new Error("当前交接已变化，未保存。请刷新后再操作。");
          if (code.includes("ORDINARY_FOLLOW_UP_LIMIT")) throw new Error("已到跟进历史上限，仍可清除现有跟进时间。");
          throw error;
        }
      };
      const followOptions = fold(
        "本机跟进时间",
        el("p", {}, "只标记本轮下一次人工跟进，可设过去 90 天至未来 366 天。首次设置请明确填写 UTC 偏移（如 +08:00）；不从设备时区推定。不会提醒、发送或判验收；收回结果后不再显示逾期。"),
        field("日期和时间", date),
        field("UTC 偏移", zone),
        ...current?.decision === "SET" ? [el("p", {}, "当前：" + current.due_local)] : [],
        action("保存本轮跟进时间", async () => {
          if (!date.value || !/^[+-][0-9]{2}:(00|15|30|45)$/.test(zone.value.trim()))
            throw new Error("请选择日期时间和时区偏移，如 +08:00。");
          await save(date.value + zone.value.trim());
        }),
        ...current?.decision === "SET" ? [action("清除本轮跟进时间", async () => save(null))] : []
      );
      followOptions.setAttribute("data-today-followup", "");
      controls.append(followOptions);
    }
    const changes = attempt.handoff?.recipient_reference_corrections ?? [];
    if (!finished && claimed && ack?.evidence_status === "USER_REPORTED" && ["HANDOFF_DECLARED", "RESULT_RECEIVED"].includes(attempt.execution_state)) {
      const active = changes.at(-1)?.response_reference ?? ack.response_reference;
      if (changes.length >= 8) controls.append(el("p", {}, "回应出处更正已达 8 条上限，历史记录仍可查阅。"));
      else {
        const reference = el("input", { maxlength: 500 });
        const reason = el("input", { maxlength: 400 });
        controls.append(fold(
          "更正回应出处",
          el("p", {}, "当前出处：" + active + "。只记录更正，不改交接对象、原回应或验收状态。"),
          field("正确的回应出处", reference),
          field("为什么更正", reason),
          action("追加出处更正", async () => {
            const corrected = needed(reference.value, "请填写正确的回应出处。");
            if (corrected === active) throw new Error("新旧出处相同，不需要更正。");
            const why = needed(reason.value, "请说明更正原因。");
            try {
              await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/recipient-reference-corrections", {
                binding_sha256: pinned,
                expected_revision: attempt.revision,
                recipient: claimed,
                previous_reference: active,
                response_reference: corrected,
                correction_reason: why
              });
            } catch (error) {
              const code = errMsg(error);
              if (code.includes("ORDINARY_ACK_CORRECTION_STALE") || code.includes("ORDINARY_ACK_HANDOFF_CHANGED"))
                throw new Error("当前交接或出处已变化，请重新打开任务再更正。");
              throw error;
            }
          })
        ));
      }
    }
    controls.append(action("下载常规交接单", async () => {
      const record = await api(endpoint2);
      const bytes = new TextEncoder().encode(record.body_text);
      const sha = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (x) => x.toString(16).padStart(2, "0")
      ).join("");
      if (sha !== record.sha256 || record.binding_sha256 !== pinned) throw new Error("交接单校验不一致，未下载。");
      downloadFile(new Blob([bytes], { type: "application/json" }), "AIWORKLAB-" + attempt.attempt_id + "-brief.json");
    }, false));
    if (!finished && attempt.execution_state === "WAITING_HANDOFF") {
      const recipient = el("input", { maxlength: 120 });
      controls.append(field("人工交接对象", recipient), action("登记已人工交接", async () => {
        const name = needed(recipient.value, "请填写实际交接的对象。");
        const record = await api(endpoint2);
        if (record.binding_sha256 !== pinned) throw new Error("交接单已变化，未登记。");
        await api("/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/handoff-declarations", {
          claim: "copiedByUser",
          target_version: record.brief.target_version,
          channel: "manual-file",
          actor: attempt.data_origin === "live" ? "user" : "test-user",
          claimed_recipient: name,
          binding_sha256: pinned
        });
      }));
    } else if (attempt.execution_state === "HANDOFF_DECLARED") {
      const receipt = el("input", { type: "file", accept: ".json,application/json" });
      const editor = activeReceipt = ordinaryReceiptEditor(task, attempt, pinned, action);
      const importReceipt = action("登记常规结果", async () => {
        if (editor.isLocked()) throw new Error("请先核对本轮实际登记状态。");
        const file = receipt.files?.[0];
        if (!file || file.size > 65536) throw new Error("请选择 64 KiB 以内的常规结果 JSON。");
        const result = JSON.parse(await file.text());
        if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("回执必须是 JSON 对象。");
        try {
          await api(
            "/v1/attempts/" + encodeURIComponent(attempt.attempt_id) + "/results",
            { result, data_origin: attempt.data_origin, expected_attempt_revision: attempt.revision },
            { reconcileOnTransportLoss: true }
          );
        } catch (error) {
          throw editor.receiptError(error, result);
        }
      });
      editor.bindLegacy(importReceipt);
      controls.append(
        el("p", {}, "已登记人工交接，可填写或导入常规回执；这是登记，不会判完成。"),
        editor.node,
        fold(
          "从已有 JSON 导入",
          action("下载回执模板", async () => {
            const record = await api(endpoint2);
            if (record.binding_sha256 !== pinned) throw new Error("交接单已变化，未下载。");
            const draft = {
              schema: "awl/ordinary-receipt/v1",
              attempt_id: attempt.attempt_id,
              binding_sha256: pinned,
              summary: "",
              evidence: []
            };
            downloadFile(
              new Blob([JSON.stringify(draft, null, 2) + "\n"], { type: "application/json" }),
              "AIWORKLAB-" + attempt.attempt_id + "-receipt-template.json"
            );
          }, false),
          fold(
            "回执怎么填",
            el("p", {}, "填写摘要和证据。模板不预填任何证据。"),
            el("p", {}, "历史缺失／未核实：填写 label、role（historical_missing 或 historical_unverified）和 reason。"),
            el("p", {}, "历史原件声明／本次复验：填写 label、role（historical_declared 或 current_rerun）、source_event 和 sha256。")
          ),
          field("常规结果 JSON", receipt),
          importReceipt
        )
      );
    } else if (attempt.execution_state === "RESULT_RECEIVED") controls.append(
      el("p", {}, "结果已登记，来源待核验。登记不代表交付已验收。")
    );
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
    action("下载维护任务包", async () => {
      downloadFile(new Blob([pack.handoff_text], { type: "text/markdown" }), `AIWORKLAB-${pack.pack_id}.md`);
    }, false)
  );
  const verifyLatest = (label) => {
    const latest = task.results.filter((result) => result.attempt_id === attempt.attempt_id).at(-1);
    if (latest) controls.append(action(label, async () => {
      await api(`/v1/results/${encodeURIComponent(latest.result_id)}/verifications`, { axis: "technical" });
    }));
  };
  if (finished) {
    if (task.lifecycle === "COMPLETED" && attempt.execution_state === "RESULT_RECEIVED") {
      controls.append(el("p", {}, "最近一次核验的结果已保存，不代表现场持续正常。"));
      verifyLatest("重新核验维护结果");
    }
    return controls;
  }
  if (attempt.execution_state === "WAITING_HANDOFF" && pack.status === "WAITING_APPROVAL") {
    const grant = el("input", { maxlength: 200 });
    controls.append(field("已获授权编号", grant), action("登记维护授权", async () => {
      await api(endpoint + "/approval", {
        authorization_ref: needed(grant.value, "请填写已有本机授权编号。"),
        expected_version: pack.version
      });
    }));
  } else if (attempt.execution_state === "WAITING_HANDOFF" && pack.status === "APPROVED") {
    const version = el("input", { maxlength: 200 });
    controls.append(field("交付目标版本", version), action("确认已交出维护任务包", async () => {
      await api(endpoint + "/handoff-declarations", {
        claim: "copiedByUser",
        target_version: needed(version.value, "请填写与执行者约定的目标版本。"),
        channel: "manual-file",
        actor: attempt.data_origin === "live" ? "user" : "test-user",
        expected_version: pack.version
      });
    }));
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
    verifyLatest("运行维护技术核验");
    const latest = task.results.filter((result) => result.attempt_id === attempt.attempt_id).at(-1);
    const failed = latest?.verifications.filter((v) => v.axis === "technical").at(-1);
    if (failed?.outcome === "FAIL") {
      controls.append(
        el("p", {}, "复核仍使用本轮结果；返工会新开一轮，旧证据保留。新任务包须重新登记授权，不会自动执行。"),
        action("发起下一轮返工", async () => {
          const id = failed.verification_id;
          await api(
            "/v1/tasks/" + encodeURIComponent(task.task_id) + "/attempts",
            { idempotency_key: "work-rework:" + id, base_fingerprint: id }
          );
        })
      );
    }
  }
  return controls;
}
function bytesBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
async function importImage(project2, file) {
  if (!["image/jpeg", "image/png"].includes(file.type) || !file.size || file.size > 32 * 1024 * 1024)
    throw new Error("请选择 32 MiB 以内的 PNG 或 JPEG 原件。");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const key = Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { asset } = await api(
    `/projects/${project2.root_path}/assets`,
    { idempotency_key: key, content_base64: bytesBase64(bytes) }
  );
  if (asset.sha256 !== "sha256:" + key) throw new Error("保存后的原件与所选文件摘要不一致。");
  return asset;
}
function regionEditor(image, label, readOnly = false) {
  const marker = el("span", { class: "handoff-mark-outline", hidden: true, "aria-hidden": "true" });
  image.draggable = false;
  const frame = el("div", { class: "handoff-mark-frame" }, image, marker);
  const names = ["左", "上", "宽", "高"];
  const inputs = names.map((name) => el("input", {
    type: "number",
    min: 0,
    max: 100,
    step: 0.01,
    "aria-label": label + " · " + name + " %"
  }));
  const note = el("p", { class: "handoff-mark-hint", role: "status" }, "");
  const read = () => {
    if (inputs.every((input) => input.value === "" && !input.validity.badInput)) return null;
    const [x, y, width, height] = inputs.map((input) => input.valueAsNumber);
    if (inputs.some((input) => !input.validity.valid) || x === void 0 || y === void 0 || width === void 0 || height === void 0 || ![x, y, width, height].every(Number.isFinite) || x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 100 || y + height > 100)
      throw new Error("圈选需填完整，尺寸必须大于零且不能超出原件。");
    return { x, y, width, height };
  };
  const paint = () => {
    try {
      const box = read();
      marker.hidden = !box;
      note.textContent = "";
      if (box) {
        marker.style.left = box.x + "%";
        marker.style.top = box.y + "%";
        marker.style.width = box.width + "%";
        marker.style.height = box.height + "%";
      }
    } catch (error) {
      marker.hidden = true;
      note.textContent = errMsg(error);
    }
  };
  inputs.forEach((input) => input.addEventListener("input", paint));
  const point = (event) => {
    const b = image.getBoundingClientRect();
    const bound = (n) => Math.round(Math.max(0, Math.min(100, n)) * 100);
    return [bound(100 * (event.clientX - b.left) / b.width), bound(100 * (event.clientY - b.top) / b.height)];
  };
  let start = null;
  image.addEventListener("pointerdown", (event) => {
    if (readOnly || event.button !== 0 || !image.complete || !image.naturalWidth) return;
    const [x, y] = point(event);
    start = { id: event.pointerId, x, y };
    image.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  const update = (event) => {
    if (!start || start.id !== event.pointerId) return;
    const [x, y] = point(event);
    if (x === start.x || y === start.y) return;
    [Math.min(x, start.x), Math.min(y, start.y), Math.abs(x - start.x), Math.abs(y - start.y)].forEach((v, i) => {
      inputs[i].value = String(v / 100);
    });
    paint();
  };
  image.addEventListener("pointermove", update);
  image.addEventListener("pointerup", (event) => {
    update(event);
    if (start?.id === event.pointerId) start = null;
  });
  image.addEventListener("pointercancel", (event) => {
    if (start?.id === event.pointerId) start = null;
  });
  const clear = () => {
    inputs.forEach((input) => {
      input.value = "";
    });
    paint();
  };
  const controls = el(
    "div",
    { class: "handoff-mark-controls" },
    el("p", {}, "拖出一个框，或键盘输入百分比。"),
    el("div", { class: "handoff-mark-values" }, ...inputs.map((input, i) => field(names[i] + " %", input))),
    note,
    el("button", { type: "button", class: "ghost-btn", onclick: clear }, "清除圈选")
  );
  const restore = (box) => {
    [box.x, box.y, box.width, box.height].forEach((v, i) => {
      inputs[i].value = String(v);
    });
    paint();
  };
  if (readOnly) frame.classList.add("handoff-mark-readonly");
  return { frame, controls, read, restore };
}
const markPrefix = "圈选标注（原件坐标 %）：";
function markText(identity, bounds) {
  return markPrefix + JSON.stringify({ ...identity, bounds_pct: bounds });
}
function recoverMark(detail, identity) {
  const offset = detail.lastIndexOf("\n\n" + markPrefix);
  if (offset < 0) return null;
  try {
    const saved = JSON.parse(detail.slice(offset + 2 + markPrefix.length));
    if (!saved || Object.entries(identity).some(([k, v]) => saved[k] !== v)) return null;
    const box = saved.bounds_pct;
    if (!box || ![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.x < 0 || box.y < 0 || box.width <= 0 || box.height <= 0 || box.x + box.width > 100 || box.y + box.height > 100) return null;
    return { box, note: detail.slice(0, offset) };
  } catch {
    return null;
  }
}
async function renderTaskStart(target) {
  const s = { design: true, nonce: 0 };
  const say = el("p", { role: "status", "aria-live": "polite", class: "awl-start-status" }, "");
  const recent = el("nav", { "aria-label": "近期任务", class: "awl-start-recent" }, el("p", {}, "正在读回任务…"));
  const recentTitle = el("h3", {}, "最近");
  const projectResume = el("div", { "aria-label": "当前项目任务", hidden: true });
  const projectPick = el("select", { "aria-label": "任务项目" });
  const tool = el("select", { "aria-label": "外部工具或交接方式" });
  const ask = el("textarea", { "aria-label": "任务描述", rows: 4, maxlength: 850, placeholder: "说清楚要做什么，可用 @ 选取项目参考" });
  const title = el("h2", {}, "今天要做什么？");
  const reference = el("div", { class: "awl-start-refs", hidden: true });
  const pickedList = el("div", { class: "awl-start-picks", "aria-label": "已选参考" });
  const picked = /* @__PURE__ */ new Map();
  const importing = /* @__PURE__ */ new Set();
  let projects2 = [];
  let ledgerRows = null;
  let modeChosen = false;
  let registryReady = false;
  let projectBusy = false;
  let projectUncertain = false;
  let draftPlan;
  const design = el("button", { type: "button", "aria-pressed": "true" }, "设计协作");
  const work = el("button", { type: "button", "aria-pressed": "false" }, "工作与维护");
  const help = el("p", { class: "awl-start-boundary" }, "生成任务交接，实际制作在外部软件完成。");
  const launchHint = el("small", {});
  const localHost = () => s.design && tool.value.startsWith("本机 ") ? startingHost(tool.value.slice(3)) : void 0;
  function updateLaunchHint() {
    launchHint.textContent = localHost() ? "先创建任务，再检查本机软件。不会自动启动。" : "人工交接 · 不会自动启动外部工具。";
  }
  tool.onchange = () => {
    updateLaunchHint();
    detail.hidden = true;
  };
  const detail = el("aside", { class: "awl-start-readout", hidden: true, "aria-label": "交接预览" });
  const activeProject = () => projects2.find((p) => p.project_id === projectPick.value);
  const pageStillHere = () => screen.isConnected;
  const closeRefs = () => {
    reference.hidden = true;
    reference.replaceChildren();
    s.nonce++;
  };
  function refreshPicks() {
    pickedList.replaceChildren(...[...picked.values()].map((asset, i) => el(
      "button",
      {
        type: "button",
        title: asset.id,
        "aria-label": `移除参考 ${i + 1}`,
        onclick: () => {
          picked.delete(asset.id);
          refreshPicks();
        }
      },
      "@参考 " + (i + 1) + " ×"
    )));
  }
  function refreshProjectPick(candidate = projectPick.value) {
    const available = projects2.filter((p) => p.source === (s.design ? "design" : "work"));
    projectPick.replaceChildren(
      option("", available.length ? "选择项目" : "还没有此类项目"),
      ...available.map((p) => option(p.project_id, p.display_name))
    );
    projectPick.value = available.some((p) => p.project_id === candidate) ? candidate : available.length === 1 ? available[0].project_id : "";
  }
  const projectName = el("input", { type: "text", maxlength: 120, placeholder: "例如 品牌视觉或产品维护" });
  const projectRoot = el("input", { type: "text", maxlength: 1024, placeholder: "运行工作台的电脑上，已有文件夹的路径" });
  const rootField = field("本机项目路径", projectRoot);
  const saveProject = el("button", { type: "submit", class: "primary-btn" }, "保存项目");
  const cancelProject = el("button", { type: "button", class: "ghost-btn", onclick: () => {
    projectForm.hidden = true;
    addProject.focus();
  } }, "取消");
  const addProject = el("button", {
    type: "button",
    class: "ghost-btn",
    hidden: true,
    "aria-expanded": "false",
    "aria-controls": "awl-start-project-form",
    onclick: () => {
      projectForm.hidden = !projectForm.hidden;
      addProject.setAttribute("aria-expanded", String(!projectForm.hidden));
      if (!projectForm.hidden) projectName.focus();
    }
  }, "新建项目");
  cancelProject.addEventListener("click", () => addProject.setAttribute("aria-expanded", "false"));
  const projectMessage = el("p", { role: "status", "aria-live": "polite" });
  const projectForm = el(
    "form",
    { id: "awl-start-project-form", class: "awl-start-project-form", hidden: true },
    field("项目名称", projectName),
    rootField,
    el("div", {}, saveProject, cancelProject),
    projectMessage
  );
  projectForm.onsubmit = async (event) => {
    event.preventDefault();
    if (!registryReady || projectBusy) return;
    const source = s.design ? "design" : "work";
    const name = projectName.value.trim();
    const root = projectRoot.value.trim();
    if (!projectUncertain && !name) {
      projectMessage.textContent = "请填写项目名称。";
      projectName.focus();
      return;
    }
    if (!projectUncertain && source === "work" && !root) {
      projectMessage.textContent = "请填写本机已有项目文件夹的路径。";
      projectRoot.focus();
      return;
    }
    const checking = projectUncertain;
    projectBusy = true;
    saveProject.disabled = cancelProject.disabled = addProject.disabled = submit.disabled = true;
    projectMessage.textContent = projectUncertain ? "正在重新核对项目…" : "正在保存本机项目…";
    try {
      if (projectUncertain) {
        const refreshed = await api("/v1/projects");
        if (!Array.isArray(refreshed.unified)) throw new Error("项目列表未读回。");
        projects2 = refreshed.unified;
        refreshProjectPick();
        refreshProjectGroups();
        renderProjectTasks();
        projectUncertain = false;
        projectMessage.textContent = "项目列表已刷新。请先查看是否已有该项目，再决定是否保存。";
        return;
      }
      const created = await api("/v1/projects", { name, source, ...source === "work" ? { root_path: root } : {} });
      if (!created?.project_id || created.source !== source) throw new WriteOutcomeUnknownError("创建结果未读回。");
      if (!pageStillHere()) return;
      projects2 = [...projects2.filter((p) => p.project_id !== created.project_id), created];
      refreshProjectGroups();
      if (s.design === (source === "design")) {
        refreshProjectPick(created.project_id);
        projectPick.dispatchEvent(new Event("change"));
        projectName.value = projectRoot.value = "";
        projectForm.hidden = true;
        addProject.setAttribute("aria-expanded", "false");
        ask.focus();
      }
      say.textContent = "已新建项目「" + created.display_name + "」，现在可以创建任务。";
    } catch (error) {
      const refusal = error instanceof Error && "serviceEnvelope" in error;
      if (!checking && (error instanceof WriteOutcomeUnknownError || !refusal)) projectUncertain = true;
      projectMessage.textContent = checking ? "项目列表未读回。请再次核对，不要重复提交。" : projectUncertain ? "创建结果待核对。先刷新项目列表，不要重复提交。" : errMsg(error).includes("WORK_PROJECT_ROOT_MISSING") ? "未找到该文件夹。请确认它位于运行工作台的电脑上。" : errMsg(error);
    } finally {
      projectBusy = false;
      saveProject.textContent = projectUncertain ? "核对项目列表" : "保存项目";
      saveProject.disabled = cancelProject.disabled = addProject.disabled = submit.disabled = false;
    }
  };
  function setMode(isDesign) {
    s.design = isDesign;
    closeRefs();
    picked.clear();
    refreshPicks();
    detail.hidden = true;
    design.setAttribute("aria-pressed", String(isDesign));
    work.setAttribute("aria-pressed", String(!isDesign));
    refreshProjectPick();
    rootField.hidden = isDesign;
    projectMessage.textContent = "";
    const choices = isDesign ? ["手动交接", "本机 Blender", "本机 FreeCAD", "Photoshop", "Illustrator", "Figma", "Blender"] : ["手动交接", "Codex", "其他 Agent"];
    tool.replaceChildren(...choices.map((name) => option(name, name === "Blender" ? "Blender（人工交接）" : name)));
    updateLaunchHint();
    ask.placeholder = isDesign ? "例如：把展厅主墙的边框减窄，保留标题和灯光。输入 @ 可选参考。" : "例如：检查工作流为何卡住，记录复现步骤和验证依据。";
    help.textContent = isDesign ? "在这里说明任务，实际设计在外部工具完成。" : "在这里整理维护任务，实际检查在外部工具完成。";
    picker.hidden = !isDesign;
    renderProjectTasks();
  }
  async function openRefs() {
    if (!s.design) return;
    const current = activeProject();
    if (!current) {
      say.textContent = "先选择设计项目，再添加参考。";
      projectPick.focus();
      return;
    }
    reference.hidden = false;
    const nonce = ++s.nonce;
    reference.replaceChildren(el("p", {}, "正在读取项目参考…"));
    const currentPanel = () => nonce === s.nonce && pageStillHere() && activeProject()?.project_id === current.project_id;
    const listBox = el("div", { class: "awl-start-reflist", "aria-live": "polite" }, el("p", {}, "正在读取项目参考…"));
    const importNotice = el("p", { role: "status", "aria-live": "polite" });
    const file = el("input", { type: "file", accept: "image/png,image/jpeg", "aria-label": "新参考图" });
    const add = (asset) => {
      if (picked.size >= 4 && !picked.has(asset.id)) {
        importNotice.textContent = "一次最多附 4 张参考，请先移除一张。";
        return false;
      }
      picked.set(asset.id, asset);
      refreshPicks();
      closeRefs();
      ask.focus();
      say.textContent = "已关联 " + picked.size + " 张参考。";
      return true;
    };
    const readAndPick = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
      if (!currentPanel() || importing.has(current.project_id)) return;
      if (picked.size >= 4) {
        importNotice.textContent = "一次最多附 4 张参考，请先移除一张。";
        return;
      }
      const image = file.files?.[0];
      if (!image) {
        importNotice.textContent = "请先选择一张 PNG 或 JPEG。";
        file.focus();
        return;
      }
      importing.add(current.project_id);
      readAndPick.disabled = file.disabled = true;
      importNotice.textContent = "正在保存到本机项目…";
      try {
        const asset = await importImage(current, image);
        if (currentPanel()) add(asset);
      } catch (error) {
        if (currentPanel()) importNotice.textContent = errMsg(error);
      } finally {
        importing.delete(current.project_id);
        readAndPick.disabled = file.disabled = false;
      }
    } }, "导入并引用");
    reference.replaceChildren(
      el("div", { class: "awl-start-refhead" }, el("strong", {}, "项目参考"), el("button", { type: "button", onclick: closeRefs }, "关闭")),
      el("div", { class: "awl-start-refimport" }, field("从本机选择 PNG 或 JPEG", file), readAndPick, importNotice),
      listBox
    );
    try {
      const r = await api(`/projects/${current.root_path}/assets`);
      if (!currentPanel()) return;
      if (!Array.isArray(r.assets)) throw new Error("项目参考未读回。");
      const list = r.assets.filter((a) => ["image/png", "image/jpeg"].includes(a.media_type));
      listBox.replaceChildren(...list.length ? list.map((asset, i) => el("button", {
        type: "button",
        onclick: () => {
          add(asset);
        }
      }, `添加参考 ${i + 1} · ${asset.width} × ${asset.height} · ${asset.sha256.slice(-8)}`)) : [el("p", {}, "这个项目还没有可引用的图片。")]);
    } catch (error) {
      if (currentPanel()) listBox.replaceChildren(el("p", {}, errMsg(error)));
    }
  }
  const picker = el("button", { type: "button", class: "ghost-btn", onclick: () => {
    void openRefs();
  } }, "@ 参考");
  ask.addEventListener("keydown", (event) => {
    if (event.key === "@" && s.design) {
      event.preventDefault();
      void openRefs();
    }
    if (event.key === "Escape" && !reference.hidden) {
      closeRefs();
    }
  });
  design.onclick = () => {
    modeChosen = true;
    setMode(true);
  };
  work.onclick = () => {
    modeChosen = true;
    setMode(false);
  };
  projectPick.onchange = () => {
    picked.clear();
    refreshPicks();
    closeRefs();
    detail.hidden = true;
    renderProjectTasks();
  };
  const preview2 = el("button", { type: "button", class: "ghost-btn", onclick: () => {
    if (!detail.hidden) {
      detail.hidden = true;
      return;
    }
    detail.hidden = false;
    detail.replaceChildren(
      el(
        "div",
        { class: "awl-start-refhead" },
        el("h3", {}, "交接预览"),
        el("button", { type: "button", class: "ghost-btn", onclick: () => {
          detail.hidden = true;
        } }, "关闭")
      ),
      el("p", {}, ask.value.trim() || "还没有填写任务。"),
      el("p", {}, "预定执行工具：" + tool.value),
      el("p", {}, picked.size ? "关联 " + picked.size + " 张参考" : "未关联参考"),
      el("small", {}, "仅供预览，不会发送或运行外部工具。")
    );
  } }, "预览交接");
  const submit = el("button", { type: "button", class: "primary-btn", onclick: async () => {
    submit.disabled = true;
    try {
      const project2 = activeProject();
      if (!project2 || project2.source !== (s.design ? "design" : "work")) throw new Error("请先选择任务项目。");
      if (importing.has(project2.project_id)) throw new Error("参考正在保存，完成后再创建任务。");
      const request = needed(ask.value, "请先描述任务。");
      const mode = s.design ? "design" : "work";
      const toolName = tool.value;
      const targetName = request.split(/\r?\n/)[0].slice(0, 100);
      const host = localHost();
      const materials = [host ? "执行方式：本机 " + host + "（手动启动）" : "执行方式：人工交接 · " + toolName, request].join("\n");
      const refs = [...picked.values()];
      say.textContent = "正在保存本机任务…";
      let inputRefs;
      let pin = {};
      if (mode === "design") {
        const key = JSON.stringify([project2.project_id, request, refs.map((a) => [a.id, a.version_id, a.sha256])]);
        if (draftPlan?.key !== key) {
          const saved = await api(
            `/projects/${project2.root_path}/assistance-plans`,
            {
              objective: request,
              output_type: "STORYBOARD",
              created_by: "user",
              neutral_creative: null,
              brand_constraints: [],
              role_constraints: [],
              lens: null,
              sound: null,
              references: refs.map((asset) => ({ kind: "ASSET", id: asset.id })),
              external_steps: [],
              known_gaps: [],
              limits: []
            }
          );
          draftPlan = { key, id: saved.plan.plan_id, revision: saved.plan.revision };
        }
        const bound = draftPlan;
        const snap = await api(
          `/projects/${project2.root_path}/assistance-plans/${bound.id}/revisions/${bound.revision}`
        );
        if (snap.document.references.length !== refs.length || refs.some((a) => !snap.document.references.some((r) => r.kind === "ASSET" && r.id === a.id && r.sha256 === a.sha256))) throw new Error("参考发生变化，未创建任务。请重选参考。");
        inputRefs = [{ kind: "design_plan_ref", design_project_id: project2.root_path, plan_id: bound.id }];
        pin = { revision_policy: "IMMUTABLE_PIN", plan_revision: bound.revision };
      } else inputRefs = [{ kind: "work_project", project_id: project2.project_id }];
      const created = await api("/v1/tasks", {
        project_id: project2.project_id,
        kind: mode,
        title: targetName,
        input_refs: inputRefs,
        acceptance: {
          delivery: request,
          materials,
          professional_required: mode === "design",
          data_origin: project2.data_origin,
          ...mode === "design" ? { returned_asset_required: true } : {},
          ...host ? { preferred_local_host: host } : {},
          ...pin
        }
      });
      draftPlan = void 0;
      if (pageStillHere()) window.location.hash = mode === "design" ? pageLink(project2.project_id, created.task_id) : recordLink(project2.project_id, created.task_id);
    } catch (error) {
      say.textContent = errMsg(error);
    } finally {
      submit.disabled = false;
    }
  } }, "创建交接任务");
  const grouped = el("nav", { "aria-label": "项目分组", class: "awl-start-groups" });
  const taskHref = (row) => row.kind === "design" ? pageLink(row.project_id, row.task_id) : recordLink(row.project_id, row.task_id);
  function renderProjectTasks() {
    if (!ledgerRows) return;
    const active = activeProject();
    recentTitle.textContent = active ? "项目近期任务" : "最近";
    projectResume.hidden = !active;
    grouped.querySelectorAll("button[data-project]").forEach((control) => control.setAttribute("aria-pressed", String(control.dataset.project === active?.project_id)));
    const rows = ledgerRows.filter((row) => (row.kind === "design" || isWorkRecord(row)) && (active ? row.project_id === active.project_id : projects2.some((p) => p.project_id === row.project_id)));
    recent.replaceChildren(...rows.length ? rows.slice(0, 7).map((t) => el(
      "a",
      { href: taskHref(t) },
      el("strong", {}, t.title),
      el("small", {}, lifecycleLabels[t.lifecycle] ?? "状态未识别")
    )) : [el("p", {}, "暂无任务")]);
    if (!active) {
      projectResume.replaceChildren();
      return;
    }
    const live = rows.find((row) => row.lifecycle === "ACTIVE") ?? rows.find((row) => row.lifecycle === "READY" || row.lifecycle === "DRAFT");
    if (!live) {
      projectResume.replaceChildren(el("small", {}, rows.length ? "「" + active.display_name + "」暂无进行中或待开始的任务。历史记录仍在项目近期任务。" : "「" + active.display_name + "」还没有任务，可在下方描述第一个任务。"));
      return;
    }
    projectResume.replaceChildren(
      el("a", { href: taskHref(live), class: "ghost-btn" }, "打开" + (lifecycleLabels[live.lifecycle] ?? "") + "任务：" + live.title),
      el("small", {}, "项目：" + active.display_name + "。只打开记录，不会自动执行。")
    );
  }
  function refreshProjectGroups() {
    grouped.replaceChildren(...projects2.length ? projects2.slice(0, 8).map((p) => el("button", {
      type: "button",
      "data-project": p.project_id,
      "aria-pressed": String(activeProject()?.project_id === p.project_id),
      onclick: () => {
        modeChosen = true;
        if (p.project_id !== projectPick.value) {
          if (s.design !== (p.source === "design")) setMode(p.source === "design");
          projectPick.value = p.project_id;
          projectPick.dispatchEvent(new Event("change"));
        }
      }
    }, el("span", { "aria-hidden": "true" }, "▱"), p.display_name)) : [el("p", {}, "暂无项目")]);
  }
  const newTask = el("button", { type: "button", class: "awl-start-new", onclick: () => ask.focus() }, "＋ 新建任务");
  const samples = [
    ["准备一份设计交接说明", true, "整理这张参考图的修改要求，列清需要保留的元素和验收标准。"],
    ["检查工作流卡在哪里", false, "检查这条工作流卡在哪一步，记录复现方式和验证结果。"],
    ["清点本周交付与返稿", true, "整理现有成果，列出已收到的版本、仍待修改的内容和待审项。"]
  ];
  const sampleList = el("div", { class: "awl-start-samples", "aria-label": "任务示例" }, ...samples.map(([caption, mode, body]) => el("button", { type: "button", onclick: () => {
    if (ask.value.trim()) {
      ask.focus();
      return;
    }
    modeChosen = true;
    setMode(mode);
    ask.value = body;
    ask.focus();
  } }, caption, " ↗")));
  const screen = el(
    "div",
    { class: "awl-start" },
    el(
      "aside",
      { class: "awl-start-rail" },
      el(
        "div",
        { class: "awl-start-brand" },
        el("i", { "aria-hidden": "true" }, "◈"),
        el("div", {}, el("strong", {}, "AI-WORK-LAB"), el("small", {}, "个人工作台"))
      ),
      newTask,
      el(
        "nav",
        { "aria-label": "工作台入口", class: "awl-start-links" },
        el("a", { href: "#/current-work" }, "运行观察"),
        el("a", { href: "#/projects" }, "项目与参考"),
        el("a", { href: "#/dashboard?overview=1" }, "完整总览"),
        el("a", { href: "#/settings" }, "设置")
      ),
      recentTitle,
      recent,
      el("h3", {}, "分组"),
      grouped
    ),
    el(
      "section",
      { class: "awl-start-stage" },
      el("div", { class: "awl-start-intro" }, title),
      el("div", { class: "awl-start-modes", role: "group", "aria-label": "任务类型" }, design, work),
      projectResume,
      el(
        "div",
        { class: "awl-start-composer-shell" },
        el(
          "div",
          { class: "awl-start-composer" },
          ask,
          pickedList,
          reference,
          el("div", { class: "awl-start-tools" }, picker, preview2, tool, submit)
        ),
        el("div", { class: "awl-start-context" }, projectPick, addProject, launchHint),
        projectForm
      ),
      say,
      sampleList,
      help
    ),
    detail
  );
  target.replaceChildren(screen);
  setMode(true);
  submit.disabled = true;
  try {
    const [registry, ledger] = await Promise.all([
      api("/v1/projects"),
      api("/v1/tasks")
    ]);
    if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks)) throw new Error("项目或任务未读回。");
    projects2 = registry.unified;
    ledgerRows = [...ledger.tasks].sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? "") || a.task_id.localeCompare(b.task_id));
    refreshProjectGroups();
    const onlyWork = projects2.length > 0 && projects2.every((p) => p.source === "work");
    setMode(!modeChosen && onlyWork ? false : s.design);
    registryReady = true;
    addProject.hidden = false;
    submit.disabled = false;
  } catch {
    recent.replaceChildren(el("p", {}, "任务未读回"));
    say.textContent = "未能读回项目或任务。当前无法确认是否有在办任务。";
  }
}
function taskNavigation() {
  return el(
    "div",
    { class: "awl-task-navigation" },
    el(
      "a",
      { href: "#/dashboard", class: "awl-task-brand" },
      el("i", { "aria-hidden": "true" }, "◈"),
      el("span", {}, el("strong", {}, "AI-WORK-LAB"), el("small", {}, "个人工作台"))
    ),
    el("a", { href: "#/dashboard", class: "awl-task-new" }, "＋ 新建任务"),
    el(
      "nav",
      { "aria-label": "任务工作台导航" },
      el("a", { href: "#/current-work" }, "运行观察"),
      el("a", { href: "#/projects" }, "项目与参考")
    )
  );
}
async function renderHandoffs(target) {
  const view = el("div", { class: "awl-task-page" });
  target.append(view);
  await renderTaskHandoffs(view);
}
async function renderTaskHandoffs(target) {
  const routeHash = window.location.hash;
  const params = new URLSearchParams(routeHash.split("?")[1]);
  const { unified } = await api("/v1/projects");
  if (!Array.isArray(unified)) {
    target.append(el("h2", {}, "任务交接"), ...shapeNoticeRows({ [SHAPE_MISSING]: ["unified"] }));
    return;
  }
  if (params.get("workCreate") === "1") {
    target.append(el(
      "div",
      { class: "awl-task-split" },
      el("aside", { class: "awl-task-rail" }, taskNavigation()),
      el("div", { class: "awl-task-record" }, workTaskForm(unified, params.get("project")))
    ));
    return;
  }
  const recordId = params.get("record");
  if (recordId !== null) {
    const project22 = unified.find((row) => row.project_id === params.get("project"));
    const back = el("a", { href: "#/dashboard" }, "返回总览");
    if (!project22) {
      target.append(section("工作任务记录", el("p", {}, "未找到链接中的项目。"), back));
      return;
    }
    const task2 = await api(`/v1/tasks/${encodeURIComponent(recordId)}`);
    if (task2.task_id !== recordId || task2.project_id !== project22.project_id || !isWorkRecord(task2)) {
      target.append(section("工作任务记录", el("p", {}, "此任务不属于链接中的工作记录。"), back));
      return;
    }
    const fromGovernance = governanceQuery(params);
    if (fromGovernance?.project === project22.project_id) {
      back.href = governanceLink(fromGovernance);
      back.textContent = "返回项目治理";
    }
    const support = await api(
      `/v1/tasks/${encodeURIComponent(task2.task_id)}/completion`
    );
    const state = support.supported ? "当前完成依据已读回" : support.historical_fact ? "有历史通过记录，当前完成依据不足" : "当前完成依据不足";
    const lifecycleState = task2.lifecycle === "COMPLETED" && support.supported !== true ? "当前完成依据不足" : lifecycleLabels[task2.lifecycle] ?? task2.lifecycle;
    const evidenceMode = params.has("governanceEvidence");
    const workControls = evidenceMode ? null : await workHandoffControls(task2);
    const auditControls = [];
    if (task2.attempts.some((attempt2) => attempt2.pack_ref?.flavor === "ordinary_work_brief")) {
      const status = el("p", { role: "status", "aria-live": "polite" });
      const download = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
        download.disabled = true;
        status.textContent = "正在读取账本…";
        const endpoint = "/v1/projects/" + encodeURIComponent(project22.project_id) + "/tasks/" + encodeURIComponent(task2.task_id) + "/ordinary-audit?revision=" + encodeURIComponent(task2.revision);
        try {
          const report = await api(endpoint);
          if (report.document.schema !== "awl/ordinary-audit/v1" || report.document.project_id !== project22.project_id || report.document.task_id !== task2.task_id || report.document.task_revision !== task2.revision || !/^[0-9a-f]{64}$/.test(report.canonical_document_sha256)) throw new Error("ORDINARY_AUDIT_TASK_CHANGED");
          if (download.isConnected) {
            downloadFile(
              new Blob([JSON.stringify(report, null, 2) + "\n"], { type: "application/json" }),
              "AIWORKLAB-" + task2.task_id + "-ordinary-audit.json"
            );
            status.textContent = "已生成本机审计摘要，未发送。";
          }
        } catch (error) {
          const code = errMsg(error);
          status.textContent = code.includes("ORDINARY_AUDIT_TASK_CHANGED") ? "任务已变化，请刷新后再下载。" : code.includes("ORDINARY_AUDIT_EXPORT_LIMIT") ? "记录超过单次下载上限；没有生成不完整的摘要。" : "无法读取完整摘要，本次未生成文件。";
        } finally {
          download.disabled = false;
        }
      } }, "下载常规任务审计摘要");
      auditControls.push(fold(
        "本机审计摘要",
        el("p", {}, "仅下载当前账本摘要：区分本轮与历史轮，含记录编号和指纹，不含人名、路径、说明原文或文件内容。不是来源认证、签收或验收。"),
        download,
        status
      ));
    }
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
    const pinnedEvidence = selectedGovernanceEvidence(task2, params);
    const restorationRequested = params.has("restoreFromStop");
    const pinnedStop = restorationRequested ? selectedStoppedBasis(task2, params) : null;
    const restorationOption = el("div");
    const resultPanels = task2.results.map((result, index) => {
      const recentSourceReviews = latestOrdinaryReviewByRow(result);
      const isCurrentOrdinaryResult = result.raw.schema === "awl/ordinary-receipt/v1" && result.attempt_id === task2.current_attempt_id && index === task2.results.length - 1;
      const verificationRows = result.verifications.map((review) => el(
        "li",
        {},
        el("strong", {}, review.checks?.ordinary_disposition ? review.checks.ordinary_disposition === "STOP_WITHOUT_ACCEPTANCE" ? "本机停止跟进 · 未验收" : "本机恢复跟进 · 未验收" : review.checks?.ordinary_rework_requested ? "本机要求返工 · 未发送或验收" : review.checks?.ordinary_source_review ? "人工来源复核声明 · " + (ordinaryReviewLabels[review.checks.ordinary_source_review] ?? "结论无法识别") : typeof review.checks?.ordinary_byte_match === "boolean" ? "文件字节 · " + (review.checks.ordinary_byte_match ? "一致（来源仍未核验）" : "不一致") : `${review.axis === "technical" ? "技术核验" : "专业验收"} · ${review.outcome}`),
        ...review.checks?.ordinary_source_review && typeof review.checks.evidence_index === "number" ? [el("small", {}, !isCurrentOrdinaryResult ? "历史轮次声明" : recentSourceReviews.get(review.checks.evidence_index)?.verification_id === review.verification_id ? "该条证据最近的来源复核声明" : "该条证据较早的来源复核声明")] : [],
        el("p", {}, review.detail),
        ...review.checks?.ordinary_rework_snapshot?.last_verification_id ? [el("small", {}, "退回时所见的最后一条核验或跟进记录：" + review.checks.ordinary_rework_snapshot.last_verification_id)] : [],
        ...review.checks?.reviewed_through_verification_id ? [el("small", {}, "做此跟进决定时所见的最后一条记录：" + review.checks.reviewed_through_verification_id)] : [],
        ...review.checks?.previous_source_review_id ? [el("small", {}, "承接上一条复核记录：" + review.checks.previous_source_review_id)] : [],
        ...review.checks?.declared_reviewer ? [el("small", {}, "声明复核人：" + review.checks.declared_reviewer + "（身份未验证）")] : [],
        ...typeof review.checks?.evidence_index === "number" ? [el(
          "small",
          {},
          result.raw.evidence?.[review.checks.evidence_index]?.label ?? "证据条目未读回"
        )] : [],
        ...(review.evidence_refs ?? []).map((ref) => el("small", {}, ref))
      ));
      let byteControls = [];
      const exactEvidence = pinnedEvidence?.resultId === result.result_id ? pinnedEvidence : void 0;
      const byteRows = (result.raw.evidence ?? []).map((row, index2) => ({ row, index: index2 })).filter(({ row, index: index2 }) => (row.role === "historical_declared" || row.role === "current_rerun") && (!evidenceMode || exactEvidence?.index === index2 && /^[0-9a-f]{64}$/.test(row.sha256 ?? "")));
      if (result.raw.schema === "awl/ordinary-receipt/v1" && byteRows.length && task2.lifecycle !== "ARCHIVED") {
        const select = el("select", {}, ...byteRows.map(({ row, index: index2 }) => option(String(index2), row.label + " · " + evidenceRoles[row.role])));
        if (pinnedEvidence?.resultId === result.result_id && byteRows.some((row) => row.index === pinnedEvidence.index))
          select.value = String(pinnedEvidence.index);
        const file = el("input", { type: "file" });
        const status = el("p", { role: "status", "aria-live": "polite" });
        const form = el(
          "fieldset",
          { "aria-label": "核对证据字节" },
          el("legend", {}, "核对证据字节"),
          el("p", {}, "仅核对你所选文件的字节（最多 1 MiB）；文件不留存，不验证来源，不判任务完成。"),
          field("证据条目", select),
          field("选择用于核对的文件", file),
          status
        );
        form.append(el("button", { type: "button", onclick: async () => {
          const chosen = file.files?.[0];
          const selected2 = Number(select.value);
          if (!chosen || chosen.size > 1024 * 1024) {
            status.textContent = "请选择不超过 1 MiB 的文件。";
            return;
          }
          form.disabled = true;
          status.textContent = "正在核对…";
          try {
            const bytes = new Uint8Array(await chosen.arrayBuffer());
            await api("/v1/results/" + encodeURIComponent(result.result_id) + "/verifications", {
              axis: "ordinary_bytes",
              subject_sha256: result.content_sha256,
              evidence_index: selected2,
              sample_base64: bytesBase64(bytes)
            });
            if (form.isConnected) window.dispatchEvent(new Event("hashchange"));
          } catch (error) {
            status.textContent = errMsg(error);
          } finally {
            form.disabled = false;
          }
        } }, "核对文件字节"));
        byteControls = [form];
      }
      const sourceControls = [];
      const sourceRows = result.raw.evidence ?? [];
      if (isCurrentOrdinaryResult && sourceRows.length && task2.lifecycle === "ACTIVE" && (!evidenceMode || exactEvidence)) {
        let explain = function(code) {
          if (code.includes("ORDINARY_SOURCE_CURRENT_BYTE_MATCH_REQUIRED")) return "当前条目的最近一次字节核对必须一致。请刷新任务查阅最新结果。";
          if (code.includes("ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE")) return "缺失或未核实的历史材料没有可对照的来源声明，请登记材料不足。";
          if (code.includes("ORDINARY_SOURCE_ROW_REVIEW_CHANGED")) return "这条证据已有新的复核声明，本次未登记。请刷新、查看最新声明后再决定。";
          if (code.includes("ORDINARY_SOURCE_SUBJECT_CHANGED")) return "当前结果已变化。请刷新任务并重新确认要复核的记录。";
          return code;
        };
        const item = el("select", {}, ...sourceRows.flatMap((row, i) => !evidenceMode || exactEvidence?.index === i ? [option(String(i), row.label + " · " + evidenceRoles[row.role])] : []));
        const hasClaim = !evidenceMode || exactEvidence?.row.role === "historical_declared" || exactEvidence?.row.role === "current_rerun";
        const judgement = el(
          "select",
          {},
          option("", "请选择"),
          option("INSUFFICIENT", "材料不足"),
          ...hasClaim ? [
            option("SUPPORTS_CLAIM", "所见材料支持该条来源声明"),
            ...!evidenceMode || exactEvidence?.row.source_event ? [option("CONTRADICTS_CLAIM", "所见材料与该条来源声明矛盾")] : []
          ] : []
        );
        const person = el("input", { maxlength: 120 });
        const note = el("input", { maxlength: 1200, placeholder: "写出对照的来源渠道、原始事件或缺少的证据" });
        const notice2 = el("p", { role: "status" });
        const prior = el("p", { "aria-live": "polite" });
        const showPrior = () => {
          const previous2 = recentSourceReviews.get(Number(item.value));
          prior.textContent = previous2?.checks.ordinary_source_review ? "该条当前复核：" + ordinaryReviewLabels[previous2.checks.ordinary_source_review] + "。" + previous2.detail : "该条证据尚无人工来源复核声明。";
        };
        item.addEventListener("change", showPrior);
        showPrior();
        const form = el(
          "fieldset",
          { "aria-label": "人工复核证据来源" },
          el("legend", {}, "人工复核证据来源"),
          el("p", {}, "这是复核人的声明，不是独立认证或签字。支持某条声明前要先核对该条文件字节；来源矛盾需写出看到的对照材料，不等于字节不一致；历史缺件不能用新复验顶替。"),
          field("复核哪条证据", item),
          prior,
          field("来源复核结论", judgement),
          field("复核人（自填）", person),
          field("看到的材料或不足", note),
          notice2
        );
        form.append(el("button", { type: "button", onclick: async () => {
          const choice = judgement.value;
          const selected2 = Number(item.value);
          const row = sourceRows[selected2];
          if (!choice || !person.value.trim() || !note.value.trim()) {
            notice2.textContent = "请选择结论，填写复核人和依据。";
            return;
          }
          const supports = choice === "SUPPORTS_CLAIM";
          if ((supports || choice === "CONTRADICTS_CLAIM") && (row?.role !== "historical_declared" && row?.role !== "current_rerun" || choice === "CONTRADICTS_CLAIM" && !row?.source_event)) {
            notice2.textContent = explain("ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE");
            return;
          }
          const last = result.verifications.filter((v) => v.checks?.evidence_index === selected2 && typeof v.checks?.ordinary_byte_match === "boolean").at(-1);
          if (supports && last?.checks?.ordinary_byte_match !== true) {
            notice2.textContent = explain("ORDINARY_SOURCE_CURRENT_BYTE_MATCH_REQUIRED");
            return;
          }
          form.disabled = true;
          notice2.textContent = "正在登记…";
          try {
            await api("/v1/results/" + encodeURIComponent(result.result_id) + "/verifications", {
              axis: "ordinary_source_review",
              subject_sha256: result.content_sha256,
              evidence_index: selected2,
              decision: choice,
              reviewer: person.value.trim(),
              statement: note.value.trim(),
              byte_check_id: supports ? last?.verification_id : null,
              expected_prior_review_id: recentSourceReviews.get(selected2)?.verification_id ?? null
            });
            if (form.isConnected) window.dispatchEvent(new Event("hashchange"));
          } catch (error) {
            notice2.textContent = explain(errMsg(error));
          } finally {
            form.disabled = false;
          }
        } }, "登记来源复核声明"));
        sourceControls.push(form);
      }
      const reworkControls = [];
      const activeReworkAttempt = task2.attempts.find((a) => a.attempt_id === task2.current_attempt_id && a.attempt_id === result.attempt_id);
      if (!evidenceMode && result.raw.schema === "awl/ordinary-receipt/v1" && activeReworkAttempt && index === task2.results.length - 1 && task2.lifecycle === "ACTIVE") {
        const why = el("input", { maxlength: 1200 });
        const status = el("p", { role: "status" });
        const localBlocker = activeReworkAttempt.ordinary_blockers?.at(-1);
        const group = el(
          "fieldset",
          {},
          el("legend", {}, "退回本轮结果"),
          el("p", {}, "保留当前结果和证据，另开一轮。不会发送返工、执行任务或判通过。"),
          el("p", {}, "退回依据包含此页所见的本轮阻塞、核验和跟进记录。若期间有变更，先重新查看。"),
          ...localBlocker?.decision === "SET" && localBlocker.category && localBlocker.binding_sha256 === activeReworkAttempt.pack_ref?.binding_sha256 ? [el("p", {}, "当前人工阻塞：" + blockerLabels[localBlocker.category] + " · " + localBlocker.reason)] : [],
          field("要返工的内容和原因", why),
          status
        );
        group.append(el("button", { type: "button", class: "handoff-action", onclick: async () => {
          if (!why.value.trim()) {
            status.textContent = "请写明返工内容和原因。";
            return;
          }
          group.disabled = true;
          status.textContent = "正在登记…";
          try {
            await api("/v1/results/" + encodeURIComponent(result.result_id) + "/ordinary-rework", {
              subject_sha256: result.content_sha256,
              reason: why.value.trim(),
              expected_task_revision: task2.revision,
              expected_attempt_revision: activeReworkAttempt.revision,
              expected_last_verification_id: result.verifications.at(-1)?.verification_id ?? null
            });
            if (group.isConnected) window.dispatchEvent(new Event("hashchange"));
          } catch (error) {
            const code = errMsg(error);
            status.textContent = code.includes("ORDINARY_REWORK_BASIS_CHANGED") ? "本轮阻塞、核验或跟进记录有变更，未创建新轮。请刷新查看后，再决定是否退回。" : code.includes("ORDINARY_REWORK_SOURCE_CHANGED") ? "结果已变更，请重开任务查看当前轮次。" : code;
          } finally {
            group.disabled = false;
          }
        } }, "退回并创建下一轮"));
        reworkControls.push(group);
      }
      const dispositionControls = [];
      const previous = result.verifications.filter((v) => v.checks?.ordinary_disposition).at(-1);
      const archived = task2.lifecycle === "ARCHIVED";
      if (!evidenceMode && result.raw.schema === "awl/ordinary-receipt/v1" && result.attempt_id === task2.current_attempt_id && index === task2.results.length - 1 && (!restorationRequested || !!pinnedStop) && (task2.lifecycle === "ACTIVE" || archived && previous?.checks?.ordinary_disposition === "STOP_WITHOUT_ACCEPTANCE")) {
        const why = el("input", { maxlength: 1200 });
        const status = el("p", { role: "status" });
        const group = el(
          "fieldset",
          {},
          el("legend", {}, "本机跟进决定"),
          el("p", {}, archived ? "恢复同一轮的跟进，保留原结果和停止原因；不会自动执行或验收。" : "如果不再跟进，可保留原件、未核验项和原因后归档。停止跟进不是通过验收或第三方签收。"),
          el("p", {}, result.verifications.length ? "依据：当前页面已读回 " + result.verifications.length + " 条核验或跟进记录。新记录出现时，本决定不会登记。" : "本页暂没有核验或跟进记录。出现新记录后，请重新查看再决定。"),
          field("跟进决定原因", why),
          status
        );
        group.append(el("button", { type: "button", class: "ghost-btn", onclick: async () => {
          if (!why.value.trim()) {
            status.textContent = "填写原因后再确认。";
            return;
          }
          group.disabled = true;
          status.textContent = "正在登记…";
          try {
            await api("/v1/results/" + encodeURIComponent(result.result_id) + "/ordinary-disposition", {
              subject_sha256: result.content_sha256,
              expected_task_revision: task2.revision,
              expected_last_verification_id: result.verifications.at(-1)?.verification_id ?? null,
              decision: archived ? "RESUME_FOLLOW_UP" : "STOP_WITHOUT_ACCEPTANCE",
              reason: why.value.trim()
            });
            if (group.isConnected) {
              if (pinnedStop && fromGovernance)
                window.location.hash = recordLink(project22.project_id, task2.task_id) + "&" + governanceParams(fromGovernance).toString();
              else window.dispatchEvent(new Event("hashchange"));
            }
          } catch (error) {
            const code = errMsg(error);
            status.textContent = code.includes("ORDINARY_DISPOSITION_EVIDENCE_CHANGED") ? "本轮有了新核验或跟进记录，本次决定未登记。请刷新查看新记录，再决定是否继续跟进。" : code.includes("ORDINARY_DISPOSITION_STATE_CHANGED") || code.includes("ORDINARY_DISPOSITION_SUBJECT_CHANGED") ? "跟进状态或结果已变更，请重开任务再确认。" : code;
          } finally {
            group.disabled = false;
          }
        } }, archived ? "恢复跟进（不验收）" : "停止跟进（不验收）"));
        if (pinnedStop?.result.result_id === result.result_id)
          restorationOption.replaceChildren(el("button", {
            type: "button",
            class: "ghost-btn",
            onclick: () => why.focus()
          }, "查看人工恢复选项"));
        dispositionControls.push(group);
      }
      return section(
        `结果 ${index + 1}`,
        el("p", {}, result.raw.summary || "未提供结果说明。"),
        el("small", {}, result.content_sha256),
        ...result.raw.schema === "awl/ordinary-receipt/v1" && result.raw.evidence?.length ? [
          el("p", {}, "下列来源由提交方声明，尚未核证；复验不能替代历史原件。"),
          el("ul", {}, ...result.raw.evidence.map((row) => el(
            "li",
            {},
            el("strong", {}, evidenceRoles[row.role] ?? "来源未知"),
            el("p", {}, row.label),
            ...row.reason ? [el("p", {}, row.reason)] : [],
            ...row.source_event ? [el("small", {}, "来源事件：" + row.source_event)] : [],
            ...row.sha256 ? [el("small", {}, "声明 SHA-256：" + row.sha256)] : []
          )))
        ] : [],
        ...result.artifact_refs?.length ? [fold("执行者提交的证据", el("ul", {}, ...result.artifact_refs.map((ref) => el("li", {}, ref))))] : [],
        ...byteControls,
        ...sourceControls,
        ...reworkControls,
        ...dispositionControls,
        verificationRows.length ? el("ul", {}, ...verificationRows) : el("p", {}, "暂无核验记录。")
      );
    });
    const stoppedPanel = restorationRequested ? el(
      "section",
      { class: "handoff-card", "aria-label": "本轮停止与恢复依据", tabindex: "-1" },
      el("h3", {}, "本轮停止与恢复依据"),
      ...pinnedStop ? [
        el("h4", {}, "第 " + (task2.attempts.indexOf(pinnedStop.attempt) + 1) + " 轮 · 停止跟进，未验收"),
        el("p", {}, "停止原因：" + pinnedStop.decision.detail),
        el("p", {}, "缺失/未核实原件 " + pinnedStop.missing + " 条 · 当前来源异议 " + pinnedStop.conflicts + " 条 · 无人工来源复核 " + pinnedStop.unread + " 条（可重叠）"),
        el("p", {}, "回执：" + pinnedStop.result.raw.summary),
        el("small", {}, "回执 SHA-256：" + pinnedStop.result.content_sha256),
        el("p", {}, "恢复只重新跟进原轮，不发送、不开始执行，也不算验收。"),
        restorationOption
      ] : [
        el("p", {}, "停止决定不再是本任务当前未验收记录。未定位过时操作，请返回项目治理重新查看。"),
        el("a", { href: recordLink(project22.project_id, task2.task_id) }, "按当前记录打开任务")
      ]
    ) : null;
    const unpinned = recordLink(project22.project_id, task2.task_id) + (fromGovernance ? "&" + governanceParams(fromGovernance).toString() : "");
    const takeoverBasis = evidenceMode ? renderGovernanceEvidence(params, pinnedEvidence, unpinned) : stoppedPanel ?? renderTakeoverBasis(task2, params, workControls);
    const reworkBasis = currentOrdinaryReworkBasis(task2);
    const latest = task2.results.at(-1);
    const activeAttempt = task2.attempts.find((value) => value.attempt_id === task2.current_attempt_id);
    const proof = latest?.raw;
    const actionableReceipt = task2.kind === "work" && task2.lifecycle === "ACTIVE" && !takeoverBasis && activeAttempt?.execution_state === "RESULT_RECEIVED" && activeAttempt.pack_ref?.flavor === "ordinary_work_brief" && latest?.attempt_id === activeAttempt.attempt_id && proof?.schema === "awl/ordinary-receipt/v1" && proof.attempt_id === activeAttempt.attempt_id && proof.binding_sha256 === activeAttempt.pack_ref.binding_sha256;
    const currentReceipt = actionableReceipt ? resultPanels.pop() : void 0;
    if (currentReceipt) {
      currentReceipt.setAttribute("aria-label", "本轮回执与核验");
      currentReceipt.children[0]?.after(el("p", { class: "view-hint" }, "当前轮 · 回执已登记，未验收。先核对证据，再决定下一步。"));
    }
    const recordBody = el("div", { class: "awl-task-record" });
    target.append(el("div", { class: "awl-task-split" }, el("aside", { class: "awl-task-rail" }, taskNavigation()), recordBody));
    recordBody.append(
      el("div", { class: "page-head" }, el(
        "div",
        {},
        el("h2", {}, task2.title),
        el("p", {}, `${project22.display_name} · ${taskKinds[task2.kind]} · ${lifecycleState} · ${originLabel(project22)}`)
      ), back),
      ...takeoverBasis ? [takeoverBasis] : [],
      ...reworkBasis ? [reworkBasis] : [],
      ...currentReceipt ? [currentReceipt] : [],
      section(
        "账本完成依据",
        el("p", {}, state),
        ...support.problems.length ? [el("ul", {}, ...support.problems.map((problem) => el("li", {}, problem)))] : []
      ),
      ...workBrief ? [workBrief] : [],
      ...workControls ? [workControls] : [],
      ...auditControls,
      section("尝试记录", task2.attempts.length ? el("ul", { class: "list" }, ...task2.attempts.map((attempt2, index) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, "第 " + (index + 1) + " 轮 · " + (attempt2.handoff?.local_withdrawal ? "本机交接声明已撤回" : attempt2.execution_state)),
          el("small", {}, attempt2.attempt_id),
          ...attempt2.idempotency_key?.startsWith("work-rework:") ? [el("small", {}, "返工依据：上轮技术核验 " + attempt2.base_fingerprint)] : [],
          ...attempt2.idempotency_key?.startsWith("ordinary-rework:") ? [el("small", {}, "常规返工依据：上轮结果的本机退回记录 " + attempt2.base_fingerprint)] : [],
          ...attempt2.handoff?.actor ? [
            el("p", {}, "人工登记者：" + attempt2.handoff.actor + (attempt2.handoff.channel ? " · " + attempt2.handoff.channel : "") + (attempt2.handoff.target_version ? " · 目标版本 " + attempt2.handoff.target_version : "") + (attempt2.handoff.claimed_recipient ? (attempt2.handoff.local_withdrawal ? " · 原声明交给 " : " · 声明交给 ") + attempt2.handoff.claimed_recipient : "")),
            el("small", {}, (attempt2.handoff.declared_at ?? "") + " · 交接声明不代表外部已接收或已执行。")
          ] : [],
          ...attempt2.ordinary_blockers?.length ? [
            fold("人工阻塞历史", el("ol", {}, ...attempt2.ordinary_blockers.map((entry) => el(
              "li",
              {},
              el("strong", {}, entry.decision === "CLEAR" ? "已解除" : entry.category ? blockerLabels[entry.category] : "已登记阻塞"),
              el("p", {}, entry.reason),
              el("small", {}, entry.recorded_at),
              ...entry.dependency_task_id ? [el("small", {}, "当时关联任务：" + entry.dependency_task_id)] : [],
              ...entry.dependency_clear_basis ? [el("small", {}, "解除时已记录所依据的依赖任务状态；不是验收。")] : []
            ))))
          ] : [],
          ...attempt2.handoff?.local_follow_ups?.length ? [
            fold("本机跟进历史", el("ol", {}, ...attempt2.handoff.local_follow_ups.map((entry) => el("li", {}, entry.recorded_at + " · " + (entry.decision === "SET" ? "设置 " + entry.due_local : "清除跟进时间")))))
          ] : [],
          ...attempt2.handoff?.local_withdrawal ? [
            el("p", {}, "本机撤回原因：" + attempt2.handoff.local_withdrawal.reason),
            el("small", {}, attempt2.handoff.local_withdrawal.recorded_at + " · 未通知接收方、未取消外部交付。")
          ] : [],
          ...attempt2.handoff?.recipient_acknowledgment?.evidence_status === "USER_REPORTED" ? [
            el("p", {}, "本机用户记录：收到 " + attempt2.handoff.recipient_acknowledgment.recipient + " 的回应（身份及签字未认证）"),
            el("small", {}, "回应出处：" + attempt2.handoff.recipient_acknowledgment.response_reference),
            el("small", {}, "登记时间：" + attempt2.handoff.recipient_acknowledgment.recorded_at + " · 不代表执行或验收。"),
            ...(attempt2.handoff.recipient_reference_corrections ?? []).length ? [
              el("p", {}, "当前回应出处：" + attempt2.handoff.recipient_reference_corrections.at(-1).response_reference),
              fold("回应出处更正历史", el("ol", {}, ...attempt2.handoff.recipient_reference_corrections.map((change2) => el(
                "li",
                {},
                el("p", {}, change2.previous_reference + " → " + change2.response_reference),
                el("small", {}, "原因：" + change2.reason + " · " + change2.recorded_at)
              ))))
            ] : []
          ] : []
        ),
        attempt2.attempt_id === task2.current_attempt_id ? "当前尝试" : "历史尝试"
      ))) : el("p", {}, "尚无尝试记录。")),
      ...resultPanels.length ? resultPanels : currentReceipt ? [] : [section("结果", el("p", {}, "尚无结果记录。"))]
    );
    if (takeoverBasis) requestAnimationFrame(() => {
      if (window.location.hash === routeHash && takeoverBasis.isConnected) takeoverBasis.focus();
    });
    return;
  }
  const projects2 = unified.filter((row) => row.source === "design");
  const projectId = params.get("project");
  const designProject = params.get("designProject");
  const creating = params.get("create") === "1";
  const project2 = projectId !== null ? projects2.find((row) => row.project_id === projectId) : designProject !== null ? projects2.find((row) => row.root_path === designProject) : creating && projects2.length > 1 ? void 0 : projects2[0];
  const notice = el("p", { role: "status", "aria-live": "polite", class: "handoff-notice" });
  const panel = el("fieldset", { class: "handoff-board", "aria-label": "任务交接" });
  const left = el("aside", { class: "handoff-index awl-task-rail" }, taskNavigation());
  const stage = el(
    "section",
    { class: "awl-task-stage", "aria-label": "任务内容" },
    el("div", { class: "awl-task-eyebrow" }, el("h2", {}, "任务交接"), notice)
  );
  const right = el("div", { class: "handoff-detail", id: "awl-task-inspector" });
  panel.append(left, stage);
  stage.append(right);
  target.append(el("div", { class: "handoff-page" }, panel));
  function refresh2(projectId2 = project2?.project_id ?? "", taskId = params.get("task") ?? "", create = false) {
    if (!panel.isConnected) return;
    const next = pageLink(projectId2, taskId, create);
    if (window.location.hash === next) window.dispatchEvent(new Event("hashchange"));
    else window.location.hash = next;
  }
  const action = (label, run) => el("button", {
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
  }, label);
  const name = el("input", { maxlength: 120, placeholder: "项目名称" });
  const createProject = action("创建项目", async () => {
    const created = await api("/v1/projects", { source: "design", name: needed(name.value, "请填写项目名称。") });
    refresh2(created.project_id, "", creating);
  });
  const projectBox = el(
    "select",
    { "aria-label": "选择设计项目", onchange: () => refresh2(projectBox.value, "", creating) },
    ...projects2.map((p) => option(p.project_id, p.display_name))
  );
  left.append(section(
    "设计项目",
    ...projects2.length ? [projectBox] : [],
    fold("新建设计项目", field("项目名称", name), createProject)
  ));
  if (!project2) {
    if (projects2.length) projectBox.selectedIndex = -1;
    right.append(el("p", {}, designProject !== null ? "未找到本项目的统一交接记录。" : projects2.length ? "请选择现有项目。" : "创建一个设计项目，开始第一次任务交接。"));
    if (!projects2.length) left.querySelector("details").open = true;
    return;
  }
  projectBox.value = project2.project_id;
  const phaseView = el("div");
  const phaseEndpoint = `/v1/projects/${encodeURIComponent(project2.project_id)}/design-state`;
  const showPhase = ({ state, allowed_transitions, modes }) => {
    const stage2 = el(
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
    const approval = el("input", { placeholder: "本机阶段签字回执" });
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
      el("p", {}, "用当前工作区的数据库与签字台账运行以下命令。便携版用 runtime\\python.exe 替换 python，签字后粘贴回执。"),
      instructions,
      field("阶段签字回执编号", approval)
    );
    const syncReview = () => {
      const selected2 = modes[mode.value];
      review.hidden = ![...modes[currentMode].human_approval_points, ...selected2.human_approval_points].includes(stage2.value);
      const signoff = selected2.human_approval_points.length ? "需要阶段签字：" + selected2.human_approval_points.map((value) => stageLabels[value] ?? value).join("、") : "该模式无额外阶段签字要求。";
      modeHint.textContent = signoff + (selected2.auto_quality_gate ? " 导入成果后自动核验。" : " 导入成果后手动核验。");
      instructions.textContent = `python -m backend.human_approval --store <数据库> --ledger <签字台账> --design-project-id ${project2.project_id} --target-stage ${stage2.value}`;
      approval.value = "";
    };
    mode.addEventListener("change", syncReview);
    stage2.addEventListener("change", syncReview);
    syncReview();
    phaseView.replaceChildren(
      el("p", {}, state ? `当前阶段 · ${stageLabels[state.stage] ?? state.stage} · r${state.revision}` : "当前阶段 · 草稿（尚未保存）"),
      field("工作模式", mode),
      modeHint,
      field("下一阶段", stage2),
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
          ...stage2.value ? { stage: stage2.value } : {},
          ...mode.value !== currentMode ? { user_mode: mode.value } : {},
          ...!review.hidden ? { approval_ref: needed(approval.value, "请填写阶段签字回执。") } : {},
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
  const list = el("nav", { "aria-label": "项目任务", class: "handoff-tasks" }, ...[...unfinished].reverse().concat([...completed].reverse()).map((task2) => el(
    "a",
    { href: pageLink(project2.project_id, task2.task_id), "aria-current": selected === task2 ? "page" : null },
    el("span", { class: "awl-task-list-title", title: task2.title }, task2.title),
    el("small", {}, taskIsClosed(task2) ? terminalLabels[task2.lifecycle] : "进行中")
  )));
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
    const page = await api(
      `/projects/${project2.root_path}/assistance-plans?limit=100&offset=${nextOffset}`
    );
    const listed = new Set(Array.from(plans.options, (item) => item.value));
    for (const row of page.plans) if (!listed.has(row.plan_id)) plans.append(option(row.plan_id, row.objective));
    nextOffset = page.next_offset;
    morePlans.hidden = nextOffset === null;
  });
  morePlans.hidden = nextOffset === null;
  const objective = textBox("希望完成什么");
  const output = el("select", {}, ...types.output_types.map((t) => option(t.value, t.label)));
  const planForm = fold(
    "新建方案",
    field("方案目标", objective),
    field("输出类型", output),
    action("保存方案", async () => {
      const saved = await api(
        `/projects/${project2.root_path}/assistance-plans`,
        {
          objective: needed(objective.value, "请填写方案目标。"),
          output_type: output.value,
          created_by: "user",
          neutral_creative: null,
          brand_constraints: [],
          role_constraints: [],
          lens: null,
          sound: null,
          references: [],
          external_steps: [],
          known_gaps: [],
          limits: []
        }
      );
      plans.append(option(saved.plan.plan_id, objective.value.trim()));
      plans.value = saved.plan.plan_id;
      objective.value = "";
      planForm.open = false;
      notice.textContent = "方案已保存，可创建任务。";
    })
  );
  const title = el("input", {
    maxlength: 180,
    placeholder: "例如：修改启动页视觉",
    "data-route-focus": creating ? "true" : null
  });
  const criteria = textBox("收到成果时，你会检查什么");
  const materials = textBox("写下供执行者参考的材料、要求或说明");
  const scoringPolicy = textBox("粘贴质量门政策 JSON", 16e3);
  const designCommands = textBox("粘贴命令数组 JSON", 16e3);
  const firstMarkArea = el("div", {});
  let firstMark;
  let firstMarkRequest = 0;
  const resetFirstMark = () => {
    firstMarkRequest++;
    firstMark = void 0;
    firstMarkArea.replaceChildren();
  };
  plans.addEventListener("change", resetFirstMark);
  const chooseReference = action("读取方案参考图", async () => {
    resetFirstMark();
    const plan = needed(plans.value, "请先选择交接方案。");
    const request = firstMarkRequest;
    const route = `/projects/${project2.root_path}/assistance-plans/${encodeURIComponent(plan)}`;
    const revision = pin?.plan === plan ? pin.revision : (await api(route)).latest_revision;
    const snapshot2 = await api(route + "/revisions/" + revision);
    if (request !== firstMarkRequest || plans.value !== plan || !panel.isConnected) return;
    const refs = snapshot2.document.references.filter((ref) => ref.kind === "ASSET");
    if (!refs.length) {
      firstMarkArea.replaceChildren(el("p", {}, "这版方案没有已绑定的图片。"));
      return;
    }
    const selection = el("select", { "aria-label": "圈选用参考图" }, ...refs.map((ref, i) => option(ref.id, "参考图 " + (i + 1))));
    const reference = el("div", {});
    const loadReference = async () => {
      firstMark = void 0;
      const nonce = ++firstMarkRequest;
      reference.replaceChildren(el("p", {}, "正在读取参考原件…"));
      const picked = refs.find((ref) => ref.id === selection.value);
      if (!picked) return;
      try {
        const read = await api(`/projects/${project2.root_path}/assets/${encodeURIComponent(picked.id)}/content`);
        if (nonce !== firstMarkRequest || plans.value !== plan || !panel.isConnected) return;
        const asset = read.asset;
        if (asset.id !== picked.id || asset.sha256 !== picked.sha256 || !["image/png", "image/jpeg"].includes(asset.media_type)) throw new Error("图片与方案所记录的参考版本不符。");
        const image = el("img", { src: "data:" + asset.media_type + ";base64," + read.content_base64, alt: "方案参考原件" });
        const editor = regionEditor(image, "首次圈选");
        firstMark = { plan, revision, asset, editor };
        reference.replaceChildren(editor.frame, editor.controls);
      } catch (error) {
        if (nonce === firstMarkRequest) reference.replaceChildren(el("p", { role: "status" }, errMsg(error)));
      }
    };
    selection.addEventListener("change", () => {
      void loadReference();
    });
    firstMarkArea.replaceChildren(selection, reference);
    await loadReference();
  });
  const newTask = fold(
    "新建交接任务",
    planForm,
    field("交接方案", plans),
    fold("圈选方案参考（可选）", chooseReference, firstMarkArea),
    el("p", {}, pin ? `链接中的方案将固定使用 r${pin.revision}；改选其他方案时，生成任务包使用该方案的最新修订。` : "生成任务包时绑定该方案的最新修订。"),
    morePlans,
    field("任务名称", title),
    field("交接材料", materials),
    field("验收要求", criteria),
    fold(
      "能力命令（可选）",
      el("p", {}, "命令按能力名称声明。省略项目编号时，使用本项目。"),
      field("能力命令 JSON", designCommands)
    ),
    fold("评分政策（可选）", field("评分政策 JSON", scoringPolicy)),
    action("创建任务", async () => {
      const id = needed(plans.value, "请先创建或选择方案。");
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
      const bounds = firstMark?.plan === id ? firstMark.editor.read() : null;
      const marked = bounds && firstMark ? firstMark : void 0;
      const annotation = marked && bounds ? markText({
        project_id: project2.project_id,
        plan_id: id,
        plan_revision: marked.revision,
        asset_id: marked.asset.id,
        version_id: marked.asset.version_id,
        sha256: marked.asset.sha256
      }, bounds) : "";
      const created = await api("/v1/tasks", {
        project_id: project2.project_id,
        kind: "design",
        title: needed(title.value, "请填写任务名称。"),
        input_refs: [{ kind: "design_plan_ref", design_project_id: project2.root_path, plan_id: id }],
        acceptance: {
          professional_required: true,
          returned_asset_required: true,
          materials: [materials.value.trim(), annotation].filter(Boolean).join("\n\n"),
          ...commands ? { design_commands: commands } : {},
          ...policy !== void 0 ? { quality_scoring_policy: policy } : {},
          ...marked ? { revision_policy: "IMMUTABLE_PIN", plan_revision: marked.revision } : pin?.plan === id ? { revision_policy: "IMMUTABLE_PIN", plan_revision: pin.revision } : {},
          delivery: needed(criteria.value, "请填写验收要求。"),
          data_origin: project2.data_origin
        }
      });
      refresh2(project2.project_id, created.task_id);
    })
  );
  newTask.open = creating || requestedPlan !== null || !tasks2.length;
  planForm.open = !planList.plans.length;
  left.append(newTask);
  if (!selected) {
    right.append(el("p", {}, "创建或选择任务后，可以导出交接包并接回原件。"));
    return;
  }
  const task = await api("/v1/tasks/" + selected.task_id);
  if (task.task_id !== selected.task_id || task.project_id !== project2.project_id || task.kind !== "design") {
    right.append(el("p", {}, "无法确认所选任务属于当前项目。"));
    return;
  }
  const nativeLinks = params.getAll("nativeReview");
  const focusRequest = nativeLinks.length > 0;
  const focusSignal = focusRequest ? nativeReviewSignal(task) : null;
  const pinnedReturn = nativeLinks.length === 1 && focusSignal?.token === nativeLinks[0] ? focusSignal : null;
  const { attempt, current, change, technical, finished, nextStep } = handoffProgress(task);
  const reload = () => refresh2(project2.project_id, task.task_id);
  const origin = originLabel(project2);
  panel.classList.add("handoff-canvas-board");
  const canvasBody = el(
    "div",
    { class: "handoff-canvas-body", "aria-live": "polite" },
    el("p", {}, "返稿导入后，原件会出现在这里。")
  );
  const hasOriginal = task.results.some((result) => Boolean(result.raw.returnedAsset));
  const focusedHost = !hasOriginal && !finished ? startingHost(task.acceptance.preferred_local_host) : void 0;
  const isHandoff = !finished && (!attempt || Boolean(change) || ["PREPARED", "WAITING_HANDOFF", "HANDOFF_DECLARED"].includes(attempt.execution_state));
  right.hidden = hasOriginal && !isHandoff;
  right.classList.toggle("awl-task-drawer", hasOriginal);
  const canvasTitle = el("h3", { tabindex: -1 }, hasOriginal ? "成果审阅" : "当前任务");
  const toggle = el("button", {
    type: "button",
    class: "ghost-btn",
    "aria-controls": "awl-task-inspector",
    "aria-expanded": String(!right.hidden),
    onclick: () => setInspector(right.hidden)
  }, "任务与核验");
  function setInspector(open) {
    right.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  const canvasTools = el("div", { class: "handoff-canvas-tools" }, toggle);
  const professional = current?.verifications.filter((row) => row.axis === "professional").at(-1);
  const offerHumanReview = hasOriginal && (!focusRequest || !!pinnedReturn) && !finished && !change && task.lifecycle === "ACTIVE" && !!attempt && attempt.execution_state === "RESULT_RECEIVED" && !!current && !!current.raw.returnedAsset && current === task.results.at(-1) && current.attempt_id === attempt.attempt_id && task.acceptance.professional_required === true && technical?.outcome === "PASS" && technical.current_validity === "CURRENT" && technical.subject_fingerprint === current.content_sha256 && !!technical.evidence_refs?.length && professional?.outcome !== "PASS";
  let acceptanceFocus;
  const canvas = el(
    "section",
    { class: "handoff-canvas", "aria-label": "成果原件审阅" },
    el("div", { class: "handoff-canvas-head" }, el(
      "div",
      { class: "awl-task-mainhead" },
      el("p", { title: task.title, class: "awl-task-display-title" }, task.title),
      canvasTitle
    ), canvasTools),
    ...offerHumanReview ? [el(
      "div",
      { class: "handoff-card", "aria-label": "当前原件验收状态" },
      el("p", {}, "本轮技术核验已通过，仍缺评阅人的本机签字回执。"),
      el("small", {}, "第 " + (task.attempts.indexOf(attempt) + 1) + " 轮 · 版本 v" + (task.results.indexOf(current) + 1) + " · 未验收"),
      el("button", { type: "button", class: "ghost-btn", onclick: () => acceptanceFocus?.() }, "查看本轮人工验收要求")
    )] : [],
    canvasBody
  );
  canvas.classList.toggle("awl-task-no-result", !hasOriginal);
  stage.insertBefore(canvas, right);
  const pinnedPreview = el("div");
  if (focusRequest) {
    const back = el("a", { href: "#/current-work?nativeReviewProject=" + encodeURIComponent(project2.project_id) }, "返回项目原件待审");
    const summary = el(
      "section",
      { class: "handoff-card", "aria-label": "本轮设计原件依据", tabindex: "-1" },
      el("h3", {}, "本轮设计原件依据"),
      back,
      ...pinnedReturn ? [
        el("h4", {}, pinnedReturn.label),
        el("p", {}, pinnedReturn.host + " · 版本 v" + pinnedReturn.version + " · " + pinnedReturn.native.filename),
        el("small", {}, "原件 SHA-256：" + pinnedReturn.native.sha256),
        ...pinnedReturn.technical?.detail ? [el("p", {}, pinnedReturn.technical.detail)] : [],
        el("p", {}, pinnedReturn.next),
        pinnedPreview
      ] : [el("p", {}, "此链接不再指向本任务当前待审原件。未自动打开历史原件；请返回项目原件待审重新查找。")]
    );
    stage.insertBefore(summary, canvas);
    window.setTimeout(() => {
      if (summary.isConnected) summary.focus();
    }, 0);
  }
  if (!hasOriginal) canvasBody.replaceChildren(el("p", {}, nextStep));
  right.append(
    el(
      "div",
      { class: "awl-task-inspector-head" },
      el("strong", {}, "交接与核验"),
      el("button", { type: "button", class: "ghost-btn", onclick: () => {
        setInspector(false);
        toggle.focus();
      } }, "收起")
    ),
    section(
      "任务说明",
      fold(
        "查看完整说明",
        el("p", {}, task.title),
        el("p", {}, task.acceptance.delivery || "未填写交付要求")
      ),
      el("small", {}, (finished ? terminalLabels[task.lifecycle] : attempt?.handoff?.channel === "local-blender" ? "本机 Blender 执行" : "任务交接") + " · " + origin),
      el("p", {}, el("strong", {}, "下一步　"), nextStep)
    )
  );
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
    const prepare = action(focusedHost ? "准备本机 " + focusedHost + " 任务" : change ? "生成下一轮任务包" : "生成任务包", async () => {
      const prepared = attempt?.execution_state === "PREPARED" ? attempt : await api(
        `/v1/tasks/${task.task_id}/attempts`,
        {
          idempotency_key: change?.verification_id ?? "initial-handoff",
          base_fingerprint: change?.verification_id ?? ""
        }
      );
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, {});
      reload();
    });
    if (focusedHost) canvasBody.append(prepare, el("p", {}, "准备任务不会启动软件。"));
    else right.append(section(change ? "再次交接" : "准备交接", prepare));
  }
  const pack = attempt?.pack_ref;
  if (!finished && attempt && pack && (attempt.execution_state === "WAITING_HANDOFF" || attempt.execution_state === "HANDOFF_DECLARED")) {
    const prefix = "/v1/attempts/" + attempt.attempt_id;
    const revision = pack.plan_revision;
    const version = "plan-r" + revision;
    const hostNames = ["Blender", "FreeCAD", "Inkscape"];
    const nativeButtons = /* @__PURE__ */ new Map();
    const nativeAttemptId = attempt.attempt_id;
    const nativeKey = [task.task_id, nativeAttemptId, pack.binding_sha256].join(":");
    const availableHosts = /* @__PURE__ */ new Set();
    const verifyMessage = el("p", { role: "status", "aria-live": "polite" });
    const verificationBox = el(
      "div",
      { class: "handoff-card", hidden: "" },
      el("h3", {}, "本机执行回执"),
      verifyMessage
    );
    canvas.append(verificationBox);
    const ownsView = () => window.location.hash === routeHash && panel.isConnected;
    const syncPending = () => {
      const pending = awaitingNative.get(nativeKey);
      verificationBox.hidden = !pending;
      if (pending) verifyMessage.textContent = pending.phase === "sending" ? "已提交给本机服务，正在等待回执。" : "未收到完整回执，结果待核对。查结果不会再次执行。";
      for (const [host, buttons] of nativeButtons) for (const button2 of buttons)
        button2.disabled = !!pending || !availableHosts.has(host);
    };
    const sameNativeResult = (r, host) => r?.task_id === task.task_id && r.attempt_id === attempt.attempt_id && r.binding?.binding_sha256 === pack.binding_sha256 && r.raw?.controlReceipt?.host === host && r.raw.controlReceipt.binding_sha256 === pack.binding_sha256 && !!r.raw.returnedNative?.sha256 && r.raw.returnedNative.sha256 === r.raw.controlReceipt.result_sha256;
    verificationBox.append(action("查本轮结果", async () => {
      const pending = awaitingNative.get(nativeKey);
      if (!pending) return;
      verifyMessage.textContent = "正在读取这轮结果…";
      try {
        const read = await api(prefix);
        if (!ownsView() || awaitingNative.get(nativeKey) !== pending) return;
        if (read.attempt_id !== attempt.attempt_id || read.task_id !== task.task_id || read.pack_ref?.binding_sha256 !== pack.binding_sha256 || !Array.isArray(read.results))
          throw new Error("ATTEMPT_READBACK_MISMATCH");
        const match = read.results.find((r) => sameNativeResult(r, pending.host));
        if (match && read.execution_state === "RESULT_RECEIVED") {
          awaitingNative.delete(nativeKey);
          reload();
        } else {
          verifyMessage.textContent = "这轮暂未读到匹配结果。不能据此判断已经失败或仍在运行；未重跑。";
        }
      } catch {
        if (ownsView()) verifyMessage.textContent = "暂时读不到这轮回执。可以再次查结果，不会重新执行。";
      }
    }));
    async function runNative(host, payload, timeoutMs) {
      if (awaitingNative.has(nativeKey)) return;
      const pending = { host, phase: "sending" };
      awaitingNative.set(nativeKey, pending);
      syncPending();
      try {
        const answer = await api(
          prefix + "/" + host.toLowerCase() + "-run",
          payload,
          { timeoutMs, reconcileOnTransportLoss: true }
        );
        if (!sameNativeResult(answer?.result, host) || answer.attempt?.attempt_id !== nativeAttemptId || answer.attempt.execution_state !== "RESULT_RECEIVED")
          throw new WriteOutcomeUnknownError("本机回执未确认，结果待核对。");
        awaitingNative.delete(nativeKey);
        if (ownsView()) reload();
        else if (window.location.hash === routeHash) window.dispatchEvent(new Event("hashchange"));
      } catch (error) {
        if (error instanceof WriteOutcomeUnknownError) {
          pending.phase = "unknown";
          if (ownsView()) {
            notice.textContent = "";
            syncPending();
          } else if (window.location.hash === routeHash) window.dispatchEvent(new Event("hashchange"));
          return;
        }
        awaitingNative.delete(nativeKey);
        if (ownsView()) syncPending();
        else if (window.location.hash === routeHash) window.dispatchEvent(new Event("hashchange"));
        throw error;
      }
    }
    const hostAction = (host, label, run) => {
      const button2 = action(label, run);
      button2.disabled = true;
      button2.title = "正在检查本机 " + host;
      nativeButtons.set(host, [...nativeButtons.get(host) ?? [], button2]);
      return button2;
    };
    const focusedStatus = el("p", { "aria-live": "polite" });
    const hostPanel = (host, form) => {
      if (focusedHost === host && attempt.execution_state === "WAITING_HANDOFF") {
        form.open = true;
        focusedStatus.textContent = "正在检查本机 " + host + "…";
        canvasBody.replaceChildren(focusedStatus, form);
      } else right.append(form);
    };
    const hostStatus = el("ul", { "aria-label": "本机设计软件状态", "aria-live": "polite" });
    const hostSummary = el("small", {}, "正在检查…");
    const recheck = el("button", { type: "button", class: "ghost-btn", onclick: () => {
      void checkHosts();
    } }, "重新检查软件");
    const runtimePanel = el(
      "details",
      { class: "handoff-card" },
      el("summary", {}, "本机设计软件 · ", hostSummary),
      el("p", {}, "只检查运行工作台的这台电脑，不代表全部操作已验收。缺软件仍可人工交接或下载历史原件。"),
      hostStatus,
      recheck
    );
    async function checkHosts() {
      recheck.disabled = true;
      hostSummary.textContent = "正在检查…";
      availableHosts.clear();
      syncPending();
      let confirmed = 0;
      try {
        const read = await api("/v1/design/host-runtimes", void 0, { timeoutMs: 9500 });
        if (read.scope !== "workbench_host" || !read.hosts) throw new Error("未读回");
        hostStatus.replaceChildren();
        for (const host of hostNames) {
          const state = read.hosts[host];
          const ok = state?.state === "available" && !!state.version;
          const message = ok ? "已找到 " + state.version : state?.state === "missing" ? "未找到本机运行环境" : state?.state === "check_failed" ? "本机运行检查失败" : "本机状态未读回";
          if (ok) {
            confirmed++;
            availableHosts.add(host);
          }
          if (host === focusedHost) focusedStatus.textContent = host + "：" + message + (ok ? "。确认参数后再运行。" : "。也可在「交接与核验」中下载任务包，改用人工交接。");
          hostStatus.append(el("li", {}, host + "：" + message));
          for (const button2 of nativeButtons.get(host) ?? []) {
            button2.title = ok ? "" : host + "：" + message;
          }
        }
        hostSummary.textContent = confirmed + " / 3 已找到";
        if (confirmed !== hostNames.length) runtimePanel.open = true;
      } catch {
        hostSummary.textContent = "状态未读回";
        focusedStatus.textContent = "暂时无法确认本机软件。可在「交接与核验」中重新检查或人工交接。";
        hostStatus.replaceChildren(el("li", {}, "暂时无法确认运行环境；可重新检查，不影响历史原件下载。"));
        runtimePanel.open = true;
      } finally {
        syncPending();
        recheck.disabled = false;
      }
    }
    right.append(runtimePanel);
    queueMicrotask(() => {
      void checkHosts();
    });
    const lastReview = task.results.flatMap((r) => r.verifications).find((v) => v.verification_id === attempt.base_fingerprint);
    const exportPack = action("下载任务包", async () => {
      const pinned = await api(`/v1/design/plans/${pack.plan_id}/revisions/${revision}`);
      if (pinned.content_sha256 !== pack.plan_content_sha256) throw new Error("方案修订与交接包记录不符。");
      const body = {
        title: task.title,
        plan_document: pinned.document,
        acceptance: task.acceptance,
        requested_changes: lastReview?.detail,
        target_version: version,
        pack_ref: pack,
        return_instructions: "请交回 PNG 或 JPEG 预览，并说明本次修改。可同时附上未压缩的 .blend 原件（16 MiB 以内）。"
      };
      downloadFile(new Blob([JSON.stringify(body, null, 2)], { type: "application/json" }), "AIWORKLAB-" + attempt.attempt_id + ".json");
      notice.textContent = "任务包已导出。";
    });
    const exportReferences = action("下载含参考图的 ZIP", async () => {
      let read;
      try {
        read = await api(prefix + "?view=reference-archive");
      } catch (error) {
        const hints = {
          REFERENCE_ARCHIVE_NO_IMAGES: "这版任务没有可导出的参考图。可下载普通任务包。",
          REFERENCE_ARCHIVE_TOO_MANY_IMAGES: "单个离线包最多包含 4 张参考图；普通任务包仍可下载。",
          REFERENCE_ARCHIVE_IMAGES_TOO_LARGE: "参考图合计超过 32 MiB。可先下载普通任务包。",
          REFERENCE_ARCHIVE_IMAGE_UNAVAILABLE: "有原件缺失或未通过核验，未下载。请检查项目参考。",
          REFERENCE_ARCHIVE_IMAGE_CHANGED: "参考图与任务固定版本不符，未下载。"
        };
        throw new Error(hints[errMsg(error)] ?? errMsg(error));
      }
      const bytes = Uint8Array.from(atob(read.content_base64), (unit) => unit.charCodeAt(0));
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = "sha256:" + Array.from(hash, (unit) => unit.toString(16).padStart(2, "0")).join("");
      if (read.binding_sha256 !== pack.binding_sha256 || read.bytes !== bytes.length || read.sha256 !== digest)
        throw new Error("参考图压缩包未通过核验，未下载。");
      downloadFile(new Blob([bytes], { type: "application/zip" }), "AIWORKLAB-" + attempt.attempt_id + "-references.zip");
      notice.textContent = "已保存离线任务包（" + read.count + " 张参考图）。尚未发送给执行者。";
    });
    const handoffDownloads = [exportPack, exportReferences];
    if (attempt.execution_state === "WAITING_HANDOFF") {
      const base = task.results.find((result) => result.verifications.some(
        (review) => review.verification_id === attempt.base_fingerprint
      ));
      const existing = base?.raw.controlReceipt?.host === "FreeCAD" ? base.raw.returnedNative : void 0;
      const hole = base?.raw.controlReceipt?.box?.through_hole;
      const diameter = el("input", { type: "number", min: "0.1", max: "100000", step: "any", "aria-label": "FreeCAD 通孔直径 mm" });
      const center = ["X", "Y"].map((axis) => el("input", {
        type: "number",
        min: "0.1",
        max: "100000",
        step: "any",
        "aria-label": "FreeCAD 孔心 " + axis + " mm"
      }));
      const args = { binding_sha256: pack.binding_sha256 };
      const cadName = el("input", { type: "text", maxlength: 48, "aria-label": "FreeCAD 对象名称" });
      const cadSizes = ["长度", "宽度", "高度"].map((axis) => el("input", {
        type: "number",
        min: "0.1",
        max: "100000",
        step: "any",
        "aria-label": "FreeCAD " + axis + " mm"
      }));
      const checked = (input) => {
        const number = input.valueAsNumber;
        if (!(number >= 0.1 && number <= 1e5)) throw new Error("请填写 0.1–100000 mm 内的尺寸。");
        return number;
      };
      if (existing) {
        const title2 = el("input", { type: "text", maxlength: 48, "aria-label": "Inkscape 平面稿标题" });
        const palette = el("select", { "aria-label": "Inkscape 标题配色" }, option("warm", "暖金"), option("ice", "冰蓝"));
        const accent = el("input", { type: "checkbox", "aria-label": "Inkscape 添加可编辑定位标记" });
        right.append(fold(
          "本机 Inkscape · 平面稿",
          el("p", {}, "从这版 CAD 俯视稿生成可编辑标题图层，原毫米尺度、孔位和 FCStd 不变。"),
          field("平面稿标题", title2),
          field("标题配色", palette),
          field("添加可编辑定位标记（可选）", accent),
          hostAction("Inkscape", "运行 Inkscape 并回收平面稿", async () => {
            await runNative("Inkscape", {
              ...args,
              source_sha256: existing.sha256,
              title: needed(title2.value, "请填写平面稿标题。"),
              palette: palette.value,
              ...accent.checked ? { add_accent: true } : {}
            }, 75e3);
          })
        ));
      }
      const inkReceipt = base?.raw.controlReceipt;
      const reviewedInkscape = inkReceipt?.host === "Inkscape" ? base?.raw.returnedNative : void 0;
      if (reviewedInkscape?.filename.endsWith(".svg")) {
        const file = el("input", { type: "file", accept: ".svg", "aria-label": "外部修改的 Inkscape SVG" });
        hostPanel("Inkscape", fold(
          "收回外部 Inkscape 标题返稿",
          el("p", {}, "仅接受从这版原 SVG 修改的单行活字标题文字或纯色。其他绘图变化、脚本和链接会被拒绝。通过后另存待核验版本，不覆盖原件。"),
          field("外部返稿 SVG", file),
          hostAction("Inkscape", "重新检查并收回外改 SVG", async () => {
            const upload = file.files?.[0];
            if (!upload || !upload.name.toLowerCase().endsWith(".svg") || upload.size < 1 || upload.size > 256 * 1024)
              throw new Error("请选择 256 KiB 以内的外部返稿 SVG。");
            const bytes = new Uint8Array(await upload.arrayBuffer());
            const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
            const sha = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
            await runNative("Inkscape", {
              ...args,
              operation: "return_external_title",
              source_sha256: reviewedInkscape.sha256,
              external_svg_base64: bytesBase64(bytes),
              external_input_sha256: sha
            }, 95e3);
          })
        ));
      }
      if (reviewedInkscape?.filename.endsWith(".svg")) {
        const donors = task.results.flatMap((prior, index) => {
          const verify = prior.verifications.filter((check) => check.axis === "technical").at(-1);
          const raw = prior.raw;
          return prior.result_id !== base?.result_id && verify?.outcome === "PASS" && verify.current_validity === "CURRENT" && raw.controlReceipt?.host === "Inkscape" && raw.returnedNative?.filename.endsWith(".svg") ? [{ id: prior.result_id, review: verify.verification_id, sha: raw.returnedNative.sha256, label: "v" + (index + 1) + " · " + raw.controlReceipt.title }] : [];
        });
        if (donors.length) {
          const donor = el(
            "select",
            { "aria-label": "已核验标题来源" },
            option("", "选一个既有标题"),
            ...donors.map((row) => option(row.id, row.label))
          );
          const dims = ["X", "Y", "宽度", "高度"].map((axis) => el("input", {
            type: "number",
            min: "0",
            max: "100000",
            step: "any",
            "aria-label": "Inkscape 标题框 " + axis + " mm"
          }));
          hostPanel("Inkscape", fold(
            "复用已核验的 Inkscape 活字标题",
            el("p", {}, "将同任务另一个已核验 SVG 的活字放入这版目标稿。框从页面左上角量起；仅必要时按比例缩小，不转曲，不改板件或标记。"),
            field("已核验标题来源", donor),
            ...dims.map((input, index) => field(["左侧 X", "顶部 Y", "最大宽度", "最大高度"][index] + "（mm）", input)),
            hostAction("Inkscape", "放置标题并回收待核验稿", async () => {
              const selected2 = donors.find((row) => row.id === donor.value);
              if (!selected2) throw new Error("请选择一个已核验标题。");
              const frame = dims.map((input) => input.valueAsNumber);
              if (frame.some((n) => !Number.isFinite(n) || n < 0 || n > 1e5) || (frame[2] ?? 0) < 1 || (frame[3] ?? 0) < 1)
                throw new Error("请输入有效的毫米位置及宽高框。");
              await runNative("Inkscape", {
                ...args,
                operation: "place_verified_title",
                source_sha256: reviewedInkscape.sha256,
                title_donor_result_id: selected2.id,
                title_donor_review_id: selected2.review,
                title_donor_sha256: selected2.sha,
                frame_mm: frame
              }, 95e3);
            })
          ));
        }
      }
      const editableSvg = inkReceipt?.host === "Inkscape" && inkReceipt.accent_id === "awl-accent" ? base?.raw.returnedNative : void 0;
      if (editableSvg?.filename.endsWith(".svg")) {
        const axis = (letter) => el("input", {
          type: "number",
          min: "-1000",
          max: "1000",
          step: "any",
          value: "0",
          "aria-label": "Inkscape " + letter + " 偏移 mm"
        });
        const dx = axis("X"), dy = axis("Y");
        right.append(fold(
          "本机 Inkscape · 移动定位标记",
          el("p", {}, "仅移动上一版 SVG 中命名为 awl-accent 的可编辑标记。X 向右为正，Y 向下为正。标题和原 CAD 轮廓不动，另存新版。"),
          field("水平偏移（mm）", dx),
          field("垂直偏移（mm）", dy),
          hostAction("Inkscape", "移动 Inkscape 标记并回收新版", async () => {
            const d = [dx.valueAsNumber, dy.valueAsNumber];
            if (!d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e3 && (v === 0 || Math.abs(v) >= 0.05)) || d.every((v) => v === 0))
              throw new Error("请输入非零的偏移，各轴非零值为 0.05–1000 mm（可为负）。");
            await runNative("Inkscape", {
              ...args,
              operation: "move_artwork_accent",
              source_sha256: editableSvg.sha256,
              dx_mm: d[0],
              dy_mm: d[1]
            }, 1e5);
          })
        ));
        const dimension = (label) => el("input", {
          type: "number",
          min: "0.1",
          max: "1000",
          step: "any",
          "aria-label": "Inkscape 标记" + label + " mm"
        });
        const fill = el("input", { type: "text", maxlength: 7, placeholder: "#21AA68", "aria-label": "Inkscape 标记填色" });
        right.append(fold(
          "本机 Inkscape · 修改定位标记填色",
          el("p", {}, "只改这版可编辑 SVG 的 awl-accent 标记填色，标题、CAD 轮廓和标记尺寸不变。"),
          field("填色（十六进制）", fill),
          hostAction("Inkscape", "修改 Inkscape 标记填色并回收新版", async () => {
            if (!/^#[0-9a-f]{6}$/i.test(fill.value)) throw new Error("请输入 #RRGGBB 格式的颜色。");
            await runNative("Inkscape", {
              ...args,
              operation: "recolor_artwork_accent",
              source_sha256: editableSvg.sha256,
              fill_hex: fill.value
            }, 1e5);
          })
        ));
        const stroke = el("input", { type: "text", maxlength: 7, placeholder: "#213247", "aria-label": "Inkscape 标记描边颜色" });
        const sw = el("input", { type: "number", min: ".1", max: "25", step: "any", "aria-label": "Inkscape 标记描边宽度 mm" });
        right.append(fold(
          "本机 Inkscape · 设置定位标记描边",
          el("p", {}, "沿标记边界居中添加或替换纯色描边，可编辑标题、CAD 轮廓、填色和标记轮廓尺寸不改。"),
          field("描边颜色（十六进制）", stroke),
          field("描边宽度（mm）", sw),
          hostAction("Inkscape", "设置 Inkscape 标记描边并回收新版", async () => {
            const w = sw.valueAsNumber;
            if (!/^#[0-9a-f]{6}$/i.test(stroke.value) || !(w >= 0.1 && w <= 25))
              throw new Error("请填写 #RRGGBB 描边颜色和 0.1–25 mm 宽度。");
            await runNative("Inkscape", {
              ...args,
              operation: "outline_artwork_accent",
              source_sha256: editableSvg.sha256,
              stroke_hex: stroke.value,
              stroke_width_mm: w
            }, 1e5);
          })
        ));
        const iw = dimension("宽度"), ih = dimension("高度");
        right.append(fold(
          "本机 Inkscape · 调整定位标记尺寸",
          el("p", {}, "固定标记左上角，按毫米输入新宽和高。只改 awl-accent，标题及 CAD 轮廓不动。"),
          field("新宽度（mm）", iw),
          field("新高度（mm）", ih),
          hostAction("Inkscape", "调整 Inkscape 标记尺寸并回收新版", async () => {
            const [w, h] = [iw.valueAsNumber, ih.valueAsNumber];
            if (![w, h].every((v) => v >= 0.1 && v <= 1e3)) throw new Error("请输入 0.1–1000 mm 的宽度和高度。");
            await runNative("Inkscape", {
              ...args,
              operation: "resize_artwork_accent",
              source_sha256: editableSvg.sha256,
              width_mm: w,
              height_mm: h
            }, 1e5);
          })
        ));
      }
      hostPanel("FreeCAD", fold(
        "本机 FreeCAD · 参数建模",
        el("p", {}, "需要在运行工作台的电脑上安装兼容的 FreeCAD。输出可继续编辑的 FCStd 和技术预览。"),
        ...existing ? !hole ? [
          field("新版宽度（mm）", cadSizes[1]),
          hostAction("FreeCAD", "修改宽度并回收 FreeCAD 二稿", async () => {
            await runNative("FreeCAD", {
              ...args,
              operation: "set_box_width",
              source_sha256: existing.sha256,
              width_mm: checked(cadSizes[1])
            }, 65e3);
          }),
          field("中心通孔直径（mm）", diameter),
          hostAction("FreeCAD", "开中心通孔并回收 FreeCAD 新版", async () => {
            await runNative("FreeCAD", {
              ...args,
              operation: "cut_box_centered",
              source_sha256: existing.sha256,
              diameter_mm: checked(diameter)
            }, 95e3);
          })
        ] : [
          el("p", {}, "当前孔径 Ø" + hole.diameter_mm + " mm。修改会另存新版，不覆盖原件。"),
          fold(
            "调整带孔板件尺寸",
            el("p", {}, "一次调整长、宽、厚。孔径与原定位方式保留：居中孔跟随板中心，手动定位孔保持原偏移。"),
            ...cadSizes.map((input, i) => field(["新长度", "新宽度", "新厚度"][i] + "（mm）", input)),
            hostAction("FreeCAD", "调整 FreeCAD 带孔板件并回收新版", async () => {
              await runNative("FreeCAD", {
                ...args,
                operation: "resize_drilled_panel",
                source_sha256: existing.sha256,
                dimensions_mm: cadSizes.map(checked)
              }, 95e3);
            })
          ),
          fold(
            "移动通孔中心",
            el("p", {}, "用相对板件 XY 起点的毫米坐标重新定位现有开孔，保持直径和板件尺寸不变。"),
            field("孔心 X（mm）", center[0]),
            field("孔心 Y（mm）", center[1]),
            hostAction("FreeCAD", "移动 FreeCAD 通孔并回收新版", async () => {
              await runNative("FreeCAD", {
                ...args,
                operation: "move_hole_xy",
                source_sha256: existing.sha256,
                center_xy_mm: center.map(checked)
              }, 95e3);
            })
          ),
          field("新版通孔直径（mm）", diameter),
          hostAction("FreeCAD", "修改通孔直径并回收 FreeCAD 新版", async () => {
            await runNative("FreeCAD", {
              ...args,
              operation: "set_hole_diameter",
              source_sha256: existing.sha256,
              diameter_mm: checked(diameter)
            }, 95e3);
          })
        ] : [
          field("对象名称", cadName),
          ...cadSizes.map((input, i) => field(["长度", "宽度", "高度"][i] + "（mm）", input)),
          hostAction("FreeCAD", "创建并回收 FreeCAD 参数模型", async () => {
            await runNative("FreeCAD", {
              ...args,
              operation: "create_box",
              name: needed(cadName.value, "请填写对象名称。"),
              dimensions_mm: cadSizes.map(checked)
            }, 65e3);
          })
        ]
      ));
    }
    if (attempt.execution_state === "WAITING_HANDOFF" || attempt.handoff?.channel === "local-blender") {
      const newName = el("input", { type: "text", maxlength: 48, placeholder: "例如 展台底座" });
      const boxSize = ["X", "Y", "Z"].map((label) => el("input", {
        type: "number",
        min: "0.01",
        max: "1000",
        step: "any",
        "aria-label": "长方体 " + label + " 尺寸",
        placeholder: "例如 2"
      }));
      hostPanel("Blender", fold(
        "本机 Blender · 从空场景建模",
        el("p", {}, "新建一个可编辑长方体，不需要上传源文件。尺寸采用 Blender 单位。"),
        field("新对象名称", newName),
        ...boxSize.map((input, i) => field("XYZ"[i] + " 尺寸", input)),
        hostAction("Blender", "创建长方体并回收成果", async () => {
          const name2 = needed(newName.value, "请填写新对象名称。");
          if (new TextEncoder().encode(name2).length > 48) throw new Error("名称太长，请缩短后重试。");
          const dimensions = boxSize.map((size) => size.valueAsNumber);
          if (dimensions.some((x) => !Number.isFinite(x) || x < 0.01 || x > 1e3))
            throw new Error("X、Y、Z 尺寸均须在 0.01–1000 之间。");
          notice.textContent = "Blender 正在新建模型并渲染预览…";
          await runNative("Blender", { binding_sha256: pack.binding_sha256, operation: "create_box", name: name2, dimensions }, 125e3);
        })
      ));
      const model = el("input", { type: "file", accept: ".blend" });
      const returned = task.results.find((result) => result.raw.controlReceipt?.host === "Blender" && result.raw.returnedNative?.filename.endsWith(".blend") && result.verifications.some((verification) => verification.verification_id === attempt.base_fingerprint && verification.axis === "professional" && verification.outcome === "PENDING" && verification.checks?.revision_requested));
      const priorNative = returned?.raw.returnedNative;
      if (returned && priorNative) {
        const sources = task.results.flatMap((row, i) => {
          const verification = row.verifications.filter((check) => check.axis === "technical").at(-1);
          const native = row.raw.returnedNative;
          return row.result_id !== returned.result_id && row.raw.controlReceipt?.host === "Blender" && native?.filename.endsWith(".blend") && verification?.outcome === "PASS" && verification.current_validity === "CURRENT" ? [{ id: row.result_id, sha: native.sha256, review: verification.verification_id, label: "v" + (i + 1) + " · " + row.raw.summary }] : [];
        });
        if (sources.length) {
          const donor = el("select", { "aria-label": "Blender 组装来源" }, option("", "选择已核验源稿"), ...sources.map((r) => option(r.id, r.label)));
          const objects = el("select", { "aria-label": "Blender 组装对象" }, option("", "先读取可组装对象"));
          const name2 = el("input", { maxlength: 48, "aria-label": "Blender 组装新名称", placeholder: "例如：备用展柜" });
          const positions = ["X", "Y", "Z"].map((axis2) => el("input", {
            type: "number",
            min: "-1000",
            max: "1000",
            step: "any",
            value: "0",
            "aria-label": "Blender 组装世界 " + axis2
          }));
          let loaded = "";
          donor.addEventListener("change", () => {
            loaded = "";
            objects.replaceChildren(option("", "先读取可组装对象"));
          });
          hostPanel("Blender", fold(
            "本机 Blender · 组装已核验对象",
            el("p", {}, "把同任务其他已核验版本的独立网格放到当前退回场景，保留原相机和部件。填写相同场景单位的世界坐标；包围盒重叠时拒绝。"),
            field("已核验场景来源", donor),
            hostAction("Blender", "读取可组装对象", async () => {
              const source = sources.find((r) => r.id === donor.value);
              if (!source) throw new Error("请先选择一个已核验源稿。");
              const catalog = await api(
                "/v1/results/" + encodeURIComponent(source.id) + "/blender-object-asset",
                { task_id: task.task_id, source_sha256: source.sha, review_id: source.review, operation: "list" },
                { timeoutMs: 95e3 }
              );
              if (donor.value !== source.id || catalog.review_id !== source.review || catalog.source_sha256 !== source.sha)
                throw new Error("对象目录和所选源稿不符。");
              loaded = source.id;
              objects.replaceChildren(option("", "请选择对象"), ...catalog.catalog.objects.map((row) => option(row.name, row.name)));
            }),
            field("组装对象", objects),
            field("新对象名", name2),
            ...positions.map((input, i) => field("世界坐标 " + ["X", "Y", "Z"][i], input)),
            hostAction("Blender", "组装对象并回收待核验场景", async () => {
              const source = sources.find((r) => r.id === loaded && r.id === donor.value);
              if (!source || !objects.value) throw new Error("请读取所选源稿的对象目录并选择对象。");
              const position = positions.map((input) => input.valueAsNumber);
              if (position.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e3)) throw new Error("请输入有效的世界坐标。");
              await runNative("Blender", {
                binding_sha256: pack.binding_sha256,
                operation: "append_verified_asset",
                source_result_id: returned.result_id,
                source_sha256: priorNative.sha256,
                donor_result_id: source.id,
                donor_review_id: source.review,
                donor_sha256: source.sha,
                donor_object_name: objects.value,
                placement_name: needed(name2.value, "请填写新对象名。"),
                position
              }, 18e4);
            })
          ));
        }
      }
      if (returned && priorNative) {
        const focal = el("input", { type: "number", min: "12", max: "200", step: "any", placeholder: "例如 35", "aria-label": "Blender 渲染相机焦距 mm" });
        hostPanel("Blender", fold(
          "本机 Blender · 调整渲染相机焦距",
          el("p", {}, "仅调整已退回原件中当前渲染透视相机的焦距。数值越小画面越广；相机位置和模型不变，另存新版。"),
          field("焦距（mm）", focal),
          hostAction("Blender", "调整 Blender 相机焦距并回收新版", async () => {
            const value = focal.valueAsNumber;
            if (!(value >= 12 && value <= 200)) throw new Error("请输入 12–200 mm 的焦距。");
            await runNative("Blender", {
              binding_sha256: pack.binding_sha256,
              operation: "set_camera_focal_length",
              source_result_id: returned.result_id,
              source_sha256: priorNative.sha256,
              focal_length_mm: value
            }, 125e3);
          })
        ));
      }
      const sourceKind = el(
        "select",
        { "aria-label": "修改来源" },
        option("upload", "选择本地 .blend"),
        ...priorNative ? [option("reviewed", "沿用本任务已退回的原件")] : []
      );
      const modelField = field("Blender 源文件", model);
      const reviewHint = el("p", { hidden: "" }, "使用已退回版本副本，不覆盖原件：" + (priorNative?.sha256.slice(7, 19) ?? ""));
      const names = textBox("可从下方选取，或一行一个对象名", 1800);
      const sourcePicker = el("select", { "aria-label": "模型对象" }, option("", "先读取模型对象"));
      const readback = el("small", { "aria-live": "polite" });
      const operation = el(
        "select",
        { "aria-label": "Blender 操作" },
        option("resize", "设定尺寸"),
        option("move", "沿轴移动"),
        option("rotate", "单轴旋转（欧拉角）"),
        option("scale_wall_xy", "墙面组缩放（世界 XY）"),
        option("set_render_visibility", "设置渲染显示"),
        option("set_material_color", "设置材质底色"),
        ...priorNative ? [option("duplicate_mesh", "复制为独立网格"), option("set_material_roughness", "设置材质粗糙度"), option("align_meshes_to_support", "将展品放到指定台板")] : []
      );
      const axis = el("select", { "aria-label": "尺寸轴" }, ...["X", "Y", "Z"].map((x) => option(x, x)));
      const dimension = el("input", { type: "number", min: "-100000", max: "100000", step: "any", placeholder: "例如 0.075" });
      const axisFields = el("div", {}, field("尺寸轴", axis), field("数值（旋转填度数，其余为 Blender 单位）", dimension));
      const pivotX = el("input", { type: "number", min: "-1000", max: "1000", step: "any" });
      const pivotY = el("input", { type: "number", min: "-1000", max: "1000", step: "any" });
      const ratio = el("input", { type: "number", min: "0.1", max: "4", step: "any", placeholder: "例如 0.85" });
      const wallFields = el(
        "div",
        { hidden: "" },
        el("p", {}, "仅用于与世界 XY 平行的摆件。填写明确支点（Blender 场景单位）；Z 深度不变。仅支持独立、未挂修改器的网格。"),
        field("世界支点 X", pivotX),
        field("世界支点 Y", pivotY),
        field("缩放倍率", ratio)
      );
      const visible = el("select", {}, option("", "请选择"), option("show", "在渲染中显示"), option("hide", "在渲染中隐藏"));
      const visibilityFields = el(
        "div",
        { hidden: "" },
        field("渲染显示设置", visible),
        el("p", {}, "只改指定对象在渲染中的显示；仍保留网格，不改编辑视图，不代表 GLB 导出会隐藏。")
      );
      const color = el("input", { maxlength: 7, placeholder: "#2878C8" });
      const objectColor = el("input", { type: "checkbox" });
      const colorFields = el(
        "div",
        { hidden: "" },
        field("材质底色（十六进制）", color),
        field("仅此对象颜色，保留共享几何", objectColor),
        el("p", {}, "支持单槽标准材质。共享几何必须明确勾选且只选一个有材质的对象，其他实例不会变色；多槽与贴图材质不改。")
      );
      const roughness = el("input", { type: "number", min: "0", max: "1", step: "any", placeholder: "例如 0.72", "aria-label": "Blender 材质粗糙度" });
      const roughnessFields = el(
        "div",
        { hidden: "" },
        field("材质粗糙度（0 光滑，1 粗糙）", roughness),
        el("p", {}, "从本任务已退回的原件选一个独立网格。只修改单槽标准材质的粗糙度并生成材质副本，不改变底色、灯光及其他对象。")
      );
      const support = el("select", { "aria-label": "Blender 支撑台板" }, option("", "先读取模型对象"));
      const supportFields = el(
        "div",
        { hidden: "" },
        field("支撑台板", support),
        el("p", {}, "台板必须是与世界轴对齐的矩形盒体。选 2–6 件展品，仅沿 Z 移到同一顶面；越界或包围盒碰撞时拒绝。不做物理仿真。")
      );
      const cloneName = el("input", { maxlength: 48, placeholder: "例如：展架 B" });
      const cloneOffset = ["X", "Y", "Z"].map((axis2) => el("input", {
        type: "number",
        min: "-1000",
        max: "1000",
        step: "any",
        value: "0",
        "aria-label": "Blender 独立副本偏移 " + axis2
      }));
      const cloneFields = el(
        "div",
        { hidden: "" },
        el("p", {}, "只支持本任务已退回的原件与一个简单可编辑网格。新副本使用独立网格和材质；偏移用世界坐标场景单位。"),
        field("Blender 独立副本名称", cloneName),
        ...cloneOffset.map((input, i) => field("世界偏移 " + ["X", "Y", "Z"][i], input))
      );
      operation.addEventListener("change", () => {
        const copy = operation.value === "duplicate_mesh";
        const wall = operation.value === "scale_wall_xy";
        const render = operation.value === "set_render_visibility";
        const tint = operation.value === "set_material_color";
        const rough = operation.value === "set_material_roughness";
        const onSupport = operation.value === "align_meshes_to_support";
        axisFields.hidden = wall || render || tint || copy || rough || onSupport;
        supportFields.hidden = !onSupport;
        roughnessFields.hidden = !rough;
        cloneFields.hidden = !copy;
        wallFields.hidden = !wall;
        visibilityFields.hidden = !render;
        colorFields.hidden = !tint;
      });
      const resetSource = () => {
        sourcePicker.replaceChildren(option("", "先读取模型对象"));
        support.replaceChildren(option("", "先读取模型对象"));
        readback.textContent = "";
        names.value = "";
      };
      model.addEventListener("change", resetSource);
      sourceKind.addEventListener("change", () => {
        const reviewed = sourceKind.value === "reviewed";
        reviewHint.hidden = !reviewed;
        modelField.hidden = reviewed;
        resetSource();
      });
      sourcePicker.addEventListener("change", () => {
        const chosen = sourcePicker.value;
        if (!chosen) return;
        const current2 = names.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        if (!current2.includes(chosen) && current2.length < 16) names.value = [...current2, chosen].join("\n");
        sourcePicker.value = "";
      });
      async function sourcePayload(file, mode) {
        if (mode === "reviewed" && returned && priorNative)
          return {
            binding_sha256: pack.binding_sha256,
            source_sha256: priorNative.sha256,
            source_result_id: returned.result_id
          };
        if (!file || !file.name.toLowerCase().endsWith(".blend") || file.size < 32 || file.size > 16 * 1024 * 1024)
          throw new Error("请选择 16 MiB 以内的未压缩 .blend 文件。");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        return {
          binding_sha256: pack.binding_sha256,
          source_sha256: "sha256:" + Array.from(sha, (byte) => byte.toString(16).padStart(2, "0")).join(""),
          source_blend_base64: bytesBase64(bytes)
        };
      }
      right.append(fold(
        "本机 Blender · 修改模型副本",
        el("p", {}, "选择自包含、未压缩的 .blend（16 MiB 以内）。在运行工作台的电脑上启动 Blender，读取对象，修改指定网格；不覆盖源文件。"),
        ...priorNative ? [field("修改来源", sourceKind), reviewHint] : [],
        modelField,
        hostAction("Blender", "读取模型对象", async () => {
          const file = model.files?.[0], mode = sourceKind.value;
          const payload = await sourcePayload(file, mode);
          const res = await api(
            prefix + "/blender-run",
            { ...payload, operation: "inspect" },
            { timeoutMs: 125e3 }
          );
          if (sourceKind.value !== mode || model.files?.[0] !== file) return;
          sourcePicker.replaceChildren(option("", "选一个对象加入任务"), ...res.catalog.objects.map((row) => option(row.name, row.name + " · 尺寸 " + row.dimensions.map((x) => x.toFixed(3)).join(" × ") + (typeof row.render_visible === "boolean" ? " · 渲染" + (row.render_visible ? "显示" : "隐藏") : ""))));
          support.replaceChildren(option("", "选一个独立矩形台板"), ...res.catalog.objects.map((row) => option(row.name, row.name)));
          readback.textContent = "Blender " + res.catalog.version + " 读回 " + res.catalog.total + " 个可编辑对象" + (res.catalog.truncated ? "（显示前 200 个）" : "") + "。";
        }),
        field("模型对象", sourcePicker),
        readback,
        field("Blender 对象名", names),
        field("Blender 操作", operation),
        axisFields,
        wallFields,
        visibilityFields,
        colorFields,
        roughnessFields,
        supportFields,
        cloneFields,
        hostAction("Blender", "运行 Blender 并回收成果", async () => {
          const file = model.files?.[0], mode = sourceKind.value;
          const targets = names.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
          const value = dimension.valueAsNumber;
          const axisAtClick = axis.value;
          const selectedOperation = operation.value;
          if (!targets.length || targets.length > 16 || new Set(targets).size !== targets.length)
            throw new Error("请输入 1–16 个不重复的对象名，一行一个。");
          let parameters;
          if (selectedOperation === "align_meshes_to_support") {
            if (mode !== "reviewed" || !priorNative || targets.length < 2 || targets.length > 6 || !support.value || targets.includes(support.value))
              throw new Error("请从已退回原件读取台板和 2–6 件不同的展品，不能选择台板本身。");
            parameters = { support_name: support.value };
          } else if (selectedOperation === "set_material_roughness") {
            if (mode !== "reviewed" || !priorNative || targets.length !== 1) throw new Error("只可从本任务已退回的原件选一个网格。");
            const value2 = roughness.valueAsNumber;
            if (!(value2 >= 0 && value2 <= 1)) throw new Error("粗糙度须介于 0 和 1 之间。");
            parameters = { roughness: value2 };
          } else if (selectedOperation === "duplicate_mesh") {
            if (mode !== "reviewed" || !priorNative || targets.length !== 1) throw new Error("只可从本任务已退回的原件选一个网格复制。");
            const offset = cloneOffset.map((input) => input.valueAsNumber);
            if (offset.every((x) => x === 0) || !offset.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e3 && (x === 0 || Math.abs(x) >= 1e-3)))
              throw new Error("请填写非零世界偏移，单轴非零值限 0.001–1000 场景单位，可为负。");
            const copy_name = needed(cloneName.value, "请给独立副本填写名称。");
            if (copy_name === targets[0] || new TextEncoder().encode(copy_name).length > 48) throw new Error("复制名称与原件不同；不超过 48 个 UTF-8 字节。");
            parameters = { copy_name, offset };
          } else if (selectedOperation === "scale_wall_xy") {
            const pivot_xy = [pivotX.valueAsNumber, pivotY.valueAsNumber];
            const factor = ratio.valueAsNumber;
            if (!pivot_xy.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e3) || !Number.isFinite(factor) || factor < 0.1 || factor > 4 || factor === 1)
              throw new Error("请填写 −1000 至 1000 的世界坐标支点，倍率须在 0.1 至 4 之间且不等于 1。");
            parameters = { pivot_xy, factor };
          } else if (selectedOperation === "set_render_visibility") {
            if (visible.value !== "show" && visible.value !== "hide") throw new Error("请选择在渲染中显示或隐藏。");
            parameters = { render_visible: visible.value === "show" };
          } else if (selectedOperation === "set_material_color") {
            const chosen = color.value.trim().toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(chosen)) throw new Error("请填写六位十六进制颜色，例如 #2878C8。");
            if (objectColor.checked && targets.length !== 1) throw new Error("共享几何的单对象改色，每次只选一个对象。");
            parameters = { base_color_hex: chosen, ...objectColor.checked ? { shared_mesh_override: true } : {} };
          } else {
            if (!Number.isFinite(value) || Math.abs(value) < 1e-3 || Math.abs(value) > 1e5 || selectedOperation === "resize" && value < 0 || selectedOperation === "rotate" && Math.abs(value) > 360)
              throw new Error("请填写有效数值。尺寸须为正；位移可为负；旋转限 ±360°。");
            parameters = { axis: axisAtClick, dimension: value };
          }
          const payload = await sourcePayload(file, mode);
          if (sourceKind.value !== mode || model.files?.[0] !== file) throw new Error("修改来源已变更，请重新运行。");
          notice.textContent = "Blender 正在修改副本并渲染预览…";
          await runNative("Blender", {
            ...payload,
            operation: selectedOperation,
            names: targets,
            ...parameters
          }, 125e3);
        })
      ));
    }
    if (attempt.execution_state === "WAITING_HANDOFF") {
      right.append(section("等待人工交接", ...handoffDownloads, action("我已交给执行者", async () => {
        await api(prefix + "/handoff-declarations", {
          claim: "userDeclaredHandoff",
          actor: attempt.data_origin === "test" ? "test-user" : "user",
          channel: "manual-file",
          target_version: version
        });
        reload();
      })));
    } else {
      const file = el("input", { type: "file", accept: "image/png,image/jpeg" });
      const nativeFile = el("input", { type: "file", accept: ".blend" });
      const summary = textBox("这次交回了什么");
      right.append(section(
        "等待外部结果",
        ...handoffDownloads,
        field("返回原件（PNG / JPEG）", file),
        field("Blender 可编辑原件（选填 · .blend）", nativeFile),
        el("small", {}, "仅限未压缩的 .blend，最大 16 MiB；和预览同属于这一版。"),
        field("交付说明", summary),
        action("导入这一版", async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error("请选择返回的原件。");
          const description = needed(summary.value, "请填写交付说明。");
          const native = nativeFile.files?.[0];
          if (native && (!native.name.toLowerCase().endsWith(".blend") || native.size < 32 || native.size > 16 * 1024 * 1024))
            throw new Error("请选择 16 MiB 以内的未压缩 .blend 原件。");
          if (native && !/^BLENDER[_-][vV][0-9]{3}$/.test(await native.slice(0, 12).text()))
            throw new Error("Blender 原件须以未压缩 .blend 保存。");
          const asset = await importImage(project2, selectedFile);
          await api(prefix + "/results", {
            data_origin: attempt.data_origin,
            ...native ? { native_blend_base64: bytesBase64(new Uint8Array(await native.arrayBuffer())) } : {},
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
  const historyKey = "awlHandoffOriginal";
  const entryState = () => {
    const state = window.history.state;
    return state && typeof state === "object" && !Array.isArray(state) ? state : {};
  };
  const stored = entryState()[historyKey];
  const saveSelection = (value) => {
    const state = { ...entryState() };
    if (value) state[historyKey] = value;
    else if (Object.hasOwn(state, historyKey)) delete state[historyKey];
    else return;
    window.history.replaceState(state, "");
  };
  const sameEntry = () => right.isConnected && window.location.hash === routeHash;
  let requestVersion = 0;
  let clearVisible;
  let reopenOriginal;
  let latestOriginal;
  let repeatMark;
  const versions = [];
  async function readOriginal(identity) {
    const read = await api(`/v1/results/${encodeURIComponent(identity.resultId)}?view=original`);
    if (read.asset.id !== identity.assetId || read.asset.version_id !== identity.versionId || read.asset.sha256 !== identity.sha256) throw new Error("当前原件与收到的版本不符。");
    return read;
  }
  const originalSrc = (read) => "data:" + read.asset.media_type + ";base64," + read.content_base64;
  for (const [index, result] of task.results.entries()) {
    const asset = result.raw.returnedAsset;
    const storedMarks = new Map(result.verifications.filter((v) => v.checks?.revision_requested && asset).flatMap((v) => {
      const saved = recoverMark(v.detail || "", {
        project_id: project2.project_id,
        task_id: task.task_id,
        result_id: result.result_id,
        asset_id: asset.id,
        version_id: asset.version_id,
        sha256: asset.sha256
      });
      return saved ? [[v.verification_id, saved]] : [];
    }));
    const lastMark = [...storedMarks.values()].at(-1);
    const history = section("返回版本 v" + (index + 1), el("p", {}, result.raw.summary));
    right.append(history);
    const receipt = result.raw.controlReceipt;
    if (receipt?.host === "FreeCAD" && receipt.box) {
      history.append(fold(
        "FreeCAD 执行记录",
        el("p", {}, "FreeCAD " + receipt.version + " · 保存后重新打开"),
        el("p", {}, receipt.box.name + "：" + receipt.box.dimensions_mm.join(" × ") + " mm"),
        ...receipt.box.through_hole ? [
          el("p", {}, "通孔 · Ø" + receipt.box.through_hole.diameter_mm + " mm · 孔心 X / Y：" + receipt.box.through_hole.center_xy_mm.join(" / ") + " mm"),
          ...receipt.operation === "resize_drilled_panel" ? [el("p", {}, "原板件尺寸：" + receipt.before_box?.dimensions_mm.join(" × ") + " mm · " + (receipt.hole_anchor_mode === "centered" ? "居中孔随板中心" : "孔心保留固定偏移") + " · 原件未覆盖")] : [],
          ...receipt.operation === "move_hole_xy" ? [el("p", {}, "原孔心 X / Y：" + receipt.before_box?.through_hole?.center_xy_mm.join(" / ") + " mm · 保留原 FCStd 和孔径")] : []
        ] : receipt.before_box ? [el("p", {}, "原宽度：" + receipt.before_box.dimensions_mm[1] + " mm")] : []
      ));
    } else if (receipt?.host === "Inkscape") {
      history.append(fold(
        "Inkscape 执行记录",
        el("p", {}, receipt.version + " · 保存后重新打开"),
        el("p", {}, "可编辑标题：" + (receipt.title ?? "") + " · " + (receipt.fill ?? "")),
        ...receipt.operation === "place_verified_title" ? [
          el("p", {}, "活字已复用到毫米框内 · 待核验"),
          el("p", {}, "标题实际位置及尺寸：" + receipt.title_bounds_mm?.map((v) => Number(v.toFixed(2))).join(" / ") + " mm"),
          el("small", {}, "标题源稿：" + receipt.title_donor_native_sha256),
          el("small", {}, "版式源稿：" + receipt.source_sha256),
          el("small", {}, "活字资产：" + receipt.title_asset_sha256)
        ] : [],
        ...receipt.operation === "return_external_title" ? [
          el("p", {}, "外部返稿 · " + (receipt.before_title ?? "") + " → " + receipt.title + " · " + receipt.before_fill + " → " + receipt.fill + " · 待核验"),
          el("p", {}, "外部提交指纹：" + (receipt.external_input_sha256 ?? "")),
          el("p", {}, "重建候选指纹：" + (receipt.result_sha256 ?? "") + " · 未覆盖原版")
        ] : [],
        ...receipt.operation === "move_artwork_accent" ? [
          el("p", {}, "定位标记偏移：" + receipt.delta_mm?.join(" / ") + " mm"),
          el("p", {}, "位置（X / Y）：" + receipt.before_accent_bounds_mm?.slice(0, 2).join(" / ") + " → " + receipt.after_accent_bounds_mm?.slice(0, 2).join(" / ") + " mm · 上一版原件未覆盖")
        ] : receipt.operation === "recolor_artwork_accent" ? [el("p", {}, "定位标记填色：" + receipt.before_accent_fill + " → " + receipt.accent_fill + " · 原件未覆盖")] : receipt.operation === "outline_artwork_accent" ? [el("p", {}, "定位标记描边：" + (receipt.before_accent_stroke ? receipt.before_accent_stroke + " / " + receipt.before_accent_stroke_width_mm + " mm" : "无描边") + " → " + receipt.accent_stroke + " / " + receipt.accent_stroke_width_mm + " mm · 原件未覆盖")] : receipt.operation === "resize_artwork_accent" ? [el("p", {}, "定位标记尺寸：" + (receipt.before_size_mm ?? receipt.before_accent_bounds_mm?.slice(2))?.map((v) => Number(v.toFixed(3))).join(" × ") + " → " + receipt.size_mm?.join(" × ") + " mm · 左上角固定 · 上一版原件未覆盖")] : receipt.accent_id ? [el("p", {}, "已添加独立可编辑的定位标记 awl-accent")] : [],
        el("p", {}, "原 CAD 俯视轮廓未改 · " + (receipt.dimensions_mm ?? []).join(" × ") + " mm")
      ));
    } else if (receipt) {
      const created = receipt.created;
      history.append(fold(
        "Blender 执行记录",
        ...receipt.source_result_id ? [el("p", {}, "从本任务已退回原件修订 · 未覆盖历史版本")] : [],
        ...created ? [
          el("p", {}, "Blender " + receipt.version + " · 空场景创建 · 保存后读回"),
          el("p", {}, created.name + "：" + created.dimensions.map((x) => Number(x.toPrecision(5))).join(" × ")),
          el("p", {}, "可编辑网格 · " + created.mesh_vertices + " 顶点 / " + created.mesh_faces + " 面")
        ] : receipt.operation === "duplicate_mesh" && receipt.duplicate ? [
          el("p", {}, receipt.duplicate.source_name + " → " + receipt.duplicate.copy_name),
          el("p", {}, "独立网格和材质 · 世界偏移 " + receipt.duplicate.offset.join(" / ") + " 场景单位 · 保存后读回")
        ] : receipt.support_alignment ? [
          el("p", {}, "支撑台板：" + receipt.support_alignment.support_name + " · 顶面 Z " + Number(receipt.support_alignment.plane_z.toFixed(6)) + " · 待核验"),
          ...Object.entries(receipt.support_alignment.items).map(([name2, row]) => el("p", {}, name2 + " · 底面 " + Number(row.bottom_before_z.toFixed(6)) + " → " + Number(row.bottom_after_z.toFixed(6)))),
          el("small", {}, "本轮源稿：" + receipt.source_sha256 + " · 台板未改")
        ] : receipt.assembly ? [
          el("p", {}, "组装 " + receipt.assembly.object_name + " · 世界坐标 " + receipt.assembly.position.join(" / ") + " · 保留原 " + receipt.assembly.preserved_object_count + " 个对象 · 待核验"),
          el("small", {}, "对象源稿：" + receipt.donor_native_sha256),
          el("small", {}, "已核验独立对象：" + receipt.donor_asset_sha256),
          el("small", {}, "场景源稿：" + receipt.source_sha256)
        ] : receipt.camera_focal_length ? [el("p", {}, receipt.camera_focal_length.camera_name + " · 焦距 " + Number(receipt.camera_focal_length.before_mm.toFixed(4)) + " → " + Number(receipt.camera_focal_length.after_mm.toFixed(4)) + " mm · 相机位置不变")] : receipt.material_roughness ? [el("p", {}, receipt.material_roughness.object_name + " · 材质粗糙度 " + Number(receipt.material_roughness.before.toFixed(6)) + " → " + Number(receipt.material_roughness.after.toFixed(6)) + " · 已另存材质副本")] : receipt.operation === "set_material_color" ? [
          el("p", {}, "Blender " + receipt.version + " · 底色确认 · 保存后读回"),
          ...Object.entries(receipt.material_colors ?? {}).map(([name2, item]) => el(
            "p",
            {},
            name2 + "：" + (item.before_material ?? "无材质") + " → " + item.color_hex + (item.material_link === "OBJECT" ? "（仅此对象，保留共享几何 · " + item.shared_mesh_users + " 个对象）" : "（独立材质副本）")
          ))
        ] : receipt.operation === "set_render_visibility" ? [
          el("p", {}, "Blender " + receipt.version + " · 渲染显示 · 保存后读回；编辑视图未改"),
          ...Object.entries(receipt.render_visibility ?? {}).map(([name2, item]) => el("p", {}, name2 + "：渲染" + (item.before ? "显示" : "隐藏") + " → " + (item.after ? "显示" : "隐藏")))
        ] : receipt.operation === "scale_wall_xy" ? [
          el("p", {}, "Blender " + receipt.version + " · 世界 XY ×" + receipt.factor + " · 支点 (" + receipt.pivot_xy?.join(", ") + ") · Z 深度不变 · 保存后读回"),
          ...Object.entries(receipt.meshes ?? {}).map(([name2, m]) => {
            const size = (b) => [0, 1].map((i) => Number((b[1][i] - b[0][i]).toPrecision(5))).join(" × ");
            return el("p", {}, name2 + "：" + size(m.before_bounds) + " → " + size(m.after_bounds) + "（场景单位）");
          })
        ] : [
          el("p", {}, "Blender " + receipt.version + " · " + receipt.axis + " 轴 · 保存后读回" + (receipt.operation === "move_mesh_axis" ? "（坐标）" : receipt.operation === "rotate_mesh_euler_axis" ? "（角度）" : "")),
          ...Object.entries(receipt.after ?? {}).map(([name2, dim]) => el("p", {}, name2 + "：" + receipt.before?.[name2]?.toPrecision(4) + " → " + dim.toPrecision(4)))
        ]
      ));
    }
    const native = result.raw.returnedNative;
    const isCad = native?.filename.endsWith(".FCStd");
    const isInk = native?.filename.endsWith(".svg") && receipt?.host === "Inkscape";
    const isBlend = native?.filename.endsWith(".blend");
    const originalFormat = isInk ? ["Inkscape", "svg"] : isCad ? ["FreeCAD", "FCStd"] : ["Blender", "blend"];
    const nativeDownload = native ? () => action("下载可编辑 ." + originalFormat[1], async () => {
      const read = await api(
        `/v1/results/${encodeURIComponent(result.result_id)}?view=native`
      );
      const bytes = Uint8Array.from(atob(read.content_base64), (unit) => unit.charCodeAt(0));
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = Array.from(sha, (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (read.native.sha256 !== native.sha256 || bytes.length !== native.byte_size || "sha256:" + digest !== native.sha256) throw new Error("可编辑原件与当前版本不符。");
      downloadFile(
        new Blob([bytes], { type: isInk ? "image/svg+xml" : "application/octet-stream" }),
        `${originalFormat[0]}-v${index + 1}.${originalFormat[1]}`
      );
    }) : void 0;
    const exportGlb = native && isBlend ? () => action("导出静态模型 GLB", async () => {
      const read = await api(
        `/v1/results/${encodeURIComponent(result.result_id)}/export-glb`,
        { source_sha256: native.sha256 },
        { timeoutMs: 125e3 }
      );
      const bytes = Uint8Array.from(atob(read.content_base64), (unit) => unit.charCodeAt(0));
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = Array.from(sha, (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (read.export.format !== "glb" || read.export.source_sha256 !== native.sha256 || bytes.length !== read.export.byte_size || read.export.sha256 !== "sha256:" + digest)
        throw new Error("GLB 与当前原件或保存摘要不符。");
      downloadFile(new Blob([bytes], { type: "model/gltf-binary" }), `Blender-v${index + 1}.glb`);
      notice.textContent = "已保存 GLB。原 .blend 不变；GLB 仅含可见静态网格，不含灯光、相机或动画。";
    }) : void 0;
    const exportCadSvg = native && isCad && receipt?.host === "FreeCAD" ? () => action("下载可编辑俯视 SVG", async () => {
      const read = await api(
        `/v1/results/${encodeURIComponent(result.result_id)}?view=cad-svg-v1&source_sha256=${encodeURIComponent(native.sha256)}`
      );
      const bytes = Uint8Array.from(atob(read.content_base64), (unit) => unit.charCodeAt(0));
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = Array.from(sha, (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (read.export.format !== "svg" || read.export.projection !== "cad-svg-v1" || read.export.source_sha256 !== native.sha256 || bytes.length !== read.export.byte_size || read.export.sha256 !== "sha256:" + digest)
        throw new Error("SVG 与当前 FreeCAD 版本不符。");
      downloadFile(new Blob([bytes], { type: "image/svg+xml" }), `FreeCAD-v${index + 1}-top.svg`);
      notice.textContent = "已导出 1:1 毫米俯视矢量，可用于平面排版，不是施工图。";
    }) : void 0;
    const exportCadStep = native && isCad && receipt?.host === "FreeCAD" ? () => action("导出 STEP 实体", async () => {
      const read = await api(
        `/v1/results/${encodeURIComponent(result.result_id)}/export-step`,
        { source_sha256: native.sha256 },
        { timeoutMs: 65e3 }
      );
      const bytes = Uint8Array.from(atob(read.content_base64), (unit) => unit.charCodeAt(0));
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = Array.from(sha, (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (read.export.format !== "step" || read.export.source_sha256 !== native.sha256 || bytes.length !== read.export.byte_size || read.export.sha256 !== "sha256:" + digest)
        throw new Error("STEP 与当前 FreeCAD 原件不符。");
      downloadFile(new Blob([bytes], { type: "model/step" }), `FreeCAD-v${index + 1}.step`);
      notice.textContent = "已导出 STEP 实体，可用于 CAD 交换。参数历史仍保存在 FCStd 原件。";
    }) : void 0;
    const exportInkPdf = native && isInk ? () => action("导出或下载矢量 PDF", async () => {
      const scope = { task_id: task.task_id, source_sha256: native.sha256 };
      const path2 = "/v1/results/" + encodeURIComponent(result.result_id);
      let read;
      try {
        read = await api(path2 + "?" + new URLSearchParams({ view: "inkscape-pdf-v1", ...scope }).toString());
      } catch (error) {
        if (!errMsg(error).includes("INKSCAPE_PDF_ABSENT")) throw error;
        const review = result.verifications.filter((row) => row.axis === "technical").at(-1);
        if (review?.outcome !== "PASS" || review.current_validity !== "CURRENT")
          throw new Error("请先对这一版 SVG 完成技术核验；未生成 PDF。");
        try {
          read = await api(path2 + "/export-inkscape-pdf", { ...scope, review_id: review.verification_id }, { timeoutMs: 65e3 });
        } catch (error2) {
          if (errMsg(error2).includes("INKSCAPE_RUNTIME_NOT_AVAILABLE")) throw new Error("本机 Inkscape 不可用，且这版还没有已生成的 PDF。");
          if (errMsg(error2).includes("INKSCAPE_PDF_REVIEW_CHANGED")) throw new Error("本版技术核验记录已变化，请刷新后确认。");
          throw error2;
        }
      }
      const bytes = Uint8Array.from(atob(read.content_base64), (x) => x.charCodeAt(0));
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
      if (read.export.format !== "pdf" || read.export.purpose !== "LOCAL_VECTOR_REVIEW_ONLY" || read.export.source_sha256 !== native.sha256 || bytes.length !== read.export.byte_size || digest !== read.export.sha256)
        throw new Error("PDF 与这一版 SVG 不符，未下载。");
      downloadFile(new Blob([bytes], { type: "application/pdf" }), "Inkscape-v" + (index + 1) + "-vector.pdf");
      notice.textContent = "已下载本机矢量 PDF；未发送或打印，原 SVG 保持可编辑。";
    }) : void 0;
    if (isBlend && native && receipt?.host === "Blender") {
      const select = el("select", { "aria-label": "Blender 可独立交接对象" }, option("", "先读取可交接对象"));
      const status = el("p", { "aria-live": "polite" });
      const assetPath = "/v1/results/" + encodeURIComponent(result.result_id) + "/blender-object-asset";
      const identity = () => {
        const review = result.verifications.filter((row) => row.axis === "technical").at(-1);
        if (review?.outcome !== "PASS" || review.current_validity !== "CURRENT")
          throw new Error("请先完成这版原件的技术核验。");
        return { task_id: task.task_id, source_sha256: native.sha256, review_id: review.verification_id };
      };
      history.append(fold(
        "导出独立 Blender 对象",
        el("p", {}, "把一个支持的独立网格另存为可继续编辑的 .blend，可打开或追加到其他项目。不含原场景的其他对象、灯光或相机。"),
        action("读取可交接对象", async () => {
          const scope = identity();
          const loaded = await api(assetPath, { ...scope, operation: "list" }, { timeoutMs: 95e3 });
          if (loaded.source_sha256 !== scope.source_sha256 || loaded.review_id !== scope.review_id)
            throw new Error("对象清单与原件版本不符。");
          select.replaceChildren(option("", "请选择一个对象"), ...loaded.catalog.objects.map((obj) => option(obj.name, obj.name + " · " + obj.vertices + " 顶点")));
          status.textContent = loaded.catalog.total ? "可交接对象 " + loaded.catalog.total + " 个" + (loaded.catalog.truncated ? "，显示前 200 个。" : "。") : "本版没有符合条件的独立网格。";
        }),
        field("选取对象", select),
        status,
        action("下载独立对象 .blend", async () => {
          const scope = identity();
          const target2 = needed(select.value, "请从源文件读取清单并选一个对象。");
          const read = await api(assetPath, { ...scope, operation: "export", object_name: target2 }, { timeoutMs: 125e3 });
          const bytes = Uint8Array.from(atob(read.content_base64), (x) => x.charCodeAt(0));
          const digest = "sha256:" + Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
            (x) => x.toString(16).padStart(2, "0")
          ).join("");
          if (read.export.format !== "blend" || read.export.purpose !== "LOCAL_EDITABLE_MESH_ASSET" || read.export.object_name !== target2 || read.export.source_sha256 !== scope.source_sha256 || read.export.review_id !== scope.review_id || bytes.length !== read.export.byte_size || digest !== read.export.sha256)
            throw new Error("对象副本未通过原件核对，未下载。");
          downloadFile(new Blob([bytes], { type: "application/octet-stream" }), "Blender-v" + (index + 1) + "-object.blend");
          notice.textContent = "已下载可编辑的独立 Blender 对象；原 .blend 保持不变。";
        })
      ));
    }
    if (isInk && native && receipt?.source_result_id && receipt.source_review_id && receipt.source_sha256 && task.results.some((row) => row.result_id === receipt.source_result_id && row.raw.controlReceipt?.host === "Inkscape" && row.raw.returnedNative?.sha256 === receipt.source_sha256)) {
      const readback = el("div", { "aria-live": "polite" });
      history.append(fold(
        "与退回原件比较渲染差异",
        el("p", {}, "同一个 Inkscape 重绘这版和对应退回原件。洋红色标出可见变化；使用本机字体，不代表技术核验或签收。"),
        action("计算 Inkscape 渲染差异", async () => {
          readback.replaceChildren(el("p", {}, "正在重新渲染两版…"));
          try {
            const out = await api(
              "/v1/results/" + encodeURIComponent(result.result_id) + "/inkscape-render-diff",
              {
                task_id: task.task_id,
                source_sha256: receipt.source_sha256,
                candidate_sha256: native.sha256,
                source_review_id: receipt.source_review_id
              },
              { timeoutMs: 65e3 }
            );
            const m = out.comparison;
            const bytes = Uint8Array.from(atob(out.overlay_png_base64), (x) => x.charCodeAt(0));
            const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
            const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
            if (m.purpose !== "LOCAL_VISUAL_COMPARISON_NOT_VERDICT" || m.source_sha256 !== receipt.source_sha256 || m.candidate_sha256 !== native.sha256 || m.source_review_id !== receipt.source_review_id || m.source_result_id !== receipt.source_result_id || m.overlay_sha256 !== digest)
              throw new Error("差异图与这次返稿的两个版本不符。");
            const pixels = (m.pixel_size[0] ?? 0) * (m.pixel_size[1] ?? 0);
            readback.replaceChildren(
              el("p", {}, m.changed_pixels === 0 ? "本次重绘未发现超过阈值的可见变化。" : "变化 " + m.changed_pixels + " 像素 / " + pixels + "（" + (100 * m.changed_pixels / pixels).toFixed(2) + "%）"),
              el("img", {
                class: "handoff-preview",
                alt: "Inkscape 渲染差异图，洋红色为变化像素",
                src: "data:image/png;base64," + out.overlay_png_base64
              }),
              el("small", {}, m.version + " · " + m.pixel_size.join(" × ") + " px · 白底 · RGB 阈值 8 / 255 · 字体与抗锯齿影响结果")
            );
          } catch (error) {
            readback.replaceChildren();
            throw error;
          }
        }),
        readback
      ));
    }
    if (isInk && native) history.append(fold(
      "提取可编辑标题素材",
      el("p", {}, "只导出这版标题活字，画板贴合文字边界。不带 CAD 轮廓、定位标记或字体文件，不改原稿。"),
      action("下载独立标题 SVG", async () => {
        const review = result.verifications.filter((row) => row.axis === "technical").at(-1);
        if (review?.outcome !== "PASS" || review.current_validity !== "CURRENT")
          throw new Error("请先对这一版 SVG 完成技术核验；未导出标题。");
        const read = await api("/v1/results/" + encodeURIComponent(result.result_id) + "/export-inkscape-title", {
          task_id: task.task_id,
          source_sha256: native.sha256,
          review_id: review.verification_id
        }, { timeoutMs: 95e3 });
        const bytes = Uint8Array.from(atob(read.content_base64), (x) => x.charCodeAt(0));
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
        if (read.export.format !== "svg" || read.export.purpose !== "LOCAL_EDITABLE_TITLE_ASSET" || read.export.target_id !== "awl-title" || read.export.source_sha256 !== native.sha256 || read.export.review_id !== review.verification_id || bytes.length !== read.export.byte_size || digest !== read.export.sha256)
          throw new Error("标题素材未通过这版原件的核对，未下载。");
        downloadFile(new Blob([bytes], { type: "image/svg+xml" }), "Inkscape-v" + (index + 1) + "-title.svg");
        notice.textContent = "已下载独立活字 SVG；字体未嵌入，原稿未改。";
      })
    ));
    if (isInk && native) {
      const cadSources = task.results.flatMap((row, index2) => {
        const verify = row.verifications.filter((v) => v.axis === "technical").at(-1);
        const asset2 = row.raw.returnedNative;
        return row.raw.controlReceipt?.host === "FreeCAD" && asset2?.filename.endsWith(".FCStd") && verify?.outcome === "PASS" && verify.current_validity === "CURRENT" ? [{ id: row.result_id, review: verify.verification_id, sha: asset2.sha256, label: "v" + (index2 + 1) + " · " + row.raw.summary }] : [];
      });
      if (cadSources.length) {
        const donor = el(
          "select",
          { "aria-label": "正视图的 FreeCAD 来源" },
          option("", "选择已核验的 FreeCAD 版本"),
          ...cadSources.map((row) => option(row.id, row.label))
        );
        const coords = ["X", "Y"].map((axis) => el("input", {
          type: "number",
          min: "0",
          max: "100000",
          step: "any",
          "aria-label": "FreeCAD 正视放置 " + axis + " mm"
        }));
        const downloadFront = async (trim) => {
          const vr = result.verifications.filter((row) => row.axis === "technical").at(-1);
          if (vr?.outcome !== "PASS" || vr.current_validity !== "CURRENT") throw new Error("先核验这版 Inkscape 目标稿。");
          const cad = cadSources.find((row) => row.id === donor.value);
          if (!cad) throw new Error("请选择 CAD 来源。");
          const xy = coords.map((input) => input.valueAsNumber);
          if (xy.some((n) => !Number.isFinite(n) || n < 0 || n > 1e5)) throw new Error("请输入有效毫米坐标。");
          const out = await api(
            "/v1/results/" + encodeURIComponent(result.result_id) + "/export-inkscape-pdf",
            {
              task_id: task.task_id,
              source_sha256: native.sha256,
              review_id: vr.verification_id,
              ...trim ? { trim_proof: true } : {},
              cad_front: { donor_id: cad.id, donor_review_id: cad.review, donor_sha256: cad.sha, xy_mm: xy }
            },
            { timeoutMs: 17e4 }
          );
          const bytes = Uint8Array.from(atob(out.content_base64), (ch) => ch.charCodeAt(0));
          const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
          const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
          const outBinding = out.export.binding;
          if (out.export.format !== "zip" || out.export.purpose !== (trim ? "LOCAL_RGB_CAD_FRONT_TRIM_PROOF_NO_BLEED" : "LOCAL_VISIBLE_FRONT_ELEVATION_REVIEW_ONLY") || outBinding.cad_result_id !== cad.id || outBinding.cad_review_id !== cad.review || outBinding.layout_result_id !== result.result_id || outBinding.layout_review_id !== vr.verification_id || out.export.cad_native_sha256 !== cad.sha || out.export.layout_sha256 !== native.sha256 || out.export.sha256 !== digest || out.export.byte_size !== bytes.length)
            throw new Error("审阅副本与选定的版本不符，未下载。");
          downloadFile(new Blob([bytes], { type: "application/zip" }), "Inkscape-v" + (index + 1) + (trim ? "-cad-front-trim-proof.zip" : "-cad-front-review.zip"));
          notice.textContent = trim ? "已下载含正视图的裁切审阅校样；原件不改，不生成出血，不代表印刷验收。" : "已下载独立可编辑的正视审阅副本，原件不改。";
        };
        history.append(fold(
          "放入 FreeCAD 1:1 正视轮廓",
          el("p", {}, "从同任务已核验 CAD 取可见正视线，以指定毫米坐标放入本版 SVG 的独立可编辑审阅图层。不缩放，不改原件，不含 CAD 拓扑、隐线或验收。"),
          field("已核验的 FreeCAD 来源", donor),
          field("左侧 X（mm）", coords[0]),
          field("顶部 Y（mm）", coords[1]),
          action("下载含 FreeCAD 正视的 Inkscape 审阅 ZIP", () => downloadFront(false)),
          ...result === current && !finished ? [action("下载含正视图的裁切校样 ZIP", () => downloadFront(true))] : []
        ));
      }
    }
    if (isInk && native) history.append(fold(
      "Inkscape 1:1 裁切校样",
      el("p", {}, "校样在原画板外加可见裁切标记，原图形不缩放。ZIP 含原 SVG、可编辑校样 SVG 和矢量 PDF。没有生成出血，不是 CMYK、PDF/X 或印刷签收。"),
      action("下载 Inkscape 裁切校样 ZIP", async () => {
        const review = result.verifications.filter((row) => row.axis === "technical").at(-1);
        if (review?.outcome !== "PASS" || review.current_validity !== "CURRENT")
          throw new Error("请先对本版完成技术核验。");
        const out = await api(
          "/v1/results/" + encodeURIComponent(result.result_id) + "/export-inkscape-pdf",
          { task_id: task.task_id, source_sha256: native.sha256, review_id: review.verification_id, trim_proof: true },
          { timeoutMs: 95e3 }
        );
        const bytes = Uint8Array.from(atob(out.content_base64), (x) => x.charCodeAt(0));
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
        if (out.export.format !== "zip" || out.export.purpose !== "LOCAL_RGB_TRIM_PROOF_NO_BLEED" || out.export.source_sha256 !== native.sha256 || out.export.review_id !== review.verification_id || bytes.length !== out.export.byte_size || digest !== out.export.sha256)
          throw new Error("校样与本版原件不符，未下载。");
        downloadFile(new Blob([bytes], { type: "application/zip" }), "Inkscape-v" + (index + 1) + "-trim-proof.zip");
        notice.textContent = "已下载本机裁切校样，不代表印刷或验收。";
      })
    ));
    if (exportInkPdf) history.append(fold(
      "矢量 PDF 审阅副本",
      el("p", {}, "从这版经过技术核验的 SVG 导出，保留原页尺寸和可搜索文字。字体以本机可用字体为准；不是印前、CMYK 或施工验收。"),
      exportInkPdf()
    ));
    if (isCad && native && receipt?.host === "FreeCAD") {
      let nativeExportAction = function(mesh = false) {
        const prepare = mesh ? "生成 Blender 网格 ZIP" : "生成标注审阅 ZIP";
        const check = mesh ? "核对网格包状态" : "核对标注包状态";
        const retrieve = mesh ? "取回 Blender 网格 ZIP" : "取回标注审阅 ZIP";
        if (result !== current || finished) return action(mesh ? "下载 FreeCAD → Blender 网格 ZIP" : "下载含 Inkscape 标注的交接 ZIP", () => downloadReview(!mesh, mesh));
        const review = cadReview();
        const scope = {
          project_id: project2.project_id,
          task_id: task.task_id,
          source_sha256: native.sha256,
          review_id: review?.verification_id ?? ""
        };
        const key = [scope.project_id, scope.task_id, result.result_id, scope.source_sha256, scope.review_id, mesh ? "mesh" : "annotation"].join(".");
        const output2 = el("p", { "aria-live": "polite" });
        const proceed = el("button", { type: "button", class: "handoff-action", onclick: () => void operate() }, prepare);
        const discard = el("button", { type: "button", class: "ghost-btn", onclick: () => void skip() }, "放弃取回");
        let busy2 = false;
        function paint() {
          const known = pendingCadExports.get(key);
          proceed.textContent = known ? known.ready ? retrieve : check : prepare;
          proceed.disabled = busy2;
          discard.disabled = busy2;
          discard.hidden = !known;
        }
        function jobRoute(id) {
          return reviewRoute + "/cad-annotation-job/" + encodeURIComponent(id);
        }
        function communicate(error) {
          const code = errMsg(error);
          if (code === "CAD_BACKGROUND_NOT_FOUND") {
            forgetCadExportHint(key);
            output2.textContent = "本次启动未读到该生成记录，可能已重启或超过保留期。没有自动重做。";
          } else if (code === "CAD_BACKGROUND_SOURCE_CHANGED") {
            forgetCadExportHint(key);
            output2.textContent = "当前轮或原件技术核验已变化，旧包不会交付。请重新打开当前原件。";
          } else if (code === "CAD_BACKGROUND_BUSY") {
            output2.textContent = "本机已有 CAD 交接包在生成或等待取回；没有启动第二个。";
          } else output2.textContent = "没有确认本机交接包状态。可再次核对；不会自动生成或领取。";
        }
        async function operate() {
          if (busy2) return;
          busy2 = true;
          paint();
          try {
            exactReview();
            const known = pendingCadExports.get(key);
            if (!known) {
              const options = mesh ? { blender_mesh: true } : { callout: calloutInput() };
              if (!scope.review_id) throw new Error("请先完成这版技术核验。");
              const id = crypto.randomUUID().replaceAll("-", "");
              if (pendingCadExports.size >= 8) pendingCadExports.delete(pendingCadExports.keys().next().value);
              pendingCadExports.set(key, { id, ready: false });
              saveCadExportHints();
              try {
                const started = await api(reviewRoute + "/export-cad-review-package", {
                  task_id: scope.task_id,
                  source_sha256: scope.source_sha256,
                  review_id: scope.review_id,
                  ...options,
                  background_id: id
                }, { reconcileOnTransportLoss: true });
                if (started.job_id !== id) throw new WriteOutcomeUnknownError("未确认生成请求编号。");
                output2.textContent = "已请求本机后台生成，可先做其他工作。完成后请自己核对并取回。";
              } catch (error) {
                if (!(error instanceof WriteOutcomeUnknownError)) forgetCadExportHint(key);
                communicate(error);
              }
            } else if (known.ready) {
              const archive = await api(jobRoute(known.id) + "/claim", scope, { reconcileOnTransportLoss: true });
              forgetCadExportHint(key);
              if (!sameEntry()) return;
              await releaseArchive(archive, scope.review_id, !mesh, mesh);
              output2.textContent = mesh ? "已取回该版网格副本；原件不变，不代表签收或施工精度。" : "这版只读审阅包已取回，不代表签收或批准。";
            } else {
              const state = await api(jobRoute(known.id));
              if (state.job_id !== known.id) throw new Error("CAD_BACKGROUND_NOT_FOUND");
              known.restored = false;
              if (state.state === "RUNNING") {
                output2.textContent = "本机仍在生成；工作台可继续操作。";
              } else if (state.state === "READY") {
                known.ready = true;
                output2.textContent = "已生成。请明确点击取回；不会自动下载。";
              } else if (state.state === "FAILED") {
                forgetCadExportHint(key);
                output2.textContent = "本机已确认没有生成可取回的包（" + (state.error_code ?? "未提供原因") + "）。不会自动重试。";
              } else {
                forgetCadExportHint(key);
                output2.textContent = state.state === "SERVED" ? "本机已提供过该包，缓存已清理；浏览器是否保存需自行核对。" : "这次的包已放弃或不可取回。没有自动重新生成。";
              }
            }
          } catch (error) {
            const known = pendingCadExports.get(key);
            if (known?.ready) known.ready = false;
            const code = errMsg(error);
            if (!code.startsWith("CAD_BACKGROUND_") && !(error instanceof WriteOutcomeUnknownError) && !known) output2.textContent = code;
            else communicate(error);
          } finally {
            busy2 = false;
            paint();
          }
        }
        async function skip() {
          const known = pendingCadExports.get(key);
          if (busy2 || !known) return;
          busy2 = true;
          paint();
          try {
            const after = await api(jobRoute(known.id) + "/discard", scope, { reconcileOnTransportLoss: true });
            if (after.job_id !== known.id || after.state !== "DISCARDED") throw new WriteOutcomeUnknownError("未确认已放弃。");
            forgetCadExportHint(key);
            output2.textContent = "已放弃取回；不会终止其他宿主任务，也不会保存生成的包。";
          } catch (error) {
            communicate(error);
          } finally {
            busy2 = false;
            paint();
          }
        }
        paint();
        if (pendingCadExports.get(key)?.restored) output2.textContent = "此标签页找回了上次的请求编号。请先核对本机状态，不会自动重做或取回。";
        return el("div", {}, proceed, discard, output2);
      };
      const location = el("select", { "aria-label": "审阅标注视图" }, option("top", "俯视"), option("front", "正视"), option("right", "右视"));
      const coordinates = ["X", "Y"].map((axis) => el("input", {
        type: "number",
        min: "0",
        max: "100",
        step: "any",
        value: "50",
        "aria-label": "审阅标注 " + axis + " 百分比"
      }));
      const text = el("input", { type: "text", maxlength: 70, "aria-label": "Inkscape 审阅备注", placeholder: "例如：请核对板件高度" });
      const reviewRoute = "/v1/results/" + encodeURIComponent(result.result_id);
      const cadReview = () => result.verifications.filter((row) => row.axis === "technical").at(-1);
      const exactReview = () => {
        const review = cadReview();
        if (review?.outcome !== "PASS" || review.current_validity !== "CURRENT")
          throw new Error("请先对这一版 FCStd 完成技术核验。");
        return review;
      };
      const calloutInput = () => {
        const [x, y] = coordinates.map((input) => input.valueAsNumber);
        if (![x, y].every((n) => n !== void 0 && n >= 0 && n <= 100)) throw new Error("标注坐标须在 0–100% 之间。");
        return { view: location.value, x_percent: x, y_percent: y, text: needed(text.value, "请填写审阅备注。") };
      };
      async function downloadReview(annotated, blenderMesh = false) {
        const review = exactReview();
        const callout = annotated ? calloutInput() : void 0;
        const out = await api(
          reviewRoute + "/export-cad-review-package",
          { task_id: task.task_id, source_sha256: native.sha256, review_id: review.verification_id, ...callout ? { callout } : {}, ...blenderMesh ? { blender_mesh: true } : {} },
          { timeoutMs: 125e3 }
        );
        await releaseArchive(out, review.verification_id, annotated, blenderMesh);
      }
      async function releaseArchive(out, reviewId, annotated, blenderMesh) {
        const bytes = Uint8Array.from(atob(out.content_base64), (x) => x.charCodeAt(0));
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        const digest = "sha256:" + Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
        if (out.export.format !== "zip" || out.export.purpose !== (blenderMesh ? "LOCAL_EDITABLE_MESH_ONLY" : "VISIBLE_GEOMETRY_REVIEW_ONLY") || out.export.blender_mesh !== blenderMesh || out.export.annotated !== annotated || out.export.source_sha256 !== native.sha256 || out.export.review_id !== reviewId || bytes.length !== out.export.byte_size || digest !== out.export.sha256)
          throw new Error("交接包与该版原件不符，未下载。");
        downloadFile(new Blob([bytes], { type: "application/zip" }), "FreeCAD-v" + (index + 1) + (blenderMesh ? "-blender-mesh.zip" : annotated ? "-annotated-review.zip" : "-review.zip"));
        notice.textContent = blenderMesh ? "已下载 CAD 原件、STEP 与 Blender 网格副本；原 CAD 不变。" : annotated ? "已下载单独的 Inkscape 标注稿和未改原件，不代表签收。" : "已下载原件与三视图，无外部发送。";
      }
      history.append(fold(
        "FreeCAD → Blender 可编辑网格",
        el("p", {}, "需要本机 FreeCAD 和 Blender。ZIP 含原 FCStd、STEP 和可编辑 .blend 三角网格，毫米转换为米。网格不含 CAD 参数、精确曲面或施工公差。"),
        nativeExportAction(true)
      ));
      history.append(fold(
        "FreeCAD 三视图交接包",
        el("p", {}, "ZIP 含未经修改的可编辑 FCStd、1:1 毫米的可编辑俯视/正视/右视 SVG 和版本指纹。只展示可见几何，不是施工图或打印缩放保证。"),
        action("下载 FreeCAD 三视图 ZIP", () => downloadReview(false)),
        fold(
          "通过 Inkscape 添加审阅标注",
          el("p", {}, "需要本机 FreeCAD 和 Inkscape。X 从左向右、Y 从上向下。标注在独立图层，原三视图和原件不改，不代表签收或批准。"),
          field("标注视图", location),
          field("X（%）", coordinates[0]),
          field("Y（%）", coordinates[1]),
          field("备注", text),
          nativeExportAction()
        )
      ));
    }
    if (exportCadStep) history.append(exportCadStep());
    if (exportCadSvg) history.append(exportCadSvg());
    if (nativeDownload) history.append(nativeDownload());
    if (exportGlb) history.append(exportGlb());
    if (asset) {
      const identity = {
        projectId: project2.project_id,
        taskId: task.task_id,
        resultId: result.result_id,
        assetId: asset.id,
        versionId: asset.version_id,
        sha256: asset.sha256
      };
      const label = "版本 v" + (index + 1);
      versions.push({ label, identity });
      const preview2 = el("div", { class: "handoff-original" });
      const open = el("button", {
        type: "button",
        class: "handoff-action",
        "aria-expanded": "false",
        onclick: () => {
          setInspector(false);
          canvasTitle.focus();
          void showOriginal();
        }
      }, "查看原件 · " + (result.raw.filename || asset.id));
      const close = el("button", { type: "button", class: "ghost-btn", onclick: () => {
        requestVersion += 1;
        if (sameEntry()) saveSelection();
        clearVisible?.();
        clearVisible = void 0;
        repeatMark = void 0;
        canvasTitle.textContent = "成果审阅";
        canvasBody.replaceChildren(el("p", {}, "从任务栏选择要查看的原件。"));
        if (!right.hidden) open.focus();
        else canvasTools.querySelector("button")?.focus();
      } }, "关闭原件");
      async function showOriginal(restoring = false) {
        if (!sameEntry()) return;
        const request = ++requestVersion;
        clearVisible?.();
        repeatMark = void 0;
        if (!restoring) saveSelection();
        clearVisible = () => {
          preview2.replaceChildren();
          open.setAttribute("aria-expanded", "false");
        };
        open.setAttribute("aria-expanded", "true");
        canvasTitle.textContent = "成果审阅 · " + label;
        canvasBody.replaceChildren(preview2);
        preview2.replaceChildren(close, el("p", {}, "正在读取原件…"));
        try {
          const read = await readOriginal(identity);
          if (request !== requestVersion || !sameEntry()) return;
          const src = originalSrc(read);
          const image = el("img", { src, alt: result.raw.summary, class: "handoff-preview" });
          const markable = result === current && !finished && !change;
          const editor = regionEditor(image, "返稿圈选", !markable);
          if (markable) repeatMark = { identity, editor };
          if (!markable && lastMark) editor.restore(lastMark.box);
          preview2.replaceChildren(
            close,
            markable || lastMark ? editor.frame : image,
            el("a", { href: src, download: result.raw.filename || "原件" }, native ? "保存预览图" : "保存原件"),
            ...nativeDownload ? [nativeDownload()] : [],
            ...exportGlb ? [exportGlb()] : [],
            ...exportCadSvg ? [exportCadSvg()] : [],
            ...exportCadStep ? [exportCadStep()] : [],
            ...markable ? [fold("圈选修改区域（随退回意见）", editor.controls)] : lastMark ? [el("p", { class: "handoff-mark-hint" }, "已显示该版本退回时保存的圈选。")] : []
          );
          saveSelection(identity);
        } catch (error) {
          if (request === requestVersion && sameEntry()) preview2.replaceChildren(close, el("p", {}, errMsg(error)));
        }
      }
      history.append(open);
      if (pinnedReturn?.result.result_id === result.result_id)
        pinnedPreview.append(
          el("button", { type: "button", class: "ghost-btn", onclick: () => open.click() }, "打开这版原件预览"),
          el("button", { type: "button", class: "ghost-btn", onclick: () => {
            setInspector(true);
            history.scrollIntoView();
          } }, "查看这版核验选项")
        );
      latestOriginal = () => showOriginal(true);
      if (stored && typeof stored === "object" && Object.entries(identity).every(([key, value]) => stored[key] === value)) {
        reopenOriginal = () => showOriginal(true);
      }
    }
    for (const review of result.verifications) {
      const label = review.checks?.revision_requested ? "已退回修改" : (review.axis === "technical" ? review.checks?.automatic_technical ? "自动技术核验" : "技术核验" : "专业验收") + " · " + review.outcome;
      history.append(el(
        "p",
        { class: "handoff-review" },
        el("strong", {}, label),
        review.checks?.quality_scoring ? ` · 评分 ${review.checks.quality_scoring.score} 分` : "",
        "　" + (storedMarks.get(review.verification_id)?.note ?? review.detail ?? "")
      ));
    }
    if (result !== current || finished || change) continue;
    const path = "/v1/results/" + result.result_id + "/verifications";
    history.append(action("运行技术核验", async () => {
      await api(path, { axis: "technical" });
      reload();
    }));
    const reason = textBox("需要改哪里，下一版怎样才算合格");
    history.append(fold("退回此版本", field("修改意见", reason), action("保存退回意见", async () => {
      const message = needed(reason.value, "请填写修改意见。");
      const draft = repeatMark?.identity.resultId === result.result_id ? repeatMark : void 0;
      const bounds = draft?.editor.read();
      const annotation = draft && bounds ? markText({
        project_id: draft.identity.projectId,
        task_id: draft.identity.taskId,
        result_id: draft.identity.resultId,
        asset_id: draft.identity.assetId,
        version_id: draft.identity.versionId,
        sha256: draft.identity.sha256
      }, bounds) : "";
      const statement = [message, annotation].filter(Boolean).join("\n\n");
      if (statement.length > 2e3) throw new Error("修改意见与圈选说明合计不能超过 2000 字。");
      await api(path, { axis: "professional", professional_verdict: "REQUEST_CHANGES", statement });
      reload();
    })));
    if (task.acceptance.professional_required && technical?.outcome === "PASS") {
      const approval = el("input", { placeholder: "本机签字回执编号" });
      const policy = task.acceptance.quality_scoring_policy;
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
      const acceptance = fold(
        "登记专业验收",
        el("p", {}, "请由评阅人在本机运行以下命令。便携版用 runtime\\python.exe 替换 python；数据库和签字台账都在当前工作区。"),
        el("code", {}, `python -m backend.human_approval --store <数据库> --ledger <签字台账> --result-id ${result.result_id}`),
        ...scoreFields,
        field("签字回执编号", approval),
        action("登记通过", async () => {
          await api(path, { axis: "professional", professional_verdict: "PASS", approval_ref: needed(approval.value, "请填写回执编号。") });
          reload();
        })
      );
      history.append(acceptance);
      if (offerHumanReview && result === current) acceptanceFocus = () => {
        setInspector(true);
        acceptance.open = true;
        approval.focus();
      };
    }
  }
  const pair = versions.slice(-2);
  if (pair.length === 2) {
    const compare = el("button", { type: "button", class: "ghost-btn", onclick: async () => {
      if (!sameEntry()) return;
      const request = ++requestVersion;
      clearVisible?.();
      clearVisible = void 0;
      repeatMark = void 0;
      canvasTitle.textContent = "成果审阅 · 并排对照";
      canvasBody.replaceChildren(el("p", {}, "正在核对两版原件…"));
      try {
        const reads = await Promise.all(pair.map((item) => readOriginal(item.identity)));
        if (request !== requestVersion || !sameEntry()) return;
        canvasBody.replaceChildren(el(
          "div",
          { class: "handoff-canvas-compare", "aria-label": "两版原件并排" },
          ...reads.map((read, index) => el(
            "figure",
            {},
            el("figcaption", {}, pair[index].label),
            el("img", { alt: pair[index].label + "原件", src: originalSrc(read) })
          ))
        ));
      } catch (error) {
        if (request === requestVersion && sameEntry()) canvasBody.replaceChildren(el("p", {}, errMsg(error)));
      }
    } }, "对照最近两版");
    canvasTools.append(compare);
  }
  reopenOriginal ??= latestOriginal;
  if (!focusRequest && reopenOriginal) window.setTimeout(() => {
    void reopenOriginal?.();
  }, 0);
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
function projectDetailHash(id) {
  return "#/projects/" + encodeURIComponent(id);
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
function capabilityDetailHash(id) {
  return "#/capabilities/" + encodeURIComponent(id);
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
  return ROUTE_VIEWS.find((route) => route.view === view)?.label ?? view;
}
const DETAIL_NAV_OWNER = {
  "project-detail": "projects",
  "capability-detail": "capabilities",
  "domain-detail": "design-domains"
};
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
function kpiCard(value, label, note, trend) {
  const unread = !token && value === "0";
  const shown = unread ? "—" : value;
  const isText = !/^\d[\d,]*(?:\.\d+)?$/.test(shown);
  const children = [
    el("strong", { dataset: { count: shown }, class: isText ? "is-text" : null }, shown),
    el("small", {}, label)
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
function rememberProject(id) {
  if (!id) return;
  try {
    const next = [id, ...recentProjectIds().filter((v) => v !== id)].slice(0, RECENT_MAX);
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
    const text = v.textContent;
    if (text !== null && /^\d+$/.test(text)) v.dataset.count = text;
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
  const pricingView = el("div", { "aria-live": "polite" });
  const priceLabels = {
    UNKNOWN: "无报价",
    INVALID: "报价无效",
    STALE: "报价已过期",
    NOT_METERED: "订阅计费",
    USAGE_COVERAGE_INCOMPLETE: "用量覆盖不完整"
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
              ...Object.entries(tokenLabels).map(([key, label]) => {
                const reading = row.measured_tokens?.[key];
                const value = reading?.total != null && Number.isFinite(reading.total) ? `${reading.total.toLocaleString("zh-CN")} token（${reading.measured_samples} / ${row.sample_count} 条样本）` : "无实测数据";
                return el("small", {}, `${label} · ${value}`);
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
  const observerPricing = el(
    "section",
    { class: "panel" },
    el("h3", {}, "用量估价"),
    el("p", {}, "金额依据本机报价计算，实际费用以账单为准。"),
    loadPricing,
    pricingView
  );
  target.replaceChildren(
    pageHead,
    handoffQueue(),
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
  ), // 2026-09-30 — 活跃生产 + 最近交付 + Host/Capability 状态 + Quick Launch。
  // 全部来自真实读回：活跃生产 = in_flight triage；最近交付 = /bundles 读回；
  // Host 状态 = /environment shared_inputs + 能力登记表（诚实 UNKNOWN 占位，
  // 不做假探测）；Quick Launch = 跳转各视图的一行直达。
  el(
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
const runtimeAttemptId = (value) => typeof value === "string" && /^att-[a-f0-9]{32}$/.test(value);
const runtimeJobId = (value) => typeof value === "string" && /^(?:native-)?job-[a-f0-9]{64}$/.test(value);
function hasRuntimeIdentity(task) {
  return runtimeJobId(task.job_id) && runtimeAttemptId(task.attempt?.attempt_id) && Number.isSafeInteger(task.attempt.attempt_no) && task.attempt.attempt_no >= 1 && typeof task.state === "string" && /^[A-Z_]{1,40}$/.test(task.state);
}
function runtimeSignal(task) {
  const dispatch = task.attempt?.state;
  if (!hasRuntimeIdentity(task)) return null;
  if (dispatch === "TIMED_OUT") return {
    rank: 1,
    label: "本轮超时",
    next: task.state === "RETRYABLE" ? "台账记为可人工重试，不会在此触发。" : "超时不代表没有执行；先人工核对，勿直接重试。"
  };
  if (dispatch === "FAILED" && task.state === "RETRYABLE") return {
    rank: 2,
    label: "本轮失败 · 台账可重试",
    next: "台账已记录可重试，这里不发起重试。"
  };
  if (dispatch === "FAILED") return {
    rank: 3,
    label: "本轮失败 · 效果待核对",
    next: "不能从失败记录判断没有产生效果；本页不允许重试。"
  };
  if (["OUTCOME_UNKNOWN", "RECONCILING", "CANCEL_REQUESTED"].includes(dispatch)) return {
    rank: 4,
    label: dispatch === "CANCEL_REQUESTED" ? "取消尚待确认" : "结果待人工核对",
    next: "这不是失败或已验收；不能凭这条台账推定宿主最终结果。"
  };
  return null;
}
function inFlightSignal(task) {
  if (!hasRuntimeIdentity(task) || taskTriage(task.attempt.state) !== "in_flight") return null;
  return {
    label: task.attempt.state === "RUNNING" ? "台账记录：运行中" : "台账记录：等待执行",
    next: "只读已保存的同轮执行台账；不代表宿主此刻仍在运行，也不是已保存成果或验收。"
  };
}
function runtimeParams(pid, task) {
  return new URLSearchParams({
    observationProject: pid,
    observationJob: task.job_id,
    observationAttempt: task.attempt.attempt_id,
    observationNumber: String(task.attempt.attempt_no),
    observationState: task.attempt.state,
    observationOperation: task.state
  });
}
function currentRuntimeSignals(projects2, rows, incomplete) {
  const visible = rows.flatMap((row) => {
    const status = runtimeSignal(row.task);
    return status ? [{ ...row, status }] : [];
  }).sort((a, b) => a.status.rank - b.status.rank || a.pid.localeCompare(b.pid) || a.task.job_id.localeCompare(b.task.job_id));
  return el(
    "section",
    { class: "panel", "aria-label": "本轮运行异常" },
    el("h3", {}, "本轮运行异常"),
    el("p", {}, "这里只读项目执行台账的最新尝试，不查询实时宿主，也不会启动、重试或验收。普通任务已到手的证据由下方「工作流治理 → 待核验」处理；两者不是同一状态。"),
    ...incomplete ? [el("p", {}, "还有项目或分页未检查、或记录未读回；下列数量只涵盖已确认部分。")] : [],
    ...visible.length ? [
      el(
        "p",
        {},
        "已读回 " + visible.length + " 条当前异常，显示前 " + Math.min(12, visible.length) + " 条。",
        ...visible.length > 12 ? [" 其他记录可在任务执行记录页按项目查阅。"] : []
      ),
      el("ul", { class: "list" }, ...visible.slice(0, 12).map(({ pid, task, status }) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, status.label),
          el("small", {}, (projects2.find((p) => p.id === pid)?.name ?? pid) + " · " + task.kind + " · 第 " + task.attempt.attempt_no + " 次尝试"),
          el("small", {}, status.next)
        ),
        el("a", { href: "#/records?" + runtimeParams(pid, task).toString(), "aria-label": "核对本轮 · " + status.label + " · " + task.job_id }, "核对本轮")
      )))
    ] : [el("p", {}, incomplete ? "本次已读回部分未确认异常，不代表其他项目没有异常。" : "当前已读回的项目没有上述运行异常。")]
  );
}
async function renderPinnedRuntime(target, params) {
  const names = [
    "observationProject",
    "observationJob",
    "observationAttempt",
    "observationNumber",
    "observationState",
    "observationOperation"
  ];
  const one = names.map((key) => params.getAll(key));
  const [pid, job, attempt, round, dispatch, operation] = one.map((values) => values[0] ?? "");
  const back = el("a", { href: "#/current-work" }, "返回运行观察");
  const body = el("section", { class: "panel", "aria-label": "本轮运行记录" }, el("h3", {}, "本轮运行记录"));
  target.replaceChildren(back, body);
  const note = (message) => body.append(el("p", {}, message));
  if (one.some((values) => values.length !== 1) || !/^[a-f0-9]{32}$/.test(pid) || !runtimeJobId(job) || !runtimeAttemptId(attempt) || !/^[1-9][0-9]{0,15}$/.test(round) || !/^[A-Z_]{1,40}$/.test(dispatch) || !/^[A-Z_]{1,40}$/.test(operation)) {
    note("运行链接的项目、任务或轮次不完整，未读入任何记录。");
    return;
  }
  const path = "/projects/" + pid + "/tasks/" + job;
  const matches = (task) => task?.job_id === job && task.attempt?.attempt_id === attempt && String(task.attempt.attempt_no) === round && task.attempt.state === dispatch && task.state === operation;
  try {
    const { task } = await api(path);
    const status = matches(task) ? runtimeSignal(task) ?? inFlightSignal(task) : null;
    if (!status) {
      note("这已不是链接中的当前执行状态。未显示旧轮记录；请返回运行观察重新读回。");
      return;
    }
    const log = await api(path + "/events?attempt=" + encodeURIComponent(attempt));
    const after = await api(path);
    if (!matches(after.task)) {
      note("读回期间当前尝试已变化。未显示旧轮事件，请返回运行观察。");
      return;
    }
    body.append(
      el("h4", {}, status.label),
      el("p", {}, "第 " + round + " 次尝试 · " + task.kind),
      el("p", {}, status.next),
      el("small", {}, "作业：" + job + " · 尝试：" + attempt)
    );
    if (!Array.isArray(log.events)) {
      note("本轮事件未读回；不推定没有事件。");
      return;
    }
    const events = log.events.filter((row) => row.attempt_id === attempt && String(row.attempt_no) === round);
    if (events.length) body.append(el(
      "ol",
      { "aria-label": "只显示同一轮的事件" },
      ...events.slice(-8).map((row) => el("li", {}, row.at + " · " + (row.from_state ? row.from_state + " → " : "") + row.to_state))
    ));
    else note("该轮已读回，但没有保存的事件。不借用其他轮次。");
    if (log.next_cursor) note("事件还有分页未读。本页不把部分读回当作完整时间线。");
  } catch {
    note("没有确认该项目与任务的当前执行。其他项目、旧尝试或未读回不能显示为当前记录。");
  }
}
async function renderCurrentWork(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回当前工作…"));
  const [health, projects2, projection, governance] = await Promise.all([
    apiOrEmpty("/health", OFFLINE.health),
    apiOrEmpty("/projects", OFFLINE.projects),
    apiOrEmpty("/work/observer/projection", EMPTY_PROJECTION),
    renderGovernanceLedger()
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
        el("h2", {}, "当前工作"),
        el("p", {}, "统一内核的只读投影：项目、进行中的执行、观察与用量。页面不写任何状态。")
      ),
      el(
        "div",
        { class: "page-actions" },
        el("a", { href: "#/handoffs?create=1", class: "primary-btn" }, "新建设计任务"),
        el("a", { href: "#/handoffs?workCreate=1", class: "ghost-btn" }, "新建维护任务")
      )
    ),
    currentRuntimeSignals(
      projects2.projects,
      probes.flatMap((p) => (p.res.tasks ?? []).map((task) => ({ pid: p.pid, task }))),
      projects2.projects.length > probes.length || tasksMissing > 0 || taskNotices.length > 0 || probes.some((p) => !!p.res.next_cursor) || !!disconnectedNotice(projects2) || !!shapeNotice(projects2)
    ),
    governance,
    el(
      "div",
      { class: "kpi-grid" },
      kpiCard(String(projects2.projects.length), "项目", "服务端项目台账读回"),
      kpiCard(
        tasksMissing ? "未读回" : String(openRows.length),
        "进行中",
        tasksMissing ? "有项目任务未读回，不给数字" : "按 attempt 状态归入 in_flight 的行数"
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
    ),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, openHeading),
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
          /^[a-f0-9]{32}$/.test(row.pid) && inFlightSignal(row.task) ? el("a", {
            href: "#/records?" + runtimeParams(row.pid, row.task).toString(),
            class: "ghost-btn",
            "aria-label": "查看本轮执行 · " + projectName(row.pid) + " · " + row.task.kind + " · " + row.task.job_id
          }, "查看本轮执行") : el("small", {}, "本轮身份未确认，不能定位记录。")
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
        el("p", {}, "每个项目下的任务按 attempt 逐条列出；状态词来自服务，页面不改写。")
      )
    ),
    el(
      "section",
      { class: "panel" },
      el("h3", {}, heading),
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
          el("a", { href: "#/handoffs", class: "ghost-btn" }, "打开任务交接")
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
const BRAND_MODULES = ["Logo", "Color", "Typography", "Icon", "Graphic Language", "Templates", "Applications", "Assets"];
async function renderBrandSystems(target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回设计系统…"));
  const systems = await apiOrEmpty("/design-systems", OFFLINE.designSystems);
  const sysCount = systems.design_systems.length;
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "品牌系统"),
      // 「模块为视觉占位」这件事说一次就够：改前 8 个模块卡各写一遍
      // 「视觉占位 · 资产与版本由服务端目录读回」，同一屏出现 8 次（2026-12-05 量测）。
      el("p", {}, "下方模块为视觉占位；资产与版本由服务端目录读回。")
    ),
    el("div", { class: "page-actions" })
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(sysCount), "设计系统", "资源登记总数 · 服务端目录读回"),
    // A frontend constant counted into a KPI is a number the service never read
    // back, however honest the caption. It reads as unmeasured until there is a
    // brand-module store behind it.
    kpiCard("—", "VI 模块", "无服务端读回 · 下方为设计参考模块名,非资产统计"),
    kpiCard("—", "活跃绑定", "绑定在工作台 DESIGN LAYER 执行")
  );
  const moduleGrid = el(
    "div",
    { class: "three-col" },
    ...BRAND_MODULES.map((name) => el(
      "div",
      { class: "panel", dataset: { module: name } },
      el("h3", {}, name),
      el("span", { class: "tag info" }, "VI 模块")
    ))
  );
  const systemsList = el(
    "div",
    { class: "panel" },
    el("h3", {}, `设计系统登记（${sysCount}）`),
    el(
      "ul",
      { class: "list" },
      ...systems.design_systems.length ? systems.design_systems.map((system) => el(
        "li",
        { class: "list-item" },
        el(
          "div",
          {},
          el("strong", {}, `${system.name} · ${system.title}`),
          el("small", {}, `v${system.version} · 证据 ${system.evidence_level}`)
        ),
        el("span", { class: "tag info" }, system.version)
      )) : [
        emptyLi(systems, "尚无登记设计系统", "在工作台 DESIGN LAYER 绑定后读回此处")
      ]
    )
  );
  target.replaceChildren(
    pageHead,
    kpis,
    moduleGrid,
    systemsList,
    el("p", { class: "view-hint" }, "绑定到方向的操作在工作台「05 / DESIGN LAYER」页执行；本页只读回，不修改。"),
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
  const load = async () => {
    const id = picker.value || projects2.projects[0].id;
    const data = await apiOrEmpty(`/projects/${id}/jury`, JURY_UNREADABLE);
    const shape = shapeNotice(data);
    body.replaceChildren(juryReadbackPanel(id, data, load, shape));
  };
  const body = el("div", { class: "jury-body" });
  picker.onchange = () => {
    void load().catch((error) => setStatus(errMsg(error), true));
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
  const list = el("ul", { class: "list" }, ...verdicts.length ? verdicts.map(([subject, record]) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, String(record["verdict"] ?? "未记录判定")),
      el("div", { class: "value-mono" }, subject),
      el("div", { class: "muted" }, String((record["juror"] ?? {}).attestation ?? "无评审依据"))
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
  const list = el("ul", { class: "list" }, ...verdicts.length ? verdicts.map(([subject, record]) => el(
    "li",
    { class: "list-item" },
    el(
      "div",
      {},
      el("strong", {}, String(record["verdict"] ?? "未记录判定")),
      // subject_ref and the artifact digest are long identifiers: their own row in
      // .value-mono, never inside the nowrap .tag pill.
      el("div", { class: "value-mono" }, subject),
      el("div", { class: "muted" }, String((record["juror"] ?? {}).attestation ?? "无评审依据"))
    ),
    record["kind"] ? el("span", { class: "tag info" }, en(String(record["kind"]))) : ""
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
      const digest = versions.find((v) => v.subject_ref === chosen)?.artifact_sha256 ?? "";
      const verdict = approve.checked ? "APPROVE" : reject.checked ? "REJECT" : "";
      if (!chosen || !digest) {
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
          artifact_sha256: digest,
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
function rightsDecisionTagClass(scope, record, unapproved) {
  if (unapproved === null) return "neutral";
  if (!unapproved.has(scope)) return "ok";
  return RIGHTS_DECISION_TAGS[String(record?.decision ?? "")] ?? "warn";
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
  return el("ul", { class: "list" }, ...scopes.length ? scopes.map(([scope, record]) => el(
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
        `决定 ${String(record?.decision_id ?? "未读回")}` + (record?.license_ref ? ` · 许可 ${String(record.license_ref)}` : "")
      ),
      el(
        "div",
        { class: "muted" },
        `决定人 ${String(record?.decided_by ?? "未读回")}` + (record?.decided_at ? ` · ${String(record.decided_at)}` : " · 决定时间未读回") + (record?.territory ? ` · 地域 ${String(record.territory)}` : "")
      ),
      record?.note ? el("div", { class: "view-hint" }, String(record.note)) : ""
    ),
    el("span", {
      class: "tag " + rightsDecisionTagClass(scope, record, unapproved)
    }, record?.decision ? en(String(record.decision)) : "决定词未读回")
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
      ...shown.map((record) => el(
        "p",
        {},
        `${record.capability_id} · ${record.operation} · `,
        el("span", { lang: "en" }, String(record.outcome)),
        ` · ${record.data_origin} · ${record.observed_at} · `,
        record.matches_running_candidate === true ? "对应当前候选" : "候选版本不匹配"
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
  for (const [useScope, record] of Object.entries(data.current_decisions ?? {})) {
    const previous = typeof record?.decision_id === "string" ? record.decision_id : "";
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
  let decisionId = "";
  let lastFingerprint = "";
  submit.onclick = () => {
    void (async () => {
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
        // The page stamps the moment of signing from the browser clock and the service
        // validates its RFC3339 shape; the human name is what the gate records, not this.
        decided_at: (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z"),
        territory: territory.value.trim() || null,
        license_ref: licenseRef.value.trim() || null,
        note: note.value.trim() || null
      };
      const fingerprint = JSON.stringify(body);
      if (fingerprint !== lastFingerprint) {
        decisionId = "rights-" + Math.random().toString(16).slice(2, 34);
        lastFingerprint = fingerprint;
      }
      const payload = { decision_id: decisionId, ...body };
      submit.disabled = true;
      outcome.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/rights` + (previousId ? `?supersedes=${encodeURIComponent(previousId)}` : ""), payload);
        await reload();
        outcome.textContent = "已提交一条权利决定；上方读回来自服务端，不是本页记住的输入。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        const code = typeof envelope?.error === "string" ? envelope.error : errMsg(error);
        const detail = typeof envelope?.detail === "string" ? envelope.detail : "";
        outcome.textContent = `未提交：${code}${detail ? ` —— ${detail}` : ""}。服务端没有写入任何决定；上方读回仍是提交之前的状态，不是这次的结论。`;
      } finally {
        submit.disabled = false;
      }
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
  const outcome = el("p", { class: "view-hint", id: "rights-review-outcome" }, "");
  const body = el("div", { class: "rights-body" });
  const load = async () => {
    const id = picker.value || projects2.projects[0].id;
    const data = await apiOrEmpty(`/projects/${id}/rights`, RIGHTS_UNREADABLE);
    const shape = shapeNotice(data);
    body.replaceChildren(rightsReadbackPanel(id, data, load, shape, outcome));
  };
  picker.onchange = () => {
    void load().catch((error) => setStatus(errMsg(error), true));
  };
  host.replaceChildren(el("label", { class: "muted" }, "权利项目", picker), outcome, body);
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
    ...findings.map((record) => {
      const id = typeof record.finding_id === "string" ? record.finding_id : "未读回";
      const superseded = !Object.prototype.hasOwnProperty.call(current, id);
      const sources = Array.isArray(record.sourceRefs) ? record.sourceRefs : [];
      return el(
        "li",
        { class: "list-item" },
        el("span", {}, record.claim ?? "结论正文未读回"),
        el("span", { class: "value-mono" }, id),
        el(
          "span",
          { class: "tag " + (superseded ? "neutral" : "info") },
          superseded ? "已被取代" : "现行"
        ),
        el(
          "span",
          { class: "tag " + (record.confidence ? "info" : "warn") },
          record.confidence ? en(record.confidence) : "未标注置信度"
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
  for (const id of Object.keys(data.current_findings ?? {})) {
    supersedes.append(new Option(id, id));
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
      const text = claim.value.trim();
      const refs = sources.value.split(/[,\n\s]+/).map((part) => part.trim()).filter(Boolean);
      if (!text) {
        outcome.textContent = "未提交：结论正文为空。页面不发送一条没有主张的记录。";
        return;
      }
      if (!refs.length) {
        outcome.textContent = "未提交：没有任何来源引用。一条没有来源的结论是猜测，服务端会拒绝（RESEARCH_SOURCE_REQUIRED），本页不替你补一个来源。";
        return;
      }
      const body = {
        claim: text,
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
  const projects2 = await apiOrEmpty("/projects", OFFLINE.projects);
  const projectShape = shapeNotice(projects2);
  if (projectShape) {
    host.replaceChildren(el("p", { class: "error" }, `研究项目清单未读回：${projectShape}`));
    return;
  }
  if (!projects2.projects.length) {
    const offline = disconnectedNotice(projects2);
    host.replaceChildren(el(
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
    const id = picker.value || projects2.projects[0].id;
    const data = await apiOrEmpty(
      `/projects/${id}/research`,
      RESEARCH_UNREADABLE
    );
    const shape = shapeNotice(data);
    body.replaceChildren(
      shape ? el("p", { class: "error" }, `研究读回形状异常：${shape}`) : researchFacts(data),
      researchFindingRows(data),
      researchDecisionForm(id, data, load, outcome)
    );
  };
  picker.onchange = () => {
    void load().catch((error) => setStatus(errMsg(error), true));
  };
  host.replaceChildren(
    el(
      "div",
      { class: "page-head" },
      el(
        "div",
        {},
        el("h2", {}, "研究洞察"),
        el("p", {}, "按项目读回已持久化的研究结论与其来源覆盖；写入是工作输入，不是验收判定。")
      )
    ),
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
function valueRow(label, value, long, tagClass = "info") {
  return long ? el(
    "li",
    { class: "list-item value-row" },
    el("span", {}, label),
    el("span", { class: "value-mono" }, value)
  ) : el(
    "li",
    { class: "list-item" },
    el("span", {}, label),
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
  const chip = (label, value, remove) => el(
    "span",
    { class: "capability-chip" },
    el("span", { class: "capability-chip-text" }, `${label}：${value}`),
    el("button", {
      type: "button",
      class: "capability-chip-x",
      "aria-label": `移除条件 ${label} ${value}`,
      title: `移除 ${label}：${value}`,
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
  const row = (label, value) => el(
    "div",
    { class: "cap-drawer-row" },
    el("span", { class: "muted" }, label),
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
  const row = (label, value) => el(
    "div",
    { class: "cap-drawer-row" },
    el("span", { class: "muted" }, label),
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
        answer.meaning,
        "两个来源分别标记为 ",
        el("span", { class: "value-mono" }, `注册表 ${answer.registry_state}`),
        " 与 ",
        el("span", { class: "value-mono" }, `投递包 ${answer.pack_state}`),
        "。",
        answer.unprobedMeans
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
    kpis,
    ...notice ? [el("p", { class: "error", role: "alert" }, `未读回：${notice}`)] : [],
    table,
    closed,
    claims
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
  const catalogOffline = disconnectedNotice(catalog);
  const knowledgeOffline = disconnectedNotice(knowledge);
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
      el("p", {}, "这一页只收四件事：模型服务、目标工具档案、导入更新、备份与诊断。设置只读回服务端诊断，不修改任何配置；没有读回的项不用默认值代替。")
    ),
    el("div", { class: "page-actions" })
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
    el(
      "ul",
      { class: "list" },
      ...rows.map((r) => valueRow(
        r.label,
        r.value,
        r.long,
        r.label === "代理配置" ? "warn" : "info"
      ))
    ),
    indexLine,
    el(
      "p",
      { class: "view-hint" },
      '本服务没有备份路由：备份是文件系统操作，这一页不伪造"备份"按钮。写入以追加方式保存，诊断读数来自本次实时读回。'
    )
  );
  target.replaceChildren(
    pageHead,
    el("div", { class: "two-col" }, modelsPanel, targetProfilesPanel),
    el("div", { class: "two-col" }, importPanel, backupPanel),
    el(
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
    ),
    el("p", { class: "view-hint" }, "代理配置私有状态不可写：PRIVATE_NOT_INSPECTED · 不可写。本服务不读取、不打印任何凭据。"),
    ...shapeNoticeRows(env, catalog, knowledge)
  );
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
function showCopyFallback(text, note) {
  const area = el("textarea", {
    class: "input as-copy-fallback",
    rows: "6",
    readonly: "readonly"
  });
  area.value = text;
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
function kbEntryBlocks(doc, vocabulary) {
  return [
    el(
      "div",
      { class: "kb-badges kb-badges-start" },
      el("span", { class: "tag info" }, kbTypeLabel(vocabulary, doc.entry_type)),
      el(
        "span",
        { class: "tag " + (doc.recommended ? "ok" : "neutral") },
        doc.recommended ? "推荐版本" : "非推荐版本"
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
      "还没有人记下判断：下面两个表单是这条判断的第一次记录。"
    )],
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
  );
}
function kbDetailPanel(detail, vocabulary, actions) {
  const current = detail.current;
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
  if (!current) {
    children.push(el(
      "p",
      { class: "error" },
      `最新版本的 JSON 无法解析（不可读版本 ${detail.unreadable_count} 个）：本次读回不展示正文，也不猜测它的内容。`
    ));
  } else {
    children.push(...kbEntryBlocks(current, vocabulary));
    children.push(el("h4", {}, "来源与许可"));
    children.push(el("ul", { class: "list" }, ...kbSourceRows(current.source)));
    const copyNote = el("p", { class: "view-hint", role: "status", id: "kb-copy-status" });
    const copyButton = el(
      "button",
      { type: "button", class: "ghost-btn", id: "kb-copy-body" },
      "复制正文"
    );
    copyButton.onclick = () => {
      const text = current.body;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          copyNote.textContent = `已复制正文 ${text.length} 个字符：这只是复制到剪贴板，没有发送任何东西，也没有改动条目。`;
        }, () => showCopyFallback(text, copyNote));
        return;
      }
      showCopyFallback(text, copyNote);
    };
    children.push(el(
      "div",
      { class: "kb-actions" },
      el("button", {
        type: "button",
        class: "primary-btn",
        onclick: () => actions.revise(current)
      }, "修订为新版本"),
      el("button", {
        type: "button",
        class: "ghost-btn",
        onclick: () => actions.importReplace(current)
      }, "导入新版本并替代"),
      copyButton
    ), copyNote);
  }
  if (detail.recommended && detail.recommended_revision !== detail.latest_revision) {
    children.push(el(
      "h4",
      {},
      `推荐版本 r${detail.recommended_revision}（不是最新 r${detail.latest_revision}）`
    ));
    children.push(el(
      "p",
      { class: "view-hint" },
      detail.recommendation_basis === "recorded-judgement" ? "这个推荐版本是后来有人记下的判断，不是写入时的标记，也不是自动排序；下面是那个版本的正文。" : "推荐版本是写入时记录下来的判断，不是自动排序；下面是那个版本的正文。"
    ));
    children.push(...kbEntryBlocks(detail.recommended, vocabulary));
  }
  children.push(kbJudgementPanel(detail, actions.judge));
  children.push(el("h4", {}, "修订历史（旧版本保留，不覆盖）"));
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
        `${revision.created_at} · ${revision.created_by}` + (revision.readable ? "" : " · JSON 不可读")
      ),
      el("small", { class: "value-mono" }, revision.content_sha256)
    ),
    el(
      "div",
      { class: "kb-badges" },
      el(
        "span",
        { class: "tag " + (revision.recommended ? "ok" : "neutral") },
        revision.recommended ? "推荐" : "记录"
      )
    )
  ))));
  if (detail.unreadable_count) {
    children.push(el(
      "p",
      { class: "error" },
      `另有 ${detail.unreadable_count} 个版本行无法解析；它们仍计入历史，不会被隐藏。`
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
function knowledgeFormPanel(kind, vocabulary, licenseStates, initial, replaceId, onWritten, onCancel) {
  const prefix = kind === "create" ? "kb-new" : kind === "revise" ? "kb-revise" : "kb-import";
  const fields = knowledgeEntryFields(prefix, vocabulary, licenseStates, initial);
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
  const heading = kind === "create" ? "新增条目" : kind === "revise" ? `修订 r${initial?.revision ?? "？"} → r${(initial?.revision ?? 0) + 1}` : "从文件导入";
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
async function renderKnowledgeLibrary(target) {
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
  const newButton = el("button", { type: "button", class: "ghost-btn", id: "kb-new" }, "新增条目");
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
  let pendingNotice = "";
  let committed = false;
  const tagFilters = el(
    "details",
    { class: "kb-tag-filters" },
    el("summary", {}, "按标签筛选"),
    el("div", { class: "kb-tag-row" }, domain, task, targetTool)
  );
  const searchForm = el("form", { class: "toolbar", onsubmit: (event) => {
    event.preventDefault();
    void runSearch(0);
  } }, query, type, searchButton, clearButton, tagFilters);
  const readFilters = () => {
    const params = new URLSearchParams();
    if (query.value.trim()) params.set("q", query.value.trim());
    if (type.value) params.set("type", type.value);
    if (domain.value.trim()) params.set("domain", domain.value.trim());
    if (task.value.trim()) params.set("task", task.value.trim());
    if (targetTool.value.trim()) params.set("target", targetTool.value.trim());
    return params;
  };
  const load = async (offset) => {
    const params = readFilters();
    params.set("offset", String(offset));
    params.set("limit", "50");
    try {
      const answer = await apiOrEmpty(
        `/knowledge-entries/search?${params.toString()}`,
        OFFLINE.knowledgeLibrary
      );
      pendingNotice = shapeNotice(answer);
      return answer;
    } catch (error) {
      if (!committed) throw error;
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
      open: (id) => {
        void openDetail(id);
      },
      revise: (doc) => openForm("revise", doc, null),
      importReplace: (doc) => openForm("import", doc, doc.knowledge_entry_id),
      // The judgement route answers the entry's own readback, and the honest confirmation is that
      // readback re-rendered -- list badges included -- not a sentence this page wrote about a
      // POST it hopes succeeded.
      judge: async (body) => {
        await api(
          `/knowledge-entries/${detail.knowledge_entry_id}/judgements`,
          body
        );
        await runSearch(0);
        await openDetail(detail.knowledge_entry_id);
      }
    }));
  }
  async function openDetail(id) {
    detailContent.replaceChildren(el("p", { class: "view-loading" }, "正在读回条目…"));
    try {
      const detail = await api(`/knowledge-entries/${id}`);
      selectedId = id;
      renderDetail(detail);
      setDetailOutside(!visibleIds.has(id));
    } catch (error) {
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
      }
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
            onclick: () => {
              void openDetail(row.knowledge_entry_id);
            }
          },
          el("strong", {}, row.title)
        ),
        el("small", {}, row.summary),
        el("small", {}, `适用：${targets}`),
        ...why ? [el("small", { class: "muted" }, why)] : []
      ),
      el("div", { class: "kb-badges" }, ...badges)
    );
  };
  const renderAnswer = (data, append) => {
    committed = true;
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
  async function runSearch(offset, focusId) {
    const data = await load(offset);
    if (!data) return;
    renderAnswer(data, offset > 0);
    if (focusId) await openDetail(focusId);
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
        const receipt = el(
          "p",
          { class: "view-hint" },
          `索引已重建：${response.indexed} 条 · ${response.rebuilt_at}。重建只动派生索引，不改任何条目。`
        );
        await runSearch(0);
        meta.append(receipt);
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
        el("h2", {}, "知识与提示词库"),
        el("p", {}, "检索规范、方法、提示词与配方。新增与修订写入本机服务后立刻读回。")
      ),
      el("div", { class: "page-actions" }, newButton, importButton, rebuildButton)
    ),
    searchForm,
    // 检索说明压成一句。改前这句 50 余字且与标题区重叠。
    // 「精确匹配」四个字必须留：三个标签框收进折叠区后，placeholder 不再自带这个语义，
    // 而标签与检索词的匹配方式不同（一个是等值、一个是子串），不说清会让人以为
    // 往标签框里填半个词也能命中。
    el(
      "p",
      { class: "view-hint" },
      "检索词匹配标题、摘要与正文，不扩写近义词、不调用模型；标签筛选是精确匹配。"
    ),
    meta,
    formHost,
    el("div", { class: "split kb-split" }, listPanel, detailHost),
    notes
  );
  const initial = await load(0);
  if (initial) renderAnswer(initial, false);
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
  const text = unit === 0 ? String(Math.round(value)) : value.toFixed(value >= 10 ? 0 : 1);
  return `${text} ${units[unit]}`;
}
function assistanceWords(value) {
  return value.split(/[、,，\n]/).map((part) => part.trim()).filter(Boolean);
}
function assistanceSteps(text) {
  const rows = [];
  for (const line of text.split("\n")) {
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
  function showFieldRefusal(control, message) {
    formError.textContent = message;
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
      ...[...latestResult].map(([id, row]) => ({
        kind: "PROMPT_RESULT",
        id,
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
  function referenceGroup(kind, label, options, emptyText) {
    return el(
      "optgroup",
      { label },
      ...options.length ? options.map((option2) => el("option", { value: `${kind}:${option2.id}` }, option2.text)) : [el("option", { value: "" }, emptyText)]
    );
  }
  const ofKind = (kind) => projectChoices.filter((choice) => choice.kind === kind);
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
        ofKind("BRIEF").map((choice) => ({ id: choice.id, text: `${choice.label} · ${choice.id}` })),
        projectNotice || "这个工作区还没有需求 Brief"
      ),
      referenceGroup(
        "DIRECTION",
        "本工作区的方向",
        ofKind("DIRECTION").map((choice) => ({
          id: choice.id,
          text: `${choice.label} · ${choice.id}`
        })),
        projectNotice || "这个工作区还没有方向"
      ),
      referenceGroup(
        "PROMPT_RESULT",
        "本工作区的提示词结果",
        ofKind("PROMPT_RESULT").map((choice) => ({
          id: choice.id,
          text: `${choice.label} · ${choice.id}`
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
      ...projectChoices.map((choice) => `${choice.kind}:${choice.id}`),
      ...knowledgeChoices.map((entry) => `KNOWLEDGE:${entry.id}`)
    ]);
    const kindLabel = (kind) => REFERENCE_KIND_LABELS[kind] ?? kind;
    const assetById = new Map(assets.map((asset) => [asset.id, asset]));
    const choiceById = new Map(projectChoices.map((choice) => [`${choice.kind}:${choice.id}`, choice]));
    const knowledgeById = new Map(knowledgeChoices.map((entry) => [entry.id, entry]));
    const captionOf = (kind, id) => {
      if (kind === "ASSET") {
        const asset = assetById.get(id);
        return asset ? `${asset.media_type} · ${asset.width}×${asset.height} · ${formatByteSize(asset.byte_size)}` : "";
      }
      if (kind === "KNOWLEDGE") return knowledgeById.get(id)?.title ?? "";
      return choiceById.get(`${kind}:${id}`)?.label ?? "";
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
    const stateLabel = status.state === "CURRENT" ? "当前" : status.state === "CHANGED" ? "已变化" : "找不到";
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
        `登记 r${status.recorded_revision} · 现为 ` + (status.current_revision === null ? "找不到" : `r${status.current_revision}`)
      )
    );
  }
  function stepRow(step) {
    const label = (value) => {
      if (value === ASSIST_UNKNOWN) return el("span", { class: "tag neutral" }, "未登记");
      if (value === ASSIST_UNUSED) return el("span", { class: "tag neutral" }, "未使用 ", en(ASSIST_UNUSED));
      return value;
    };
    return el(
      "li",
      { class: "list-item value-row" },
      el("span", {}, step.step),
      el("small", {}, "工具："),
      el("span", {}, label(step.tool)),
      el("small", {}, "作业编号："),
      el("span", {}, label(step.job_id)),
      el("small", {}, "操作编号："),
      el("span", {}, label(step.operation_id))
    );
  }
  async function readMaterial(answer, note, format) {
    if (!format) {
      note.textContent = "没有选中材料格式：页面不知道该把哪一种交给浏览器。";
      return null;
    }
    note.textContent = "正在从服务读取这份材料…";
    try {
      return await api(
        `/projects/${answer.project_id}/assistance-plans/${answer.plan_id}/export?format=${encodeURIComponent(format)}`
      );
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
    const choice = answer.choice;
    const chosenElsewhere = choice.chosen && !choice.is_latest;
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
        states.chosen ? `用户选用 · r${choice.revision}` : "尚无用户选用"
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
        `选用记录在 r${choice.revision}，最新已是 r${answer.latest_revision}：选用的不是最新修订，两者都如实保留。`
      ));
    }
    if (choice.chosen && choice.actor) {
      sections.push(el(
        "p",
        { class: "view-hint", id: "as-choice" },
        `选用人 ${choice.actor} · ${choice.chosen_at ?? "时间未读回"}` + (choice.is_latest ? "" : `（选用的是 r${choice.revision}，不是最新修订）`)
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
    function paint(records, problem) {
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
        paint(null, "还没有工作区：这条记录要落到哪个工作区说不清，所以不写。");
        return;
      }
      try {
        paint(await api(
          `/projects/${selected}/assistance-plans/${planId}/feedback`
        ), null);
      } catch (problem) {
        paint(null, `反馈历史读回失败：${assistanceRefusal(problem)}`);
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
  async function afterWrite(planId, message) {
    formStatus.textContent = message;
    await openPlan(planId);
    await refreshPlans();
  }
  async function submitPlan() {
    if (busy2) return;
    clearFieldRefusal();
    formStatus.replaceChildren();
    const text = objective.value.trim();
    if (!text) {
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
        const name = workspaceName.value.trim() || text.slice(0, 20);
        const created = await api("/projects", { name });
        selected = created.project.id;
        workspaces = (await loadWorkspaces()).projects;
        fillWorkspaces();
      }
      const body = {
        objective: text,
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
      )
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
  const load = async () => {
    const id = select.value;
    if (!id) {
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
      content.replaceChildren(await body(id));
    } catch (error) {
      content.replaceChildren(el("p", { class: "error" }, `读回失败：${errMsg(error)}`));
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
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, "项目"),
      el("p", {}, "支持筛选、编辑与本地持久化。数据来自服务端台账；新建 / 选择项目在工作台执行，本页只读回。")
    ),
    el(
      "div",
      { class: "page-actions" },
      el("button", {
        type: "button",
        class: "primary-btn",
        onclick: () => {
          window.location.hash = "";
        }
      }, "+ 新建项目")
    )
  );
  const kpis = el(
    "div",
    { class: "kpi-grid" },
    kpiCard(String(n), "项目", "服务端台账读回"),
    kpiCard("—", "进行中", "状态需在工作台查看"),
    kpiCard("—", "已完成", "状态需在工作台查看")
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
        el("th", { scope: "col" }, "ID"),
        el("th", { scope: "col" }, "状态"),
        el("th", { scope: "col" }, "操作")
      )),
      el(
        "tbody",
        {},
        ...data.projects.length ? data.projects.map((p) => el(
          "tr",
          {},
          el("th", { scope: "row" }, expandableTitle(p.name)),
          el("td", {}, p.id),
          // The roll-up now also carries objects/waiting/last_activity_at, but there is still no
          // status field: a project record cannot say 进行中/已完成, so this column stays the
          // read-back fact it was. The same page already refuses to guess one in its KPIs.
          el("td", {}, el("span", { class: "tag neutral" }, "未读回")),
          el("td", {}, el("button", {
            type: "button",
            class: "ghost-btn",
            // B07 `/projects/:id` — reached from a row, never a nav item
            // (ROUTE_VIEWS has 22 entries and the browser E2E asserts that nav item
            // count; a parameterized detail route must not be added to the table.)
            onclick: () => {
              window.location.hash = projectDetailHash(p.id);
            }
          }, "打开"))
        )) : [el("tr", {}, emptyTd(data, "尚无项目", "在工作台新建项目后出现。", 4))]
      )
    )
  );
  target.replaceChildren(
    pageHead,
    kpis,
    el("div", { class: "panel" }, el("h3", {}, `项目（${n}）`), list),
    ...shapeNoticeRows(data)
  );
}
const TOOL_ADAPTERS = [
  { name: "Illustrator / AI", kind: "illustrator", state: "declared", path: "宿主驱动" },
  { name: "Photoshop / PSD", kind: "photoshop", state: "declared", path: "宿主驱动" }
];
async function renderCreativeTools(target) {
  await projectPickerPanel(target, "创作工具", async (id) => {
    const tasks2 = await apiOrEmpty(`/projects/${id}/tasks`, OFFLINE.tasks);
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
  });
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
async function runArtifactPreflight(projectId, bundleId, profile, host) {
  host.replaceChildren(el(
    "p",
    { class: "view-loading" },
    `正在按 ${profile} profile 预检 ${bundleId}…`
  ));
  try {
    const data = await api(
      `/projects/${projectId}/bundles/${bundleId}/preflight?profile=${encodeURIComponent(profile)}`,
      {}
    );
    host.replaceChildren(artifactPreflightPanel(bundleId, data));
  } catch (error) {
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
function receiptIdentityRow(label, value) {
  return el(
    "tr",
    {},
    el("th", { scope: "row" }, label),
    el("td", {}, el("div", { class: "value-mono" }, value))
  );
}
function deliveryReceiptTableWrap(label, table) {
  return el("div", {
    class: "table-wrap",
    tabindex: "0",
    role: "region",
    "aria-label": label
  }, table);
}
function receiptLine(value, fallback, marked, mono) {
  const present = typeof value === "string" && value.length > 0;
  if (!present) return el("div", { class: "muted" }, fallback);
  const text = value;
  const body = marked ? en(text) : text;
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
async function runDeliveryReceipt(projectId, bundleId, versionId, host) {
  host.replaceChildren(el(
    "p",
    { class: "view-loading" },
    `正在读回 ${versionId} 的交付收据…`
  ));
  try {
    const data = await api(
      `/projects/${projectId}/bundles/${bundleId}/versions/${versionId}/receipt`
    );
    host.replaceChildren(deliveryReceiptPanel(data));
  } catch (error) {
    host.replaceChildren(el("p", { class: "error" }, receiptRefusal(error)));
  }
}
function evidenceDeliveryColumn(projectId, bundles) {
  const picker = el("select", { class: "input", id: "evidence-delivery-target" });
  const versions = /* @__PURE__ */ new Map();
  for (const bundle of bundles.bundles) versions.set(bundle.id, bundle.version_id);
  if (bundles.bundles.length) {
    for (const bundle of bundles.bundles) {
      picker.append(new Option(`v${bundle.version_no} · ${bundle.id}`, bundle.id));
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
  preflightRun.onclick = () => {
    const bundleId = picker.value;
    if (!bundleId) {
      preflightOut.replaceChildren(el(
        "p",
        { class: "error" },
        "未预检：没有可选的交付登记，预检不能对一个凭记忆写出的 id 给出结论。"
      ));
      return;
    }
    void runArtifactPreflight(projectId, bundleId, profilePicker.value, preflightOut);
  };
  receiptRun.onclick = () => {
    const bundleId = picker.value;
    const versionId = versions.get(bundleId) ?? "";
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
    preflightOut,
    receiptOut
  );
}
async function renderDeliverables(target) {
  await projectPickerPanel(target, "交付中心", async (id) => {
    const [tasks2, bundles] = await Promise.all([
      apiOrEmpty(`/projects/${id}/tasks`, OFFLINE.tasks),
      apiOrEmpty(`/projects/${id}/bundles`, OFFLINE.bundles)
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
            window.location.hash = "#/projects/" + encodeURIComponent(id);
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
        bundlePicker.append(new Option(`v${b.version_no} · ${b.id}`, b.id));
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
    preflightRun.onclick = () => {
      const bundleId = bundlePicker.value;
      if (!bundleId) {
        preflightOut.replaceChildren(el(
          "p",
          { class: "error" },
          "未预检：没有可选的交付登记，预检不能对一个凭记忆写出的 id 给出结论。"
        ));
        return;
      }
      void runArtifactPreflight(id, bundleId, profilePicker.value, preflightOut);
    };
    const bundlePanel = el(
      "div",
      { class: "panel" },
      el("h3", {}, `交付包（${bundles.bundles.length}）`),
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
  await projectPickerPanel(target, "证据系统", async (id) => {
    const [layerResp, bundlesResp, juryResp, rightsResp] = await Promise.all([
      apiOrEmpty(`/projects/${id}/design-layer`, OFFLINE.designLayer),
      apiOrEmpty(`/projects/${id}/bundles`, OFFLINE.bundles),
      apiOrEmpty(`/projects/${id}/jury`, JURY_UNREADABLE),
      apiOrEmpty(`/projects/${id}/rights`, RIGHTS_UNREADABLE)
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
          el("div", {}, el("strong", {}, "项目"), el("small", {}, id)),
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
      {},
      kpis,
      bindingChain,
      evidenceJuryColumn(juryResp),
      evidenceRightsColumn(rightsResp, rightsUnread),
      evidenceDeliveryColumn(id, bundlesResp),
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
      el("p", { class: "view-hint" }, "版本链（brief / direction 逐版本）在工作台点单条时读回；本页为只读证据视图，不修改 lineage。交付登记的预检和收据需要选中交付包后读取。能力探测记录由上方卡片读取。"),
      ...shapeNoticeRows(layerResp, bundlesResp, juryResp, rightsResp)
    );
    return done;
  }, qualificationEvidencePanel());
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
function buildInspectorPanel(id, layer) {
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
function fieldRow(labelText, input, id) {
  const label = el("label", { class: "field-label", for: id }, labelText);
  return el("div", { class: "field-row" }, label, input);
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
function expandableTitle(text, suffix = "") {
  const shown = `${text}${suffix}`;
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
function renderBriefEditor(id, layer, target) {
  const status = el("p", { class: "view-hint", id: "pd-brief-status", role: "status" }, "本页可真实创建并保存简报；保存成功后从服务端重新读回。");
  const stateChip = el("span", { class: "tag info", id: "pd-brief-state" }, "未修改");
  const setState = (kind) => {
    const chip = document.getElementById("pd-brief-state") || stateChip;
    const label = {
      idle: "未修改",
      dirty: "未保存（dirty）",
      saving: "保存中（saving）",
      saved: "已保存（saved）",
      conflict: "冲突（conflict·可恢复）",
      failed: "失败"
    };
    chip.className = kind === "saved" ? "tag ok" : kind === "conflict" ? "tag warn" : kind === "failed" ? "tag bad" : "tag info";
    chip.textContent = label[kind];
  };
  const draftKey = (form) => `design-lab.brief-draft:${id}:${form}`;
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
    await renderProjectDetail(id, live || target);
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
  const ok = (message) => {
    const node = liveStatus();
    node.className = "view-hint";
    node.textContent = message;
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
      const identity = JSON.stringify({ id, title, goals, constraints });
      if (submittedCreate.identity !== identity) submittedCreate = { identity, key: uuid() };
      createBtn.disabled = true;
      try {
        await api(`/projects/${id}/briefs`, {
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
    const data = await apiOrEmpty(`/projects/${id}/briefs/${briefId}/lineage`, {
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
        const data = await api(`/projects/${id}/briefs/${source.brief_id}/revisions`, {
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
function renderReferencePanel(id) {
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
  const showError = (message) => {
    status.className = "error";
    status.textContent = message;
  };
  const showHint = (message) => {
    status.className = "view-hint";
    status.textContent = message;
  };
  const previewAsset = async (assetId) => {
    showHint(`正在读取 ${assetId} …`);
    try {
      const data = await api(`/projects/${id}/assets/${assetId}/content`);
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
        el("button", { type: "button", class: "ghost-btn", id: `pd-ref-preview-${a.id}`, onclick: () => {
          void previewAsset(a.id);
        } }, "预览")
      )
    );
  };
  const loadAssets = async () => {
    try {
      const data = await api(`/projects/${id}/assets`);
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
            `/projects/${id}/assets`,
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
function renderDirectionPanel(id, layer, target) {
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
    await renderProjectDetail(id, live || target);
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
                await api(`/projects/${id}/directions/${d.direction_id}/choose`, {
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
        await api(`/projects/${id}/directions`, {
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
function renderDesignSystemPanel(id, layer, systems, target) {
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
    await renderProjectDetail(id, live || target);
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
        await api(`/projects/${id}/directions/${chosen.direction_id}/bind`, {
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
function renderTokenDocumentPanel(id, tokens, systems, target) {
  const documents = tokens.token_documents;
  const status = el("p", { class: "view-hint", id: "pd-token-status", role: "status" }, "");
  const showError = (message) => {
    status.className = "error";
    status.textContent = message;
  };
  const showHint = (message) => {
    status.className = "view-hint";
    status.textContent = message;
  };
  const refresh2 = async () => {
    const live = document.getElementById("route-view");
    await renderProjectDetail(id, live || target);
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
          `/projects/${id}/design-system-tokens/${name}`,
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
function renderDeliveryPanel(id, data) {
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
    const route = `/projects/${id}/bundles/${bundle.id}/versions/${bundle.version_id}/content`;
    status.textContent = `正在核对 ${bundle.id} 的交付包…`;
    const response = await fetch("/api" + route, { headers: { Authorization: "Bearer " + access }, cache: "no-store" });
    if (!response.ok) {
      status.textContent = `交付包读取失败：HTTP ${response.status}。`;
      return;
    }
    const bytes = await response.arrayBuffer();
    const digest = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (b) => b.toString(16).padStart(2, "0")
    ).join("");
    if (digest !== bundle.sha256.replace(/^sha256:/, "") || bytes.byteLength !== bundle.byte_size) {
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
async function renderProjectDetail(id, target) {
  target.replaceChildren(el("p", { class: "view-loading" }, "正在读回该项目…"));
  rememberProject(id);
  const listing = await apiOrEmpty("/projects", OFFLINE.projects);
  const named = listing.projects.find((p) => p.id === id);
  const [tasks2, layerResp, systemsResp, bundlesResp, tokensResp] = await Promise.all([
    apiOrEmpty(`/projects/${id}/tasks`, OFFLINE.tasks),
    apiOrEmpty(`/projects/${id}/design-layer`, OFFLINE.designLayer),
    apiOrEmpty("/design-systems", OFFLINE.designSystems),
    apiOrEmpty(`/projects/${id}/bundles`, OFFLINE.bundles),
    apiOrEmpty(
      `/projects/${id}/design-system-tokens`,
      OFFLINE.tokenDocuments
    )
  ]);
  const layer = layerResp.design_layer;
  const chosen = layer.chosen_direction ? `${layer.chosen_direction.title} · v${layer.chosen_direction.version}` : "（尚未选定方向）";
  const active = layer.active_binding ? `${layer.active_binding.design_system_name} · 绑定 ${layer.active_binding.direction_id}` : "（无活动绑定）";
  const pageHead = el(
    "div",
    { class: "page-head" },
    el(
      "div",
      {},
      el("h2", {}, named ? named.name : id),
      el("p", {}, `项目详情 · ${id}。tasks 与 design-layer 为只读回读；下方简报区是真实写入，保存后从服务端读回。`)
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
      ...named ? [el("a", {
        href: "#/handoffs?" + new URLSearchParams({ designProject: id }),
        class: "primary-btn"
      }, "打开本项目的任务交接")] : []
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
  const inspector = buildInspectorPanel(id, layer);
  target.replaceChildren(
    pageHead,
    kpis,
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
          renderDeliveryPanel(id, bundlesResp),
          renderVersionsPanel(bundlesResp)
        ),
        el("div", { class: "spaced-top" }, renderBriefEditor(id, layer, target)),
        el("div", { class: "spaced-top" }, renderDirectionPanel(id, layer, target)),
        el("div", { class: "spaced-top" }, renderDesignSystemPanel(id, layer, systemsResp, target)),
        el("div", { class: "spaced-top" }, renderTokenDocumentPanel(id, tokensResp, systemsResp, target)),
        el("div", { class: "spaced-top" }, renderReferencePanel(id))
      ),
      inspector
    ),
    el("p", { class: "view-hint" }, "tasks 与 design-layer 台账为只读；简报区可真实创建与修订并读回，Token 区可真实提交 DTCG 文档并按版本追加读回；参考素材区读回资产清单并按需预览。提交任务 / 运行 / 取消 / 导出仍由工作台高级区执行。"),
    ...shapeNoticeRows(bundlesResp, layerResp, listing, systemsResp, tasks2, tokensResp)
  );
}
async function renderRoute(view, target) {
  cancelPendingReads();
  target.replaceChildren();
  switch (view) {
    case "handoffs":
      await renderHandoffs(target);
      return;
    case "dashboard":
      if (new URLSearchParams(window.location.hash.split("?")[1]).get("overview") === "1") await renderDashboard(target);
      else await renderTaskStart(target);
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
    case "project-detail": {
      const id = projectDetailId(window.location.hash);
      if (!id) {
        await renderProjects(target);
        return;
      }
      await renderProjectDetail(id, target);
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
    { class: "app-nav", "aria-label": "DESIGN-LAB 导航" },
    // The owner's mark rides next to the wordmark rather than replacing it: the text is the
    // accessible name, so the glyph stays aria-hidden. The old sidebar tile this copies from
    // (shell.ts's commented-out legacy markup) renders at zero size, which is why the nav header
    // had no logo at all until now.
    el(
      "span",
      { class: "app-nav-brand" },
      el("i", { class: "app-nav-mark", "aria-hidden": "true" }),
      "DESIGN-LAB"
    ),
    ...navGroupChunks(ROUTE_VIEWS, (route) => el("button", {
      type: "button",
      class: "app-nav-item",
      dataset: { route: route.view },
      onclick: () => {
        window.location.hash = route.hash === "" ? "" : route.hash;
      }
    }, route.label)),
    el("span", { class: "app-nav-meta", id: "shell-connection" }, "未连接")
  );
  const navDaily = NAV_DAILY_VIEWS;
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
  const current = () => {
    if (projectDetailId(window.location.hash)) return "project-detail";
    if (capabilityDetailId(window.location.hash)) return "capability-detail";
    if (domainDetailId(window.location.hash)) return "domain-detail";
    const match = ROUTE_VIEWS.find((route) => route.hash === hashPath(window.location.hash));
    if (!match && devMode()) return "dashboard";
    return match ? match.view : "workbench";
  };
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
    const routeHash = window.location.hash;
    refreshThemeControls();
    const showWorkbench = view === "workbench";
    const generation = ++routeGeneration;
    const routeToken = token;
    const ownsRoute = () => generation === routeGeneration && window.location.hash === routeHash;
    const stillCurrent = () => {
      if (!ownsRoute()) return false;
      if (token !== routeToken) {
        if (!token) show();
        return false;
      }
      return true;
    };
    b10?.sync(view);
    login.hidden = showWorkbench ? connected : true;
    if (showWorkbench) {
      cancelPendingReads();
      workspace.hidden = !connected;
      active("workbench");
      return;
    }
    login.hidden = true;
    workspace.hidden = true;
    active(DETAIL_NAV_OWNER[view] ?? view);
    const target = byId("route-view");
    if (!token && !devMode()) {
      cancelPendingReads();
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
      if (!stillCurrent()) return;
      target.replaceChildren(...Array.from(pendingView.childNodes));
      target.removeAttribute("aria-busy");
      announceRoute(viewLabel(view));
      const routeFocus = target.querySelector?.("[data-route-focus]");
      if (routeFocus) routeFocus.focus();
      else if (document.activeElement === document.body) target.focus({ preventScroll: true });
    }).catch((error) => {
      if (!stillCurrent()) return;
      target.replaceChildren(
        el("p", { class: "error" }, "视图读回失败：暂时读不到当前视图，不代表任务执行失败。"),
        el("button", { type: "button", class: "primary-btn", onclick: () => {
          if (stillCurrent()) show();
        } }, "重试读取"),
        el("details", {}, el("summary", {}, "读取详情"), el("p", {}, errMsg(error)))
      );
      target.removeAttribute("aria-busy");
      announceRoute(`${viewLabel(view)} 暂时无法读取`);
      if (document.activeElement === document.body) target.focus({ preventScroll: true });
    });
  };
  const routeAnnouncer = el("p", { class: "sr-status", role: "status" });
  document.body.append(routeAnnouncer);
  const announceRoute = (label) => {
    routeAnnouncer.textContent = `${label} 已载入`;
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
  const B10_NAV = ROUTE_VIEWS.filter((route) => route.view !== "workbench").map((route) => ({
    route: route.view,
    label: route.label,
    hash: route.hash,
    entry: route.entry
  }));
  const navList = el(
    "nav",
    { class: "nav", "aria-label": "AIWORKLAB 导航" },
    ...navGroupChunks(
      B10_NAV,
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
      item.classList.toggle("is-folded", !openGroups.has(entry));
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
        el("h1", {}, "AIWORKLAB"),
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
  const topbar = el(
    "header",
    { class: "topbar" },
    navToggle,
    el(
      "div",
      { class: "search", id: "openPalette", role: "button", tabindex: "0" },
      `${modKey} K　搜索页面 / 命令 / 资源`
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
  const app = el(
    "div",
    { class: "app", id: "b10-app" },
    el("div", { class: "ambient" }),
    el("div", { class: "grid-bg" }),
    sidebar,
    el(
      "main",
      { class: "main" },
      topbar,
      el("section", { class: "content", id: "content", tabindex: "-1" }, offlineNotice, routeView)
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
    offlineNotice.hidden = Boolean(token) || !devMode();
    if (legacyNav) legacyNav.toggleAttribute("hidden", routed);
    for (const node of legacyChrome) node.toggleAttribute("hidden", routed);
    if (!routed) syncLegacyNavCue();
    byId("personal-connection").textContent = connected ? "本机服务已连接" : "本机服务未连接";
    for (const item of Array.from(sidebar.querySelectorAll(".nav button"))) {
      const highlight = view === "project-detail" ? "projects" : view;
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
    palette.classList.remove("open");
    paletteInput.value = "";
    itemsBox.querySelectorAll(".item").forEach((i) => {
      i.style.display = "";
    });
    itemsBox.querySelectorAll(".palette-group").forEach((g) => {
      g.hidden = false;
    });
    if (document.activeElement === document.body && paletteInvoker && document.contains(paletteInvoker)) {
      paletteInvoker.focus();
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
  }
];
function paletteSpec(id) {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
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
  const palette = knownPalette(applied.palette) ?? knownPalette(urlParam("palette")) ?? PALETTES[0].id;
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
function applyTheme(choice = readThemeChoice()) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!root || typeof root.setAttribute !== "function") return;
  root.setAttribute("data-palette", choice.palette);
  if (choice.scheme === "dark") root.removeAttribute("data-scheme");
  else root.setAttribute("data-scheme", choice.scheme);
}
function cyclePalette(current) {
  const index = PALETTES.findIndex((p) => p.id === current);
  return PALETTES[(index + 1) % PALETTES.length].id;
}
function themeControlNodes() {
  const choice = readThemeChoice();
  const spec = paletteSpec(choice.palette);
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
    }, choice.scheme === "light" ? "浅色" : "深色"));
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
  const sample = (label, cls) => el("button", {
    type: "button",
    class: cls,
    onclick: () => {
      echo.textContent = `样张回显：已点击「${label}」，只在页面内回显，不触发产品动作。`;
    }
  }, label);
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
          "色板与明暗开关在左侧导航底部，全站一份。下面六块是当前主题算出来的语义令牌：色块直接刷 var() 的值，所以它们显示的就是界面真正在用的颜色，不是抄来的第二份色表。"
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
          "品牌色族与 --border-strong 不随色板切换：它们是被实测修正过的地板值。"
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
  const events = el(
    "div",
    { class: "record-events", id: `record-events-${task.job_id}` },
    el("p", { class: "view-hint" }, "最近确认点未读回：展开后才向 …/tasks/{job}/events 取，列表本身不替每条任务发请求。")
  );
  const detail = el(
    "details",
    { class: "record-detail" },
    el("summary", {}, "最近确认点与尝试"),
    events
  );
  detail.ontoggle = () => {
    if (!detail.open || detail.dataset.loading === "1") return;
    detail.dataset.loading = "1";
    void loadTaskEvents(projectId, task.job_id, events);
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
  const params = new URLSearchParams(globalThis.window?.location?.hash.split("?")[1]);
  if ([...params.keys()].some((key) => key.startsWith("observation"))) {
    await renderPinnedRuntime(target, params);
    return;
  }
  await projectPickerPanel(
    target,
    viewLabel("records"),
    async (projectId) => recordsBody(projectId),
    el(
      "p",
      { class: "view-hint" },
      "这里列出服务里真实存在的作业：状态词、尝试次数与取消标记都来自读回，不是界面推断。没有任务的项目会如实显示空列表，不会画出示例记录。"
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
  const projection = (label, version, extra) => el("small", {}, `${label}：`, version ? el("span", { class: "value-mono" }, en(version)) : el("span", { class: "tag neutral" }, "未读回"), ` ${extra}`);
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
      const text = statement.value.trim();
      const name = title.value.trim();
      const provenanceError = (label, mode, field2) => !mode.value ? `未声明 ${label} 的来源：选「我来填写」或「不使用」，页面不替你选` : mode.value === "unused" && field2.value.trim() ? `${label} 冲突：已选择「不使用」，但填写框里还有内容——清空它或改选「我来填写」，页面不会替你丢掉已经打进去的东西` : mode.value === "fill" && !field2.value.trim() ? `${label} 为空：选了「我来填写」就得真的填；这次确实没有编号请改选「不使用」` : "";
      const jobError = provenanceError("job_id", jobMode, job);
      const operationError = provenanceError("operation_id", operationMode, operation);
      const jobId = jobMode.value === "unused" ? "UNUSED" : job.value.trim();
      const operationId = operationMode.value === "unused" ? "UNUSED" : operation.value.trim();
      const refusal = !name ? "标题为空" : !text ? "正文为空" : !domains.length ? "没有任何适用设计域" : !license.value.trim() ? "license_id 为空：权利门不允许一个空许可证" : !rights.value ? "未选择权利门状态" : !clientAsset.value ? "未声明是否包含客户素材（页面不默认 false）" : !thirdParty.value ? "未声明是否包含第三方素材（页面不默认 false）" : !/^[0-9a-f]{40,64}$/.test(sha.value.trim()) ? "来源修订不是 40-64 位小写十六进制" : jobError ? jobError : operationError ? operationError : !/^sha256:[0-9a-f]{64}$/.test(evidence.value.trim()) ? "evidence_sha256 必须是 sha256:<64 位小写十六进制>" : clientAsset.value === "true" && !redaction.value.trim() ? "声明包含客户素材时必须填写脱敏说明" : "";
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
        payload: { title: name, statement: text, applies_to: domains },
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
      const id = target.value;
      const who = reviewer.value.trim();
      if (!id) {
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
        await api(`/projects/${projectId}/knowledge-candidates/${id}/review`, body);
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
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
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
        const receipt = readPlanReceipt(data);
        status.textContent = "";
        outcome.replaceChildren(
          el(
            "p",
            { class: "view-hint" },
            `已排队：${receipt.id} · 状态 ${receipt.state}`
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
    const id = source.brief_id ?? source.direction_id ?? "身份未记录";
    const version = source.version === void 0 ? "版本未记录" : `v${source.version}`;
    return `存过字段原文 · ${id} · ${version} · spec ${source.spec_sha256 ?? "未记录"}`;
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
function promptRefusal(error, route) {
  const envelope = error.serviceEnvelope;
  const code = typeof envelope?.["error"] === "string" ? envelope["error"] : "";
  if (!envelope) {
    return stateBlock({
      kind: "error",
      title: "没有拿到服务端回复",
      weight: "bad",
      producer: `${route} 没有返回可读的回复：${errMsg(error)}。没有回复不等于没有生成——这份文档不落库，但请求是否到达过只有服务端知道。`,
      next: "先确认本机设计服务仍在运行，再重新发起一次生成。装配是确定性的：同样的存过记录与同样的目标得到同一个 composition_id，所以重发同一份内容不会产生第二份文档。"
    });
  }
  return stateBlock({
    kind: "conflict",
    title: `未生成：${code || "服务端给出了一个本页没有名字的拒绝"}`,
    weight: "bad",
    producer: `${route} 返回 ${code || errMsg(error)}；detail：${promptErrorDetail(error)}。本页不替你改字段来"过校验"，也不把这次拒绝显示成已生成。`,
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
function compositionReadbackPanel(readback) {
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
    el("h4", {}, "提示词正文（服务端原文）"),
    el("pre", { class: "mono plan-preview" }, doc.prompt_text),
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
function reversalReadbackPanel(readback) {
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
    el("h4", {}, "反推正文（服务端原文）"),
    el("pre", { class: "mono plan-preview" }, doc.prompt_text),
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
function promptResultsBody(projectId, data, reload, flags) {
  const rows = data.results ?? [];
  const offline = disconnectedNotice(data);
  const target = el(
    "select",
    { class: "input", id: "prompt-review-result" },
    el("option", { value: "" }, rows.length ? "选择一条已存结果" : "没有可签署的结果：本项目还没有产过提示词"),
    ...rows.map((row) => el(
      "option",
      { value: row.result_id ?? "" },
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
    disabled: rows.length ? null : ""
  }, "记录人工签署");
  submit.onclick = () => {
    void (async () => {
      const id = target.value;
      const who = reviewer.value.trim();
      if (!id) {
        status.textContent = "未提交：没有选中任何已存结果。";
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
      submit.disabled = true;
      status.textContent = "提交中…";
      try {
        await api(`/projects/${projectId}/prompt-results/${id}/review`, body);
        await reload();
        status.textContent = decision.value === "ACCEPTED" ? "已记录人工接受。接受只说明这个名字认领了这条摘要对应的字节：它没有导出、没有发送，也没有运行任何模型。" : "已记录人工拒绝。这条结果仍在库里——被拒绝本身也是留痕。";
      } catch (error) {
        const envelope = error.serviceEnvelope;
        outcome.replaceChildren(promptRefusal(
          error,
          "POST /api/projects/{id}/prompt-results/{result}/review"
        ));
        status.textContent = `未记录：${typeof envelope?.error === "string" ? envelope.error : errMsg(error)}` + (typeof envelope?.detail === "string" && envelope.detail ? ` —— ${envelope.detail}` : "") + "。服务端未写入任何签署。";
      } finally {
        submit.disabled = false;
      }
    })().catch((error) => setStatus(errMsg(error), true));
  };
  return el(
    "div",
    { class: "panel spaced-top", id: "prompt-results-panel" },
    el("h3", {}, "已存提示词结果与人工签署"),
    ...flags.notice ? [el("p", { class: "view-hint" }, flags.notice)] : [],
    el(
      "p",
      { class: "view-hint" },
      `${flags.countUnread ? "结果数未读回" : `读回 ${data.result_count ?? 0} 条结果`}，${flags.acceptedUnread ? "接受数未读回" : `其中 ${data.accepted_count ?? 0} 条有人工接受`}` + (data.unreadable_count ? `；另有 ${data.unreadable_count} 行的文档读不出来` : "") + "。每条结果的身份就是文档自带的 ID：同样的存过记录与同样的目标重新装配，得到的是同一条，而不是第二份。"
    ),
    offline ? stateBlock({
      kind: "error",
      title: "没有读到服务端的结果清单",
      weight: "bad",
      producer: "GET /api/projects/{id}/prompt-results 没有返回可读回复。",
      next: "先确认本机设计服务仍在运行；这一面板不做本地清单，也不补一份内存里的假记录。"
    }) : el(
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
    ),
    ...rows.length || offline ? [] : [el(
      "p",
      { class: "view-hint" },
      flags.resultsUnread ? "results 字段未读回：这一屏不知道库里有没有结果，界面不替服务端填一个空清单。" : '表里没有行：不是"没有可签的"，而是这台服务还没为该项目产出过提示词。'
    )],
    ...(data.does_not_say ?? []).map((line) => el("p", { class: "uif-spec-note" }, line)),
    el(
      "div",
      { class: "uif-spec-block" },
      el("h3", {}, "人工签署（Human Gate 的桌面入口）"),
      el(
        "p",
        { class: "uif-spec-note" },
        '服务端只接受 reviewer_kind="human" 且具名的签署，页面因此不提供代理身份选项。名字与时间是你声称的，服务端不验证这个人是否真的看过内容；签署引用的是这条结果的 content_sha256，改了输入得到的是新文档与新摘要，旧签名不再描述现在这一份。'
      ),
      el("label", {}, "结果", target),
      el("label", {}, "裁决", decision),
      el("label", {}, "裁决人", reviewer),
      el("label", {}, "备注（可选）", note),
      el("div", { class: "uif-row" }, submit),
      status,
      outcome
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
    resultsHost.replaceChildren(promptResultsBody(projectId, data, reloadResults, {
      notice,
      resultsUnread: shapeFieldMissing(data, "results"),
      countUnread: shapeFieldMissing(data, "result_count"),
      acceptedUnread: shapeFieldMissing(data, "accepted_count")
    }));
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
    { class: "grid-stack" },
    el(
      "div",
      { class: "intake-grid" },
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
      ),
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
    ),
    resultsHost,
    el(
      "p",
      { class: "uif-spec-note" },
      "本页写两条生成路由，两条都会把产出的文档存成一条可寻址的结果：装配返回的文档由存过记录推导，重发同一份请求得到同一个 ID，因此得到的是同一条结果而不是第二份；反推返回的文档绑定该资产的 sha256 与本次观测的 RIR 摘要。两者都不含模型执行与宿主调用，人工验收是下面那个面板里另一次具名写入，不是生成这一步的副作用。"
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
      "p",
      { class: "view-hint" },
      "从简报与方向装配可逐段追溯的正文，或把观测反推成一条已存资产的描述。不运行模型、不调用宿主、不替人验收。"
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
  const paint = () => {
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
          el("td", {}, `${String(row.weights_recorded)} · ${row.weights_state ? WEIGHTS_STATE_LABELS[row.weights_state] : "未记录"}`),
          el("td", {}, row.blocking_reason ?? "（无记录）")
        )))
      )
    );
  };
  familyFilter.onchange = paint;
  paint();
  const WEIGHTS_STATE_LABELS = {
    RECORDED: "已登记摘要",
    REGISTERED_NONE: "登记为空",
    UNSTATED: "未说明"
  };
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
  const paint = () => {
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
      requestAnimationFrame(paint);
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
