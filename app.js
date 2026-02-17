function getApiCandidates() {
  const candidates = [];
  const pushUnique = (value) => {
    if (value && !candidates.includes(value)) {
      candidates.push(value);
    }
  };

  const { protocol, hostname, origin } = window.location;
  if (origin && origin !== "null" && origin.startsWith("http")) {
    pushUnique(`${origin}/api/topics`);
  }

  if (hostname) {
    pushUnique(`${protocol}//${hostname}:5500/api/topics`);
  }

  pushUnique(new URL("api/topics", window.location.href).toString());
  pushUnique("/api/topics");
  pushUnique("api/topics");
  pushUnique("http://localhost:5500/api/topics");
  pushUnique("http://127.0.0.1:5500/api/topics");

  return candidates;
}

const state = {
  data: { topics: [] },
  currentView: "home",
  homeSearch: "",
  editor: {
    mode: "new",
    topicId: null,
    draft: null,
    itemEditId: null,
    zoneEditId: null,
  },
  mapping: {
    layout: "column",
  },
  play: {
    topicId: null,
    placements: {},
    layout: "column",
  },
  audio: {
    ctx: null,
    unlocked: false,
  },
};

const els = {
  homeView: document.getElementById("homeView"),
  editView: document.getElementById("editView"),
  playView: document.getElementById("playView"),
  resetAllBtn: document.getElementById("resetAllBtn"),
  helpBtn: document.getElementById("helpBtn"),
  helpPlayBtn: document.getElementById("helpPlayBtn"),
  topicSearchInput: document.getElementById("topicSearchInput"),
  topicCount: document.getElementById("topicCount"),
  topicsTableBody: document.getElementById("topicsTableBody"),
  newTopicBtn: document.getElementById("newTopicBtn"),
  editorTitle: document.getElementById("editorTitle"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  saveTopicBtn: document.getElementById("saveTopicBtn"),
  topicInput: document.getElementById("topicInput"),
  instructionInput: document.getElementById("instructionInput"),
  detailsInput: document.getElementById("detailsInput"),
  openItemModalBtn: document.getElementById("openItemModalBtn"),
  openZoneModalBtn: document.getElementById("openZoneModalBtn"),
  itemModal: document.getElementById("itemModal"),
  zoneModal: document.getElementById("zoneModal"),
  closeItemModalBtn: document.getElementById("closeItemModalBtn"),
  closeZoneModalBtn: document.getElementById("closeZoneModalBtn"),
  itemModalTitle: document.getElementById("itemModalTitle"),
  zoneModalTitle: document.getElementById("zoneModalTitle"),
  itemLabelInput: document.getElementById("itemLabelInput"),
  itemImageInput: document.getElementById("itemImageInput"),
  itemImagePreview: document.getElementById("itemImagePreview"),
  saveItemBtn: document.getElementById("saveItemBtn"),
  clearItemBtn: document.getElementById("clearItemBtn"),
  itemsGrid: document.getElementById("itemsGrid"),
  zoneLabelInput: document.getElementById("zoneLabelInput"),
  zoneImageInput: document.getElementById("zoneImageInput"),
  zoneImagePreview: document.getElementById("zoneImagePreview"),
  saveZoneBtn: document.getElementById("saveZoneBtn"),
  clearZoneBtn: document.getElementById("clearZoneBtn"),
  zonesGrid: document.getElementById("zonesGrid"),
  mappingWorkspace: document.getElementById("mappingWorkspace"),
  mappingLayoutToggle: document.getElementById("mappingLayoutToggle"),
  playTopicTitle: document.getElementById("playTopicTitle"),
  playLayout: document.getElementById("playLayout"),
  playLayoutToggle: document.getElementById("playLayoutToggle"),
  resetPlayBtn: document.getElementById("resetPlayBtn"),
  backHomeBtn: document.getElementById("backHomeBtn"),
  instructionText: document.getElementById("instructionText"),
  detailsText: document.getElementById("detailsText"),
  itemBank: document.getElementById("itemBank"),
  playZones: document.getElementById("playZones"),
  scoreText: document.getElementById("scoreText"),
  imageModal: document.getElementById("imageModal"),
  imageModalContent: document.getElementById("imageModalContent"),
  imageModalTitle: document.getElementById("imageModalTitle"),
  closeImageModalBtn: document.getElementById("closeImageModalBtn"),
  helpModal: document.getElementById("helpModal"),
  closeHelpBtn: document.getElementById("closeHelpBtn"),
};

const ICONS = {
  zoom: `
    <iconify-icon icon="mdi:magnify" aria-hidden="true"></iconify-icon>
  `,
  save: `<iconify-icon icon="mdi:content-save-outline" aria-hidden="true"></iconify-icon>`,
  update: `<iconify-icon icon="mdi:pencil-outline" aria-hidden="true"></iconify-icon>`,
  edit: `<iconify-icon icon="mdi:pencil-outline" aria-hidden="true"></iconify-icon>`,
  delete: `<iconify-icon icon="mdi:delete-outline" aria-hidden="true"></iconify-icon>`,
  play: `<iconify-icon icon="mdi:play-circle-outline" aria-hidden="true"></iconify-icon>`,
};

function setActionButtonLabel(buttonEl, iconHtml, labelText) {
  buttonEl.innerHTML = `${iconHtml}<span>${labelText}</span>`;
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeDataShape(raw) {
  if (!Array.isArray(raw.topics)) {
    return { topics: [] };
  }

  return {
    topics: raw.topics.map((topic) => ({
      id: topic.id || createId("topic"),
      title: topic.title || "Untitled Topic",
      instruction: topic.instruction || "Drag each item to the correct drop zone.",
      details: topic.details || "",
      items: (topic.items || []).map((item) => ({
        id: item.id || createId("item"),
        label: item.label || "Item",
        imageUrl: item.imageUrl || "",
      })),
      zones: (topic.zones || []).map((zone) => ({
        id: zone.id || createId("zone"),
        label: zone.label || "Zone",
        imageUrl: zone.imageUrl || "",
      })),
      mappings: topic.mappings || [],
    })),
  };
}

async function apiLoadTopics() {
  const failures = [];

  for (const endpoint of getApiCandidates()) {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) {
        let body = "";
        try {
          body = await response.text();
        } catch (_err) {
          body = "";
        }
        failures.push(`GET ${endpoint} -> HTTP ${response.status}${body ? ` | ${body.slice(0, 140)}` : ""}`);
        continue;
      }
      return normalizeDataShape(await response.json());
    } catch (err) {
      failures.push(`GET ${endpoint} -> ${err.message}`);
    }
  }

  throw new Error(
    `Failed to read topics JSON from server.\n${failures.join("\n")}\nTip: run "node server.js" and open http://localhost:5500`
  );
}

