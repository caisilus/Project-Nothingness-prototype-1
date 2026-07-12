const STAGE = { width: 960, height: 600 };

const {
  textFragments,
  scenes,
  containers,
  photoRules,
  endingRules
} = window.LIMBO_CONTENT;

const state = {
  currentScene: "platform",
  unlockedScenes: new Set(["platform"]),
  objectsByScene: {},
  pulledItems: new Set(),
  discoveredTexts: new Set(),
  photos: [],
  triggeredPhotoRules: new Set(),
  frame: { x: 300, y: 214, w: 360, h: 210 },
  collage: createEmptyCollage(),
  nextPhotoNumber: 1,
  toastTimer: null
};

let activeNestedDrag = null;

const els = {
  stage: document.querySelector("#stage"),
  sceneBackground: document.querySelector("#sceneBackground"),
  comicLayer: document.querySelector("#comicLayer"),
  objectLayer: document.querySelector("#objectLayer"),
  cameraFrame: document.querySelector("#cameraFrame"),
  sceneTabs: document.querySelector("#sceneTabs"),
  sceneSubtitle: document.querySelector("#sceneSubtitle"),
  shutterBtn: document.querySelector("#shutterBtn"),
  lastCapture: document.querySelector("#lastCapture"),
  photoList: document.querySelector("#photoList"),
  collagePhotoList: document.querySelector("#collagePhotoList"),
  textPool: document.querySelector("#textPool"),
  photoCount: document.querySelector("#photoCount"),
  collagePhotoCount: document.querySelector("#collagePhotoCount"),
  textCount: document.querySelector("#textCount"),
  modalBackdrop: document.querySelector("#modalBackdrop"),
  modalTitle: document.querySelector("#modalTitle"),
  modalBody: document.querySelector("#modalBody"),
  closeModalBtn: document.querySelector("#closeModalBtn"),
  openCollageBtn: document.querySelector("#openCollageBtn"),
  closeCollageBtn: document.querySelector("#closeCollageBtn"),
  collagePanel: document.querySelector("#collagePanel"),
  clearCollageBtn: document.querySelector("#clearCollageBtn"),
  resolveEndingBtn: document.querySelector("#resolveEndingBtn"),
  endingResult: document.querySelector("#endingResult"),
  resetBtn: document.querySelector("#resetBtn"),
  toast: document.querySelector("#toast")
};

function init() {
  resetSceneObjects();
  render();
  bindEvents();
  setStatus("Наведите кадр на предметы и сделайте фото.");
}

function resetSceneObjects() {
  state.objectsByScene = Object.fromEntries(
    Object.values(scenes).map((scene) => [
      scene.id,
      scene.objects.map((item) => ({ ...item, sceneId: scene.id, fromContainer: null }))
    ])
  );
}

function bindEvents() {
  els.shutterBtn.addEventListener("click", takePhoto);
  els.closeModalBtn.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", (event) => {
    if (event.target === els.modalBackdrop) closeModal();
  });
  els.openCollageBtn.addEventListener("click", openCollage);
  els.closeCollageBtn.addEventListener("click", closeCollage);
  els.clearCollageBtn.addEventListener("click", () => {
    state.collage = createEmptyCollage();
    renderCollage();
    setEnding("");
  });
  els.resolveEndingBtn.addEventListener("click", resolveEnding);
  els.resetBtn.addEventListener("click", resetPrototype);

  els.stage.addEventListener("dragover", (event) => {
    if (event.dataTransfer.types.includes("application/x-nested-item")) {
      event.preventDefault();
      els.stage.classList.add("drag-over");
    }
  });
  els.stage.addEventListener("dragleave", () => els.stage.classList.remove("drag-over"));
  els.stage.addEventListener("drop", handleStageDrop);

  document.querySelectorAll(".collage-slot").forEach((slot) => {
    slot.addEventListener("dragover", handleSlotDragOver);
    slot.addEventListener("dragleave", () => slot.classList.remove("drag-over"));
    slot.addEventListener("drop", handleSlotDrop);
  });

  bindInventoryToggles();
  bindFrameDrag();
}

