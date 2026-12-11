import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COMPONENT_CATEGORIES, COMPONENTS, SOLDERING_STEPS } from './data/components.js';
import { buildCadInspectorScene } from './scene/cadDroneAdapter.js';

// ===== 1. Khởi tạo Three.js Scene, Camera, Renderer =====
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const DEFAULT_INSPECT_CAM = new THREE.Vector3(118, 112, 144);
const DEFAULT_INSPECT_TGT = new THREE.Vector3(0, 4, 0);

const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.05, 1500);
camera.position.copy(DEFAULT_INSPECT_CAM);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  logarithmicDepthBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
container.appendChild(renderer.domElement);

// Môi trường phản xạ phòng Lab dịu mắt, không chói
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.42;
roomEnv.dispose();
pmremGenerator.dispose();

// ===== 2. Ánh sáng Studio dịu mắt =====
const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0xcbd5e1, 0.68);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xf8fafc, 0.78);
keyLight.position.set(80, 145, 95);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.bias = -0.0005;
keyLight.shadow.camera.near = 10;
keyLight.shadow.camera.far = 380;
const sd = 120;
keyLight.shadow.camera.left = -sd;
keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd;
keyLight.shadow.camera.bottom = -sd;
keyLight.shadow.camera.updateProjectionMatrix();
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.42);
fillLight.position.set(-80, 65, -70);
scene.add(fillLight);

const bottomLight = new THREE.DirectionalLight(0xfef3c7, 0.25);
bottomLight.position.set(0, -80, 40);
scene.add(bottomLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.zoomToCursor = true;
controls.screenSpacePanning = true;
controls.zoomSpeed = 1.15;
controls.minDistance = 0.5;
controls.maxDistance = 360;
controls.target.copy(DEFAULT_INSPECT_TGT);
controls.update();

// ===== 3. Dựng Scene Mô hình Drone 3D (/xw_drone.glb) =====
const inspectRoot = new THREE.Group();
const gridHelper = new THREE.GridHelper(600, 60, 0xd4dde7, 0xdfe6ee);
gridHelper.position.y = -20;
inspectRoot.add(gridHelper);

const cadShadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(320, 320),
  new THREE.ShadowMaterial({ opacity: 0.11 })
);
cadShadowPlane.rotation.x = -Math.PI / 2;
cadShadowPlane.position.y = -19.8;
cadShadowPlane.receiveShadow = true;
inspectRoot.add(cadShadowPlane);

let selectedId = null;
let xrayMode = false;
let explodeStep = 0; // 0 = assembled, 1 = all layers separated, 2 = separated + all component names clickable
let explodeTarget = 0;
let explodeCurrent = 0;

function applyDimmingState() {
  drone.setFocusDimming(selectedId, xrayMode);
  cadShadowPlane.material.opacity = (selectedId || xrayMode) ? 0.03 : 0.11;
}

const loadingBadge = document.getElementById('glb-loading-badge');
const calloutSvg = document.getElementById('callout-svg');
const calloutLayer = document.getElementById('callout-layer');
const calloutNodes = [];
const SVG_NS = 'http://www.w3.org/2000/svg';
const _projVec = new THREE.Vector3();
const _centerProj = new THREE.Vector3();
const XRAY_SOLID_IDS = new Set([
  'MPU1', 'U1', 'CAPS_PWR', 'U2', 'LED1', 'VDIV', 'Q1', 'Q2', 'Q3', 'Q4', 'H3', 'U7_U10',
]);

function initCallouts() {
  if (!calloutSvg || !calloutLayer) return;
  calloutSvg.innerHTML = '';
  calloutLayer.innerHTML = '';
  calloutNodes.length = 0;

  drone.componentAnchors.forEach((anchor) => {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('class', 'callout-line');
    line.setAttribute('stroke', anchor.color);

    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('class', 'callout-dot');
    dot.setAttribute('r', '3.5');
    dot.setAttribute('fill', anchor.color);

    calloutSvg.appendChild(line);
    calloutSvg.appendChild(dot);

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'callout-pill';
    el.innerHTML = `<span class="cp-dot" style="background:${anchor.color}"></span><span>${anchor.label}</span>`;

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectComponent(anchor.id, false);
    });
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      selectComponent(anchor.id, true);
    });
    el.addEventListener('pointerenter', () => {
      line.classList.add('is-hover');
      dot.classList.add('is-hover');
    });
    el.addEventListener('pointerleave', () => {
      line.classList.remove('is-hover');
      dot.classList.remove('is-hover');
    });

    calloutLayer.appendChild(el);
    calloutNodes.push({
      anchor,
      el,
      line,
      dot,
      pw: 0,
      ph: 0,
      ax: 0,
      ay: 0,
      lx: 0,
      ly: 0,
      visible: true,
    });
  });
}

