/* ============================================================================
 * SCALES OF RUIN: FILE://-SAFE MESHY .GLB ASSET FORGE (IndexedDB + GLTFLoader)
 * ============================================================================ */

const ASSET_SLOTS = [
    { id: 'dragon_player',          label: 'Player Dragon',         targetSize: 3.4, tintable: true,  isDragon: true },
    { id: 'npc_the_successor',      label: 'Branded Sovereign',     targetSize: 2.4, tintable: false, isDragon: false },
    { id: 'npc_knight_silverlance', label: 'Silverlance Knight',    targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_soldier_vaelgard',   label: 'Vaelgard Pikeman',      targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_mage_astral',        label: 'Astral Battle-Mage',    targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_bandit_ironfang',    label: 'Ironfang Raider',       targetSize: 2.0, tintable: false, isDragon: false },
    { id: 'npc_dragon_knight',      label: 'Dragon-Knight Retinue', targetSize: 2.2, tintable: false, isDragon: false },
    { id: 'spirit_shade_wisp',      label: 'Spirit Shade Host',     targetSize: 2.0, tintable: true,  isDragon: false },
    { id: 'wyvern_wild',            label: 'Feral Crag-Wyvern',     targetSize: 3.2, tintable: false, isDragon: true },
    { id: 'fauna_stag',             label: 'Woodland Stag',         targetSize: 1.6, tintable: false, isDragon: false }
];

const activeMixers = [];

const AssetForge = {
    db: null,
    cache: {},      // slotId -> { gltfScene, animations, fileName, rotY }
    shaderUniforms: { uTime: { value: 0 }, uFlap: { value: 0 } },

    async init() {
        await this.openDB();
        // 1. Load any Git-tracked Base64 wrapper assets (window.GLB_ASSETS)
        if (window.GLB_ASSETS) {
            for (const slotId of Object.keys(window.GLB_ASSETS)) {
                try {
                    const binStr = atob(window.GLB_ASSETS[slotId]);
                    const buf = new Uint8Array(binStr.length);
                    for (let i = 0; i < binStr.length; i++) buf[i] = binStr.charCodeAt(i);
                    await this.parseAndStore(slotId, buf.buffer, `${slotId}.glb.js`, 0, false);
                } catch (e) {
                    console.warn('GLB_ASSETS decode error:', slotId, e);
                }
            }
        }
        // 2. Load IndexedDB overrides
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
                        await this.parseAndStore(row.slotId, row.buffer, row.fileName, row.rotY || 0, false);
                    } catch (e) {
                        console.warn('IndexedDB parse skip:', row.slotId, e);
                    }
                }
                resolve();
            };
            req.onerror = () => resolve();
        });
    },

    saveToDB(slotId, buffer, fileName, rotY) {
        if (!this.db) return;
        const tx = this.db.transaction('models', 'readwrite');
        tx.objectStore('models').put({ slotId, buffer, fileName, rotY });
    },

    deleteFromDB(slotId) {
        if (!this.db) return;
        const tx = this.db.transaction('models', 'readwrite');
        tx.objectStore('models').delete(slotId);
    },

    parseAndStore(slotId, arrayBuffer, fileName, rotY = 0, save = true) {
        return new Promise((resolve, reject) => {
            if (typeof THREE.GLTFLoader !== 'function') {
                reject(new Error('GLTFLoader unavailable'));
                return;
            }
            const loader = new THREE.GLTFLoader();
            loader.parse(arrayBuffer, '', (gltf) => {
                this.cache[slotId] = {
                    gltfScene: gltf.scene,
                    animations: gltf.animations || [],
                    fileName,
                    rotY,
                    buffer: arrayBuffer
                };
                if (save) this.saveToDB(slotId, arrayBuffer, fileName, rotY);
                this.hotSwapLiveModels(slotId);
                resolve(this.cache[slotId]);
            }, reject);
        });
    },
    instantiateSlot(slotId, tintHex = null) {
        const entry = this.cache[slotId];
        const slotMeta = ASSET_SLOTS.find(s => s.id === slotId);
        if (!entry || !slotMeta) return null;

        const clone = entry.gltfScene.clone(true);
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

        const hasClips = entry.animations && entry.animations.length > 0;
        clone.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
                if (node.material) {
                    node.material = node.material.clone();
                    if (tintHex !== null && slotMeta.tintable) {
                        node.material.color.setHex(tintHex);
                    }
                    // Inject GPU Wing-Flap & Spine Slither Shader for unrigged dragon GLBs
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

        if (hasClips) {
            const mixer = new THREE.AnimationMixer(clone);
            const action = mixer.clipAction(entry.animations[0]);
            action.play();
            activeMixers.push(mixer);
        }

        return wrapper;
    },

    rotateSlot(slotId) {
        const entry = this.cache[slotId];
        if (!entry) return;
        entry.rotY = ((entry.rotY || 0) + Math.PI / 2) % (Math.PI * 2);
        this.saveToDB(slotId, entry.buffer, entry.fileName, entry.rotY);
        this.hotSwapLiveModels(slotId);
    },

    clearSlot(slotId) {
        delete this.cache[slotId];
        this.deleteFromDB(slotId);
        this.hotSwapLiveModels(slotId);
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

    hotSwapLiveModels(slotId) {
        if (!scene) return;
        if (slotId === 'dragon_player' && dragonGroup) {
            const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
            if (dragonRefs.customGlbMesh) {
                dragonGroup.remove(dragonRefs.customGlbMesh);
                dragonRefs.customGlbMesh = null;
            }
            const custom = this.instantiateSlot('dragon_player', lin.color);
            if (custom) {
                dragonRefs.bodyRoot.visible = false;
                dragonRefs.customGlbMesh = custom;
                dragonGroup.add(custom);
            } else {
                dragonRefs.bodyRoot.visible = true;
            }
        }
        entities.forEach(e => {
            if (this.getSlotForNPC(e) !== slotId) return;
            const custom = this.instantiateSlot(slotId);
            if (custom) {
                scene.remove(e.mesh);
                e.mesh = custom;
                e.mesh.position.set(e.x, e.y, e.z);
                e.mesh.rotation.y = e.yaw;
                scene.add(e.mesh);
            }
        });
    }
};

