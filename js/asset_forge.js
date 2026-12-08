/* ============================================================================
 * SCALES OF RUIN: FILE://-SAFE MESHY .GLB ASSET FORGE (IndexedDB + GLTFLoader)
 * ============================================================================ */

const ASSET_SLOTS = [
    { id: 'egg_hatchling',          label: 'Dragon Egg (Hatch Intro)',   targetSize: 1.8, tintable: false, isDragon: false },
    { id: 'dragon_stage_1',         label: 'Stage I: Wyrmling',          targetSize: 2.6, tintable: true,  isDragon: true },
    { id: 'dragon_stage_2',         label: 'Stage II: Drake',            targetSize: 3.0, tintable: true,  isDragon: true },
    { id: 'dragon_stage_3',         label: 'Stage III: Young Wyrm',      targetSize: 3.4, tintable: true,  isDragon: true },
    { id: 'dragon_stage_4',         label: 'Stage IV: Elder Drake',      targetSize: 3.8, tintable: true,  isDragon: true },
    { id: 'dragon_stage_5',         label: 'Stage V: Calamity',          targetSize: 4.2, tintable: true,  isDragon: true },
    { id: 'dragon_stage_6',         label: 'Stage VI: Titan Wing',       targetSize: 4.6, tintable: true,  isDragon: true },
    { id: 'dragon_stage_7',         label: 'Stage VII: Great Titan',     targetSize: 5.0, tintable: true,  isDragon: true },
    { id: 'dragon_stage_8',         label: 'Stage VIII: Leviathan',      targetSize: 5.4, tintable: true,  isDragon: true },
    { id: 'dragon_player',          label: 'Player Dragon (Fallback)',   targetSize: 3.4, tintable: true,  isDragon: true },
    { id: 'npc_the_successor',      label: 'Branded Sovereign',          targetSize: 2.4, tintable: false, isDragon: false },
    { id: 'npc_knight_silverlance', label: 'Silverlance Knight',         targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_soldier_vaelgard',   label: 'Vaelgard Pikeman',           targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_mage_astral',        label: 'Astral Battle-Mage',         targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_bandit_ironfang',    label: 'Ironfang Raider',            targetSize: 2.0, tintable: false, isDragon: false },
    { id: 'npc_dragon_knight',      label: 'Dragon-Knight Retinue',      targetSize: 2.2, tintable: false, isDragon: false },
    { id: 'spirit_shade_wisp',      label: 'Spirit Shade Host',          targetSize: 2.0, tintable: true,  isDragon: false },
    { id: 'wyvern_wild',            label: 'Feral Crag-Wyvern',          targetSize: 3.2, tintable: false, isDragon: true },
    { id: 'fauna_stag',             label: 'Woodland Stag',              targetSize: 1.6, tintable: false, isDragon: false }
];

const activeMixers = [];
const REMOVED_MANIFEST_KEY = 'sor_removed_manifest_slots';

const RigAnimator = {
    analyzeSkeleton(root, box, size, isDragon) {
        const rig = {
            hips: [], spine: [], neck: [], head: [], jaw: [],
            wingsL: [], wingsR: [], armsL: [], armsR: [],
            legsL: [], legsR: [], tail: [], allBones: []
        };
        const center = new THREE.Vector3();
        box.getCenter(center);

        root.updateMatrixWorld(true);
        const wp = new THREE.Vector3();

        root.traverse((node) => {
            if (!node.isBone) return;
            node.userData.restRot = node.rotation.clone();
            node.userData.restPos = node.position.clone();
            rig.allBones.push(node);

            const n = (node.name || '').toLowerCase();
            const isLeft = /(\bleft|\bl_|_l\b|\.l\b|left|mixamorigleft)/.test(n);
            const isRight = /(\bright|\br_|_r\b|\.r\b|right|mixamorigright)/.test(n);

            if (/jaw|mandible|mouth/.test(n)) { rig.jaw.push(node); return; }
            if (/head/.test(n)) { rig.head.push(node); return; }
            if (/neck/.test(n)) { rig.neck.push(node); return; }
            if (/tail/.test(n)) { rig.tail.push(node); return; }
            if (/wing|pinion|membrane/.test(n)) {
                if (isRight) rig.wingsR.push(node);
                else rig.wingsL.push(node);
                return;
            }
            if (/thigh|calf|shin|foot|toe|knee|upleg|leg/.test(n) && !/hips|pelvis/.test(n)) {
                if (isRight) rig.legsR.push(node);
                else rig.legsL.push(node);
                return;
            }
            if (/arm|shoulder|forearm|hand|clavicle/.test(n)) {
                if (isRight) rig.armsR.push(node);
                else rig.armsL.push(node);
                return;
            }
            if (/hips|pelvis|root/.test(n)) { rig.hips.push(node); return; }
            if (/spine|torso|chest|back/.test(n)) { rig.spine.push(node); return; }

            // Spatial fallback for unnamed simple-rigged bones (e.g. Bone_001)
            node.getWorldPosition(wp);
            const dx = wp.x - center.x;
            const dy = wp.y - box.min.y;
            const dz = wp.z - center.z;
            if (isDragon && Math.abs(dx) > size.x * 0.24 && dy > size.y * 0.35) {
                if (dx >= 0) rig.wingsL.push(node);
                else rig.wingsR.push(node);
            } else if (isDragon && dz < -size.z * 0.22) {
                rig.tail.push(node);
            } else if (dy > size.y * 0.72) {
                rig.head.push(node);
            } else if (dy < size.y * 0.38 && Math.abs(dx) > size.x * 0.06) {
                if (dx >= 0) rig.legsL.push(node);
                else rig.legsR.push(node);
            } else {
                rig.spine.push(node);
            }
        });

        return rig;
    },
    mapClipRoles(animations, mixer) {
        const actions = {};
        const roles = { idle: null, move: null, fly: null, attack: null, all: [] };
        animations.forEach((clip, idx) => {
            const action = mixer.clipAction(clip);
            const name = clip.name || `clip_${idx}`;
            actions[name] = action;
            roles.all.push(action);
            const ln = name.toLowerCase();
            if (!roles.idle && /idle|breath|stand|rest/.test(ln)) roles.idle = action;
            if (!roles.move && /walk|run|jog|sprint|locomotion|move/.test(ln)) roles.move = action;
            if (!roles.fly && /fly|glide|wing|soar/.test(ln)) roles.fly = action;
            if (!roles.attack && /attack|bite|slash|hit|strike|roar|chomp/.test(ln)) roles.attack = action;
        });
        return { actions, roles };
    },

    update(wrapper, state, dt, seed = 0) {
        if (!wrapper || !wrapper.userData) return;
        const t = performance.now() * 0.001 + seed;
        const moveMag = state.moveMag || 0;
        const isFlying = !!state.isFlying;
        const isAttacking = !!state.isAttacking;
        const isResting = !!state.isResting;
        const isComa = !!state.isComa;
        const isSprinting = !!state.isSprinting;

        const roles = wrapper.userData.clipRoles;
        if (roles && roles.all.length > 1) {
            let desired = roles.idle || wrapper.userData.activeAction;
            if (isAttacking && roles.attack) desired = roles.attack;
            else if (isFlying && roles.fly) desired = roles.fly;
            else if (moveMag > 0.08 && roles.move) desired = roles.move;

            if (desired && desired !== wrapper.userData.activeAction) {
                const prev = wrapper.userData.activeAction;
                desired.reset().fadeIn(0.18).play();
                if (prev) prev.fadeOut(0.18);
                wrapper.userData.activeAction = desired;
            }
        }

        const rig = wrapper.userData.rig;
        const hasMultiClips = roles && roles.all.length > 1;
        if (!rig || rig.allBones.length === 0 || hasMultiClips) return;

        const strideSpeed = isSprinting ? 13 : 8.5;
        const stride = Math.sin(t * strideSpeed) * Math.min(1, moveMag);

        rig.spine.forEach((b, idx) => {
            const rr = b.userData.restRot;
            const breath = Math.sin(t * 2.4 + idx) * 0.03;
            const restCurl = isResting ? 0.14 : (isComa ? 0.25 : 0);
            b.rotation.x = rr.x + breath + restCurl + (isAttacking ? 0.12 : 0);
            b.rotation.y = rr.y + Math.sin(t * 2.0) * 0.03 * moveMag;
        });

        rig.neck.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x + (isAttacking ? 0.28 : (isResting ? 0.25 : Math.sin(t * 2.2) * 0.04));
        });

        rig.head.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x + (isAttacking ? -0.18 : Math.sin(t * 1.8) * 0.05);
            b.rotation.y = rr.y + Math.sin(t * 1.3) * 0.08 * (1 - moveMag);
        });

        rig.jaw.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = THREE.MathUtils.lerp(b.rotation.x, rr.x + (isAttacking ? 0.55 : 0.04), dt * 14);
        });

        rig.wingsL.forEach((b, idx) => {
            const rr = b.userData.restRot;
            const flap = isFlying ? Math.sin(t * (isSprinting ? 9.5 : 6.5) - idx * 0.3) * 0.52 : (isResting ? -0.45 : 0.08 + Math.sin(t * 2.0) * 0.04);
            b.rotation.z = rr.z + flap;
        });

        rig.wingsR.forEach((b, idx) => {
            const rr = b.userData.restRot;
            const flap = isFlying ? Math.sin(t * (isSprinting ? 9.5 : 6.5) - idx * 0.3) * 0.52 : (isResting ? -0.45 : 0.08 + Math.sin(t * 2.0) * 0.04);
            b.rotation.z = rr.z - flap;
        });

        rig.legsL.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x + (isFlying ? -0.45 : stride * 0.55);
        });

        rig.legsR.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x + (isFlying ? -0.45 : -stride * 0.55);
        });

        rig.armsL.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x - stride * 0.45;
        });

        rig.armsR.forEach((b) => {
            const rr = b.userData.restRot;
            b.rotation.x = rr.x + (isAttacking ? -1.15 : stride * 0.45);
        });

        rig.tail.forEach((b, idx) => {
            const rr = b.userData.restRot;
            b.rotation.y = rr.y + Math.sin(t * 4.0 - idx * 0.6) * (0.15 + moveMag * 0.14);
        });
    }
};