function updateCallouts() {
  if (explodeStep !== 2 || !drone.ready || !calloutNodes.length) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;

  _centerProj.set(0, 4, 0).project(camera);
  const cx = (_centerProj.x * 0.5 + 0.5) * w;
  const cy = (-_centerProj.y * 0.5 + 0.5) * h;

  const visibleItems = [];
  for (const item of calloutNodes) {
    const { anchor, el, line, dot } = item;
    _projVec.set(
      anchor.basePos[0],
      anchor.basePos[1] + explodeCurrent * anchor.offsetY,
      anchor.basePos[2]
    ).project(camera);

    if (_projVec.z > 1) {
      item.visible = false;
      el.style.display = 'none';
      line.style.display = 'none';
      dot.style.display = 'none';
      continue;
    }

    item.visible = true;
    el.style.display = 'inline-flex';
    line.style.display = '';
    dot.style.display = '';

    if (!item.pw) {
      item.pw = el.offsetWidth || 110;
      item.ph = el.offsetHeight || 24;
    }

    const ax = (_projVec.x * 0.5 + 0.5) * w;
    const ay = (-_projVec.y * 0.5 + 0.5) * h;
    item.ax = ax;
    item.ay = ay;

    // Blend outward screen vector from drone center with anchor's fanDir
    let dx = ax - cx;
    let dy = ay - cy;
    const rawLen = Math.hypot(dx, dy);
    if (rawLen > 1) {
      dx /= rawLen;
      dy /= rawLen;
    } else {
      dx = anchor.fanDir[0];
      dy = anchor.fanDir[1];
    }
    const fLen = Math.hypot(anchor.fanDir[0], anchor.fanDir[1]) || 1;
    let vx = dx * 0.45 + (anchor.fanDir[0] / fLen) * 0.55;
    let vy = dy * 0.45 + (anchor.fanDir[1] / fLen) * 0.55;
    const vLen = Math.hypot(vx, vy) || 1;
    vx /= vLen;
    vy /= vLen;

    const isOuter =
      anchor.id === 'BOARD1' ||
      anchor.id === 'BAT' ||
      anchor.id.startsWith('M_');
    const pushDist = isOuter ? 48 : Math.max(96, Math.min(168, 175 - rawLen * 0.35));
    item.lx = ax + vx * pushDist;
    item.ly = ay + vy * pushDist;

    const isSelected = selectedId === anchor.id;
    const isDimmed = selectedId
      ? !isSelected
      : (xrayMode && !XRAY_SOLID_IDS.has(anchor.id));

    el.classList.toggle('is-selected', isSelected);
    el.classList.toggle('is-dimmed', isDimmed);
    line.classList.toggle('is-selected', isSelected);
    line.classList.toggle('is-dimmed', isDimmed);
    dot.classList.toggle('is-dimmed', isDimmed);

    visibleItems.push(item);
  }

  // 8 iterations of 2D AABB repulsion so pills stack cleanly with zero overlap
  const padX = 8;
  const padY = 6;
  for (let iter = 0; iter < 8; iter++) {
    for (let i = 0; i < visibleItems.length; i++) {
      const a = visibleItems[i];
      for (let j = i + 1; j < visibleItems.length; j++) {
        const b = visibleItems[j];
        const minDx = (a.pw + b.pw) * 0.5 + padX;
        const minDy = (a.ph + b.ph) * 0.5 + padY;
        const dx = b.lx - a.lx;
        const dy = b.ly - a.ly;
        const ox = minDx - Math.abs(dx);
        const oy = minDy - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (oy <= ox * 1.4) {
            const s = dy >= 0 ? 1 : -1;
            a.ly -= s * oy * 0.5;
            b.ly += s * oy * 0.5;
          } else {
            const s = dx >= 0 ? 1 : -1;
            a.lx -= s * ox * 0.5;
            b.lx += s * ox * 0.5;
          }
        }
      }
    }
    for (const item of visibleItems) {
      const halfW = item.pw * 0.5;
      const halfH = item.ph * 0.5;
      item.lx = Math.max(14 + halfW, Math.min(w - 14 - halfW, item.lx));
      item.ly = Math.max(56 + halfH, Math.min(h - 14 - halfH, item.ly));
    }
  }

  for (const item of visibleItems) {
    item.el.style.transform = `translate3d(${(item.lx - item.pw * 0.5).toFixed(1)}px, ${(item.ly - item.ph * 0.5).toFixed(1)}px, 0)`;
    item.line.setAttribute('x1', item.ax.toFixed(1));
    item.line.setAttribute('y1', item.ay.toFixed(1));
    item.line.setAttribute('x2', item.lx.toFixed(1));
    item.line.setAttribute('y2', item.ly.toFixed(1));
    item.dot.setAttribute('cx', item.ax.toFixed(1));
    item.dot.setAttribute('cy', item.ay.toFixed(1));
  }
}

