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
    layout: "row",
  },
  play: {
    topicId: null,
    placements: {},
    layout: "row",
    completionShown: false,
    hintIndex: 0,
    letterHintIndices: [],
    fixedHintIndices: [],
    wordGame: {
      pool: [],
      slots: [],
      answer: "",
    },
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
  activityTypeInput: document.getElementById("activityTypeInput"),
  activityModeHint: document.getElementById("activityModeHint"),
  instructionInput: document.getElementById("instructionInput"),
  detailsInput: document.getElementById("detailsInput"),
  dragDropEditorSection: document.getElementById("dragDropEditorSections"),
  mappingSection: document.getElementById("mappingSection"),
  wordEditorSection: document.getElementById("wordEditorSection"),
  wordImage1: document.getElementById("wordImage1"),
  wordImage2: document.getElementById("wordImage2"),
  wordImage3: document.getElementById("wordImage3"),
  wordImage4: document.getElementById("wordImage4"),
  wordPreview1: document.getElementById("wordPreview1"),
  wordPreview2: document.getElementById("wordPreview2"),
  wordPreview3: document.getElementById("wordPreview3"),
  wordPreview4: document.getElementById("wordPreview4"),
  wordAnswerInput: document.getElementById("wordAnswerInput"),
  wordHintsInput: document.getElementById("wordHintsInput"),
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
  dragDropPlaySection: document.getElementById("dragDropPlaySection"),
  wordPlaySection: document.getElementById("wordPlaySection"),
  wordPlayImages: document.getElementById("wordPlayImages"),
  wordAnswerSlots: document.getElementById("wordAnswerSlots"),
  wordLettersBank: document.getElementById("wordLettersBank"),
  wordStatusText: document.getElementById("wordStatusText"),
  wordHintBtn: document.getElementById("wordHintBtn"),
  resetWordBtn: document.getElementById("resetWordBtn"),
  imageModal: document.getElementById("imageModal"),
  imageModalContent: document.getElementById("imageModalContent"),
  imageModalTitle: document.getElementById("imageModalTitle"),
  closeImageModalBtn: document.getElementById("closeImageModalBtn"),
  helpModal: document.getElementById("helpModal"),
  closeHelpBtn: document.getElementById("closeHelpBtn"),
  successModal: document.getElementById("successModal"),
  successConfetti: document.getElementById("successConfetti"),
  successEyebrow: document.getElementById("successEyebrow"),
  successTitle: document.getElementById("successTitle"),
  successMessage: document.getElementById("successMessage"),
  nextSuccessBtn: document.getElementById("nextSuccessBtn"),
  closeSuccessBtn: document.getElementById("closeSuccessBtn"),
  hintModal: document.getElementById("hintModal"),
  hintProgressText: document.getElementById("hintProgressText"),
  hintMessage: document.getElementById("hintMessage"),
  hintAnswerLetters: document.getElementById("hintAnswerLetters"),
  closeHintBtn: document.getElementById("closeHintBtn"),
  nextHintBtn: document.getElementById("nextHintBtn"),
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
      activityType: topic.activityType || "drag_drop",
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
      fourPicsWord: {
        images: [
          topic.fourPicsWord?.images?.[0] || "",
          topic.fourPicsWord?.images?.[1] || "",
          topic.fourPicsWord?.images?.[2] || "",
          topic.fourPicsWord?.images?.[3] || "",
        ],
        answer: topic.fourPicsWord?.answer || "",
        hints: Array.isArray(topic.fourPicsWord?.hints) ? topic.fourPicsWord.hints.filter((hint) => !!String(hint).trim()) : [],
      },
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

function getNextTopicId(currentTopicId) {
  const currentIndex = state.data.topics.findIndex((topic) => topic.id === currentTopicId);
  if (currentIndex === -1) return "";
  return state.data.topics[currentIndex + 1]?.id || "";
}

function buildRandomLetterHintIndices(answer) {
  const chars = (answer || "").split("");
  const indices = chars.map((_, index) => index);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, Math.min(2, indices.length));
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

async function playUiToneSequence(steps, volume = 0.1) {
  try {
    const ctx = ensureAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);

    const start = ctx.currentTime;
    steps.forEach((step) => {
      const osc = ctx.createOscillator();
      osc.type = step.type || "triangle";
      osc.frequency.value = step.frequency;
      osc.connect(gain);
      osc.start(start + step.at);
      osc.stop(start + step.at + step.duration);
    });
  } catch (_err) {
    // ignored
  }
}

