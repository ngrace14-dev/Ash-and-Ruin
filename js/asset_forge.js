/* ============================================================================
 * SCALES OF RUIN: FILE://-SAFE MESHY .GLB ASSET FORGE (IndexedDB + GLTFLoader)
 * ============================================================================ */

const ASSET_SLOTS = [
    // Universal Egg & Stage I Proto-Hatchling
    { id: 'dragon_egg_chrysalis',   label: 'Egg & Titan Chrysalis',      category: 'core', targetSize: 1.8, tintable: false, isDragon: false },
    { id: 'dragon_proto_s1',        label: 'Stage I: Proto-Hatchling',   category: 'core', targetSize: 2.6, tintable: true,  isDragon: true },
    { id: 'egg_hatchling',          label: 'Egg (Legacy Fallback)',      category: 'core', targetSize: 1.8, tintable: false, isDragon: false },
    { id: 'dragon_player',          label: 'Dragon (Universal Fallback)',category: 'core', targetSize: 3.4, tintable: true,  isDragon: true },

    // 8 Folklore Body Plans x 3 Tiers (Juvenile II-III, Adult IV-V, Titan VI-VIII)
    { id: 'dragon_western_juvenile',    label: 'Western Dragon — Juvenile (II–III)', category: 'dragon', targetSize: 3.1, tintable: true, isDragon: true },
    { id: 'dragon_western_adult',       label: 'Western Dragon — Adult (IV–V)',      category: 'dragon', targetSize: 3.8, tintable: true, isDragon: true },
    { id: 'dragon_western_titan',       label: 'Western Dragon — Titan (VI–VIII)',   category: 'dragon', targetSize: 4.8, tintable: true, isDragon: true },
    { id: 'dragon_wyvern_juvenile',     label: 'Folklore Wyvern — Juvenile',         category: 'dragon', targetSize: 3.1, tintable: true, isDragon: true },
    { id: 'dragon_wyvern_adult',        label: 'Folklore Wyvern — Adult',            category: 'dragon', targetSize: 3.8, tintable: true, isDragon: true },
    { id: 'dragon_wyvern_titan',        label: 'Folklore Wyvern — Titan',            category: 'dragon', targetSize: 4.8, tintable: true, isDragon: true },
    { id: 'dragon_drake_juvenile',      label: 'Terrestrial Drake — Juvenile',       category: 'dragon', targetSize: 3.1, tintable: true, isDragon: true },
    { id: 'dragon_drake_adult',         label: 'Terrestrial Drake — Adult',          category: 'dragon', targetSize: 3.8, tintable: true, isDragon: true },
    { id: 'dragon_drake_titan',         label: 'Terrestrial Drake — Titan',          category: 'dragon', targetSize: 4.8, tintable: true, isDragon: true },
    { id: 'dragon_lindworm_juvenile',   label: 'Norse Lindworm — Juvenile',          category: 'dragon', targetSize: 3.2, tintable: true, isDragon: true },
    { id: 'dragon_lindworm_adult',      label: 'Norse Lindworm — Adult',             category: 'dragon', targetSize: 4.0, tintable: true, isDragon: true },
    { id: 'dragon_lindworm_titan',      label: 'Norse Lindworm — Titan',             category: 'dragon', targetSize: 5.0, tintable: true, isDragon: true },
    { id: 'dragon_guivre_juvenile',     label: 'Guivre Wyrm — Juvenile',             category: 'dragon', targetSize: 3.2, tintable: true, isDragon: true },
    { id: 'dragon_guivre_adult',        label: 'Guivre Wyrm — Adult',                category: 'dragon', targetSize: 4.0, tintable: true, isDragon: true },
    { id: 'dragon_guivre_titan',        label: 'Guivre Wyrm — Titan',                category: 'dragon', targetSize: 5.2, tintable: true, isDragon: true },
    { id: 'dragon_amphiptere_juvenile', label: 'Sky Amphiptere — Juvenile',          category: 'dragon', targetSize: 3.2, tintable: true, isDragon: true },
    { id: 'dragon_amphiptere_adult',    label: 'Sky Amphiptere — Adult',             category: 'dragon', targetSize: 4.0, tintable: true, isDragon: true },
    { id: 'dragon_amphiptere_titan',    label: 'Sky Amphiptere — Titan',             category: 'dragon', targetSize: 5.0, tintable: true, isDragon: true },
    { id: 'dragon_lung_juvenile',       label: 'Imperial Lung — Juvenile',           category: 'dragon', targetSize: 3.2, tintable: true, isDragon: true },
    { id: 'dragon_lung_adult',          label: 'Imperial Lung — Adult',              category: 'dragon', targetSize: 4.2, tintable: true, isDragon: true },
    { id: 'dragon_lung_titan',          label: 'Imperial Lung — Titan',              category: 'dragon', targetSize: 5.2, tintable: true, isDragon: true },
    { id: 'dragon_hydra_juvenile',      label: 'Lernaean Hydra — Juvenile',          category: 'dragon', targetSize: 3.2, tintable: true, isDragon: true },
    { id: 'dragon_hydra_adult',         label: 'Lernaean Hydra — Adult',             category: 'dragon', targetSize: 4.0, tintable: true, isDragon: true },
    { id: 'dragon_hydra_titan',         label: 'Lernaean Hydra — Titan',             category: 'dragon', targetSize: 5.2, tintable: true, isDragon: true },
    { id: 'dragon_dracolich_s5',    label: 'Ascension: Dracolich (V+)',  category: 'ascension', targetSize: 4.2, tintable: true, isDragon: true },
    { id: 'dragon_shadow_s5',       label: 'Ascension: Shadow Calamity', category: 'ascension', targetSize: 4.2, tintable: true, isDragon: true },
    { id: 'dragon_stage_1',         label: 'Stage I (Legacy Slot)',      category: 'ascension', targetSize: 2.6, tintable: true, isDragon: true },
    { id: 'dragon_stage_2',         label: 'Stage II (Legacy Slot)',     category: 'ascension', targetSize: 3.0, tintable: true, isDragon: true },
    { id: 'dragon_stage_3',         label: 'Stage III (Legacy Slot)',    category: 'ascension', targetSize: 3.4, tintable: true, isDragon: true },
    { id: 'dragon_stage_4',         label: 'Stage IV (Legacy Slot)',     category: 'ascension', targetSize: 3.8, tintable: true, isDragon: true },
    { id: 'dragon_stage_5',         label: 'Stage V (Legacy Slot)',      category: 'ascension', targetSize: 4.2, tintable: true, isDragon: true },
    { id: 'dragon_stage_6',         label: 'Stage VI (Legacy Slot)',     category: 'ascension', targetSize: 4.6, tintable: true, isDragon: true },
    { id: 'dragon_stage_7',         label: 'Stage VII (Legacy Slot)',    category: 'ascension', targetSize: 5.0, tintable: true, isDragon: true },
    { id: 'dragon_stage_8',         label: 'Stage VIII (Legacy Slot)',   category: 'ascension', targetSize: 5.4, tintable: true, isDragon: true },
    { id: 'npc_the_successor',      label: 'Branded Sovereign',          category: 'npc',       targetSize: 2.4, tintable: false, isDragon: false },
    { id: 'npc_knight_silverlance', label: 'Silverlance Knight',         category: 'npc',       targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_soldier_vaelgard',   label: 'Vaelgard Pikeman',           category: 'npc',       targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_mage_astral',        label: 'Astral Battle-Mage',         category: 'npc',       targetSize: 2.1, tintable: false, isDragon: false },
    { id: 'npc_bandit_ironfang',    label: 'Ironfang Raider',            category: 'npc',       targetSize: 2.0, tintable: false, isDragon: false },
    { id: 'npc_dragon_knight',      label: 'Dragon-Knight Retinue',      category: 'npc',       targetSize: 2.2, tintable: false, isDragon: false },
    { id: 'spirit_shade_wisp',      label: 'Spirit Shade Host',          category: 'npc',       targetSize: 2.0, tintable: true,  isDragon: false },
    { id: 'wyvern_wild',            label: 'Feral Crag-Wyvern',          category: 'npc',       targetSize: 3.2, tintable: false, isDragon: true  },
    { id: 'fauna_stag',             label: 'Woodland Stag',              category: 'npc',       targetSize: 1.6, tintable: false, isDragon: false }
];