const drone = buildCadInspectorScene(
  () => {
    loadingBadge?.classList.add('hidden');
    initCallouts();
    drone.setExplode(explodeCurrent);
    applyDimmingState();
  },
  () => {
    if (loadingBadge) loadingBadge.textContent = '⚠️ Không tải được /xw_drone.glb';
  }
);
inspectRoot.add(drone.root);
scene.add(inspectRoot);

let camTween = null;
function flyCameraTo(targetPos, camPos, durationMs = 520) {
  camTween = {
    startTime: performance.now(),
    duration: durationMs,
    fromPos: camera.position.clone(),
    toPos: camPos.clone(),
    fromTarget: controls.target.clone(),
    toTarget: targetPos.clone(),
  };
}
controls.addEventListener('start', () => { camTween = null; });

// ===== 4. Logic Drawer & Chọn linh kiện + Làm mờ =====
const inspectLeftDrawer = document.getElementById('left-sidebar-inspect');
const inspectRightDrawer = document.getElementById('right-sidebar-inspect');
const btnToggleInspectLeft = document.getElementById('btn-toggle-inspect-left');

function setInspectDrawer(side, open) {
  const el = side === 'left' ? inspectLeftDrawer : inspectRightDrawer;
  const btn = side === 'left' ? btnToggleInspectLeft : null;
  if (!el) return;
  el.classList.toggle('cad-collapsed', !open);
  if (btn) btn.classList.toggle('active', open);
  if (side === 'left') document.body.classList.toggle('left-drawer-open', open);
}

btnToggleInspectLeft?.addEventListener('click', () => {
  setInspectDrawer('left', inspectLeftDrawer.classList.contains('cad-collapsed'));
});
document.getElementById('btn-close-inspect-left')?.addEventListener('click', () => setInspectDrawer('left', false));

let activeOutline = null;
function highlightComponent(id) {
  if (activeOutline) {
    scene.remove(activeOutline);
    activeOutline.geometry.dispose();
    activeOutline = null;
  }

  const activeTraces = id && COMPONENTS[id] ? COMPONENTS[id].traces : [];
  drone.highlightTraces(activeTraces, 1.8);

  if (!id) return;
  const box = drone.getComponentBox(id);
  if (box) {
    const helper = new THREE.Box3Helper(box, 0x0284c7);
    scene.add(helper);
    activeOutline = helper;
  }
}

function clearSelection() {
  selectedId = null;
  applyDimmingState();
  highlightComponent(null);
  document.querySelectorAll('.comp-item').forEach((el) => el.classList.remove('selected'));
  document.getElementById('inspector-detail').classList.add('hidden');
  document.getElementById('inspector-empty').classList.remove('hidden');
  setInspectDrawer('right', false);
}

function selectComponent(id, autoFocus = false) {
  const comp = COMPONENTS[id];
  if (!comp) return;
  selectedId = id;
  if (comp.needsUnderView && explodeStep === 0) applyExplodeStep(1);

  setInspectDrawer('right', true);

  document.querySelectorAll('.comp-item').forEach((el) => {
    el.classList.toggle('selected', el.dataset.id === id);
  });
  document.getElementById('inspector-empty').classList.add('hidden');
  document.getElementById('inspector-detail').classList.remove('hidden');
  document.getElementById('det-ref').textContent = comp.ref;
  document.getElementById('det-pkg').textContent = comp.pkg;
  document.getElementById('det-name').textContent = comp.name;
  document.getElementById('det-role').textContent = comp.role;
  document.getElementById('det-pins').innerHTML = comp.pins
    .map(([pin, sig, dest]) => `<tr><td>${pin}</td><td>${sig}</td><td>${dest}</td></tr>`)
    .join('');
  document.getElementById('det-solder-tips').innerHTML = comp.tips.map((t) => `<li>${t}</li>`).join('');
  document.getElementById('det-code').textContent = comp.code;
  const openCodeBtn = document.getElementById('btn-open-full-code');
  if (openCodeBtn) {
    openCodeBtn.dataset.file = comp.codeFile || 'XW-Drone.ino';
    openCodeBtn.textContent = `💻 Xem toàn bộ ${openCodeBtn.dataset.file} trong Code Drone →`;
  }

  applyDimmingState();
  highlightComponent(id);
  if (autoFocus) {
    const pose = drone.getComponentFocusPose(id, comp.focus, explodeTarget - explodeCurrent);
    if (pose) flyCameraTo(pose.target, pose.camPos, 460);
  }
}

document.getElementById('btn-close-inspect-right')?.addEventListener('click', () => clearSelection());
document.getElementById('btn-clear-selection')?.addEventListener('click', () => clearSelection());