async function apiSaveTopics() {
  const failures = [];

  for (const endpoint of getApiCandidates()) {
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.data),
      });

      if (!response.ok) {
        const errText = await response.text();
        failures.push(`PUT ${endpoint} -> HTTP ${response.status}${errText ? ` | ${errText.slice(0, 140)}` : ""}`);
        continue;
      }

      return;
    } catch (err) {
      failures.push(`PUT ${endpoint} -> ${err.message}`);
    }
  }

  throw new Error(
    `Failed to save JSON file.\n${failures.join("\n")}\nTip: run "node server.js" and open http://localhost:5500`
  );
}

function getTopicById(topicId) {
  return state.data.topics.find((topic) => topic.id === topicId) || null;
}

function getPlayTopic() {
  return getTopicById(state.play.topicId);
}

function getEditorDraft() {
  return state.editor.draft;
}

function getMappingZoneId(topic, itemId) {
  const mapping = topic.mappings.find((m) => m.itemId === itemId);
  return mapping ? mapping.zoneId : "";
}

function setMapping(topic, itemId, zoneId) {
  topic.mappings = topic.mappings.filter((m) => m.itemId !== itemId);
  if (zoneId) {
    topic.mappings.push({ itemId, zoneId });
  }
}

function showView(viewName) {
  state.currentView = viewName;
  els.homeView.classList.toggle("hidden", viewName !== "home");
  els.editView.classList.toggle("hidden", viewName !== "edit");
  els.playView.classList.toggle("hidden", viewName !== "play");
}

