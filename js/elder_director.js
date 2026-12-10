/* ============================================================================
 * SCALES OF RUIN: ELDER DRAGON INTRUSIONS & SUB-ADULT NEST-PUSH DIRECTOR
 * ============================================================================ */

function buildStandaloneDragonMesh(bodyPlanId, bloodlineId, scaleScalar = 2.2) {
    const bp = bodyPlanId || 'WESTERN';
    const bl = (typeof BLOODLINES !== 'undefined' && BLOODLINES.find(b => b.id === bloodlineId)) || BLOODLINES[0];

    if (typeof AssetForge !== 'undefined') {
        const slotId = `dragon_${bp.toLowerCase()}_adult`;
        const custom = AssetForge.instantiateSlot(slotId, bl.color);
        if (custom) {
            custom.scale.multiplyScalar(scaleScalar * 0.42);
            return custom;
        }
    }

    const scaleMat = new THREE.MeshPhysicalMaterial({ color: bl.color, roughness: bl.roughness || 0.52, metalness: bl.metalness || 0.22, flatShading: true });
    const bellyMat = new THREE.MeshPhysicalMaterial({ color: bl.accent || 0xf59e0b, roughness: 0.45, metalness: 0.2, flatShading: true });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.35, flatShading: true });
    const wingMat = new THREE.MeshStandardMaterial({ color: bl.color, roughness: 0.62, side: THREE.DoubleSide, transparent: true, opacity: 0.9, flatShading: true });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const root = new THREE.Group();
    const thorax = new THREE.Group();
    thorax.position.set(0, 1.05, 0);
    root.add(thorax);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 2.2, 6), scaleMat);
    chest.rotation.x = Math.PI / 2;
    chest.castShadow = true;
    thorax.add(chest);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 2.0), bellyMat);
    belly.position.set(0, -0.44, 0);
    thorax.add(belly);

    for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.52, 4), hornMat);
        sp.position.set(0, 0.68, 0.72 - i * 0.48);
        sp.rotation.x = -0.3;
        thorax.add(sp);
    }

    const heads = [];
    const buildHead = (yawAng, ox) => {
        const neck = new THREE.Group();
        neck.position.set(ox, 0.26, 1.05);
        neck.rotation.y = yawAng;
        thorax.add(neck);

        const nMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.40, 1.25, 6), scaleMat);
        nMesh.rotation.x = Math.PI / 2 - 0.35;
        nMesh.position.set(0, 0.28, 0.52);
        nMesh.castShadow = true;
        neck.add(nMesh);

        const head = new THREE.Group();
        head.position.set(0, 0.56, 1.08);
        neck.add(head);

        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.95), scaleMat);
        skull.position.set(0, 0.08, 0.42);
        skull.castShadow = true;
        head.add(skull);

        [-1, 1].forEach(s => {
            const eye = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.16), eyeMat);
            eye.position.set(s * 0.35, 0.16, 0.55);
            const h = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.05, 4), hornMat);
            h.position.set(s * 0.24, 0.40, 0.0);
            h.rotation.set(-1.05, 0, s * -0.22);
            head.add(eye, h);
        });

        const jaw = new THREE.Group();
        jaw.position.set(0, -0.08, 0.14);
        head.add(jaw);
        const jawM = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.84), bellyMat);
        jawM.position.set(0, -0.05, 0.42);
        jaw.add(jawM);
        heads.push({ neck, head, jaw, baseYaw: yawAng });
    };
    buildHead(0, 0);
    if (bp === 'HYDRA') { buildHead(-0.45, -0.35); buildHead(0.45, 0.35); }
    if (bp === 'LUNG') {
        [-1, 1].forEach(s => {
            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 4), hornMat);
            ant.position.set(s * 0.24, 0.52, 0.15);
            ant.rotation.set(-0.5, 0, s * -0.3);
            heads[0].head.add(ant);
        });
    }

    const wings = [];
    if (['WESTERN', 'WYVERN', 'AMPHIPTERE'].includes(bp)) {
        [-1, 1].forEach(side => {
            const piv = new THREE.Group();
            piv.position.set(side * 0.58, 0.44, 0.32);
            const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 1.35, 5), scaleMat);
            spar.rotation.z = -side * Math.PI / 2;
            spar.position.set(side * 0.68, 0, 0);
            const mem = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.04, 1.25), wingMat);
            mem.position.set(side * 0.68, -0.02, -0.58);
            const out = new THREE.Group();
            out.position.set(side * 1.35, 0, 0);
            const spar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.45, 5), hornMat);
            spar2.rotation.z = -side * Math.PI / 2;
            spar2.position.set(side * 0.72, 0, -0.08);
            const mem2 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 1.15), wingMat);
            mem2.position.set(side * 0.72, -0.02, -0.62);
            out.add(spar2, mem2);
            piv.add(spar, mem, out);
            thorax.add(piv);
            wings.push({ piv, out, side });
        });
    }

    const legs = [];
    const showFore = !['WYVERN', 'GUIVRE', 'AMPHIPTERE'].includes(bp);
    const showHind = !['LINDWORM', 'GUIVRE', 'AMPHIPTERE'].includes(bp);
    [
        { vis: showFore, pos: [0.58, -0.15, 0.65] },
        { vis: showFore, pos: [-0.58, -0.15, 0.65] },
        { vis: showHind, pos: [0.62, -0.15, -0.68] },
        { vis: showHind, pos: [-0.62, -0.15, -0.68] }
    ].forEach(cfg => {
        if (!cfg.vis) return;
        const lp = new THREE.Group();
        lp.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        const limb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.90, 0.36), scaleMat);
        limb.position.y = -0.45;
        limb.castShadow = true;
        const paw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.48), hornMat);
        paw.position.set(0, -0.84, 0.12);
        lp.add(limb, paw);
        thorax.add(lp);
        legs.push(lp);
    });

    const tailSegs = [];
    const tailCount = ['LINDWORM', 'GUIVRE', 'AMPHIPTERE', 'LUNG'].includes(bp) ? 6 : 4;
    let pTail = thorax;
    for (let i = 0; i < tailCount; i++) {
        const tp = new THREE.Group();
        tp.position.set(0, i === 0 ? 0.06 : 0, i === 0 ? -1.05 : -0.78);
        const r = Math.max(0.10, 0.32 - i * 0.042);
        const tm = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.82, 6), scaleMat);
        tm.rotation.x = Math.PI / 2;
        tm.position.z = -0.40;
        tp.add(tm);
        pTail.add(tp);
        tailSegs.push(tp);
        pTail = tp;
    }

    root.scale.setScalar(scaleScalar);
    root.userData.elderRig = { thorax, heads, wings, legs, tailSegs, walkPhase: 0, flapPhase: 0 };
    return root;
}