// ===== 5. Raycasting Click / Hover trên mô hình 3D =====
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tooltip = document.getElementById('hover-tooltip');
let pointerDownPos = { x: 0, y: 0 };

function getHitComponent(event) {
  if (!drone.ready) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(drone.root.children, true);
  let fallback = null;
  for (const h of hits) {
    let vis = true;
    let p = h.object;
    while (p) {
      if (!p.visible) { vis = false; break; }
      p = p.parent;
    }
    if (!vis) continue;
    const cid = h.object.userData?.componentId;
    if (!cid) continue;
    // Pass straight through dimmed/ghosted meshes (like ESP32 over MPU)
    if (!h.object.userData.isDimmed) {
      return { id: cid, point: h.point };
    }
    if (!fallback && !xrayMode) {
      fallback = { id: cid, point: h.point };
    }
  }
  return fallback;
}

renderer.domElement.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointermove', (e) => {
  if (explodeStep === 2) {
    tooltip.classList.add('hidden');
    const hit = getHitComponent(e);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    return;
  }
  const hit = getHitComponent(e);
  if (hit && COMPONENTS[hit.id]) {
    const c = COMPONENTS[hit.id];
    renderer.domElement.style.cursor = 'pointer';
    tooltip.innerHTML = `<span class="tt-ref">${c.ref}</span> <strong>${c.name}</strong>`;
    tooltip.style.left = `${e.clientX + 14}px`;
    tooltip.style.top = `${e.clientY + 14}px`;
    tooltip.classList.remove('hidden');
  } else {
    renderer.domElement.style.cursor = 'grab';
    tooltip.classList.add('hidden');
  }
});
renderer.domElement.addEventListener('pointerleave', () => tooltip.classList.add('hidden'));
renderer.domElement.addEventListener('click', (e) => {
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) return;
  const hit = getHitComponent(e);
  if (hit) selectComponent(hit.id, false);
  else if (selectedId) clearSelection();
});
renderer.domElement.addEventListener('dblclick', (e) => {
  const hit = getHitComponent(e);
  if (hit) {
    selectComponent(hit.id, true);
  } else {
    if (selectedId) clearSelection();
    applyExplodeStep(explodeStep + 1);
  }
});

// ===== 6. Danh sách linh kiện & Tiến độ hàn =====
const compListEl = document.getElementById('component-list');
const searchInput = document.getElementById('part-search');
function renderComponentList(filter = '') {
  const q = filter.trim().toLowerCase();
  compListEl.innerHTML = '';
  COMPONENT_CATEGORIES.forEach((cat) => {
    const items = Object.values(COMPONENTS).filter((c) => {
      if (c.category !== cat.id) return false;
      if (!q) return true;
      return `${c.ref} ${c.name} ${c.badge} ${c.pkg} ${c.pins.flat().join(' ')}`.toLowerCase().includes(q);
    });
    if (!items.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'cat-header';
    hdr.textContent = cat.label;
    compListEl.appendChild(hdr);
    items.forEach((c) => {
      const row = document.createElement('div');
      row.className = `comp-item${selectedId === c.id ? ' selected' : ''}`;
      row.dataset.id = c.id;
      row.innerHTML = `<div class="left"><span class="comp-ref">${c.ref}</span><span class="comp-title" title="${c.name}">${c.name}</span></div><span class="comp-pin-badge">${c.badge}</span>`;
      row.addEventListener('click', () => selectComponent(c.id, true));
      compListEl.appendChild(row);
    });
  });
}
searchInput.addEventListener('input', (e) => renderComponentList(e.target.value));
renderComponentList();

const STORAGE_KEY = 'xw_drone_solder_checklist_v1';
let checkedSteps = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
function renderChecklist() {
  const wrap = document.getElementById('checklist-items');
  wrap.innerHTML = '';
  SOLDERING_STEPS.forEach((step) => {
    const isDone = checkedSteps.has(step.id);
    const card = document.createElement('div');
    card.className = `check-card${isDone ? ' done' : ''}`;
    card.innerHTML = `<div class="check-top"><input type="checkbox" ${isDone ? 'checked' : ''} /><div><div class="check-title">${step.title}</div><div class="check-desc">${step.desc}</div></div></div>`;
    const chk = card.querySelector('input');
    chk.addEventListener('click', (e) => {
      e.stopPropagation();
      if (chk.checked) checkedSteps.add(step.id); else checkedSteps.delete(step.id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...checkedSteps]));
      renderChecklist();
    });
    card.addEventListener('click', () => {
      if (step.explode > 0 && explodeStep === 0) applyExplodeStep(1);
      selectComponent(step.focusId, true);
    });
    wrap.appendChild(card);
  });
  document.getElementById('checklist-progress-label').textContent = `${checkedSteps.size} / ${SOLDERING_STEPS.length} bước`;
  document.getElementById('checklist-progress-fill').style.width = `${(checkedSteps.size / SOLDERING_STEPS.length) * 100}%`;
}
renderChecklist();

