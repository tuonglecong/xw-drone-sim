/**
 * Loads the EXACT B-Rep CAD model (/xw_drone.glb) into the 3D Hardware Inspector,
 * scaled to millimetres (1 Three.js unit = 1 mm) with full click-to-inspect component tagging,
 * photorealistic PCB silkscreen & PBR polish, multi-layer Exploded View, and Vivid/Copper trace toggle.
 *
 * NOTE: Three.js GLTFLoader strips '/' from node names via PropertyBinding.sanitizeNodeName(),
 * so nested node checks use .includes(...)!
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { enhanceDroneRealism } from './pcbRealism.js';

// Map GLB CAD node names -> COMPONENTS ID in components.js (supports sanitized GLTFLoader names)
function resolveComponentId(name) {
  if (!name) return null;
  if (name === 'esp32_devkit') return 'BOARD1';
  if (name === 'mpu6500_module') return 'MPU1';
  if (name === 'header_H1_left' || name === 'header_H2_right') return 'H1_H2';
  if (name === 'header_H3_SBUS') return 'H3';
  if (name === 'esc_ports_U7_U10') return 'U7_U10';
  if (name === 'battery_1s_600mAh') return 'BAT';
  if (name === 'main_x_frame_pcb' || name === 'pcb_landing_frame' || name.includes('pcb_frame')) return 'FRAME';

  if (name.includes('ldo_U1_ME6118A33')) return 'U1';
  if (
    name.includes('cap_C10_470uF_VBAT') || name.includes('cap_C11_470uF_3V3') ||
    name.includes('cap_C5_22uF') || name.includes('cap_C6_100nF') ||
    name.includes('cap_C7_22uF') || name.includes('cap_C8_100nF')
  ) return 'CAPS_PWR';
  if (name.includes('socket_U2_PH20_VBAT')) return 'U2';
  if (name.includes('led1_power_3V3') || name.includes('res_R9_1K')) return 'LED1';
  if (name.includes('res_R11_10K') || name.includes('res_R10_33K') || name.includes('cap_C9_100nF')) return 'VDIV';

  if (name === 'driver_FL_Q4') return 'Q4';
  if (name === 'driver_FR_Q1') return 'Q1';
  if (name === 'driver_RL_Q3') return 'Q3';
  if (name === 'driver_RR_Q2') return 'Q2';

  if (name.endsWith('_FL') || name.startsWith('prop_FL')) return 'M_FL';
  if (name.endsWith('_FR') || name.startsWith('prop_FR')) return 'M_FR';
  if (name.endsWith('_RL') || name.startsWith('prop_RL')) return 'M_RL';
  if (name.endsWith('_RR') || name.startsWith('prop_RR')) return 'M_RR';
  return null;
}

export function buildCadInspectorScene(onReady = () => {}, onError = () => {}) {
  const root = new THREE.Group();

  const state = {
    root,
    ready: false,
    esp32Group: new THREE.Group(),
    esp32BaseZ: 0,
    batteryGroup: new THREE.Group(),
    batBaseZ: 0,
    propGroups: {},
    explodeLayers: [], // { node, baseZ, offsetZ }
    allMeshes: [], // non-trace meshes for focus dimming
    tracesVisible: true,
    traceNodes: {
      vbat: [], v33: [], gnd: [],
      pwm_fl: [], pwm_fr: [], pwm_rl: [], pwm_rr: [],
      spi: [], vbat_adc: [], sbus: [],
    },
    realism: null,
    componentObjects: new Map(), // componentId -> Object3D[]
    componentAnchors: [
      { id: 'BOARD1', label: 'ESP32-DEVKITV1', color: '#0284c7', basePos: [0, 14, 0], offsetY: 54, fanDir: [0, -1] },
      { id: 'MPU1', label: 'MPU-9250/6500', color: '#2563eb', basePos: [1.2, 4.5, -3.1], offsetY: 20, fanDir: [0.3, -1] },
      { id: 'H1_H2', label: 'Header H1 / H2', color: '#475569', basePos: [-12.7, 6, 0], offsetY: 10, fanDir: [-1, -0.3] },
      { id: 'FRAME', label: 'Khung PCB & Chân đáp', color: '#334155', basePos: [0, 2, 24], offsetY: 0, fanDir: [0, 1] },
      { id: 'U1', label: 'LDO U1 (3.3V)', color: '#d97706', basePos: [3.6, 2.5, 13.4], offsetY: 5, fanDir: [0.6, 0.8] },
      { id: 'CAPS_PWR', label: 'Tụ lọc 470µF', color: '#d97706', basePos: [-5.2, 4.5, 13.6], offsetY: 5, fanDir: [-0.5, 0.9] },
      { id: 'U2', label: 'Giắc Pin U2', color: '#dc2626', basePos: [-7.2, 3.5, 20.8], offsetY: 5, fanDir: [-0.8, 0.9] },
      { id: 'LED1', label: 'LED1 + R9', color: '#16a34a', basePos: [-1.6, 2.2, 19.8], offsetY: 5, fanDir: [-0.2, 1] },
      { id: 'VDIV', label: 'Cầu chia áp VBAT', color: '#9333ea', basePos: [-8.8, 2.2, -18.8], offsetY: 5, fanDir: [-0.9, -0.8] },
      { id: 'Q4', label: 'Driver Q4 (FL)', color: '#0284c7', basePos: [-19.2, 2.2, -11.4], offsetY: 5, fanDir: [-1, -0.5] },
      { id: 'Q1', label: 'Driver Q1 (FR)', color: '#16a34a', basePos: [19.2, 2.2, -11.4], offsetY: 5, fanDir: [1, -0.5] },
      { id: 'Q3', label: 'Driver Q3 (RL)', color: '#16a34a', basePos: [-19.2, 2.2, 11.4], offsetY: 5, fanDir: [-1, 0.5] },
      { id: 'Q2', label: 'Driver Q2 (RR)', color: '#0284c7', basePos: [19.2, 2.2, 11.4], offsetY: 5, fanDir: [1, 0.5] },
      { id: 'H3', label: 'Header H3 (SBUS)', color: '#475569', basePos: [0, 4, -22.8], offsetY: 5, fanDir: [0.2, -1] },
      { id: 'U7_U10', label: 'Cổng ESC U7–U10', color: '#6366f1', basePos: [-16.2, 2.5, -2.2], offsetY: 5, fanDir: [-1, 0] },
      { id: 'BAT', label: 'Pin LiPo 1S 600mAh', color: '#dc2626', basePos: [0, -6, 0], offsetY: -38, fanDir: [0, 1] },
      { id: 'M_FL', label: 'Motor & Cánh FL', color: '#0284c7', basePos: [-54, 16, -54], offsetY: 34, fanDir: [-1, -0.7] },
      { id: 'M_FR', label: 'Motor & Cánh FR', color: '#16a34a', basePos: [54, 16, -54], offsetY: 34, fanDir: [1, -0.7] },
      { id: 'M_RL', label: 'Motor & Cánh RL', color: '#16a34a', basePos: [-54, 16, 54], offsetY: 34, fanDir: [-1, 0.7] },
      { id: 'M_RR', label: 'Motor & Cánh RR', color: '#0284c7', basePos: [54, 16, 54], offsetY: 34, fanDir: [1, 0.7] },
    ],
    spinRingMats: {},
  };

  // Load exact B-Rep CAD model (/xw_drone.glb) and scale 1000x (metres -> mm)
  const loader = new GLTFLoader();
  loader.load(
    `${import.meta.env.BASE_URL}xw_drone.glb`,
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(1000);

      // Apply photorealistic PBR materials, 2048px silkscreen decal & capture trace meshes
      state.realism = enhanceDroneRealism(model);
      state.traceNodes = state.realism.traceMeshes;

      // Tag componentIds down each sub-tree and collect explodeable layers
      const propNodes = {};
      const walkTag = (obj, inheritedId) => {
        const ownId = resolveComponentId(obj.name);
        const compId = ownId || inheritedId;

        if (ownId) {
          if (!state.componentObjects.has(ownId)) state.componentObjects.set(ownId, []);
          state.componentObjects.get(ownId).push(obj);
        }

        if (compId) {
          obj.userData.componentId = compId;
        }

        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (!obj.userData.netKey) {
            obj.material = Array.isArray(obj.material)
              ? obj.material.map((m) => m.clone())
              : obj.material.clone();
            const firstMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            obj.userData.origMat = {
              opacity: firstMat.opacity ?? 1,
              transparent: Boolean(firstMat.transparent),
              depthWrite: firstMat.depthWrite !== undefined ? firstMat.depthWrite : true,
            };
            obj.userData.origRenderOrder = obj.renderOrder || 0;
            state.allMeshes.push(obj);
          }
        }

        // Capture ALL top-level explodeable layers (in CAD Z-up mm!)
        if (obj.name === 'esp32_devkit') {
          state.esp32Group = obj;
          state.esp32BaseZ = obj.position.z;
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: 54 });
        } else if (obj.name === 'mpu6500_module') {
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: 20 });
        } else if (obj.name === 'header_H1_left' || obj.name === 'header_H2_right') {
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: 10 });
        } else if (
          obj.name === 'power_and_adc' ||
          obj.name === 'driver_FL_Q4' ||
          obj.name === 'driver_FR_Q1' ||
          obj.name === 'driver_RL_Q3' ||
          obj.name === 'driver_RR_Q2' ||
          obj.name === 'header_H3_SBUS' ||
          obj.name === 'esc_ports_U7_U10'
        ) {
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: 5 });
        } else if (obj.name === 'pcb_landing_frame') {
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: -20 });
        } else if (obj.name.startsWith('motor_8520_')) {
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: -18 });
        } else if (obj.name === 'battery_1s_600mAh') {
          state.batteryGroup = obj;
          state.batBaseZ = obj.position.z;
          state.explodeLayers.push({ node: obj, baseZ: obj.position.z, offsetZ: -38 });
        } else if (obj.name === 'prop_FL_A_CW') {
          propNodes.FL = { node: obj, cw: true };
        } else if (obj.name === 'prop_FR_B_CCW') {
          propNodes.FR = { node: obj, cw: false };
        } else if (obj.name === 'prop_RL_B_CCW') {
          propNodes.RL = { node: obj, cw: false };
        } else if (obj.name === 'prop_RR_A_CW') {
          propNodes.RR = { node: obj, cw: true };
        }

        obj.children.forEach((ch) => walkTag(ch, compId));
      };

      walkTag(model, null);

      Object.entries(propNodes).forEach(([key, { node, cw }]) => {
        if (!node) return;
        const ringMat = new THREE.MeshBasicMaterial({
          color: cw ? 0x0284c7 : 0x16a34a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.24,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(27.2, 28.5, 44), ringMat);
        ring.position.z = 1.0;
        node.add(ring);

        state.propGroups[key] = { group: node, baseZ: node.position.z, cw, spinRingMat: ringMat };
      });

      root.add(model);

      state.ready = true;
      onReady(state);
    },
    undefined,
    (err) => {
      console.error('Inspect CAD GLB load failed:', err);
      onError(err);
    }
  );

  // Helpers for main.js (local +Z inside CAD root = world +Y up, 1 unit = 1 mm)
  state.setExplode = (ratio) => {
    if (!state.ready) return;
    state.explodeLayers.forEach(({ node, baseZ, offsetZ }) => {
      node.position.z = baseZ + ratio * offsetZ;
    });
    Object.values(state.propGroups).forEach((p) => {
      p.group.position.z = p.baseZ + ratio * 34;
    });
  };

  state.setTraceStyle = (style) => {
    state.realism?.setTraceStyle(style);
  };

  const XRAY_SOLID_IDS = new Set([
    'MPU1', 'U1', 'CAPS_PWR', 'U2', 'LED1', 'VDIV', 'Q1', 'Q2', 'Q3', 'Q4', 'H3', 'U7_U10',
  ]);

  state.setFocusDimming = (selectedId, xrayAll = false) => {
    if (!state.ready) return;
    if (!selectedId && !xrayAll) {
      state.allMeshes.forEach((m) => {
        const orig = m.userData.origMat;
        if (!orig) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          mat.opacity = orig.opacity;
          mat.transparent = orig.transparent;
          mat.depthWrite = orig.depthWrite;
          mat.needsUpdate = true;
        });
        m.castShadow = true;
        m.userData.isDimmed = false;
        m.renderOrder = m.userData.origRenderOrder || 0;
      });
      Object.values(state.propGroups).forEach(({ spinRingMat }) => {
        spinRingMat.opacity = 0.24;
      });
      return;
    }

    state.allMeshes.forEach((m) => {
      const orig = m.userData.origMat;
      if (!orig) return;
      const cid = m.userData.componentId;
      const isMatch = selectedId ? (cid === selectedId) : XRAY_SOLID_IDS.has(cid);
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        if (isMatch) {
          mat.opacity = orig.opacity;
          mat.transparent = orig.transparent;
          mat.depthWrite = orig.depthWrite;
        } else {
          mat.transparent = true;
          mat.opacity = selectedId ? 0.05 : 0.07;
          mat.depthWrite = false;
        }
        mat.needsUpdate = true;
      });
      m.castShadow = isMatch;
      m.userData.isDimmed = !isMatch;
      m.renderOrder = isMatch ? Math.max(5, m.userData.origRenderOrder || 0) : 0;
    });

    Object.entries(state.propGroups).forEach(([key, { spinRingMat }]) => {
      spinRingMat.opacity = (`M_${key}` === selectedId) ? 0.45 : 0.03;
    });
  };

  state.setTracesVisible = (visible) => {
    state.tracesVisible = visible;
    Object.values(state.traceNodes).flat().forEach((mesh) => {
      mesh.visible = visible;
    });
  };

  state.highlightTraces = (activeTraceList, pulseIntensity = 1.6) => {
    const activeSet = new Set(activeTraceList || []);
    const hasSelection = activeSet.size > 0;
    Object.entries(state.traceNodes).forEach(([key, meshes]) => {
      const isHit = activeSet.has(key);
      meshes.forEach((m) => {
        if (!hasSelection) {
          m.material.opacity = 0.96;
          m.material.depthWrite = true;
          m.material.emissive.copy(m.userData.baseColor);
          m.material.emissiveIntensity = 0.14;
        } else if (isHit) {
          m.material.opacity = 1.0;
          m.material.depthWrite = true;
          m.material.emissive.copy(m.userData.baseColor);
          m.material.emissiveIntensity = pulseIntensity;
        } else {
          m.material.opacity = 0.05;
          m.material.depthWrite = false;
          m.material.emissive.setHex(0x000000);
          m.material.emissiveIntensity = 0;
        }
        m.material.needsUpdate = true;
      });
    });
  };

  state.getComponentBox = (compId) => {
    const objs = state.componentObjects.get(compId);
    if (!objs || !objs.length) return null;
    const box = new THREE.Box3();
    objs.forEach((o) => box.expandByObject(o));
    return box.isEmpty() ? null : box;
  };

  state.getComponentFocusPose = (compId, fallbackFocus, explodeDelta = 0) => {
    const box = state.getComponentBox(compId);
    if (box) {
      const center = box.getCenter(new THREE.Vector3());
      if (explodeDelta !== 0) {
        const anchor = state.componentAnchors.find((item) => item.id === compId);
        if (anchor) center.y += explodeDelta * anchor.offsetY;
      }
      const size = box.getSize(new THREE.Vector3());
      const dist = Math.max(15, size.length() * 1.25);
      const dir = fallbackFocus?.offset
        ? new THREE.Vector3(...fallbackFocus.offset).normalize()
        : new THREE.Vector3(0.65, 0.72, 0.78).normalize();
      return {
        target: center,
        camPos: center.clone().add(dir.multiplyScalar(dist)),
      };
    }
    if (fallbackFocus) {
      const target = new THREE.Vector3(...fallbackFocus.target);
      return {
        target,
        camPos: target.clone().add(new THREE.Vector3(...fallbackFocus.offset)),
      };
    }
    return null;
  };

  return state;
}