function bindInventoryToggles() {
  document.querySelectorAll(".panel-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const panel = button.closest(".panel-block");
      const isCollapsed = panel.classList.toggle("collapsed");
      button.setAttribute("aria-expanded", String(!isCollapsed));
    });
  });
}

function bindFrameDrag() {
  let drag = null;
  const grip = els.cameraFrame.querySelector(".camera-grip");

  function startDrag(clientX, clientY) {
    const rect = els.stage.getBoundingClientRect();
    drag = {
      startClientX: clientX,
      startClientY: clientY,
      startX: state.frame.x,
      startY: state.frame.y,
      scaleX: STAGE.width / rect.width,
      scaleY: STAGE.height / rect.height
    };
  }

  function moveDrag(clientX, clientY) {
    if (!drag) return;
    const nextX = drag.startX + (clientX - drag.startClientX) * drag.scaleX;
    const nextY = drag.startY + (clientY - drag.startClientY) * drag.scaleY;
    state.frame.x = clamp(nextX, 0, STAGE.width - state.frame.w);
    state.frame.y = clamp(nextY, 0, STAGE.height - state.frame.h);
    renderFrame();
  }

  grip.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    startDrag(event.clientX, event.clientY);
    drag.pointerId = event.pointerId;
    grip.setPointerCapture(event.pointerId);
  });

  grip.addEventListener("pointermove", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    moveDrag(event.clientX, event.clientY);
  });

  grip.addEventListener("pointerup", (event) => {
    if (drag && drag.pointerId === event.pointerId) {
      grip.releasePointerCapture(event.pointerId);
      drag = null;
    }
  });

  grip.addEventListener("pointercancel", () => {
    drag = null;
  });

  grip.addEventListener("mousedown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    startDrag(event.clientX, event.clientY);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp, { once: true });
  });

  function handleMouseMove(event) {
    moveDrag(event.clientX, event.clientY);
  }

  function handleMouseUp() {
    drag = null;
    document.removeEventListener("mousemove", handleMouseMove);
  }
}

function render() {
  renderSceneTabs();
  renderScene();
  renderFrame();
  renderInventory();
  renderCollage();
}

function renderSceneTabs() {
  els.sceneTabs.innerHTML = "";
  Object.values(scenes).forEach((scene) => {
    if (!state.unlockedScenes.has(scene.id)) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `scene-tab${state.currentScene === scene.id ? " active" : ""}`;
    button.textContent = scene.title;
    button.addEventListener("click", () => {
      state.currentScene = scene.id;
      setStatus(`Сцена: ${scene.title}.`);
      render();
    });
    els.sceneTabs.append(button);
  });
}

function renderScene() {
  const scene = scenes[state.currentScene];
  els.sceneSubtitle.textContent = `${scene.subtitle}: ${scene.title}`;
  els.sceneBackground.className = `scene-background ${scene.backgroundClass}`;
  renderComicBubbles(scene);
  els.objectLayer.innerHTML = "";

  const objects = state.objectsByScene[state.currentScene] || [];
  objects.forEach((object) => {
    const node = createObjectNode(object);
    node.style.left = toPct(object.x, STAGE.width);
    node.style.top = toPct(object.y, STAGE.height);
    node.style.width = toPct(object.w, STAGE.width);
    node.style.height = toPct(object.h, STAGE.height);
    bindSceneObjectDrag(node, object);
    els.objectLayer.append(node);
  });
}

function renderComicBubbles(scene) {
  els.comicLayer.innerHTML = "";
  (scene.comicBubbles || []).forEach((bubble) => {
    const node = document.createElement("div");
    node.className = `comic-bubble ${bubble.align || "left"}`;
    node.style.left = toPct(bubble.x, STAGE.width);
    node.style.top = toPct(bubble.y, STAGE.height);
    node.style.width = toPct(bubble.w, STAGE.width);
    node.style.minHeight = toPct(bubble.h, STAGE.height);

    const speaker = document.createElement("strong");
    speaker.textContent = bubble.speaker;
    const text = document.createElement("p");
    text.textContent = bubble.text;
    node.append(speaker, text);
    els.comicLayer.append(node);
  });
}