document.querySelectorAll('.stab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.stab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.stab-content').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// ===== 7. Tách lớp 3 bước & Chế độ đường mạch =====
const btnExplodeStep = document.getElementById('btn-explode-step');
function setExplode(ratio) {
  explodeTarget = Math.max(0, Math.min(1, ratio));
}
function applyExplodeStep(step) {
  explodeStep = step % 3;
  const showCallouts = explodeStep === 2;
  calloutSvg?.classList.toggle('hidden', !showCallouts);
  calloutLayer?.classList.toggle('hidden', !showCallouts);
  if (showCallouts) tooltip.classList.add('hidden');

  if (explodeStep === 0) {
    setExplode(0);
    if (btnExplodeStep) {
      btnExplodeStep.textContent = '🧩';
      btnExplodeStep.title = 'Tách lớp (hoặc nhấp đúp vùng trống)';
      btnExplodeStep.className = 'fab-icon-btn';
    }
  } else if (explodeStep === 1) {
    setExplode(1);
    if (btnExplodeStep) {
      btnExplodeStep.textContent = '🏷️';
      btnExplodeStep.title = 'Hiện tên linh kiện (nhấp đúp vùng trống)';
      btnExplodeStep.className = 'fab-icon-btn step-1';
    }
  } else {
    setExplode(1);
    if (btnExplodeStep) {
      btnExplodeStep.textContent = '🔄';
      btnExplodeStep.title = 'Thu gọn lại (nhấp đúp vùng trống)';
      btnExplodeStep.className = 'fab-icon-btn step-2';
    }
  }
}

btnExplodeStep?.addEventListener('click', () => applyExplodeStep(explodeStep + 1));

const btnXrayMode = document.getElementById('btn-xray-mode');
function toggleXrayMode(forceState) {
  xrayMode = typeof forceState === 'boolean' ? forceState : !xrayMode;
  btnXrayMode?.classList.toggle('active', xrayMode);
  applyDimmingState();
}
btnXrayMode?.addEventListener('click', () => toggleXrayMode());

const btnTraceStyle = document.getElementById('btn-trace-style');
let traceStyle = 'vivid';
btnTraceStyle?.addEventListener('click', () => {
  traceStyle = traceStyle === 'vivid' ? 'copper' : 'vivid';
  drone.setTraceStyle(traceStyle);
  if (traceStyle === 'vivid') {
    btnTraceStyle.title = 'Đường mạch: Rõ nét (bấm để đổi sang Đồng thật)';
    btnTraceStyle.classList.add('active');
  } else {
    btnTraceStyle.title = 'Đường mạch: Đồng thật (bấm để đổi sang Rõ nét)';
    btnTraceStyle.classList.remove('active');
  }
});

document.getElementById('btn-reset-view')?.addEventListener('click', () => {
  xrayMode = false;
  btnXrayMode?.classList.remove('active');
  clearSelection();
  applyExplodeStep(0);
  flyCameraTo(DEFAULT_INSPECT_TGT, DEFAULT_INSPECT_CAM);
});
document.getElementById('btn-focus-selected')?.addEventListener('click', () => { if (selectedId) selectComponent(selectedId, true); });
document.querySelectorAll('.qp-btn').forEach((btn) => btn.addEventListener('click', () => selectComponent(btn.dataset.select, true)));

window.addEventListener('keydown', (e) => {
  if (document.activeElement === searchInput) return;
  if (e.key === 'x' || e.key === 'X') {
    toggleXrayMode();
  } else if (e.key === 'Escape' && selectedId) {
    clearSelection();
  } else if (e.key === 'r' || e.key === 'R') {
    xrayMode = false;
    btnXrayMode?.classList.remove('active');
    clearSelection();
    applyExplodeStep(0);
    flyCameraTo(DEFAULT_INSPECT_TGT, DEFAULT_INSPECT_CAM);
  }
});

// ===== 8. Resize & Vòng lặp Render 60fps =====
function handleResize() {
  if (!container.clientWidth || !container.clientHeight) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}
window.addEventListener('resize', handleResize);
handleResize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  if (camTween) {
    const t = Math.min(1, (performance.now() - camTween.startTime) / camTween.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, ease);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, ease);
    if (t >= 1) camTween = null;
  }

  explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 8);
  drone.setExplode(explodeCurrent);

  if (activeOutline && selectedId) {
    const box = drone.getComponentBox(selectedId);
    if (box) activeOutline.box.copy(box);
  }

  if (selectedId && COMPONENTS[selectedId]) {
    const pulse = 1.4 + Math.sin(elapsed * 5) * 0.6;
    drone.highlightTraces(COMPONENTS[selectedId].traces, pulse);
  }

  controls.update();
  updateCallouts();
  renderer.render(scene, camera);
}