async function playPickUpSound() {
  await playUiToneSequence(
    [
      { at: 0, duration: 0.06, frequency: 420, type: "triangle" },
      { at: 0.06, duration: 0.08, frequency: 560, type: "triangle" },
    ],
    0.08
  );
}

async function playLetterClickSound() {
  await playUiToneSequence([{ at: 0, duration: 0.06, frequency: 640, type: "sine" }], 0.06);
}

async function playResetSound() {
  await playUiToneSequence(
    [
      { at: 0, duration: 0.08, frequency: 520, type: "sine" },
      { at: 0.09, duration: 0.08, frequency: 420, type: "sine" },
    ],
    0.08
  );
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

function openSuccessModal(title, message) {
  const currentTopic = getPlayTopic();
  const nextTopicId = getNextTopicId(state.play.topicId);
  const isFinalActivity = !nextTopicId;
  els.successEyebrow.textContent = isFinalActivity ? "Congratulations" : "Success";
  els.successTitle.textContent = isFinalActivity ? "All Activities Complete" : title;
  els.successMessage.textContent = isFinalActivity
    ? `You finished the last activity${currentTopic ? `: "${currentTopic.title}"` : ""}.`
    : message;
  els.nextSuccessBtn.dataset.topicId = nextTopicId;
  els.nextSuccessBtn.classList.toggle("hidden", !nextTopicId);
  els.successConfetti.classList.remove("hidden");
  els.successModal.classList.toggle("final-success", isFinalActivity);
  els.successModal.classList.remove("hidden");
}

function closeSuccessModal() {
  els.successModal.classList.add("hidden");
}

function getWordHints(topic) {
  return (topic?.fourPicsWord?.hints || []).filter((hint) => !!String(hint).trim());
}

function syncWordPoolUsageFromSlots() {
  const usage = {};
  state.play.wordGame.slots.forEach((char) => {
    if (!char) return;
    usage[char] = (usage[char] || 0) + 1;
  });

  state.play.wordGame.pool.forEach((entry) => {
    if (usage[entry.char] > 0) {
      entry.used = true;
      usage[entry.char] -= 1;
    } else {
      entry.used = false;
    }
  });
}

function applyLetterHintsToSlots(topic) {
  const answerChars = sanitizeAnswer(topic?.fourPicsWord?.answer || "").split("");
  const hintIndices = state.play.letterHintIndices || [];
  if (!answerChars.length || !hintIndices.length) return;

  state.play.fixedHintIndices = [...hintIndices];
  hintIndices.forEach((answerIndex) => {
    state.play.wordGame.slots[answerIndex] = answerChars[answerIndex];
  });

  syncWordPoolUsageFromSlots();
}

function renderHintModal(topic) {
  const hints = getWordHints(topic);
  const totalSteps = hints.length > 0 ? hints.length : 1;
  const safeIndex = Math.min(state.play.hintIndex, totalSteps - 1);
  state.play.hintIndex = safeIndex;
  els.hintProgressText.textContent = `Hint ${safeIndex + 1} of ${totalSteps}`;
  els.hintMessage.textContent = hints[safeIndex] || "Two correct letters were added to the answer blanks.";
  els.hintAnswerLetters.innerHTML = "";
  els.nextHintBtn.disabled = safeIndex >= totalSteps - 1;
}

function openHintModal() {
  const topic = getPlayTopic();
  if (!topic || topic.activityType !== "4_pics_1_word") return;
  if (!state.play.letterHintIndices.length) {
    state.play.letterHintIndices = buildRandomLetterHintIndices(sanitizeAnswer(topic.fourPicsWord.answer || ""));
  }
  applyLetterHintsToSlots(topic);
  state.play.hintIndex = 0;
  renderPlay();
  renderHintModal(topic);
  els.hintModal.classList.remove("hidden");
}

function closeHintModal() {
  els.hintModal.classList.add("hidden");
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
    els.topicsTableBody.innerHTML = `<tr><td colspan="5">${emptyText}</td></tr>`;
    return;
  }

  els.topicsTableBody.innerHTML = "";
  filteredTopics.forEach((topic) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${topic.title}</td>
      <td><span class="type-chip">${topic.activityType === "4_pics_1_word" ? "4 Pics 1 Word" : "Drag & Drop"}</span></td>
      <td><span class="count-chip">${topic.activityType === "drag_drop" ? topic.items.length : "-"}</span></td>
      <td><span class="count-chip">${topic.activityType === "drag_drop" ? topic.zones.length : "-"}</span></td>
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

function closeBuilderModals() {
  closeItemModal();
  closeZoneModal();
}

function updateActivityModeHint() {
  const draft = getEditorDraft();
  if (!draft) return;

  if (draft.activityType === "4_pics_1_word") {
    els.activityModeHint.textContent =
      "4 Pics 1 Word mode: Drag-and-drop fields and item/zone dialogs are disabled. Upload 4 images, set the answer word, and add optional hints.";
    return;
  }

  els.activityModeHint.textContent =
    "Drag and Drop mode: Configure items, drop zones, and mapping preview.";
}

function toggleEditorSections() {
  const draft = getEditorDraft();
  const isDragDrop = draft.activityType === "drag_drop";
  // Enforce visibility with both class and inline display to avoid CSS-order/cached-style issues.
  els.dragDropEditorSection.classList.toggle("hidden", !isDragDrop);
  els.mappingSection.classList.toggle("hidden", !isDragDrop);
  els.wordEditorSection.classList.toggle("hidden", isDragDrop);
  els.dragDropEditorSection.style.display = isDragDrop ? "grid" : "none";
  els.mappingSection.style.display = isDragDrop ? "block" : "none";
  els.wordEditorSection.style.display = isDragDrop ? "none" : "block";
  if (!isDragDrop) {
    closeBuilderModals();
  }
  updateActivityModeHint();
}

function syncWordEditorFields() {
  const draft = getEditorDraft();
  const images = draft.fourPicsWord.images || ["", "", "", ""];
  setImagePreview(els.wordPreview1, images[0] || "");
  setImagePreview(els.wordPreview2, images[1] || "");
  setImagePreview(els.wordPreview3, images[2] || "");
  setImagePreview(els.wordPreview4, images[3] || "");
  els.wordAnswerInput.value = draft.fourPicsWord.answer || "";
  els.wordHintsInput.value = (draft.fourPicsWord.hints || []).join("\n");
}

function sanitizeAnswer(text) {
  return (text || "").toUpperCase().replace(/\s+/g, "");
}

function parseHints(text) {
  return (text || "")
    .split(/\r?\n/)
    .map((hint) => hint.trim())
    .filter(Boolean);
}

function buildWordPool(answer) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const answerChars = answer.split("");
  const minTotal = Math.max(10, answerChars.length + 4);
  const distractorCount = minTotal - answerChars.length;
  const letters = [...answerChars];
  for (let i = 0; i < distractorCount; i += 1) {
    letters.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
  }
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.map((char, idx) => ({ id: `pool-${idx}-${char}`, char, used: false }));
}

function resetWordGame(topic) {
  const answer = sanitizeAnswer(topic.fourPicsWord.answer || "");
  state.play.wordGame.answer = answer;
  state.play.wordGame.slots = new Array(answer.length).fill("");
  state.play.wordGame.pool = buildWordPool(answer);
}

function openItemModal(itemId = "") {
  const draft = getEditorDraft();
  if (!draft || draft.activityType !== "drag_drop") {
    return;
  }
  resetItemForm();
  if (itemId) {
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
  const draft = getEditorDraft();
  if (!draft || draft.activityType !== "drag_drop") {
    return;
  }
  resetZoneForm();
  if (zoneId) {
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
    playPickUpSound();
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
  els.activityTypeInput.value = draft.activityType || "drag_drop";
  els.instructionInput.value = draft.instruction;
  els.detailsInput.value = draft.details;
  els.mappingLayoutToggle.textContent = `Layout: ${state.mapping.layout === "row" ? "Row" : "Column"}`;
  toggleEditorSections();
  syncWordEditorFields();

  renderEditorCards();
  if (draft.activityType === "drag_drop") {
    renderMappingWorkspace();
  } else {
    els.mappingWorkspace.innerHTML = "";
  }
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
    playPickUpSound();
  });

  return card;
}

function renderWordGame(topic) {
  els.dragDropPlaySection.classList.add("hidden");
  els.wordPlaySection.classList.remove("hidden");
  els.scoreText.classList.add("hidden");
  els.playLayoutToggle.classList.add("hidden");
  els.resetPlayBtn.classList.add("hidden");

  const images = topic.fourPicsWord.images || ["", "", "", ""];
  els.wordPlayImages.innerHTML = images
    .map(
      (img, idx) => `
      <div class="word-image-card">
        <img src="${img || ""}" alt="Word image ${idx + 1}" class="word-image-fit" />
        <button class="icon-mini word-zoom" type="button" data-action="zoom" data-image-url="${img || ""}" data-title="Image ${idx + 1}">
          ${ICONS.zoom}
        </button>
      </div>
    `
    )
    .join("");
  const hints = getWordHints(topic);
  const hasHintContent = hints.length > 0 || sanitizeAnswer(topic.fourPicsWord.answer || "").length > 0;
  els.wordHintBtn.disabled = !hasHintContent;
  setActionButtonLabel(
    els.wordHintBtn,
    '<iconify-icon icon="mdi:lightbulb-on-outline" aria-hidden="true"></iconify-icon>',
    hasHintContent ? "Show Hint" : "No Hint"
  );

  els.wordAnswerSlots.innerHTML = "";
  state.play.wordGame.slots.forEach((char, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `slot-box${state.play.fixedHintIndices.includes(idx) ? " fixed-hint" : ""}`;
    btn.dataset.slotIndex = String(idx);
    btn.textContent = char || "_";
    els.wordAnswerSlots.appendChild(btn);
  });

  els.wordLettersBank.innerHTML = "";
  state.play.wordGame.pool.forEach((entry) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `letter-chip${entry.used ? " used" : ""}`;
    btn.dataset.letterId = entry.id;
    btn.textContent = entry.char;
    btn.disabled = entry.used;
    els.wordLettersBank.appendChild(btn);
  });

  const answer = state.play.wordGame.answer;
  const guess = state.play.wordGame.slots.join("");
  if (guess.length === answer.length && !state.play.wordGame.slots.includes("")) {
    if (guess === answer) {
      els.wordStatusText.textContent = "Correct!";
      els.wordStatusText.className = "score word-correct";
      if (!state.play.completionShown) {
        state.play.completionShown = true;
        openSuccessModal("Correct Answer", `You solved "${topic.title}".`);
      }
    } else {
      els.wordStatusText.textContent = "Try again.";
      els.wordStatusText.className = "score word-wrong";
    }
  } else {
    els.wordStatusText.textContent = "";
    els.wordStatusText.className = "score";
  }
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

  if (topic.activityType === "4_pics_1_word") {
    renderWordGame(topic);
    return;
  }

  els.dragDropPlaySection.classList.remove("hidden");
  els.wordPlaySection.classList.add("hidden");
  els.scoreText.classList.remove("hidden");
  els.playLayoutToggle.classList.remove("hidden");
  els.resetPlayBtn.classList.remove("hidden");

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
  if (topic.items.length > 0 && getScore(topic) === topic.items.length && !state.play.completionShown) {
    state.play.completionShown = true;
    openSuccessModal("Activity Complete", `All items are in the correct drop zones for "${topic.title}".`);
  }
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

async function handleWordImageUpload(index, fileInputEl, previewEl) {
  const draft = getEditorDraft();
  const file = fileInputEl.files[0];
  if (!file) {
    setImagePreview(previewEl, draft.fourPicsWord.images[index] || "");
    return;
  }

  const dataUrl = await readFileAsDataURL(file);
  draft.fourPicsWord.images[index] = dataUrl;
  setImagePreview(previewEl, dataUrl);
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

  if (draft.activityType === "drag_drop") {
    if (!draft.items.length || !draft.zones.length) {
      alert("Please add at least one item and one drop zone.");
      return false;
    }

    const allMapped = draft.items.every((item) => !!getMappingZoneId(draft, item.id));
    if (!allMapped) {
      alert("Please map every item to a drop zone in Mapping Preview.");
      return false;
    }
  }

  if (draft.activityType === "4_pics_1_word") {
    const images = draft.fourPicsWord.images || [];
    const hasAllImages = images.length === 4 && images.every((img) => !!img);
    if (!hasAllImages) {
      alert("Please upload all 4 images for 4 Pics 1 Word.");
      return false;
    }

    const answer = sanitizeAnswer(draft.fourPicsWord.answer || "");
    if (answer.length < 2) {
      alert("Please enter a valid answer word (at least 2 characters).");
      return false;
    }
  }

  return true;
}

function openEditor(topicId = "") {
  state.mapping.layout = "row";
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
      activityType: "drag_drop",
      instruction: "Drag each item to the correct drop zone.",
      details: "",
      items: [],
      zones: [],
      mappings: [],
      fourPicsWord: {
        images: ["", "", "", ""],
        answer: "",
        hints: [],
      },
    };
  }

  resetItemForm();
  resetZoneForm();
  closeBuilderModals();
  renderEditor();
}