const AssetForge = {
    db: null,
    cache: {},      // slotId -> { gltfScene, animations, fileName, rotY, defaultClipIdx, source, buffer }
    shaderUniforms: { uTime: { value: 0 }, uFlap: { value: 0 } },

    getRemovedSet() {
        try {
            return new Set(JSON.parse(localStorage.getItem(REMOVED_MANIFEST_KEY) || '[]'));
        } catch (e) {
            return new Set();
        }
    },

    setRemoved(slotId, isRemoved) {
        const set = this.getRemovedSet();
        if (isRemoved) set.add(slotId);
        else set.delete(slotId);
        try {
            localStorage.setItem(REMOVED_MANIFEST_KEY, JSON.stringify([...set]));
        } catch (e) {}
    },

    decodeBase64ToBuffer(b64) {
        const binStr = atob(b64);
        const buf = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) buf[i] = binStr.charCodeAt(i);
        return buf.buffer;
    },

    encodeBufferToBase64(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    },

    async init() {
        await this.openDB();
        const removed = this.getRemovedSet();

        // 1. Load Global Hardcoded Manifest (js/asset_manifest.js)
        if (window.GLB_MANIFEST) {
            for (const slotId of Object.keys(window.GLB_MANIFEST)) {
                if (removed.has(slotId)) continue;
                const entry = window.GLB_MANIFEST[slotId];
                try {
                    const b64 = typeof entry === 'string' ? entry : entry.b64;
                    const buf = this.decodeBase64ToBuffer(b64);
                    const fileName = entry.fileName || `${slotId}.glb`;
                    const rotY = entry.rotY || 0;
                    const clipIdx = entry.defaultClipIdx || 0;
                    await this.parseAndStore(slotId, buf, fileName, rotY, false, 'manifest', clipIdx);
                } catch (e) {
                    console.warn('GLB_MANIFEST decode error:', slotId, e);
                }
            }
        }

        // 2. Load any packed Base64 wrapper assets (window.GLB_ASSETS)
        if (window.GLB_ASSETS) {
            for (const slotId of Object.keys(window.GLB_ASSETS)) {
                if (removed.has(slotId) || this.cache[slotId]) continue;
                try {
                    const buf = this.decodeBase64ToBuffer(window.GLB_ASSETS[slotId]);
                    await this.parseAndStore(slotId, buf, `${slotId}.glb.js`, 0, false, 'manifest', 0);
                } catch (e) {
                    console.warn('GLB_ASSETS decode error:', slotId, e);
                }
            }
        }

        // 3. Load IndexedDB overrides
        await this.loadAllFromDB();
    },

    openDB() {
        return new Promise((resolve) => {
            if (!window.indexedDB) { resolve(); return; }
            const req = indexedDB.open('ScalesOfRuinAssets', 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('models')) {
                    db.createObjectStore('models', { keyPath: 'slotId' });
                }
            };
            req.onsuccess = (e) => { this.db = e.target.result; resolve(); };
            req.onerror = () => resolve();
        });
    },

    loadAllFromDB() {
        return new Promise((resolve) => {
            if (!this.db) { resolve(); return; }
            const tx = this.db.transaction('models', 'readonly');
            const store = tx.objectStore('models');
            const req = store.getAll();
            req.onsuccess = async () => {
                const rows = req.result || [];
                for (const row of rows) {
                    try {
                        await this.parseAndStore(row.slotId, row.buffer, row.fileName, row.rotY || 0, false, 'indexeddb', row.defaultClipIdx || 0);
                    } catch (e) {
                        console.warn('IndexedDB parse skip:', row.slotId, e);
                    }
                }
                resolve();
            };
            req.onerror = () => resolve();
        });
    },

    saveToDB(slotId, buffer, fileName, rotY, defaultClipIdx = 0) {
        if (!this.db) return;
        const tx = this.db.transaction('models', 'readwrite');
        tx.objectStore('models').put({ slotId, buffer, fileName, rotY, defaultClipIdx });
    },

    deleteFromDB(slotId) {
        if (!this.db) return;
        const tx = this.db.transaction('models', 'readwrite');
        tx.objectStore('models').delete(slotId);
    },

    parseAndStore(slotId, arrayBuffer, fileName, rotY = 0, save = true, source = 'indexeddb', defaultClipIdx = 0) {
        return new Promise((resolve, reject) => {
            if (typeof THREE.GLTFLoader !== 'function') {
                reject(new Error('GLTFLoader unavailable'));
                return;
            }
            const loader = new THREE.GLTFLoader();
            loader.parse(arrayBuffer, '', (gltf) => {
                if (save) this.setRemoved(slotId, false);
                this.cache[slotId] = {
                    gltfScene: gltf.scene,
                    animations: gltf.animations || [],
                    fileName,
                    rotY,
                    defaultClipIdx,
                    source,
                    buffer: arrayBuffer
                };
                if (save) this.saveToDB(slotId, arrayBuffer, fileName, rotY, defaultClipIdx);
                this.hotSwapLiveModels(slotId);
                resolve(this.cache[slotId]);
            }, reject);
        });
    },

    instantiateSlot(slotId, tintHex = null) {
        const entry = this.cache[slotId];
        const slotMeta = ASSET_SLOTS.find(s => s.id === slotId);
        if (!entry || !slotMeta) return null;

        // Use SkeletonUtils.clone for rigged Meshy SkinnedMeshes so each instance owns independent bones!
        const clone = (typeof THREE.SkeletonUtils !== 'undefined' && THREE.SkeletonUtils.clone)
            ? THREE.SkeletonUtils.clone(entry.gltfScene)
            : entry.gltfScene.clone(true);

        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const normScale = slotMeta.targetSize / maxDim;

        const wrapper = new THREE.Group();
        clone.scale.setScalar(normScale);
        clone.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);
        wrapper.rotation.y = entry.rotY || 0;
        wrapper.add(clone);
        let hasSkinned = false;
        const hasClips = entry.animations && entry.animations.length > 0;
        clone.traverse((node) => {
            if (node.isSkinnedMesh) hasSkinned = true;
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
                if (node.material) {
                    node.material = node.material.clone();
                    if (tintHex !== null && slotMeta.tintable) {
                        node.material.color.setHex(tintHex);
                    }
                    if (slotMeta.isDragon && !hasClips) {
                        node.material.onBeforeCompile = (shader) => {
                            shader.uniforms.uTime = this.shaderUniforms.uTime;
                            shader.uniforms.uFlap = this.shaderUniforms.uFlap;
                            shader.vertexShader = 'uniform float uTime;\nuniform float uFlap;\n' + shader.vertexShader;
                            shader.vertexShader = shader.vertexShader.replace(
                                '#include <begin_vertex>',
                                `#include <begin_vertex>
                                 float wingSpan = max(0.0, abs(transformed.x) - 0.35);
                                 transformed.y += sin(uTime * 6.5) * wingSpan * uFlap * 0.45;
                                 transformed.x += sin(uTime * 3.8 + transformed.z * 2.0) * 0.03 * max(0.0, -transformed.z);`
                            );
                        };
                    }
                }
            }
        });

        const rig = RigAnimator.analyzeSkeleton(clone, box, size, slotMeta.isDragon);
        wrapper.userData.rig = rig;

        if (hasClips) {
            const mixer = new THREE.AnimationMixer(clone);
            const clipIdx = Math.min(entry.animations.length - 1, entry.defaultClipIdx || 0);
            const { actions, roles } = RigAnimator.mapClipRoles(entry.animations, mixer);
            const defClip = entry.animations[clipIdx];
            const defAction = defClip ? mixer.clipAction(defClip) : null;
            if (defAction) defAction.play();
            activeMixers.push(mixer);
            wrapper.userData.mixer = mixer;
            wrapper.userData.actions = actions;
            wrapper.userData.clipRoles = roles;
            wrapper.userData.activeAction = defAction;
        }
        wrapper.userData.hasSkinned = hasSkinned;

        return wrapper;
    },

    rotateSlot(slotId) {
        const entry = this.cache[slotId];
        if (!entry) return;
        entry.rotY = ((entry.rotY || 0) + Math.PI / 2) % (Math.PI * 2);
        this.saveToDB(slotId, entry.buffer, entry.fileName, entry.rotY, entry.defaultClipIdx || 0);
        this.hotSwapLiveModels(slotId);
    },

    setClip(slotId, clipIdx) {
        const entry = this.cache[slotId];
        if (!entry) return;
        entry.defaultClipIdx = clipIdx;
        this.saveToDB(slotId, entry.buffer, entry.fileName, entry.rotY || 0, clipIdx);
        this.hotSwapLiveModels(slotId);
    },

    clearSlot(slotId) {
        delete this.cache[slotId];
        this.deleteFromDB(slotId);
        if ((window.GLB_MANIFEST && window.GLB_MANIFEST[slotId]) || (window.GLB_ASSETS && window.GLB_ASSETS[slotId])) {
            this.setRemoved(slotId, true);
        }
        this.hotSwapLiveModels(slotId);
    },

    async restoreManifestSlots() {
        this.setRemovedAllClear();
        await this.init();
        Object.keys(this.cache).forEach(sid => this.hotSwapLiveModels(sid));
    },

    setRemovedAllClear() {
        try { localStorage.removeItem(REMOVED_MANIFEST_KEY); } catch (e) {}
    },

    exportManifestFile() {
        const out = {};
        for (const slotId of Object.keys(this.cache)) {
            const entry = this.cache[slotId];
            if (!entry || !entry.buffer) continue;
            out[slotId] = {
                fileName: entry.fileName,
                rotY: entry.rotY || 0,
                defaultClipIdx: entry.defaultClipIdx || 0,
                b64: this.encodeBufferToBase64(entry.buffer)
            };
        }
        const content = `/* ============================================================================\n * SCALES OF RUIN: GLOBAL BAKED .GLB ASSET MANIFEST (Git-Tracked & file:// Safe)\n * ============================================================================ */\n\nwindow.GLB_MANIFEST = ${JSON.stringify(out, null, 2)};\n`;
        const blob = new Blob([content], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'asset_manifest.js';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (typeof logEvent === 'function') {
            logEvent(`⬇️ Exported asset_manifest.js (${Object.keys(out).length} slot(s)) — replace js/asset_manifest.js & push to hardcode globally!`, 'text-amber-300 font-bold');
        }
    },

    getSlotForNPC(ent) {
        if (ent.isSovereign) return 'npc_the_successor';
        if (ent.isBlessed) return 'npc_dragon_knight';
        if (ent.faction === 'SILVERLANCE') return 'npc_knight_silverlance';
        if (ent.faction === 'VAELGARD') return 'npc_soldier_vaelgard';
        if (ent.faction === 'MAGES') return 'npc_mage_astral';
        if (ent.faction === 'BANDITS') return 'npc_bandit_ironfang';
        if (ent.faction === 'WYVERNS') return 'wyvern_wild';
        if (ent.typeKey === 'STAG') return 'fauna_stag';
        return null;
    },

    getActiveDragonSlot() {
        const stageSlot = `dragon_stage_${(Player.stageIdx || 0) + 1}`;
        if (this.cache[stageSlot]) return stageSlot;
        if (this.cache['dragon_player']) return 'dragon_player';
        return null;
    },

    hotSwapLiveModels(slotId) {
        if (!scene) return;
        if (slotId === 'egg_hatchling' && typeof buildEggMesh === 'function') {
            buildEggMesh();
        }
        if ((slotId === 'dragon_player' || slotId.startsWith('dragon_stage_')) && dragonGroup) {
            const activeSlot = this.getActiveDragonSlot();
            const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
            if (dragonRefs.customGlbMesh) {
                if (dragonRefs.customGlbMesh.userData && dragonRefs.customGlbMesh.userData.mixer) {
                    const dmIdx = activeMixers.indexOf(dragonRefs.customGlbMesh.userData.mixer);
                    if (dmIdx !== -1) activeMixers.splice(dmIdx, 1);
                }
                dragonGroup.remove(dragonRefs.customGlbMesh);
                dragonRefs.customGlbMesh = null;
            }
            const custom = activeSlot ? this.instantiateSlot(activeSlot, lin.color) : null;
            dragonRefs.activeDragonSlotId = activeSlot;
            if (custom) {
                dragonRefs.bodyRoot.visible = false;
                dragonRefs.customGlbMesh = custom;
                if (Player.isHatching) custom.visible = false;
                dragonGroup.add(custom);
            } else {
                dragonRefs.bodyRoot.visible = !Player.isHatching;
            }
        }
        entities.forEach(e => {
            if (this.getSlotForNPC(e) !== slotId) return;
            if (e.mesh && e.mesh.userData && e.mesh.userData.mixer) {
                const mIdx = activeMixers.indexOf(e.mesh.userData.mixer);
                if (mIdx !== -1) activeMixers.splice(mIdx, 1);
            }
            const custom = this.instantiateSlot(slotId);
            const replacement = custom || (typeof createNPCMesh === 'function' ? createNPCMesh(e.typeKey, NPC_ARCHETYPES[e.typeKey]) : null);
            if (replacement) {
                scene.remove(e.mesh);
                e.mesh = replacement;
                e.mesh.position.set(e.x, e.y, e.z);
                e.mesh.rotation.y = e.yaw;
                scene.add(e.mesh);
            }
        });
    }
};