function createObjectNode(object) {
  const node = document.createElement("button");
  node.type = "button";
  node.className = `scene-object ${object.sprite}${object.image ? " image-object" : ""}${
    object.modal ? " modal-object" : ""
  }`;
  node.textContent = object.name;
  node.dataset.objectId = object.id;
  if (object.image) {
    node.style.backgroundImage = `url("${object.image}")`;
  }
  return node;
}

function bindSceneObjectDrag(node, object) {
  let drag = null;

  node.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType !== "touch") return;
    event.preventDefault();
    event.stopPropagation();

    const rect = els.stage.getBoundingClientRect();
    drag = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: object.x,
      startY: object.y,
      moved: false,
      scaleX: STAGE.width / rect.width,
      scaleY: STAGE.height / rect.height
    };
    node.classList.add("dragging");
    node.setPointerCapture(event.pointerId);
  });

  node.addEventListener("pointermove", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startClientX;
    const deltaY = event.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < 4) return;

    drag.moved = true;
    object.x = clamp(drag.startX + deltaX * drag.scaleX, 0, STAGE.width - object.w);
    object.y = clamp(drag.startY + deltaY * drag.scaleY, 0, STAGE.height - object.h);
    node.style.left = toPct(object.x, STAGE.width);
    node.style.top = toPct(object.y, STAGE.height);
  });

  node.addEventListener("pointerup", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;

    const wasMoved = drag.moved;
    node.classList.remove("dragging");
    node.releasePointerCapture(event.pointerId);
    drag = null;

    if (wasMoved) {
      setStatus(`Новая позиция: ${object.name}.`);
      return;
    }

    if (object.modal) openContainer(object.modal);
  });

  node.addEventListener("pointercancel", () => {
    node.classList.remove("dragging");
    drag = null;
  });
}

function renderFrame() {
  els.cameraFrame.style.left = toPct(state.frame.x, STAGE.width);
  els.cameraFrame.style.top = toPct(state.frame.y, STAGE.height);
  els.cameraFrame.style.width = toPct(state.frame.w, STAGE.width);
  els.cameraFrame.style.height = toPct(state.frame.h, STAGE.height);
}

function renderInventory() {
  renderPhotos();
  renderCollagePhotos();
  renderTexts();
}

function renderPhotos() {
  els.photoCount.textContent = String(state.photos.length);
  els.photoList.innerHTML = "";
  if (state.photos.length === 0) {
    els.photoList.append(emptyState("Снимков пока нет."));
    return;
  }

  state.photos
    .slice()
    .reverse()
    .forEach((photo) => {
      els.photoList.append(createPhotoCard(photo));
    });
}

function renderCollagePhotos() {
  const collagePhotos = state.photos.filter((photo) => photo.isCollageCandidate);
  els.collagePhotoCount.textContent = String(collagePhotos.length);
  els.collagePhotoList.innerHTML = "";
  if (collagePhotos.length === 0) {
    els.collagePhotoList.append(emptyState("Подходящие фото появятся после сцен с Виолеттой."));
    return;
  }

  collagePhotos
    .slice()
    .reverse()
    .forEach((photo) => {
      els.collagePhotoList.append(createPhotoCard(photo));
    });
}