async function saveEditorTopic() {
  const draft = getEditorDraft();
  draft.title = els.topicInput.value.trim();
  draft.activityType = els.activityTypeInput.value;
  draft.instruction = els.instructionInput.value.trim();
  draft.details = els.detailsInput.value.trim();
  draft.fourPicsWord.answer = sanitizeAnswer(els.wordAnswerInput.value);
  draft.fourPicsWord.hints = parseHints(els.wordHintsInput.value);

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
  state.play.layout = "row";
  state.play.completionShown = false;
  state.play.hintIndex = 0;
  state.play.letterHintIndices = [];
  state.play.fixedHintIndices = [];
  const topic = getPlayTopic();
  if (topic && topic.activityType === "4_pics_1_word") {
    state.play.letterHintIndices = buildRandomLetterHintIndices(sanitizeAnswer(topic.fourPicsWord.answer || ""));
    resetWordGame(topic);
  }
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

  els.wordHintsInput.addEventListener("input", () => {
    const draft = getEditorDraft();
    if (draft) draft.fourPicsWord.hints = parseHints(els.wordHintsInput.value);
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
  els.activityTypeInput.addEventListener("change", () => {
    const draft = getEditorDraft();
    if (!draft) return;
    draft.activityType = els.activityTypeInput.value;
    if (draft.activityType === "4_pics_1_word" && !draft.instruction) {
      draft.instruction = "Look at 4 images and guess the correct word.";
      els.instructionInput.value = draft.instruction;
    }
    toggleEditorSections();
    renderEditor();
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

  els.wordImage1.addEventListener("change", async () => {
    await handleWordImageUpload(0, els.wordImage1, els.wordPreview1);
  });
  els.wordImage2.addEventListener("change", async () => {
    await handleWordImageUpload(1, els.wordImage2, els.wordPreview2);
  });
  els.wordImage3.addEventListener("change", async () => {
    await handleWordImageUpload(2, els.wordImage3, els.wordPreview3);
  });
  els.wordImage4.addEventListener("change", async () => {
    await handleWordImageUpload(3, els.wordImage4, els.wordPreview4);
  });
  els.wordAnswerInput.addEventListener("input", () => {
    const draft = getEditorDraft();
    if (!draft) return;
    draft.fourPicsWord.answer = sanitizeAnswer(els.wordAnswerInput.value);
    els.wordAnswerInput.value = draft.fourPicsWord.answer;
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

  els.resetPlayBtn.addEventListener("click", async () => {
    state.play.placements = {};
    state.play.completionShown = false;
    closeHintModal();
    await playResetSound();
    renderPlay();
  });

  els.wordLettersBank.addEventListener("click", async (e) => {
    const topic = getPlayTopic();
    if (!topic || topic.activityType !== "4_pics_1_word") return;

    const btn = e.target.closest("button[data-letter-id]");
    if (!btn) return;
    const letterId = btn.dataset.letterId;
    const entry = state.play.wordGame.pool.find((x) => x.id === letterId);
    if (!entry || entry.used) return;

    const emptyIdx = state.play.wordGame.slots.findIndex((x) => x === "");
    if (emptyIdx === -1) return;
    entry.used = true;
    state.play.wordGame.slots[emptyIdx] = entry.char;
    await playLetterClickSound();

    const answer = state.play.wordGame.answer;
    if (!state.play.wordGame.slots.includes("")) {
      await playDropSound(state.play.wordGame.slots.join("") === answer);
    }
    renderPlay();
  });

  els.wordAnswerSlots.addEventListener("click", async (e) => {
    const topic = getPlayTopic();
    if (!topic || topic.activityType !== "4_pics_1_word") return;

    const btn = e.target.closest("button[data-slot-index]");
    if (!btn) return;
    const idx = Number(btn.dataset.slotIndex);
    if (state.play.fixedHintIndices.includes(idx)) return;
    const char = state.play.wordGame.slots[idx];
    if (!char) return;
    state.play.wordGame.slots[idx] = "";
    syncWordPoolUsageFromSlots();
    await playLetterClickSound();
    renderPlay();
  });

  els.resetWordBtn.addEventListener("click", async () => {
    const topic = getPlayTopic();
    if (!topic || topic.activityType !== "4_pics_1_word") return;
    state.play.letterHintIndices = buildRandomLetterHintIndices(sanitizeAnswer(topic.fourPicsWord.answer || ""));
    state.play.fixedHintIndices = [];
    state.play.hintIndex = 0;
    resetWordGame(topic);
    state.play.completionShown = false;
    closeHintModal();
    await playResetSound();
    renderPlay();
  });

  els.wordHintBtn.addEventListener("click", () => {
    const topic = getPlayTopic();
    if (!topic || topic.activityType !== "4_pics_1_word") return;
    openHintModal();
  });

  els.closeHintBtn.addEventListener("click", closeHintModal);
  els.nextHintBtn.addEventListener("click", () => {
    const topic = getPlayTopic();
    if (!topic || topic.activityType !== "4_pics_1_word") return;
    const hints = getWordHints(topic);
    const totalSteps = hints.length > 0 ? hints.length : 1;
    if (state.play.hintIndex >= totalSteps - 1) return;
    state.play.hintIndex += 1;
    renderHintModal(topic);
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

  els.backHomeBtn.addEventListener("click", () => {
    closeHintModal();
    renderHome();
  });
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
  els.nextSuccessBtn.addEventListener("click", () => {
    const topicId = els.nextSuccessBtn.dataset.topicId || "";
    if (!topicId) {
      closeSuccessModal();
      return;
    }
    closeSuccessModal();
    startPlay(topicId);
  });
  els.closeSuccessBtn.addEventListener("click", closeSuccessModal);

  [els.helpModal, els.itemModal, els.zoneModal, els.imageModal, els.successModal, els.hintModal].forEach((modal) => {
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
  bindZoomClick(els.wordPlayImages);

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