function ensureAudioContext() {
  if (!state.audio.ctx) {
    state.audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return state.audio.ctx;
}

async function unlockAudio() {
  try {
    const ctx = ensureAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    state.audio.unlocked = true;
  } catch (_err) {
    state.audio.unlocked = false;
  }
}

function setupAudioUnlockListeners() {
  const unlockOnce = async () => {
    await unlockAudio();
    if (state.audio.unlocked) {
      document.removeEventListener("pointerdown", unlockOnce);
      document.removeEventListener("keydown", unlockOnce);
      document.removeEventListener("touchstart", unlockOnce);
    }
  };

  document.addEventListener("pointerdown", unlockOnce);
  document.addEventListener("keydown", unlockOnce);
  document.addEventListener("touchstart", unlockOnce, { passive: true });
}

async function playDropSound(correct) {
  try {
    const ctx = ensureAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.value = 0.12;
    gain.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.type = correct ? "triangle" : "sawtooth";
    osc1.frequency.value = correct ? 660 : 220;
    osc1.connect(gain);
    osc1.start(now);
    osc1.stop(now + 0.14);

    if (correct) {
      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 880;
      osc2.connect(gain);
      osc2.start(now + 0.14);
      osc2.stop(now + 0.27);
    }
  } catch (_err) {
    // ignored
  }
}

function getItemStatus(topic, itemId) {
  const placedZone = state.play.placements[itemId];
  if (!placedZone) return "";
  const correctZone = getMappingZoneId(topic, itemId);
  if (!correctZone) return "";
  return correctZone === placedZone ? "item-correct" : "item-wrong";
}

function getScore(topic) {
  let score = 0;
  topic.items.forEach((item) => {
    if (getItemStatus(topic, item.id) === "item-correct") {
      score += 1;
    }
  });
  return score;
}

function buildPastelBackground(seed = "zone") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  const hue2 = (hue + 35) % 360;
  return `linear-gradient(135deg, hsl(${hue}, 70%, 88%), hsl(${hue2}, 72%, 82%))`;
}

function cardBackground(imageUrl, seed = "") {
  if (imageUrl) {
    return `url(${imageUrl})`;
  }
  return buildPastelBackground(seed || "fallback");
}

function setImagePreview(imgEl, dataUrl) {
  if (!dataUrl) {
    imgEl.src = "";
    imgEl.classList.add("hidden");
    return;
  }
  imgEl.src = dataUrl;
  imgEl.classList.remove("hidden");
}

function openImageModal(imageUrl, title) {
  if (!imageUrl) return;
  els.imageModalContent.src = imageUrl;
  els.imageModalTitle.textContent = title || "Image Preview";
  els.imageModal.classList.remove("hidden");
}

function closeImageModal() {
  els.imageModal.classList.add("hidden");
  els.imageModalContent.src = "";
}