function animateStandaloneDragon(mesh, dt, moveMag, isFlying, isAttacking, isRoaring, seed = 0) {
    const rig = mesh && mesh.userData && mesh.userData.elderRig;
    if (!rig) return;
    const t = performance.now() * 0.001 + seed;
    rig.walkPhase = (rig.walkPhase + dt * 7.2 * Math.max(0.2, moveMag)) % (Math.PI * 2);
    rig.flapPhase = (rig.flapPhase + dt * 5.6) % (Math.PI * 2);

    rig.wings.forEach(({ piv, out, side }) => {
        if (isFlying) {
            const s = Math.sin(rig.flapPhase), c = Math.cos(rig.flapPhase);
            piv.rotation.z = THREE.MathUtils.lerp(piv.rotation.z, side * (0.14 + s * 0.58), dt * 10);
            piv.rotation.y = THREE.MathUtils.lerp(piv.rotation.y, side * (0.14 - c * 0.25), dt * 10);
            out.rotation.z = THREE.MathUtils.lerp(out.rotation.z, side * s * 0.32, dt * 10);
            out.rotation.y = THREE.MathUtils.lerp(out.rotation.y, -side * 0.15, dt * 10);
        } else if (isRoaring) {
            piv.rotation.z = THREE.MathUtils.lerp(piv.rotation.z, side * 0.45, dt * 8);
            piv.rotation.y = THREE.MathUtils.lerp(piv.rotation.y, side * 0.20, dt * 8);
            out.rotation.y = THREE.MathUtils.lerp(out.rotation.y, -side * 0.25, dt * 8);
        } else {
            // Default closed furled wings on ground
            piv.rotation.z = THREE.MathUtils.lerp(piv.rotation.z, side * 0.55, dt * 7);
            piv.rotation.y = THREE.MathUtils.lerp(piv.rotation.y, side * 1.15, dt * 7);
            out.rotation.z = THREE.MathUtils.lerp(out.rotation.z, side * 0.35, dt * 7);
            out.rotation.y = THREE.MathUtils.lerp(out.rotation.y, -side * 2.05, dt * 7);
        }
    });

    const walkOffsets = [Math.PI * 0.5, Math.PI * 1.5, 0.0, Math.PI];
    rig.legs.forEach((leg, idx) => {
        if (isFlying) {
            leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0.55, dt * 6);
        } else if (moveMag > 0.08) {
            leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, -Math.sin(rig.walkPhase + walkOffsets[idx % 4]) * 0.45 * moveMag, dt * 12);
        } else {
            leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, dt * 8);
        }
    });

    rig.tailSegs.forEach((seg, idx) => {
        seg.rotation.y = Math.sin(t * 2.6 - idx * 0.65) * (0.12 + moveMag * 0.10);
    });

    rig.heads.forEach((h, hi) => {
        h.neck.rotation.x = THREE.MathUtils.lerp(h.neck.rotation.x, isRoaring ? -0.32 : (isAttacking ? 0.26 : Math.sin(t * 1.6 + hi) * 0.04), dt * 10);
        h.jaw.rotation.x = THREE.MathUtils.lerp(h.jaw.rotation.x, (isRoaring || isAttacking) ? 0.62 : 0.04, dt * 14);
    });
}