// ===== 9. Chế độ Sơ đồ đi dây (Schematic) & Full Code Drone =====
const viewSchematic = document.getElementById('view-schematic');
const viewCode = document.getElementById('view-code');
const navBtns = document.querySelectorAll('.nav-mode-btn');
let currentMainView = '3d';

function switchMainView(view) {
  currentMainView = view;
  navBtns.forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  viewSchematic?.classList.toggle('hidden', view !== 'schematic');
  viewCode?.classList.toggle('hidden', view !== 'code');
  document.body.classList.toggle('subview-active', view !== '3d');

  if (view !== '3d') {
    setInspectDrawer('left', false);
    setInspectDrawer('right', false);
    tooltip?.classList.add('hidden');
  } else {
    handleResize();
  }

  if (view === 'schematic') fitSchematicToStage();
  if (view === 'code') ensureFirmwareLoaded();
}

navBtns.forEach((btn) => {
  btn.addEventListener('click', () => switchMainView(btn.dataset.view));
});
document.getElementById('btn-sch-to-code')?.addEventListener('click', () => switchMainView('code'));
document.getElementById('btn-code-to-sch')?.addEventListener('click', () => switchMainView('schematic'));
document.getElementById('btn-open-full-code')?.addEventListener('click', (e) => {
  const targetFile = e.currentTarget.dataset.file || 'XW-Drone.ino';
  switchMainView('code');
  ensureFirmwareLoaded().then(() => selectFirmwareFile(targetFile));
});

// --- Interactive Schematic Pan & Zoom ---
const schStage = document.getElementById('sch-stage');
const schCanvas = document.getElementById('sch-canvas');
const schImg = document.getElementById('sch-img');
const schZoomLabel = document.getElementById('sch-zoom-label');
const schHighlight = document.getElementById('sch-highlight');
const schState = { scale: 1, tx: 0, ty: 0, dragging: false, sx: 0, sy: 0, activeBlock: 'all' };

// Normalized [x%, y%, w%, h%] boxes on SCH_XW_Z1_V2.0
const SCH_BLOCKS = {
  BOARD1: [11, 7, 25, 54],
  MPU1: [33, 14, 11, 22],
  H3: [29, 36, 7.5, 11.5],
  U1: [7, 62, 28, 33],
  VDIV: [2, 10, 11, 19],
  Q4: [46, 5, 24, 38],
  Q1: [72, 5, 25, 38],
  Q3: [46, 42, 24, 32],
  Q2: [72, 42, 25, 32],
};

function applySchTransform(smooth = false) {
  if (!schCanvas) return;
  schCanvas.style.transition = smooth ? 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
  schCanvas.style.transform = `translate3d(${schState.tx}px, ${schState.ty}px, 0) scale(${schState.scale})`;
  if (schZoomLabel) schZoomLabel.textContent = `${Math.round(schState.scale * 100)}%`;
}

function fitSchematicToStage() {
  if (!schStage || !schImg) return;
  const sw = schStage.clientWidth;
  const sh = schStage.clientHeight;
  const iw = schImg.naturalWidth || 3200;
  const ih = schImg.naturalHeight || 2263;
  if (!sw || !sh) return;
  const fit = Math.min((sw - 24) / iw, (sh - 24) / ih);
  schState.scale = fit;
  schState.tx = (sw - iw * fit) * 0.5;
  schState.ty = (sh - ih * fit) * 0.5;
  applySchTransform(true);
}

function focusSchematicBlock(blockKey) {
  schState.activeBlock = blockKey;
  document.querySelectorAll('.sch-chip').forEach((c) => c.classList.toggle('active', c.dataset.block === blockKey));
  if (blockKey === 'all' || !SCH_BLOCKS[blockKey] || !schStage || !schImg) {
    schHighlight?.classList.add('hidden');
    fitSchematicToStage();
    return;
  }
  const [xp, yp, wp, hp] = SCH_BLOCKS[blockKey];
  if (schHighlight) {
    schHighlight.style.left = `${xp}%`;
    schHighlight.style.top = `${yp}%`;
    schHighlight.style.width = `${wp}%`;
    schHighlight.style.height = `${hp}%`;
    schHighlight.classList.remove('hidden');
  }
  const sw = schStage.clientWidth;
  const sh = schStage.clientHeight;
  const iw = schImg.naturalWidth || 3200;
  const ih = schImg.naturalHeight || 2263;
  const bw = (wp / 100) * iw;
  const bh = (hp / 100) * ih;
  const cx = ((xp + wp * 0.5) / 100) * iw;
  const cy = ((yp + hp * 0.5) / 100) * ih;
  const targetScale = Math.min(2.2, Math.min((sw * 0.82) / bw, (sh * 0.82) / bh));
  schState.scale = targetScale;
  schState.tx = sw * 0.5 - cx * targetScale;
  schState.ty = sh * 0.5 - cy * targetScale;
  applySchTransform(true);
}