const activeMixers = [];
const REMOVED_MANIFEST_KEY = 'sor_removed_manifest_slots';

const RigAnimator = {
    rotateBoneCharAxis(bone, charAxis, angleRad, targetQuat) {
        const restCharQuat = bone.userData.restCharQuat;
        if (!restCharQuat || Math.abs(angleRad) < 1e-6) return;
        const localAxis = charAxis.clone().applyQuaternion(restCharQuat.clone().invert()).normalize();
        const deltaQ = new THREE.Quaternion().setFromAxisAngle(localAxis, angleRad);
        targetQuat.multiply(deltaQ);
    },

    applyBoneTarget(bone, targetQuat, alpha) {
        if (bone.quaternion.dot(targetQuat) < 0) {
            targetQuat.set(-targetQuat.x, -targetQuat.y, -targetQuat.z, -targetQuat.w);
        }
        bone.quaternion.slerp(targetQuat, alpha);
    },

    analyzeSkeleton(root, box, size, isDragon, rotY = 0) {
        const invRot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
        const rig = {
            hips: [], spine: [], neck: [], head: [], jaw: [],
            wingsL: [], wingsR: [], armsL: [], armsR: [],
            legsL: [], legsR: [], tail: [], allBones: [],
            isDragon: !!isDragon,
            charForward: new THREE.Vector3(0, 0, 1).applyQuaternion(invRot).normalize(),
            charRight: new THREE.Vector3(-1, 0, 0).applyQuaternion(invRot).normalize(),
            charUp: new THREE.Vector3(0, 1, 0)
        };
        const center = new THREE.Vector3();
        box.getCenter(center);

        root.updateMatrixWorld(true);
        const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
        const charMat = new THREE.Matrix4();
        const wp = new THREE.Vector3();

        root.traverse((node) => {
            if (!node.isBone) return;
            node.userData.restRot = node.rotation.clone();
            node.userData.restQuat = node.quaternion.clone();
            node.userData.restPos = node.position.clone();
            charMat.multiplyMatrices(rootInv, node.matrixWorld);
            node.userData.restCharQuat = new THREE.Quaternion().setFromRotationMatrix(charMat);
            rig.allBones.push(node);

            const n = (node.name || '').toLowerCase();
            const isLeft = /(\bleft|\bl_|_l\b|\.l\b|-l\b|mixamorigleft|left_)/.test(n);
            const isRight = /(\bright|\br_|_r\b|\.r\b|-r\b|mixamorigright|right_)/.test(n);

            if (/jaw|mandible|mouth|chin/.test(n)) { rig.jaw.push(node); return; }
            if (/head|skull|cranium/.test(n)) { rig.head.push(node); return; }
            if (/neck|cervical/.test(n)) { rig.neck.push(node); return; }
            if (/tail|caudal/.test(n)) { rig.tail.push(node); return; }
            if (/wing|pinion|membrane|feather/.test(n)) {
                if (isRight) rig.wingsR.push(node);
                else rig.wingsL.push(node);
                return;
            }
            if (/thigh|calf|shin|foot|toe|knee|upleg|leg|hock|hind/.test(n) && !/hips|pelvis/.test(n)) {
                if (isRight) rig.legsR.push(node);
                else rig.legsL.push(node);
                return;
            }
            if (/arm|shoulder|forearm|hand|clavicle|wrist|fore/.test(n)) {
                if (isRight) rig.armsR.push(node);
                else rig.armsL.push(node);
                return;
            }
            if (/hips|pelvis|root/.test(n)) { rig.hips.push(node); return; }
            if (/spine|torso|chest|back|lumbar|thorax/.test(n)) { rig.spine.push(node); return; }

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

        rig.validation = {
            hasCore: rig.allBones.length === 0 || ((rig.hips.length + rig.spine.length) > 0 && (rig.head.length + rig.neck.length) > 0),
            boneCount: rig.allBones.length,
            tier: rig.allBones.length >= 18 ? 1 : (rig.allBones.length >= 8 ? 2 : 3)
        };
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
        const moveMag = Math.min(1, state.moveMag || 0);
        const isFlying = !!state.isFlying;
        const isAttacking = !!state.isAttacking;
        const isWingAttacking = !!state.isWingAttacking;
        const isRoaring = !!state.isRoaring;
        const isBlocking = !!state.isBlocking;
        const isTailSweeping = !!state.isTailSweeping;
        const isResting = !!state.isResting;
        const isComa = !!state.isComa;
        const isSprinting = !!state.isSprinting;
        const isCrouching = !!state.isCrouching;
        const growth = state.growth || 0.2;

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

        const st = wrapper.userData.animState || (wrapper.userData.animState = { walkPhase: seed, flapPhase: seed, breathPhase: seed });
        const freqScale = 1 / Math.sqrt(0.75 + growth * 0.65);
        const strideFreq = (isSprinting ? 11.2 : (isCrouching ? 5.5 : 7.4)) * freqScale;
        if (!isFlying && moveMag > 0.08 && !isResting && !isComa) {
            st.walkPhase = (st.walkPhase + dt * strideFreq * (0.45 + 0.55 * moveMag)) % (Math.PI * 2);
        }
        const flapFreq = (isSprinting ? 8.2 : 5.8) * freqScale;
        if (isFlying) st.flapPhase = (st.flapPhase + dt * flapFreq) % (Math.PI * 2);
        st.breathPhase = (st.breathPhase + dt * (isResting ? 1.4 : 2.1) * freqScale) % (Math.PI * 2);

        const breath = Math.sin(st.breathPhase);
        const fwd = rig.charForward;
        const right = rig.charRight;
        const up = rig.charUp;
        const qTmp = new THREE.Quaternion();
        const alpha = Math.min(1, dt * 12);
        const isQuad = rig.isDragon || (rig.armsL.length > 0 && rig.legsL.length > 0 && rig.tail.length > 0);

        const phaseBL = st.walkPhase;
        const phaseFL = st.walkPhase + (isQuad ? Math.PI * 0.5 : Math.PI);
        const phaseBR = st.walkPhase + Math.PI;
        const phaseFR = st.walkPhase + (isQuad ? Math.PI * 1.5 : 0);

        rig.spine.forEach((b, idx) => {
            qTmp.copy(b.userData.restQuat);
            const pitch = breath * 0.025 + (isResting ? 0.12 : (isComa ? 0.22 : (isCrouching ? 0.10 : 0))) + (isAttacking ? -0.10 : 0);
            const yaw = (moveMag > 0.08 ? Math.sin(st.walkPhase) * 0.04 * moveMag : 0) + (isTailSweeping ? Math.sin(t * 14) * 0.14 : 0);
            this.rotateBoneCharAxis(b, right, pitch * (idx === 0 ? 1 : 0.6), qTmp);
            this.rotateBoneCharAxis(b, up, yaw, qTmp);
            this.applyBoneTarget(b, qTmp, alpha);
        });

        rig.neck.forEach((b, idx) => {
            qTmp.copy(b.userData.restQuat);
            const pitch = isAttacking ? 0.18 : (isResting ? -0.22 : (isCrouching ? -0.14 : breath * 0.03));
            this.rotateBoneCharAxis(b, right, pitch * (idx === 0 ? 1 : 0.7), qTmp);
            this.applyBoneTarget(b, qTmp, alpha);
        });

        rig.head.forEach((b) => {
            qTmp.copy(b.userData.restQuat);
            const pitch = isAttacking ? -0.14 : (isResting ? 0.18 : breath * 0.04);
            const yaw = Math.sin(t * 1.2) * 0.08 * (1 - moveMag);
            this.rotateBoneCharAxis(b, right, pitch, qTmp);
            this.rotateBoneCharAxis(b, up, yaw, qTmp);
            this.applyBoneTarget(b, qTmp, alpha);
        });

        rig.jaw.forEach((b) => {
            qTmp.copy(b.userData.restQuat);
            this.rotateBoneCharAxis(b, right, isAttacking ? -0.52 : -0.04, qTmp);
            this.applyBoneTarget(b, qTmp, Math.min(1, dt * 16));
        });

        [rig.wingsL, rig.wingsR].forEach((wingChain, wi) => {
            const sideSign = wi === 0 ? 1 : -1;
            wingChain.forEach((b, idx) => {
                qTmp.copy(b.userData.restQuat);
                if (isFlying) {
                    const p = st.flapPhase - idx * 0.32;
                    const s = Math.sin(p), c = Math.cos(p);
                    const upFold = Math.max(0, c);
                    this.rotateBoneCharAxis(b, fwd, sideSign * (0.12 + s * 0.50 - upFold * 0.14 * idx), qTmp);
                    this.rotateBoneCharAxis(b, up, sideSign * (0.12 - c * 0.22), qTmp);
                    this.rotateBoneCharAxis(b, right, -c * 0.18, qTmp);
                } else if (isBlocking) {
                    this.rotateBoneCharAxis(b, fwd, sideSign * (idx === 0 ? 0.14 : -0.45), qTmp);
                    this.rotateBoneCharAxis(b, up, sideSign * -0.48, qTmp);
                } else if (isWingAttacking) {
                    const sweep = Math.sin(t * 16) * 0.65;
                    this.rotateBoneCharAxis(b, fwd, sideSign * 0.18, qTmp);
                    this.rotateBoneCharAxis(b, up, sideSign * sweep, qTmp);
                } else if (isRoaring) {
                    this.rotateBoneCharAxis(b, fwd, sideSign * 0.45, qTmp);
                    this.rotateBoneCharAxis(b, up, sideSign * 0.18, qTmp);
                } else {
                    // Default closed furled posture (even while walking, resting, biting, or breathing)
                    this.rotateBoneCharAxis(b, fwd, sideSign * (idx === 0 ? 0.56 : -0.62) + sideSign * breath * 0.02, qTmp);
                    this.rotateBoneCharAxis(b, up, sideSign * (idx === 0 ? 1.16 : -1.10), qTmp);
                }
                this.applyBoneTarget(b, qTmp, alpha);
            });
        });

        const driveLimbChain = (chain, phase, isFore) => {
            chain.forEach((b, idx) => {
                qTmp.copy(b.userData.restQuat);
                if (isFlying) {
                    this.rotateBoneCharAxis(b, right, isFore ? -0.55 : -0.45, qTmp);
                } else if (moveMag > 0.08) {
                    const s = Math.sin(phase - idx * 0.25);
                    const lift = Math.max(0, s);
                    const amp = (idx === 0 ? 0.44 : 0.32) * moveMag;
                    const swingAngle = (idx === 0) ? (s * amp) : (-lift * 0.48 * moveMag);
                    this.rotateBoneCharAxis(b, right, swingAngle, qTmp);
                } else if (isCrouching) {
                    this.rotateBoneCharAxis(b, right, idx === 0 ? 0.25 : -0.45, qTmp);
                }
                this.applyBoneTarget(b, qTmp, alpha);
            });
        };

        driveLimbChain(rig.legsL, phaseBL, false);
        driveLimbChain(rig.legsR, phaseBR, false);

        if (isQuad) {
            driveLimbChain(rig.armsL, phaseFL, true);
            driveLimbChain(rig.armsR, phaseFR, true);
        } else {
            rig.armsL.forEach((b, idx) => {
                qTmp.copy(b.userData.restQuat);
                this.rotateBoneCharAxis(b, fwd, 0.14, qTmp);
                this.rotateBoneCharAxis(b, right, idx === 0 ? Math.sin(phaseFL) * 0.42 * moveMag : 0.14, qTmp);
                this.applyBoneTarget(b, qTmp, alpha);
            });
            rig.armsR.forEach((b, idx) => {
                qTmp.copy(b.userData.restQuat);
                this.rotateBoneCharAxis(b, fwd, -0.14, qTmp);
                const strike = isAttacking ? (idx === 0 ? 1.15 : 0.45) : (idx === 0 ? Math.sin(phaseFR) * 0.42 * moveMag : 0.14);
                this.rotateBoneCharAxis(b, right, strike, qTmp);
                this.applyBoneTarget(b, qTmp, isAttacking ? Math.min(1, dt * 16) : alpha);
            });
        }

        rig.tail.forEach((b, idx) => {
            qTmp.copy(b.userData.restQuat);
            const whip = isTailSweeping ? Math.sin(t * 16 - idx * 0.4) * 0.45 : 0;
            const yaw = Math.sin(t * (2.8 + moveMag * 2.4) - idx * 0.65) * (0.12 + moveMag * 0.12) + whip;
            this.rotateBoneCharAxis(b, up, yaw, qTmp);
            this.applyBoneTarget(b, qTmp, alpha);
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
        clone.traverse((node) => { if (node.isSkinnedMesh) hasSkinned = true; });
        const hasClips = entry.animations && entry.animations.length > 0;
        clone.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
                const nm = `${node.name || ''} ${(node.material && node.material.name) || ''}`.toLowerCase();
                const partRole = /belly|under|scute|jaw|chest_plate/.test(nm) ? 'belly'
                    : (/horn|claw|spike|bone|tooth|fang|beak|antler/.test(nm) ? 'horn'
                    : (/wing|membrane|feather|pinion/.test(nm) ? 'wing' : 'scale'));
                node.userData.partRole = partRole;

                if (node.material) {
                    node.material = node.material.clone();
                    if (slotMeta.isDragon) {
                        node.material.flatShading = true;
                        node.material.roughness = partRole === 'horn' ? 0.38 : (partRole === 'belly' ? 0.42 : 0.52);
                        node.material.metalness = partRole === 'horn' ? 0.35 : 0.20;
                        node.material.needsUpdate = true;
                    }
                    if (tintHex !== null && slotMeta.tintable) {
                        if (partRole === 'horn') node.material.color.setHex(0x1f2937);
                        else node.material.color.setHex(tintHex);
                    }
                    if (slotMeta.isDragon && !hasClips && !hasSkinned) {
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

        const rig = RigAnimator.analyzeSkeleton(clone, box, size, slotMeta.isDragon, entry.rotY || 0);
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
        const stIdx = Player.stageIdx || 0;
        const evo = Player.evolution || {};

        // 1. Forbidden Stage V+ Mortality Overrides
        if (stIdx >= 4 && evo.ascension === 'DRACOLICH' && this.cache['dragon_dracolich_s5']) return 'dragon_dracolich_s5';
        if (stIdx >= 4 && evo.ascension === 'SHADOW' && this.cache['dragon_shadow_s5']) return 'dragon_shadow_s5';

        // 2. Stage I: Universal Proto-Hatchling
        if (stIdx === 0) {
            if (this.cache['dragon_proto_s1']) return 'dragon_proto_s1';
            if (this.cache['dragon_stage_1']) return 'dragon_stage_1';
            if (this.cache['dragon_player']) return 'dragon_player';
            return null;
        }

        // 3. Stage II-VIII: Folklore Body Plan + Tier (with Fast-Track _adult fallback!)
        const bp = (evo.bodyPlan && evo.bodyPlan !== 'PROTO') ? evo.bodyPlan.toLowerCase() : 'western';
        const tier = stIdx <= 2 ? 'juvenile' : (stIdx <= 4 ? 'adult' : 'titan');
        const tierSlot = `dragon_${bp}_${tier}`;
        const adultFallback = `dragon_${bp}_adult`;
        const legacyStageSlot = `dragon_stage_${stIdx + 1}`;

        if (this.cache[tierSlot]) return tierSlot;
        if (this.cache[adultFallback]) return adultFallback;
        if (this.cache[legacyStageSlot]) return legacyStageSlot;
        if (this.cache['dragon_player']) return 'dragon_player';
        return null;
    },

    hotSwapLiveModels(slotId) {
        if (!scene) return;
        if ((slotId === 'dragon_egg_chrysalis' || slotId === 'egg_hatchling') && typeof buildEggMesh === 'function') {
            buildEggMesh();
        }
        if (slotId.startsWith('dragon_') && slotId !== 'dragon_egg_chrysalis' && dragonGroup) {
            const activeSlot = this.getActiveDragonSlot();
            const tintHex = typeof getDragonColorProfile === 'function'
                ? getDragonColorProfile().color
                : (MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0]).color;
            const prevState = (dragonRefs.customGlbMesh && dragonRefs.customGlbMesh.userData && dragonRefs.customGlbMesh.userData.animState)
                || dragonRefs.animState;
            if (dragonRefs.customGlbMesh) {
                if (dragonRefs.customGlbMesh.userData && dragonRefs.customGlbMesh.userData.mixer) {
                    const dmIdx = activeMixers.indexOf(dragonRefs.customGlbMesh.userData.mixer);
                    if (dmIdx !== -1) activeMixers.splice(dmIdx, 1);
                }
                dragonGroup.remove(dragonRefs.customGlbMesh);
                dragonRefs.customGlbMesh = null;
            }
            const custom = activeSlot ? this.instantiateSlot(activeSlot, tintHex) : null;
            dragonRefs.activeDragonSlotId = activeSlot;
            if (custom) {
                if (prevState) {
                    custom.userData.animState = {
                        walkPhase: prevState.walkPhase || 0,
                        flapPhase: prevState.flapPhase || 0,
                        breathPhase: prevState.breathPhase || 0
                    };
                }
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