function renderHome() {
  showView("home");
  const query = state.homeSearch.trim().toLowerCase();
  const filteredTopics = state.data.topics.filter((topic) => topic.title.toLowerCase().includes(query));
  els.topicCount.textContent = `${filteredTopics.length} topic${filteredTopics.length === 1 ? "" : "s"}`;

  if (!filteredTopics.length) {
    const emptyText = state.data.topics.length
      ? "No topic matches your search."
      : 'No topics yet. Click "New Topic".';
    els.topicsTableBody.innerHTML = `<tr><td colspan="4">${emptyText}</td></tr>`;
    return;
  }

  els.topicsTableBody.innerHTML = "";
  filteredTopics.forEach((topic) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${topic.title}</td>
      <td><span class="count-chip">${topic.items.length}</span></td>
      <td><span class="count-chip">${topic.zones.length}</span></td>
      <td>
        <div class="actions-inline table-actions">
          <button class="btn action-btn table-btn" type="button" data-action="update" data-topic-id="${topic.id}">
            ${ICONS.edit}<span>Update</span>
          </button>
          <button class="btn danger action-btn table-btn" type="button" data-action="delete" data-topic-id="${topic.id}">
            ${ICONS.delete}<span>Delete</span>
          </button>
          <button class="btn primary action-btn table-btn" type="button" data-action="play" data-topic-id="${topic.id}">
            ${ICONS.play}<span>Play</span>
          </button>
        </div>
      </td>
    `;
    els.topicsTableBody.appendChild(tr);
  });
}

function resetItemForm() {
  state.editor.itemEditId = null;
  els.itemLabelInput.value = "";
  els.itemImageInput.value = "";
  setActionButtonLabel(els.saveItemBtn, ICONS.save, "Save Item");
  els.itemModalTitle.textContent = "Add Item";
  setImagePreview(els.itemImagePreview, "");
}

function resetZoneForm() {
  state.editor.zoneEditId = null;
  els.zoneLabelInput.value = "";
  els.zoneImageInput.value = "";
  setActionButtonLabel(els.saveZoneBtn, ICONS.save, "Save Zone");
  els.zoneModalTitle.textContent = "Add Drop Zone";
  setImagePreview(els.zoneImagePreview, "");
}

function openItemModal(itemId = "") {
  resetItemForm();
  if (itemId) {
    const draft = getEditorDraft();
    const item = draft.items.find((entry) => entry.id === itemId);
    if (!item) return;

    state.editor.itemEditId = item.id;
    els.itemLabelInput.value = item.label;
    els.itemModalTitle.textContent = "Edit Item";
    setActionButtonLabel(els.saveItemBtn, ICONS.update, "Update Item");
    setImagePreview(els.itemImagePreview, item.imageUrl || "");
  }

  els.itemModal.classList.remove("hidden");
}

function closeItemModal() {
  els.itemModal.classList.add("hidden");
}

function openZoneModal(zoneId = "") {
  resetZoneForm();
  if (zoneId) {
    const draft = getEditorDraft();
    const zone = draft.zones.find((entry) => entry.id === zoneId);
    if (!zone) return;

    state.editor.zoneEditId = zone.id;
    els.zoneLabelInput.value = zone.label;
    els.zoneModalTitle.textContent = "Edit Drop Zone";
    setActionButtonLabel(els.saveZoneBtn, ICONS.update, "Update Zone");
    setImagePreview(els.zoneImagePreview, zone.imageUrl || "");
  }

  els.zoneModal.classList.remove("hidden");
}

function closeZoneModal() {
  els.zoneModal.classList.add("hidden");
}

function buildEntityCard(entity, kind) {
  const isItem = kind === "item";
  const bg = cardBackground(entity.imageUrl, entity.id);
  const typeLabel = isItem ? "item" : "zone";

  return `
    <div class="card edit-card" style="background-image:${bg};" data-${typeLabel}-id="${entity.id}">
      <div class="card-actions">
        <button class="icon-mini" type="button" data-action="zoom" data-image-url="${entity.imageUrl || ""}" data-title="${entity.label}">${ICONS.zoom}</button>
        <button class="small-btn" type="button" data-action="edit-${typeLabel}" data-${typeLabel}-id="${entity.id}">Edit</button>
        <button class="small-btn" type="button" data-action="delete-${typeLabel}" data-${typeLabel}-id="${entity.id}">Delete</button>
      </div>
      <div class="card-label">${entity.label}</div>
    </div>
  `;
}

function renderEditorCards() {
  const draft = getEditorDraft();
  els.itemsGrid.innerHTML = draft.items.map((item) => buildEntityCard(item, "item")).join("");
  els.zonesGrid.innerHTML = draft.zones.map((zone) => buildEntityCard(zone, "zone")).join("");
}

function buildMappingItemCard(item) {
  const card = document.createElement("div");
  card.className = "card draggable mapping-item-card";
  card.style.backgroundImage = cardBackground(item.imageUrl, item.id);
  card.draggable = true;
  card.dataset.itemId = item.id;
  card.innerHTML = `
    <div class="card-actions">
      <button class="icon-mini" type="button" data-action="zoom" data-image-url="${item.imageUrl || ""}" data-title="${item.label}">${ICONS.zoom}</button>
    </div>
    <div class="card-label">${item.label}</div>
  `;

  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", item.id);
  });

  return card;
}

function bindDropTarget(targetEl, onDropHandler) {
  if (targetEl.dataset.dropBound === "1") {
    return;
  }
  targetEl.dataset.dropBound = "1";

  targetEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    targetEl.classList.add("highlight");
  });

  targetEl.addEventListener("dragleave", () => {
    targetEl.classList.remove("highlight");
  });

  targetEl.addEventListener("drop", (e) => {
    e.preventDefault();
    targetEl.classList.remove("highlight");
    const itemId = e.dataTransfer.getData("text/plain");
    if (!itemId) return;
    onDropHandler(itemId);
  });
}

function renderMappingWorkspace() {
  const draft = getEditorDraft();
  els.mappingWorkspace.classList.toggle("layout-row", state.mapping.layout === "row");
  els.mappingWorkspace.classList.toggle("layout-column", state.mapping.layout !== "row");

  if (!draft.items.length || !draft.zones.length) {
    els.mappingWorkspace.innerHTML = '<p class="mini-note">Add at least one item and one drop zone to map.</p>';
    return;
  }

  els.mappingWorkspace.innerHTML = `
    <div>
      <h4 class="subhead">Unmapped Items</h4>
      <div id="mappingItemBank" class="cards-grid bank mapping-bank drop-target"></div>
    </div>
    <div>
      <h4 class="subhead">Map Targets</h4>
      <div id="mappingZones" class="cards-grid play-zones"></div>
    </div>
  `;

  const mappingBank = document.getElementById("mappingItemBank");
  const mappingZones = document.getElementById("mappingZones");

  const mappedItemIds = new Set(draft.mappings.map((m) => m.itemId));
  draft.items
    .filter((item) => !mappedItemIds.has(item.id))
    .forEach((item) => {
      mappingBank.appendChild(buildMappingItemCard(item));
    });

  bindDropTarget(mappingBank, (itemId) => {
    setMapping(draft, itemId, "");
    renderMappingWorkspace();
  });

  draft.zones.forEach((zone) => {
    const zoneCard = document.createElement("div");
    zoneCard.className = "zone-wrapper drop-target";
    zoneCard.dataset.zoneId = zone.id;
    zoneCard.innerHTML = `
      <div class="zone-top" style="background-image:${cardBackground(zone.imageUrl, zone.id)};">
        <div class="zone-title">${zone.label}</div>
      </div>
      <div class="zone-items"></div>
    `;

    const zoneItems = draft.items.filter((item) => getMappingZoneId(draft, item.id) === zone.id);
    const slot = zoneCard.querySelector(".zone-items");
    zoneItems.forEach((item) => {
      slot.appendChild(buildMappingItemCard(item));
    });

    bindDropTarget(zoneCard, (itemId) => {
      setMapping(draft, itemId, zone.id);
      renderMappingWorkspace();
    });

    mappingZones.appendChild(zoneCard);
  });
}

function renderEditor() {
  showView("edit");
  const draft = getEditorDraft();

  els.editorTitle.textContent = state.editor.mode === "new" ? "New Topic" : `Update Topic: ${draft.title}`;
  els.topicInput.value = draft.title;
  els.instructionInput.value = draft.instruction;
  els.detailsInput.value = draft.details;
  els.mappingLayoutToggle.textContent = `Layout: ${state.mapping.layout === "row" ? "Row" : "Column"}`;

  renderEditorCards();
  renderMappingWorkspace();
}

function buildPlayCard(item, statusClass = "", sizeClass = "") {
  const card = document.createElement("div");
  card.className = `card draggable ${statusClass} ${sizeClass}`.trim();
  card.style.backgroundImage = cardBackground(item.imageUrl, item.id);
  card.draggable = true;
  card.dataset.itemId = item.id;
  card.innerHTML = `
    <div class="card-actions">
      <button class="icon-mini" type="button" data-action="zoom" data-image-url="${item.imageUrl || ""}" data-title="${item.label}">${ICONS.zoom}</button>
    </div>
    <div class="card-label">${item.label}</div>
  `;

  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", item.id);
  });

  return card;
}

function renderPlay() {
  showView("play");

  const topic = getPlayTopic();
  if (!topic) {
    renderHome();
    return;
  }

  els.playTopicTitle.textContent = topic.title;
  els.instructionText.textContent = topic.instruction || "Drag each item to the correct drop zone.";
  els.detailsText.textContent = topic.details || "";

  els.playLayout.classList.toggle("layout-row", state.play.layout === "row");
  els.playLayout.classList.toggle("layout-column", state.play.layout !== "row");
  els.playLayoutToggle.textContent = `Layout: ${state.play.layout === "row" ? "Row" : "Column"}`;

  els.itemBank.innerHTML = "";
  const unplacedItems = topic.items.filter((item) => !state.play.placements[item.id]);
  if (!unplacedItems.length) {
    els.itemBank.innerHTML = '<p class="mini-note">All items are placed. Drag an item back here to retry.</p>';
  } else {
    unplacedItems.forEach((item) => {
      const status = getItemStatus(topic, item.id);
      els.itemBank.appendChild(buildPlayCard(item, status, "bank-card"));
    });
  }

  els.playZones.innerHTML = "";
  topic.zones.forEach((zone) => {
    const zoneCard = document.createElement("div");
    zoneCard.className = "zone-wrapper drop-target";
    zoneCard.dataset.zoneId = zone.id;
    zoneCard.innerHTML = `
      <div class="zone-top" style="background-image:${cardBackground(zone.imageUrl, zone.id)};">
        <div class="zone-title">${zone.label}</div>
      </div>
      <div class="zone-items"></div>
    `;

    const itemsHolder = zoneCard.querySelector(".zone-items");
    topic.items
      .filter((item) => state.play.placements[item.id] === zone.id)
      .forEach((item) => {
        const status = getItemStatus(topic, item.id);
        itemsHolder.appendChild(buildPlayCard(item, status, "zone-item-card"));
      });

    bindDropTarget(zoneCard, async (itemId) => {
      state.play.placements[itemId] = zone.id;
      const correct = getMappingZoneId(topic, itemId) === zone.id;
      await playDropSound(correct);
      renderPlay();
    });

    els.playZones.appendChild(zoneCard);
  });

  bindDropTarget(els.itemBank, (itemId) => {
    state.play.placements[itemId] = "";
    renderPlay();
  });

  els.scoreText.textContent = `Score: ${getScore(topic)} / ${topic.items.length}`;
}

async function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Image file is required."));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

async function handleItemImagePreview() {
  const file = els.itemImageInput.files[0];
  if (!file) {
    setImagePreview(els.itemImagePreview, "");
    return;
  }

  setImagePreview(els.itemImagePreview, await readFileAsDataURL(file));
}

async function handleZoneImagePreview() {
  const file = els.zoneImageInput.files[0];
  if (!file) {
    setImagePreview(els.zoneImagePreview, "");
    return;
  }

  setImagePreview(els.zoneImagePreview, await readFileAsDataURL(file));
}

async function saveItemFromForm() {
  const draft = getEditorDraft();
  const label = els.itemLabelInput.value.trim();
  const file = els.itemImageInput.files[0];

  if (!label) {
    alert("Item name is required.");
    return;
  }

  if (!file && !state.editor.itemEditId) {
    alert("Item image is required.");
    return;
  }

  let imageUrl = "";
  if (file) {
    imageUrl = await readFileAsDataURL(file);
  }

  if (state.editor.itemEditId) {
    const current = draft.items.find((item) => item.id === state.editor.itemEditId);
    if (!current) return;

    current.label = label;
    if (imageUrl) {
      current.imageUrl = imageUrl;
    }
  } else {
    draft.items.push({
      id: createId("item"),
      label,
      imageUrl,
    });
  }

  closeItemModal();
  resetItemForm();
  renderEditorCards();
  renderMappingWorkspace();
}

async function saveZoneFromForm() {
  const draft = getEditorDraft();
  const label = els.zoneLabelInput.value.trim();
  const file = els.zoneImageInput.files[0];

  if (!label) {
    alert("Drop zone name is required.");
    return;
  }

  let imageUrl = "";
  if (file) {
    imageUrl = await readFileAsDataURL(file);
  }

  if (state.editor.zoneEditId) {
    const current = draft.zones.find((zone) => zone.id === state.editor.zoneEditId);
    if (!current) return;

    current.label = label;
    if (file) {
      current.imageUrl = imageUrl;
    }
  } else {
    draft.zones.push({
      id: createId("zone"),
      label,
      imageUrl,
    });
  }

  closeZoneModal();
  resetZoneForm();
  renderEditorCards();
  renderMappingWorkspace();
}

function validateTopicBeforeSave(draft) {
  if (!draft.title.trim()) {
    alert("Topic title is required.");
    return false;
  }

  if (!draft.items.length || !draft.zones.length) {
    alert("Please add at least one item and one drop zone.");
    return false;
  }

  const allMapped = draft.items.every((item) => !!getMappingZoneId(draft, item.id));
  if (!allMapped) {
    alert("Please map every item to a drop zone in Mapping Preview.");
    return false;
  }

  return true;
}

function openEditor(topicId = "") {
  if (topicId) {
    const topic = getTopicById(topicId);
    if (!topic) return;

    state.editor.mode = "update";
    state.editor.topicId = topic.id;
    state.editor.draft = cloneData(topic);
  } else {
    state.editor.mode = "new";
    state.editor.topicId = null;
    state.editor.draft = {
      id: createId("topic"),
      title: "",
      instruction: "Drag each item to the correct drop zone.",
      details: "",
      items: [],
      zones: [],
      mappings: [],
    };
  }

  resetItemForm();
  resetZoneForm();
  renderEditor();
}

async function saveEditorTopic() {
  const draft = getEditorDraft();
  draft.title = els.topicInput.value.trim();
  draft.instruction = els.instructionInput.value.trim();
  draft.details = els.detailsInput.value.trim();

  if (!validateTopicBeforeSave(draft)) {
    return;
  }

  if (state.editor.mode === "new") {
    state.data.topics.push(cloneData(draft));
  } else {
    const idx = state.data.topics.findIndex((topic) => topic.id === state.editor.topicId);
    if (idx >= 0) {
      state.data.topics[idx] = cloneData(draft);
    }
  }

  try {
    await apiSaveTopics();
    renderHome();
  } catch (err) {
    alert(err.message || "Failed to save JSON file.");
  }
}

async function deleteTopic(topicId) {
  const topic = getTopicById(topicId);
  if (!topic) return;

  if (!confirm(`Delete topic "${topic.title}"?`)) {
    return;
  }

  state.data.topics = state.data.topics.filter((topicItem) => topicItem.id !== topicId);

  try {
    await apiSaveTopics();
    renderHome();
  } catch (err) {
    alert(err.message || "Failed to save JSON file.");
  }
}

function startPlay(topicId) {
  state.play.topicId = topicId;
  state.play.placements = {};
  state.play.layout = "column";
  unlockAudio();
  renderPlay();
}

async function reloadFromJson() {
  try {
    state.data = await apiLoadTopics();
    renderHome();
  } catch (err) {
    alert(err.message || "Failed to reload JSON.");
  }
}

function attachEditorInputSync() {
  els.topicInput.addEventListener("input", () => {
    const draft = getEditorDraft();
    if (draft) draft.title = els.topicInput.value;
  });

  els.instructionInput.addEventListener("input", () => {
    const draft = getEditorDraft();
    if (draft) draft.instruction = els.instructionInput.value;
  });

  els.detailsInput.addEventListener("input", () => {
    const draft = getEditorDraft();
    if (draft) draft.details = els.detailsInput.value;
  });
}

function bindZoomClick(container) {
  container.addEventListener("click", (e) => {
    const btn = e.target.closest('button[data-action="zoom"]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    openImageModal(btn.dataset.imageUrl || "", btn.dataset.title || "Image Preview");
  });
}

function attachEvents() {
  setupAudioUnlockListeners();

  els.newTopicBtn.addEventListener("click", () => openEditor(""));
  els.topicSearchInput.addEventListener("input", () => {
    state.homeSearch = els.topicSearchInput.value;
    renderHome();
  });
  els.cancelEditBtn.addEventListener("click", renderHome);
  els.saveTopicBtn.addEventListener("click", async () => {
    await saveEditorTopic();
  });

  els.openItemModalBtn.addEventListener("click", () => openItemModal(""));
  els.openZoneModalBtn.addEventListener("click", () => openZoneModal(""));
  els.closeItemModalBtn.addEventListener("click", closeItemModal);
  els.closeZoneModalBtn.addEventListener("click", closeZoneModal);

  els.itemImageInput.addEventListener("change", async () => {
    try {
      await handleItemImagePreview();
    } catch (err) {
      alert(err.message || "Failed to preview image.");
    }
  });

  els.zoneImageInput.addEventListener("change", async () => {
    try {
      await handleZoneImagePreview();
    } catch (err) {
      alert(err.message || "Failed to preview image.");
    }
  });

  els.saveItemBtn.addEventListener("click", async () => {
    try {
      await saveItemFromForm();
    } catch (err) {
      alert(err.message || "Failed to save item.");
    }
  });

  els.saveZoneBtn.addEventListener("click", async () => {
    try {
      await saveZoneFromForm();
    } catch (err) {
      alert(err.message || "Failed to save drop zone.");
    }
  });

  els.clearItemBtn.addEventListener("click", resetItemForm);
  els.clearZoneBtn.addEventListener("click", resetZoneForm);

  els.itemsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const draft = getEditorDraft();
    const itemId = btn.dataset.itemId;

    if (btn.dataset.action === "edit-item") {
      openItemModal(itemId);
      return;
    }

    if (btn.dataset.action === "delete-item") {
      draft.items = draft.items.filter((entry) => entry.id !== itemId);
      draft.mappings = draft.mappings.filter((mapping) => mapping.itemId !== itemId);
      if (state.editor.itemEditId === itemId) {
        resetItemForm();
      }
      renderEditorCards();
      renderMappingWorkspace();
    }
  });

  els.zonesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const draft = getEditorDraft();
    const zoneId = btn.dataset.zoneId;

    if (btn.dataset.action === "edit-zone") {
      openZoneModal(zoneId);
      return;
    }

    if (btn.dataset.action === "delete-zone") {
      draft.zones = draft.zones.filter((entry) => entry.id !== zoneId);
      draft.mappings = draft.mappings.filter((mapping) => mapping.zoneId !== zoneId);
      if (state.editor.zoneEditId === zoneId) {
        resetZoneForm();
      }
      renderEditorCards();
      renderMappingWorkspace();
    }
  });

  els.mappingLayoutToggle.addEventListener("click", () => {
    state.mapping.layout = state.mapping.layout === "column" ? "row" : "column";
    els.mappingLayoutToggle.textContent = `Layout: ${state.mapping.layout === "row" ? "Row" : "Column"}`;
    renderMappingWorkspace();
  });

  els.playLayoutToggle.addEventListener("click", () => {
    state.play.layout = state.play.layout === "column" ? "row" : "column";
    renderPlay();
  });

  els.resetPlayBtn.addEventListener("click", () => {
    state.play.placements = {};
    renderPlay();
  });

  els.topicsTableBody.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const topicId = btn.dataset.topicId;

    if (action === "update") {
      openEditor(topicId);
      return;
    }

    if (action === "delete") {
      await deleteTopic(topicId);
      return;
    }

    if (action === "play") {
      startPlay(topicId);
    }
  });

  els.backHomeBtn.addEventListener("click", renderHome);
  els.resetAllBtn.addEventListener("click", async () => {
    await reloadFromJson();
  });

  els.helpBtn.addEventListener("click", () => {
    els.helpModal.classList.remove("hidden");
  });

  els.helpPlayBtn.addEventListener("click", () => {
    els.helpModal.classList.remove("hidden");
  });

  els.closeHelpBtn.addEventListener("click", () => {
    els.helpModal.classList.add("hidden");
  });

  els.closeImageModalBtn.addEventListener("click", closeImageModal);

  [els.helpModal, els.itemModal, els.zoneModal, els.imageModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.add("hidden");
      }
    });
  });

  bindZoomClick(els.itemsGrid);
  bindZoomClick(els.zonesGrid);
  bindZoomClick(els.mappingWorkspace);
  bindZoomClick(els.itemBank);
  bindZoomClick(els.playZones);

  attachEditorInputSync();
}

async function init() {
  try {
    state.data = await apiLoadTopics();
    attachEvents();
    renderHome();
  } catch (err) {
    document.body.innerHTML = `<p style="padding:16px;color:#b91c1c;">Initialization error: ${err.message}</p>`;
  }
}

init();