schImg?.addEventListener('load', () => {
  if (currentMainView === 'schematic') fitSchematicToStage();
});

document.querySelectorAll('.sch-chip').forEach((chip) => {
  chip.addEventListener('click', () => focusSchematicBlock(chip.dataset.block));
});

document.getElementById('btn-sch-inspect-3d')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const compId = schState.activeBlock;
  if (!compId || compId === 'all') return;
  switchMainView('3d');
  selectComponent(compId, true);
});

function zoomSchematicAt(factor, clientX, clientY) {
  if (!schStage) return;
  const rect = schStage.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const nextScale = Math.max(0.15, Math.min(3.2, schState.scale * factor));
  const ratio = nextScale / schState.scale;
  schState.tx = px - (px - schState.tx) * ratio;
  schState.ty = py - (py - schState.ty) * ratio;
  schState.scale = nextScale;
  applySchTransform(false);
}

schStage?.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomSchematicAt(e.deltaY < 0 ? 1.14 : 1 / 1.14, e.clientX, e.clientY);
}, { passive: false });

schStage?.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  schState.dragging = true;
  schState.sx = e.clientX - schState.tx;
  schState.sy = e.clientY - schState.ty;
  schStage.classList.add('is-dragging');
});
window.addEventListener('pointermove', (e) => {
  if (!schState.dragging) return;
  schState.tx = e.clientX - schState.sx;
  schState.ty = e.clientY - schState.sy;
  applySchTransform(false);
});
window.addEventListener('pointerup', () => {
  if (!schState.dragging) return;
  schState.dragging = false;
  schStage?.classList.remove('is-dragging');
});

document.getElementById('btn-sch-zoom-in')?.addEventListener('click', () => {
  const r = schStage.getBoundingClientRect();
  zoomSchematicAt(1.25, r.left + r.width * 0.5, r.top + r.height * 0.5);
});
document.getElementById('btn-sch-zoom-out')?.addEventListener('click', () => {
  const r = schStage.getBoundingClientRect();
  zoomSchematicAt(0.8, r.left + r.width * 0.5, r.top + r.height * 0.5);
});
document.getElementById('btn-sch-fit')?.addEventListener('click', () => focusSchematicBlock('all'));

// --- Full Firmware Code Viewer ---
let firmwareData = null;
let firmwareLoadPromise = null;
let activeCodeFile = 'XW-Drone.ino';
let activeCodeRawText = '';

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const CPP_TOKEN_RE = /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#\s*(?:include|define|ifdef|ifndef|endif|if|else|elif|pragma)\b|\b(?:if|else|for|while|do|switch|case|default|break|continue|return|struct|class|enum|typedef|const|static|volatile|extern|inline|sizeof|true|false|nullptr|NULL|public|private|protected|namespace|using|template|typename|new|delete)\b|\b(?:void|int|float|double|bool|char|byte|word|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|unsigned|long|short|auto)\b|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFuUlL]*\b|\b[A-Za-z_]\w*(?=\s*\())/gm;

function highlightCppLine(line) {
  if (!line) return ' ';
  let out = '';
  let last = 0;
  CPP_TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = CPP_TOKEN_RE.exec(line)) !== null) {
    if (m.index > last) out += escapeHtml(line.slice(last, m.index));
    const tok = m[0];
    let cls = 'tok-fn';
    if (tok.startsWith('//') || tok.startsWith('/*')) cls = 'tok-comment';
    else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'tok-string';
    else if (tok.startsWith('#')) cls = 'tok-preproc';
    else if (/^(?:0x|\d)/.test(tok)) cls = 'tok-num';
    else if (/^(?:void|int|float|double|bool|char|byte|word|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|unsigned|long|short|auto)$/.test(tok)) cls = 'tok-type';
    else if (/^(?:if|else|for|while|do|switch|case|default|break|continue|return|struct|class|enum|typedef|const|static|volatile|extern|inline|sizeof|true|false|nullptr|NULL|public|private|protected|namespace|using|template|typename|new|delete)$/.test(tok)) cls = 'tok-kw';
    out += `<span class="${cls}">${escapeHtml(tok)}</span>`;
    last = CPP_TOKEN_RE.lastIndex;
  }
  if (last < line.length) out += escapeHtml(line.slice(last));
  return out;
}