function createPhotoCard(photo) {
  const card = document.createElement("article");
  card.className = `photo-card draggable-token${photo.isCollageCandidate ? " collage-candidate" : ""}`;
  card.draggable = true;
  card.tabIndex = 0;
  card.dataset.photoId = photo.id;
  card.addEventListener("dragstart", (event) => {
    if (event.target.closest("button")) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData("application/x-photo", photo.id);
    event.dataTransfer.effectAllowed = "copy";
  });

  const img = document.createElement("img");
  img.alt = photo.title;
  img.src = photo.thumbnail;

  const text = document.createElement("div");
  const title = document.createElement("div");
  title.className = "photo-title";
  if (photo.isCollageCandidate) {
    const star = document.createElement("span");
    star.className = "photo-star";
    star.textContent = "★";
    title.append(star, document.createTextNode(` ${photo.title}`));
  } else {
    title.textContent = photo.title;
  }

  const meta = document.createElement("div");
  meta.className = "photo-meta";
  meta.textContent =
    photo.candidateLabel ||
    (photo.capturedNames.length > 0 ? photo.capturedNames.join(", ") : "пустой кадр");
  const actions = document.createElement("div");
  actions.className = "token-actions";
  actions.append(createTokenAction("В фото-слот", () => assignPhotoToCollage(photo.id)));
  text.append(title, meta, actions);

  card.append(img, text);
  return card;
}

function renderTexts() {
  els.textCount.textContent = String(state.discoveredTexts.size);
  els.textPool.innerHTML = "";
  if (state.discoveredTexts.size === 0) {
    els.textPool.append(emptyState("Фрагменты откроются через фото."));
    return;
  }

  [...state.discoveredTexts].forEach((textId) => {
    const fragment = textFragments[textId];
    const token = document.createElement("article");
    token.className = "text-token draggable-token";
    token.draggable = true;
    token.tabIndex = 0;
    token.dataset.textId = textId;
    token.addEventListener("dragstart", (event) => {
      if (event.target.closest("button")) {
        event.preventDefault();
        return;
      }
      event.dataTransfer.setData("application/x-text-fragment", textId);
      event.dataTransfer.effectAllowed = "copy";
    });

    const body = document.createElement("p");
    body.textContent = fragment.body;
    const actions = document.createElement("div");
    actions.className = "token-actions";
    actions.append(
      createTokenAction("В скрытое", () => assignTextToCollage(textId, "secret")),
      createTokenAction("В причину", () => assignTextToCollage(textId, "cause"))
    );
    token.append(body);
    if (fragment.source) {
      const source = document.createElement("div");
      source.className = "text-source";
      source.textContent = fragment.source;
      token.append(source);
    }
    token.append(actions);
    els.textPool.append(token);
  });
}

function createTokenAction(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "token-action";
  button.textContent = label;
  button.addEventListener("pointerdown", (event) => event.stopPropagation());
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return button;
}

function assignTextToCollage(textId, slotId) {
  state.collage[slotId] = textId;
  setEnding("");
  openCollage();
  renderCollage();
  showToast("Фрагмент добавлен в коллаж.");
}

function assignPhotoToCollage(photoId) {
  state.collage.proof = photoId;
  setEnding("");
  openCollage();
  renderCollage();
  showToast("Фото добавлено в коллаж.");
}