const ElderDirector = {
    sightingTimer: 48,
    nestPushTriggered: false,
    nestClaimed: false,

    reset() {
        this.sightingTimer = 48;
        this.nestPushTriggered = false;
        this.nestClaimed = false;
    },

    _pickRandomBreed() {
        const bp = BODY_PLANS[Math.floor(Math.random() * BODY_PLANS.length)];
        const bl = BLOODLINES[Math.floor(Math.random() * BLOODLINES.length)];
        return { bp, bl };
    },

    _spawnElderEntity(role, sx, sz, destX, destZ) {
        const { bp, bl } = this._pickRandomBreed();
        const isNestUsurper = role === 'NEST_USURPER';
        const scale = isNestUsurper ? 1.85 : 2.25;
        const mesh = buildStandaloneDragonMesh(bp.id, bl.id, scale);
        const canFly = bp.canFly;
        const gy = Math.max(WATER_LEVEL + 0.5, getTerrainHeight(sx, sz));
        const startY = canFly ? gy + 16 : gy;
        mesh.position.set(sx, startY, sz);
        scene.add(mesh);

        const hp = isNestUsurper ? 520 : 780;
        const ent = {
            id: nextEntityId++,
            typeKey: 'ELDER_INTRUDER',
            isElderIntruder: true,
            elderRole: role,
            bodyPlanId: bp.id,
            name: isNestUsurper ? `Rival Adult ${bp.name}` : `Elder ${bl.name.split(' ')[0]} ${bp.name}`,
            faction: 'RIVAL_DRAGON',
            hp, maxHp: hp,
            speed: isNestUsurper ? 11.2 : 12.5,
            dmg: isNestUsurper ? 24 : 34,
            range: 5.5,
            meat: 110, gold: 120, growthXP: isNestUsurper ? 0.16 : 0.22,
            behavior: 'ELDER_DRAGON',
            isBoss: true, isMagic: false, canFly, isFlying: canFly,
            x: sx, y: startY, z: sz,
            yaw: Math.atan2(destX - sx, destZ - sz),
            homeX: destX, homeZ: destZ, destX, destZ,
            wanderAngle: 0, attackCd: 0, animAttackTimer: 0,
            roarTimer: isNestUsurper ? 8.0 : 2.5,
            lifeTimer: isNestUsurper ? 9999 : 55,
            stunTimer: 0, burnTimer: 0, chillTimer: 0, moraleBuff: 0,
            stampedeTimer: 0, stampedeVx: 0, stampedeVz: 0,
            kills: 0, infamyRank: 2,
            stateLabel: isNestUsurper ? 'Claiming Ashcrag Nest!' : (role === 'VILLAGE_RAID' ? 'Raiding Village!' : 'Passing Through'),
            mesh
        };
        entities.push(ent);
        return ent;
    },

    spawnSighting() {
        if (entities.some(e => e.isElderIntruder)) return;
        const a = Math.random() * Math.PI * 2;
        const sx = Math.cos(a) * 290, sz = Math.sin(a) * 290;
        const isRaid = Math.random() < 0.45;
        let destX = -Math.cos(a) * 310, destZ = -Math.sin(a) * 310;
        let role = 'PASSERBY', targetName = 'the Heartland Valley';

        if (isRaid) {
            const villages = ['oakhaven', 'millford'].map(id => LANDMARKS.find(l => l.id === id)).filter(Boolean);
            const v = villages[Math.floor(Math.random() * villages.length)];
            if (v) { destX = v.x; destZ = v.z; role = 'VILLAGE_RAID'; targetName = v.name; }
        }

        const ent = this._spawnElderEntity(role, sx, sz, destX, destZ);
        if (typeof SoundFX !== 'undefined') SoundFX.playRoar();
        if (typeof CamState !== 'undefined') CamState.shake = Math.max(CamState.shake, 0.35);
        logEvent(
            isRaid ? `🐉 ELDER SIGHTING! A wandering ${ent.name} descends to raid ${targetName}!`
                   : `🐉 ELDER SIGHTING! A massive ${ent.name} is passing through ${targetName}, hunting prey.`,
            isRaid ? 'text-red-300 font-bold' : 'text-amber-300 font-bold'
        );
    },

    triggerNestPush() {
        this.nestPushTriggered = true;
        this.nestClaimed = true;
        const ent = this._spawnElderEntity('NEST_USURPER', -275, -275, -175, -175);
        if (typeof SoundFX !== 'undefined') SoundFX.playRoar();
        if (typeof CamState !== 'undefined') CamState.shake = 0.75;
        logEvent(`⚠️ TERRITORIAL PUSH! A rival ${ent.name} arrives to claim Ashcrag Nest! Flee [Space] or fight!`, 'text-red-400 font-bold');
        if (typeof spawnFloatingText === 'function') {
            spawnFloatingText(Player.x, Player.y + 3.5, Player.z, 'NEST INVADED! FLEE OR FIGHT!', '#f87171');
        }
    },

    _resolveElderTarget(e, dPlayer) {
        if (e.elderRole === 'NEST_USURPER') {
            const dNest = Math.hypot(e.x + 175, e.z + 175);
            const playerInNest = Math.hypot(Player.x + 175, Player.z + 175) < 62;
            if (e.roarTimer > 0) {
                e.stateLabel = `Roaring Warning (${Math.ceil(e.roarTimer)}s)!`;
                e.destX = -175; e.destZ = -175;
            } else if (!Player.isDead && !Player.isComa && (playerInNest || e.hp < e.maxHp * 0.98) && dPlayer < 85) {
                e.stateLabel = 'Driving You From Nest!';
                return { isPlayer: true, x: Player.x, y: Player.y, z: Player.z };
            } else if (dNest > 22) {
                e.destX = -175; e.destZ = -175;
                e.stateLabel = 'Guarding Claimed Nest';
            } else {
                e.wanderAngle += (Math.random() - 0.5) * 0.8 * 0.016;
                e.destX = -175 + Math.cos(e.wanderAngle) * 18;
                e.destZ = -175 + Math.sin(e.wanderAngle) * 18;
                e.stateLabel = 'Nest Territory Claimed';
            }
            return null;
        }

        let target = null;
        let bestD = e.elderRole === 'VILLAGE_RAID' ? 42 : 28;
        if (!Player.isDead && !Player.isComa && (e.hp < e.maxHp * 0.99 || dPlayer < 16)) {
            target = { isPlayer: true, x: Player.x, y: Player.y, z: Player.z };
            bestD = dPlayer;
        }
        for (let j = 0; j < entities.length; j++) {
            const o = entities[j];
            if (o === e || o.isElderIntruder) continue;
            const okPrey = o.faction === 'WILDLIFE' || (e.elderRole === 'VILLAGE_RAID' && ['FREEFOLK', 'SILVERLANCE', 'VAELGARD'].includes(o.faction));
            if (!okPrey) continue;
            const d = Math.hypot(o.x - e.x, o.z - e.z);
            if (d < bestD) { bestD = d; target = { isPlayer: false, ref: o, x: o.x, y: o.y, z: o.z }; }
        }
        return target;
    },

    updateEntity(e, dt) {
        const prevX = e.x, prevZ = e.z;
        e.roarTimer = Math.max(0, (e.roarTimer || 0) - dt);
        e.lifeTimer -= dt;

        if (e.elderRole !== 'NEST_USURPER' && e.lifeTimer <= 0) {
            e.stateLabel = 'Departing Valley';
            e.isFlying = e.canFly;
            const outAng = Math.atan2(e.x, e.z);
            e.yaw = outAng;
            e.x += Math.sin(outAng) * e.speed * 1.3 * dt;
            e.z += Math.cos(outAng) * e.speed * 1.3 * dt;
            const gy = Math.max(WATER_LEVEL + 0.5, getTerrainHeight(e.x, e.z));
            e.y = e.canFly ? THREE.MathUtils.lerp(e.y, gy + 26, dt * 1.5) : gy;
            e.mesh.position.set(e.x, e.y, e.z);
            e.mesh.rotation.y = e.yaw;
            animateStandaloneDragon(e.mesh, dt, 1.0, e.isFlying, false, false, e.id);
            if (Math.hypot(e.x, e.z) > 350) {
                scene.remove(e.mesh);
                const idx = entities.indexOf(e);
                if (idx !== -1) entities.splice(idx, 1);
            }
            return;
        }

        const dPlayer = Math.hypot(Player.x - e.x, Player.z - e.z);
        const target = this._resolveElderTarget(e, dPlayer);
        let moveMag = 0;

        if (target) {
            e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
            const dist = Math.hypot(target.x - e.x, target.z - e.z);
            if (dist > e.range) {
                e.x += Math.sin(e.yaw) * e.speed * dt;
                e.z += Math.cos(e.yaw) * e.speed * dt;
                moveMag = 1.0;
            } else if (e.attackCd <= 0) {
                e.attackCd = 1.45;
                e.animAttackTimer = 0.45;
                if (target.isPlayer) {
                    applyLocationalDamageToPlayer(e.dmg, false, e.name);
                } else if (target.ref) {
                    target.ref.hp -= e.dmg;
                    spawnParticleBurst(target.ref.x, target.ref.y + 1, target.ref.z, 0xdc2626, 4, 4);
                    if (target.ref.hp <= 0) {
                        const di = entities.indexOf(target.ref);
                        if (di !== -1) {
                            createCarcass(target.ref);
                            scene.remove(target.ref.mesh);
                            entities.splice(di, 1);
                        }
                    }
                }
            }
        } else {
            const dx = (e.destX ?? e.homeX) - e.x, dz = (e.destZ ?? e.homeZ) - e.z;
            if (Math.hypot(dx, dz) > 6) {
                e.yaw = Math.atan2(dx, dz);
                e.x += Math.sin(e.yaw) * e.speed * 0.82 * dt;
                e.z += Math.cos(e.yaw) * e.speed * 0.82 * dt;
                moveMag = 0.82;
            }
        }

        const gy = Math.max(WATER_LEVEL + 0.3, getTerrainHeight(e.x, e.z));
        const shouldFly = e.canFly && Math.hypot((e.destX ?? e.x) - e.x, (e.destZ ?? e.z) - e.z) > 45;
        e.isFlying = shouldFly;
        e.y = THREE.MathUtils.lerp(e.y, shouldFly ? gy + 12 : gy, dt * 3.5);
        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.y = e.yaw;
        animateStandaloneDragon(e.mesh, dt, moveMag, e.isFlying, (e.animAttackTimer || 0) > 0, e.roarTimer > 0, e.id);
    },

    onElderSlain(e) {
        if (!e || !e.isElderIntruder) return;
        if (e.elderRole === 'NEST_USURPER') {
            this.nestClaimed = false;
            Player.evoPoints += 1;
            SoundFX.playMilestone();
            logEvent('👑 YOU RECLAIMED ASHCRAG NEST from the Rival Adult Dragon! (+1 Evo Pt)', 'text-amber-300 font-bold');
        } else if (e.elderRole === 'VILLAGE_RAID') {
            shiftStanding('FREEFOLK', 15, 'Slew Village-Raiding Elder');
            logEvent(`🛡️ Slain raiding ${e.name}! Heartland Freefolk revere your defense!`, 'text-emerald-300 font-bold');
        }
    },

    update(dt) {
        if (!gameStarted || Player.isHatching || Player.isDead) return;
        if (Player.stageIdx >= 2 && !this.nestPushTriggered) {
            this.triggerNestPush();
            return;
        }
        if (Player.stageIdx < 3) {
            this.sightingTimer -= dt;
            if (this.sightingTimer <= 0) {
                this.sightingTimer = 55 + Math.random() * 45;
                if (Math.random() < 0.65) this.spawnSighting();
            }
        }
    }
};