function renderCodeLines(text, query = '') {
  const codeEl = document.getElementById('fw-code-content');
  if (!codeEl) return;
  const q = query.trim();
  const re = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null;
  const lines = text.split(/\r?\n/);
  const html = lines.map((line, idx) => {
    let safe = highlightCppLine(line);
    if (re) safe = safe.replace(/(<[^>]+>)|([^<]+)/g, (_, tag, txt) => tag || txt.replace(re, (m) => `<mark class="fw-mark">${m}</mark>`));
    return `<span class="fw-line"><span class="fw-ln">${idx + 1}</span><span class="fw-txt">${safe}</span></span>`;
  }).join('');
  codeEl.innerHTML = html;
}

function selectFirmwareFile(fileName, query = '') {
  if (!firmwareData) return;
  activeCodeFile = fileName;
  const titleEl = document.getElementById('code-active-title');
  const metaEl = document.getElementById('code-active-meta');
  const descEl = document.getElementById('code-active-desc');
  const allBtn = document.getElementById('btn-code-all');

  if (fileName === '__ALL__') {
    allBtn?.classList.add('active');
    document.querySelectorAll('.fw-file-item').forEach((el) => el.classList.remove('active'));
    const combined = firmwareData.files
      .map((f) => `// ============================================================================\n// FILE: ${f.name} (${f.lines} dòng) — ${f.desc}\n// ============================================================================\n${f.content}`)
      .join('\n\n');
    activeCodeRawText = combined;
    if (titleEl) titleEl.textContent = `Full Source Code (${firmwareData.totalFiles} files XW-Drone)`;
    if (metaEl) metaEl.textContent = `${firmwareData.totalLines.toLocaleString()} dòng`;
    if (descEl) descEl.textContent = 'Toàn bộ mã nguồn firmware ESP32 XW-Drone được ghép đầy đủ theo thứ tự mô-đun.';
    renderCodeLines(combined, query);
    return;
  }

  allBtn?.classList.remove('active');
  const file = firmwareData.files.find((f) => f.name === fileName) || firmwareData.files[0];
  if (!file) return;
  activeCodeFile = file.name;
  activeCodeRawText = file.content;
  document.querySelectorAll('.fw-file-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.file === file.name);
  });
  if (titleEl) titleEl.textContent = file.name;
  if (metaEl) metaEl.textContent = `${file.lines} dòng · ${(file.size / 1024).toFixed(1)} KB`;
  if (descEl) descEl.textContent = file.desc;
  renderCodeLines(file.content, query);
}

function renderFirmwareSidebar(filter = '') {
  const listEl = document.getElementById('code-file-list');
  if (!listEl || !firmwareData) return;
  const q = filter.trim().toLowerCase();
  listEl.innerHTML = '';

  const groups = new Map();
  firmwareData.files.forEach((f) => {
    const match = !q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.content.toLowerCase().includes(q);
    if (!match) return;
    if (!groups.has(f.group)) groups.set(f.group, []);
    groups.get(f.group).push(f);
  });

  groups.forEach((items, groupName) => {
    const hdr = document.createElement('div');
    hdr.className = 'cat-header';
    hdr.textContent = groupName;
    listEl.appendChild(hdr);
    items.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fw-file-item${activeCodeFile === f.name ? ' active' : ''}`;
      btn.dataset.file = f.name;
      btn.innerHTML = `<span class="fw-fname">${f.name}</span><span class="fw-fmeta">${f.lines}d</span>`;
      btn.addEventListener('click', () => selectFirmwareFile(f.name, filter));
      listEl.appendChild(btn);
    });
  });
}

async function ensureFirmwareLoaded() {
  if (firmwareData) return firmwareData;
  if (!firmwareLoadPromise) {
    firmwareLoadPromise = fetch(`${import.meta.env.BASE_URL}firmware_bundle.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        firmwareData = data;
        const badge = document.getElementById('code-stats-badge');
        if (badge) badge.textContent = `${data.totalFiles} files · ${data.totalLines} dòng`;
        renderFirmwareSidebar();
        selectFirmwareFile(activeCodeFile);
        return data;
      })
      .catch((err) => {
        const descEl = document.getElementById('code-active-desc');
        if (descEl) descEl.textContent = `⚠️ Không tải được /firmware_bundle.json (${err.message})`;
      });
  }
  return firmwareLoadPromise;
}

document.getElementById('code-search')?.addEventListener('input', (e) => {
  const q = e.target.value;
  renderFirmwareSidebar(q);
  if (firmwareData) selectFirmwareFile(activeCodeFile, q);
});
document.getElementById('btn-code-all')?.addEventListener('click', () => {
  const q = document.getElementById('code-search')?.value || '';
  selectFirmwareFile('__ALL__', q);
});
document.getElementById('btn-copy-code')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  if (!activeCodeRawText) return;
  try {
    await navigator.clipboard.writeText(activeCodeRawText);
    const old = btn.textContent;
    btn.textContent = '✅ Đã sao chép!';
    setTimeout(() => { btn.textContent = old; }, 1600);
  } catch {
    btn.textContent = '⚠️ Không thể sao chép';
  }
});

animate();