function renderCollage() {
  document.querySelectorAll(".collage-slot").forEach((slot) => {
    const slotId = slot.dataset.slot;
    const value = state.collage[slotId];
    slot.classList.toggle("filled", Boolean(value));
    slot.innerHTML = "";

    if (!value) {
      slot.textContent = slot.dataset.type === "photo" ? "Фото" : "Фрагмент текста";
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "slot-content";

    if (slot.dataset.type === "text") {
      const fragment = textFragments[value];
      const title = document.createElement("div");
      title.className = "slot-title";
      title.textContent = fragment.title;
      const body = document.createElement("p");
      body.textContent = fragment.body;
      wrapper.append(title);
      if (fragment.body && fragment.body !== fragment.title) {
        wrapper.append(body);
      }
    } else {
      const photo = state.photos.find((item) => item.id === value);
      const img = document.createElement("img");
      img.alt = photo.title;
      img.src = photo.thumbnail;
      const title = document.createElement("div");
      title.className = "slot-title";
      title.textContent = photo.title;
      wrapper.append(img, title);
    }

    const remove = document.createElement("button");
    remove.className = "slot-remove";
    remove.type = "button";
    remove.textContent = "Убрать";
    remove.addEventListener("click", () => {
      state.collage[slotId] = null;
      renderCollage();
      setEnding("");
    });
    wrapper.append(remove);
    slot.append(wrapper);
  });
}

function takePhoto() {
  const sceneObjects = state.objectsByScene[state.currentScene] || [];
  const captured = sceneObjects.filter((object) => isObjectInFrame(object, state.frame));
  const scene = scenes[state.currentScene];
  const collageObjects = captured.filter((object) => object.collageCandidate);
  const photo = {
    id: `photo_${state.nextPhotoNumber}`,
    title: `Фото ${state.nextPhotoNumber}`,
    sceneId: scene.id,
    capturedIds: captured.map((object) => object.id),
    capturedNames: captured.map((object) => object.name),
    capturedObjects: captured.map((object) => ({ ...object })),
    isCollageCandidate: collageObjects.length > 0,
    candidateLabel: collageObjects.map((object) => object.collageLabel || object.name).join(", "),
    frame: { ...state.frame },
    thumbnail: makeThumbnail(scene, captured, state.frame)
  };

  state.nextPhotoNumber += 1;
  state.photos.push(photo);

  const newTexts = [];
  captured.forEach((object) => {
    if (object.text) {
      const title = discoverText(object.text);
      if (title) newTexts.push(title);
    }
  });

  renderInventory();
  const capturedNames = photo.capturedNames.length ? photo.capturedNames.join(", ") : "ничего";
  setStatus(`В кадре: ${capturedNames}.`);
  if (newTexts.length > 0) {
    showToast(`Открыты фрагменты: ${newTexts.join(", ")}.`);
  }
  checkPhotoRules(photo);
}

function checkPhotoRules(photo) {
  for (const rule of photoRules) {
    if (state.triggeredPhotoRules.has(rule.id)) continue;
    if (!hasAll(photo.capturedIds, rule.requires)) continue;

    state.triggeredPhotoRules.add(rule.id);
    const newTexts = [];
    (rule.grantTexts || []).forEach((textId) => {
      const title = discoverText(textId);
      if (title) newTexts.push(title);
    });

    const unlockedScenes = normalizeList(rule.unlocks);
    unlockedScenes.forEach((sceneId) => state.unlockedScenes.add(sceneId));
    if (rule.currentScene) {
      state.currentScene = rule.currentScene;
    } else if (unlockedScenes.length > 0) {
      state.currentScene = unlockedScenes[0];
    }

    render();
    setStatus(rule.message);
    showToast(
      newTexts.length > 0
        ? `${rule.message} Открыты фрагменты: ${newTexts.join(", ")}.`
        : rule.message
    );
    return;
  }
}

function openContainer(containerId) {
  const container = containers[containerId];
  if (!container) return;
  els.modalTitle.textContent = container.title;
  els.modalBody.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "nested-grid";
  container.items.forEach((item) => {
    const isPulled = state.pulledItems.has(item.id);
    const card = document.createElement("article");
    card.className = `nested-item${isPulled ? " disabled" : ""}`;
    card.draggable = !isPulled;
    card.dataset.itemId = item.id;

    if (!isPulled) {
      card.addEventListener("dragstart", (event) => {
        event.dataTransfer.setData(
          "application/x-nested-item",
          JSON.stringify({ containerId, itemId: item.id })
        );
        event.dataTransfer.effectAllowed = "copyMove";
      });
      card.addEventListener("pointerdown", (event) => beginNestedPointerDrag(event, containerId, item));
    }

    const preview = document.createElement("div");
    preview.className = "nested-preview";
    preview.append(createObjectNode({ ...item, modal: null }));
    const name = document.createElement("div");
    name.className = "nested-name";
    name.textContent = isPulled ? `${item.name} уже на сцене` : item.name;
    card.append(preview, name);
    grid.append(card);
  });

  els.modalBody.append(grid);
  els.modalBackdrop.classList.remove("hidden");
  els.modalBackdrop.setAttribute("aria-hidden", "false");
}

function closeModal() {
  els.modalBackdrop.classList.add("hidden");
  els.modalBackdrop.setAttribute("aria-hidden", "true");
}

function handleStageDrop(event) {
  if (!event.dataTransfer.types.includes("application/x-nested-item")) return;
  event.preventDefault();
  els.stage.classList.remove("drag-over");

  const payload = JSON.parse(event.dataTransfer.getData("application/x-nested-item"));
  const container = containers[payload.containerId];
  const item = container.items.find((entry) => entry.id === payload.itemId);
  if (!item || state.pulledItems.has(item.id)) return;

  const rect = els.stage.getBoundingClientRect();
  const dropX = ((event.clientX - rect.left) / rect.width) * STAGE.width;
  const dropY = ((event.clientY - rect.top) / rect.height) * STAGE.height;
  placeNestedItem(payload.containerId, item, dropX, dropY);
}

function beginNestedPointerDrag(event, containerId, item) {
  if (event.button !== 0 || state.pulledItems.has(item.id)) return;
  event.preventDefault();

  const ghost = createObjectNode({ ...item, modal: null });
  ghost.classList.add("drag-ghost");
  ghost.style.width = `${item.w}px`;
  ghost.style.height = `${item.h}px`;
  document.body.append(ghost);

  activeNestedDrag = {
    containerId,
    item,
    ghost
  };
  moveNestedGhost(event);

  document.addEventListener("pointermove", moveNestedGhost);
  document.addEventListener("pointerup", finishNestedPointerDrag, { once: true });
  document.addEventListener("pointercancel", cancelNestedPointerDrag, { once: true });
}

function moveNestedGhost(event) {
  if (!activeNestedDrag) return;
  activeNestedDrag.ghost.style.left = `${event.clientX}px`;
  activeNestedDrag.ghost.style.top = `${event.clientY}px`;
}

function finishNestedPointerDrag(event) {
  if (!activeNestedDrag) return;
  const { containerId, item } = activeNestedDrag;
  cleanupNestedPointerDrag();

  const rect = els.stage.getBoundingClientRect();
  const insideStage =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;

  if (!insideStage) return;

  const dropX = ((event.clientX - rect.left) / rect.width) * STAGE.width;
  const dropY = ((event.clientY - rect.top) / rect.height) * STAGE.height;
  placeNestedItem(containerId, item, dropX, dropY);
}

function cancelNestedPointerDrag() {
  cleanupNestedPointerDrag();
}

function cleanupNestedPointerDrag() {
  document.removeEventListener("pointermove", moveNestedGhost);
  if (activeNestedDrag?.ghost) activeNestedDrag.ghost.remove();
  activeNestedDrag = null;
}

function placeNestedItem(containerId, item, dropX, dropY) {
  if (state.pulledItems.has(item.id)) return;

  const object = {
    ...item,
    sceneId: state.currentScene,
    fromContainer: containerId,
    x: clamp(dropX - item.w / 2, 0, STAGE.width - item.w),
    y: clamp(dropY - item.h / 2, 0, STAGE.height - item.h)
  };

  state.objectsByScene[state.currentScene].push(object);
  state.pulledItems.add(item.id);
  closeModal();
  renderScene();
  setStatus(`${item.name} теперь на сцене.`);
}

function handleSlotDragOver(event) {
  const slot = event.currentTarget;
  const acceptsText =
    slot.dataset.type === "text" && event.dataTransfer.types.includes("application/x-text-fragment");
  const acceptsPhoto =
    slot.dataset.type === "photo" && event.dataTransfer.types.includes("application/x-photo");

  if (acceptsText || acceptsPhoto) {
    event.preventDefault();
    slot.classList.add("drag-over");
  }
}

function handleSlotDrop(event) {
  const slot = event.currentTarget;
  const slotId = slot.dataset.slot;
  const slotType = slot.dataset.type;
  event.preventDefault();
  slot.classList.remove("drag-over");

  if (slotType === "text") {
    const textId = event.dataTransfer.getData("application/x-text-fragment");
    if (textId) {
      state.collage[slotId] = textId;
      renderCollage();
      setEnding("");
      return;
    }
  }

  if (slotType === "photo") {
    const photoId = event.dataTransfer.getData("application/x-photo");
    if (photoId) {
      state.collage[slotId] = photoId;
      renderCollage();
      setEnding("");
    }
  }
}

function openCollage() {
  els.collagePanel.classList.remove("hidden");
  els.collagePanel.setAttribute("aria-hidden", "false");
  renderCollage();
}

function closeCollage() {
  els.collagePanel.classList.add("hidden");
  els.collagePanel.setAttribute("aria-hidden", "true");
}

function resolveEnding() {
  const photo = state.photos.find((item) => item.id === state.collage.proof);
  if (!state.collage.secret || !state.collage.cause || !photo) {
    setEnding(
      "История не собрана",
      "В коллаже должны быть два текстовых фрагмента и одно фото."
    );
    return;
  }

  const matched = endingRules.find((rule) => {
    const textMatch = Object.entries(rule.textSlots).every(
      ([slot, textId]) => state.collage[slot] === textId
    );
    return textMatch && hasAll(photo.capturedIds, rule.photoContains);
  });

  if (matched) {
    setEnding(matched.title, matched.body);
    showToast(matched.title);
  } else {
    setEnding(
      "Концовка: неполная история",
      "Факты есть, но причинная связь пока не складывается. Лимб удерживает героя."
    );
  }
}

function setEnding(title, body = "") {
  if (!title) {
    els.endingResult.textContent = "";
    return;
  }

  els.endingResult.innerHTML = "";
  const strong = document.createElement("strong");
  strong.textContent = title;
  const text = document.createElement("p");
  text.textContent = body;
  els.endingResult.append(strong, text);
}

function resetPrototype() {
  state.currentScene = "platform";
  state.unlockedScenes = new Set(["platform"]);
  state.pulledItems = new Set();
  state.discoveredTexts = new Set();
  state.photos = [];
  state.triggeredPhotoRules = new Set();
  state.frame = { x: 300, y: 214, w: 360, h: 210 };
  state.collage = createEmptyCollage();
  state.nextPhotoNumber = 1;
  resetSceneObjects();
  setEnding("");
  render();
  setStatus("Прототип сброшен.");
}

function isObjectInFrame(object, frame) {
  const centerX = object.x + object.w / 2;
  const centerY = object.y + object.h / 2;
  return (
    centerX >= frame.x &&
    centerX <= frame.x + frame.w &&
    centerY >= frame.y &&
    centerY <= frame.y + frame.h
  );
}

function makeThumbnail(scene, objects, frame) {
  if (objects.length === 1 && objects[0].image) {
    return objects[0].image;
  }

  const width = 320;
  const height = 214;
  const rects = objects
    .map((object) => {
      const x = ((object.x - frame.x) / frame.w) * width;
      const y = ((object.y - frame.y) / frame.h) * height;
      const w = (object.w / frame.w) * width;
      const h = (object.h / frame.h) * height;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(
        1
      )}" height="${h.toFixed(1)}" rx="6" fill="${object.color}" stroke="#f5efe4" stroke-width="2"/><text x="${(
        x +
        w / 2
      ).toFixed(1)}" y="${(y + h / 2).toFixed(
        1
      )}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="#171411">${escapeXml(
        object.name
      )}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${scene.photoBg}"/>
    <rect x="10" y="10" width="${width - 20}" height="${
      height - 20
    }" fill="none" stroke="rgba(245,239,228,0.26)" stroke-width="2"/>
    ${rects}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function emptyState(text) {
  const node = document.createElement("div");
  node.className = "empty-state";
  node.textContent = text;
  return node;
}

function createEmptyCollage() {
  return { secret: null, cause: null, proof: null };
}

function discoverText(textId) {
  if (!textFragments[textId] || state.discoveredTexts.has(textId)) return null;
  state.discoveredTexts.add(textId);
  return textFragments[textId].title;
}

function normalizeList(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function setStatus(message) {
  els.lastCapture.textContent = message;
}

function showToast(message) {
  window.clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  state.toastTimer = window.setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 3200);
}

function hasAll(source, required) {
  return required.every((id) => source.includes(id));
}

function toPct(value, max) {
  return `${(value / max) * 100}%`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

init();
