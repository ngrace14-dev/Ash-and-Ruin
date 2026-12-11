/* ============================================================================
 * SCALES OF RUIN: WAR DIRECTOR, RAIDS & LIVING ECOSYSTEM AI
 * ============================================================================ */

function createNPCMesh(typeKey, arch) {
    const g = new THREE.Group();
    const isArmored = arch.faction === 'SILVERLANCE' || arch.faction === 'VAELGARD' || arch.faction === 'SILVER_BOLT';
    const bodyMat = new THREE.MeshStandardMaterial({ color: arch.color, roughness: 0.6, metalness: isArmored ? 0.55 : 0.15 });
    const headMat = new THREE.MeshStandardMaterial({ color: arch.isBoss ? 0xfef08a : 0xd6d3d1, roughness: 0.5 });

    if (typeKey === 'STAG' || typeKey === 'BOAR') {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 1.45), bodyMat);
        torso.position.y = 0.75;
        torso.castShadow = true;
        g.add(torso);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.58), bodyMat);
        head.position.set(0, 1.15, 0.8);
        g.add(head);
    } else if (typeKey === 'CARAVAN') {
        const wagon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 2.2), bodyMat);
        wagon.position.y = 0.8;
        wagon.castShadow = true;
        g.add(wagon);
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.1, 6, 1, false, 0, Math.PI), headMat);
        canopy.rotation.z = Math.PI / 2;
        canopy.rotation.y = Math.PI / 2;
        canopy.position.y = 1.45;
        g.add(canopy);
    } else if (typeKey === 'WYVERN') {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.1), bodyMat);
        torso.position.y = 1.4;
        torso.castShadow = true;
        g.add(torso);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.1), bodyMat);
        wing.position.set(0, 1.65, 0.2);
        g.add(wing);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 5), headMat);
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 1.6, 1.45);
        g.add(head);
    } else if (typeof createPegMesh === 'function') {
        return createPegMesh(typeKey, arch);
    } else {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.15, 0.52), bodyMat);
        torso.position.y = 1.05;
        torso.castShadow = true;
        g.add(torso);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), headMat);
        head.position.y = 1.9;
        g.add(head);

        const wepMat = new THREE.MeshStandardMaterial({ color: arch.isMagic ? 0xc084fc : 0xe2e8f0, metalness: 0.7 });
        const wep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), wepMat);
        wep.position.set(0.52, 1.2, 0.35);
        wep.rotation.x = 0.45;
        g.add(wep);

        if ((arch.faction === 'SILVERLANCE' || arch.faction === 'VAELGARD') && arch.behavior !== 'RANGED') {
            const shield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.62), bodyMat);
            shield.position.set(-0.5, 1.05, 0.25);
            g.add(shield);
        }

        // Translucent forward Vision Cone for Kingdom Scouts
        if (arch.behavior === 'SCOUT') {
            const coneGeo = new THREE.CircleGeometry(28, 12, Math.PI * 0.5 - 0.55, 1.1);
            coneGeo.rotateX(-Math.PI / 2);
            const coneMat = new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.16,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.position.y = 0.18;
            g.add(cone);
        }
    }

    g.scale.setScalar(arch.scale);
    return g;
}

function spawnNPC(typeKey, x, z, patrolX = x, patrolZ = z, extra = {}) {
    if (entities.length >= MAX_ENTITIES && !extra.force) return null;
    const arch = NPC_ARCHETYPES[typeKey];
    let mesh = null;
    if (typeof AssetForge !== 'undefined') {
        const tempSlot = AssetForge.getSlotForNPC({ typeKey, faction: arch.faction, isSovereign: false, isBlessed: false });
        if (tempSlot) mesh = AssetForge.instantiateSlot(tempSlot);
    }
    if (!mesh) mesh = createNPCMesh(typeKey, arch);
    const y = Math.max(WATER_LEVEL + 0.2, getTerrainHeight(x, z));
    mesh.position.set(x, y, z);
    scene.add(mesh);

    const ent = {
        id: nextEntityId++,
        typeKey,
        name: arch.name,
        faction: arch.faction,
        hp: arch.hp,
        maxHp: arch.hp,
        speed: arch.speed,
        dmg: arch.dmg,
        range: arch.range,
        meat: arch.meat,
        gold: arch.gold,
        growthXP: arch.growthXP,
        behavior: arch.behavior,
        isMagic: !!arch.isMagic,
        isBoss: !!arch.isBoss,
        projColor: arch.projColor || 0xffffff,
        x, y, z,
        yaw: Math.random() * Math.PI * 2,
        homeX: patrolX,
        homeZ: patrolZ,
        destX: extra.destX ?? null,
        destZ: extra.destZ ?? null,
        squadTag: extra.squadTag || null,
        wanderAngle: Math.random() * Math.PI * 2,
        attackCd: 0,
        animAttackTimer: 0,
        stunTimer: 0,
        burnTimer: 0,
        chillTimer: 0,
        moraleBuff: 0,
        stampedeTimer: 0,
        stampedeVx: 0,
        stampedeVz: 0,
        kills: 0,
        infamyRank: 0,
        stateLabel: 'Wandering',
        mesh
    };
    entities.push(ent);
    return ent;
}

function spawnInitialEcosystem() {
    for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = 36 + Math.random() * 68;
        spawnNPC('STAG', Math.cos(a) * r - 35, Math.sin(a) * r - 35);
    }
    for (let i = 0; i < 8; i++) {
        spawnNPC('BOAR', -85 + (Math.random() - 0.5) * 90, 10 + (Math.random() - 0.5) * 90);
    }

    for (let i = 0; i < 4; i++) {
        spawnNPC('PEASANT', -148 + (Math.random() - 0.5) * 20, 88 + (Math.random() - 0.5) * 20, -148, 88);
    }
    for (let i = 0; i < 3; i++) {
        spawnNPC('PEASANT', -52 + (Math.random() - 0.5) * 16, 58 + (Math.random() - 0.5) * 16, -52, 58);
    }

    for (let i = 0; i < 4; i++) {
        spawnNPC('BANDIT', 16 + (Math.random() - 0.5) * 20, 188 + (Math.random() - 0.5) * 20, 16, 188);
    }
    spawnNPC('WARCHIEF', 16, 172, 16, 188);
    for (let i = 0; i < 3; i++) {
        spawnNPC('BANDIT', 14 + i * 4, 52, 18, -12);
    }

    spawnNPC('KNIGHT', 22, -14, 18, -12);
    spawnNPC('CROSSBOW', 26, -18, 18, -12);
    for (let i = 0; i < 4; i++) {
        spawnNPC('KNIGHT', 168 + (i % 2) * 12, -150 + Math.floor(i / 2) * 12, 178, -158);
    }
    for (let i = 0; i < 3; i++) {
        spawnNPC('CROSSBOW', 162 + i * 7, -142, 178, -158);
    }
    spawnNPC('PALADIN', 162, -148, 166, -148);

    spawnNPC('PIKEMAN', -25, 22, 0, 12);
    spawnNPC('ARBALEST', -30, 26, 0, 12);
    for (let i = 0; i < 4; i++) {
        spawnNPC('PIKEMAN', -168 + (i % 2) * 12, 176 - Math.floor(i / 2) * 12, -176, 185);
    }
    for (let i = 0; i < 3; i++) {
        spawnNPC('ARBALEST', -160 + i * 7, 168, -176, 185);
    }
    spawnNPC('WARMASTER', -160, 174, -164, 174);

    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        spawnNPC('MAGE', 168 + Math.cos(a) * 15, 155 + Math.sin(a) * 15, 168, 155);
    }
    spawnNPC('ARCHMAGE', 158, 148, 160, 148);

    spawnNPC('WYVERN', 35, -185, 20, -165);
    spawnNPC('WYVERN', -40, -210, -35, -180);

    // Kingdom Outrider Scouts patrolling valley crossroads & Mirror Lake borders
    spawnNPC('SCOUT', -55, -55, -20, -20);
    spawnNPC('SCOUT', 65, -45, 20, -12);
    const vaelScout = spawnNPC('SCOUT', -65, 95, -52, 58);
    if (vaelScout) { vaelScout.faction = 'VAELGARD'; vaelScout.name = 'Vaelgard Recon Scout'; }
}

const WarDirector = {
    ecoTimer: 0,
    slayerTimer: 0,
    sightingCooldown: 0,

    onDeityManifested() {
        // Manifesting Deity Form broadcasts your location to nearby Kingdom Forces!
        const alertRadius = Player.mythos.dread >= 60 ? 280 : 140;
        let alerted = 0;
        entities.forEach(e => {
            if (['SILVERLANCE', 'VAELGARD', 'SILVER_BOLT', 'MAGES'].includes(e.faction)) {
                const d = Math.hypot(e.x - Player.x, e.z - Player.z);
                if (d < alertRadius && areFactionsHostile(e.faction, 'DRAGON')) {
                    e.destX = Player.x;
                    e.destZ = Player.z;
                    alerted++;
                }
            }
        });
        if (Player.mythos.dread >= 40 && entities.filter(e => e.faction === 'SILVER_BOLT').length < 3) {
            spawnNPC('SLAYER', Player.x + 65, Player.z - 55, Player.x, Player.z, { destX: Player.x, destZ: Player.z, force: true });
            alerted++;
        }
        if (alerted > 0) {
            logEvent(`🚨 MANIFESTATION DETECTED! ${alerted} Kingdom patrols/slayers converge on your coordinates!`, 'text-orange-300 font-bold');
        }
    },

    update(dt) {
        this.ecoTimer += dt;
        this.slayerTimer += dt;
        this.sightingCooldown = Math.max(0, this.sightingCooldown - dt);
        WorldState.rumorCooldown = Math.max(0, WorldState.rumorCooldown - dt);

        if (this.ecoTimer >= 16) {
            this.ecoTimer = 0;
            const curTerr = typeof getTerrainType === 'function' ? getTerrainType(Player.x, Player.z) : 'CONTINENT_HEARTLAND';
            if (curTerr === 'CONTINENT_HEARTLAND') {
                if (entities.filter(e => e.typeKey === 'STAG').length < 10) {
                    const a = Math.random() * Math.PI * 2;
                    spawnNPC('STAG', Math.cos(a) * 65 - 20, Math.sin(a) * 65 - 20);
                }
                if (entities.filter(e => e.faction === 'BANDITS').length < 5) {
                    spawnNPC('BANDIT', 16 + (Math.random() - 0.5) * 16, 182, 18, -12);
                }
                if (entities.filter(e => e.faction === 'WYVERNS').length < 2) {
                    spawnNPC('WYVERN', 20 + (Math.random() - 0.5) * 60, -190, 10, -170);
                }
            } else if (curTerr !== 'OCEAN') {
                // Prune stale far-away non-boss NPCs when exploring distant continents/islands
                for (let k = entities.length - 1; k >= 0; k--) {
                    const ent = entities[k];
                    if (!ent.isBoss && !ent.isSovereign && !ent.isElderIntruder && Math.hypot(ent.x - Player.x, ent.z - Player.z) > 750) {
                        scene.remove(ent.mesh);
                        entities.splice(k, 1);
                    }
                }
                const localCount = entities.filter(e => Math.hypot(e.x - Player.x, e.z - Player.z) < 180).length;
                if (localCount < 6) {
                    const a = Math.random() * Math.PI * 2;
                    const sx = Player.x + Math.cos(a) * (45 + Math.random() * 55);
                    const sz = Player.z + Math.sin(a) * (45 + Math.random() * 55);
                    if (getTerrainType(sx, sz) === curTerr) {
                        const pool = curTerr === 'CONTINENT_EMBERCROWN' ? ['WYVERN', 'BOAR', 'BANDIT', 'WARCHIEF']
                            : (curTerr === 'CONTINENT_FROSTVEIL' ? ['STAG', 'KNIGHT', 'MAGE', 'SLAYER'] : ['STAG', 'BANDIT']);
                        const pick = pool[Math.floor(Math.random() * pool.length)];
                        spawnNPC(pick, sx, sz, sx, sz);
                    }
                }
            }
            if (Player.stageIdx >= 2 && Player.discoveredContinents && Player.discoveredContinents.length < 2 && WorldState.rumorCooldown <= 0) {
                WorldState.rumorCooldown = 48;
                logEvent('🧭 Migration Instinct: Heartland prey is thinning! Reach Adult (72%) and fly NE to Embercrown or SW to Frostveil!', 'text-sky-300');
            }
        }

        // 2. Guild of the Silver Bolt & Hoard Burglar Escalation
        if (this.slayerTimer >= 35) {
            this.slayerTimer = 0;
            const slayers = entities.filter(e => e.faction === 'SILVER_BOLT').length;
            if ((Player.mythos.dread >= 55 || Player.standings.SILVER_BOLT <= -50) && slayers < 3) {
                spawnNPC('SLAYER', 110, -120, Player.x, Player.z, { destX: -120, destZ: -120 });
                spawnNPC('SLAYER', 116, -114, Player.x, Player.z, { destX: -120, destZ: -120 });
                logEvent('🏹 Guild of the Silver Bolt dispatches Dragon-Slayers to hunt you!', 'text-sky-300');
            } else if (Player.hoard >= 250 && entities.filter(e => e.squadTag === 'BURGLAR').length === 0) {
                spawnNPC('BANDIT', -120, -135, -175, -175, { destX: -175, destZ: -175, squadTag: 'BURGLAR' });
                spawnNPC('BANDIT', -125, -130, -175, -175, { destX: -175, destZ: -175, squadTag: 'BURGLAR' });
                logEvent('💎 Hoard Allure! Ironfang Burglars creep toward Ashcrag Nest to plunder your gold!', 'text-amber-300');
            }
        }

        if (!WorldState.coalitionActive) {
            WorldState.warTimer -= dt;
            if (WorldState.warTimer <= 0) this.advanceWarPhase();
        }
        this.updateRaids(dt);
    },

    advanceWarPhase() {
        const nodeKeys = ['crossroads', 'lake'];
        const node = WorldState.nodes[WorldState.warTargetNode];

        if (WorldState.warPhase === 'MUSTER') {
            WorldState.warPhase = 'MARCH';
            WorldState.warTimer = 26;
            WorldState.warTargetNode = nodeKeys[Math.floor(Math.random() * nodeKeys.length)];
            const target = WorldState.nodes[WorldState.warTargetNode];

            spawnNPC('CARAVAN', -145, 86, 178, -158, { destX: 165, destZ: -145 });
            for (let i = 0; i < 3; i++) {
                spawnNPC('KNIGHT', 155 + i * 4, -135, target.x, target.z, { destX: target.x, destZ: target.z, squadTag: 'WAR_SILVER' });
                spawnNPC('PIKEMAN', -150 + i * 4, 155, target.x, target.z, { destX: target.x, destZ: target.z, squadTag: 'WAR_VAEL' });
            }
            spawnNPC('CROSSBOW', 160, -138, target.x, target.z, { destX: target.x, destZ: target.z, squadTag: 'WAR_SILVER' });
            spawnNPC('ARBALEST', -154, 158, target.x, target.z, { destX: target.x, destZ: target.z, squadTag: 'WAR_VAEL' });

            if (Player.stageIdx >= 2 || Math.hypot(Player.x - target.x, Player.z - target.z) < 240) {
                logEvent(`⚔️ War Columns march on ${target.name}!`, 'text-slate-200');
            }
        } else if (WorldState.warPhase === 'MARCH') {
            WorldState.warPhase = 'BATTLE';
            WorldState.warTimer = 24;
            SoundFX.playWarHorn();
            logEvent(`📯 PITCHED BATTLE at ${node.name}: Silverlance vs. Vaelgard!`, 'text-amber-300 font-bold');
        } else if (WorldState.warPhase === 'BATTLE') {
            WorldState.warPhase = 'AFTERMATH';
            WorldState.warTimer = 18;
            let sCount = 0, vCount = 0;
            entities.forEach(e => {
                if (Math.hypot(e.x - node.x, e.z - node.z) < 42) {
                    if (e.faction === 'SILVERLANCE') sCount++;
                    if (e.faction === 'VAELGARD') vCount++;
                }
            });
            if (sCount > vCount) {
                node.owner = 'SILVERLANCE';
                WorldState.kingdoms.SILVERLANCE.might = Math.min(100, WorldState.kingdoms.SILVERLANCE.might + 6);
                WorldState.kingdoms.VAELGARD.might = Math.max(25, WorldState.kingdoms.VAELGARD.might - 5);
                if (dragonRefs.crossroadsBanner && WorldState.warTargetNode === 'crossroads') {
                    dragonRefs.crossroadsBanner.material.color.setHex(0xe2e8f0);
                }
                logEvent(`🏳️ Silverlance claims ${node.name}!`, 'text-slate-200');
            } else if (vCount > sCount) {
                node.owner = 'VAELGARD';
                WorldState.kingdoms.VAELGARD.might = Math.min(100, WorldState.kingdoms.VAELGARD.might + 6);
                WorldState.kingdoms.SILVERLANCE.might = Math.max(25, WorldState.kingdoms.SILVERLANCE.might - 5);
                if (dragonRefs.crossroadsBanner && WorldState.warTargetNode === 'crossroads') {
                    dragonRefs.crossroadsBanner.material.color.setHex(0xdc2626);
                }
                logEvent(`🚩 Vaelgard seizes ${node.name}!`, 'text-red-300');
            }
        } else {
            WorldState.warPhase = 'MUSTER';
            WorldState.warTimer = 22;
        }
    },

    updateRaids(dt) {
        if (!WorldState.activeRaid) {
            WorldState.raidCooldown -= dt;
            if (WorldState.raidCooldown <= 0) {
                WorldState.raidCooldown = 62 + Math.random() * 25;
                const sid = Math.random() < 0.6 ? 'oakhaven' : 'millford';
                const s = WorldState.settlements[sid];
                if (s.state === 'RUINS') return;

                const lm = LANDMARKS.find(l => l.id === sid);
                const rRoll = Math.random();
                let raidType = 'Ironfang Pillage Raid';
                let fac = 'BANDITS';
                if (rRoll > 0.72) {
                    raidType = 'Feral Wyvern Frenzy';
                    fac = 'WYVERNS';
                } else if (rRoll > 0.45 && !WorldState.coalitionActive) {
                    raidType = 'Vaelgard Raid Vanguard';
                    fac = 'VAELGARD';
                }

                WorldState.activeRaid = { settlementId: sid, name: lm.name, type: raidType, faction: fac, timer: 42 };
                s.raidActive = true;
                s.raidType = raidType;

                const spawnX = lm.x + 36, spawnZ = lm.z + 28;
                if (fac === 'BANDITS') {
                    for (let i = 0; i < 4; i++) spawnNPC('BANDIT', spawnX + i * 3, spawnZ, lm.x, lm.z, { destX: lm.x, destZ: lm.z, squadTag: 'RAID' });
                } else if (fac === 'VAELGARD') {
                    for (let i = 0; i < 3; i++) spawnNPC('PIKEMAN', spawnX + i * 3, spawnZ, lm.x, lm.z, { destX: lm.x, destZ: lm.z, squadTag: 'RAID' });
                    spawnNPC('ARBALEST', spawnX + 9, spawnZ + 3, lm.x, lm.z, { destX: lm.x, destZ: lm.z, squadTag: 'RAID' });
                } else {
                    spawnNPC('WYVERN', spawnX, spawnZ, lm.x, lm.z, { destX: lm.x, destZ: lm.z, squadTag: 'RAID' });
                    spawnNPC('WYVERN', spawnX + 8, spawnZ + 6, lm.x, lm.z, { destX: lm.x, destZ: lm.z, squadTag: 'RAID' });
                }

                SoundFX.playSanctuaryBell();
                logEvent(`🔔 SANCTUARY BELL! ${raidType} threatens ${lm.name}!`, 'text-amber-300 font-bold');
            }
            return;
        }

        const raid = WorldState.activeRaid;
        raid.timer -= dt;
        const lm = LANDMARKS.find(l => l.id === raid.settlementId);
        const aliveRaiders = entities.filter(e => e.squadTag === 'RAID' && Math.hypot(e.x - lm.x, e.z - lm.z) < 65).length;

        if (aliveRaiders === 0) {
            WorldState.settlements[raid.settlementId].raidActive = false;
            WorldState.activeRaid = null;
            if (Math.hypot(Player.x - lm.x, Player.z - lm.z) < 65) {
                Player.hoard += 45;
                updateHoardVisuals();
                shiftStanding('FREEFOLK', 25, 'Saved Village');
                Player.mythos.reverence = Math.min(100, Player.mythos.reverence + 14);
                logEvent(`🛡️ ${lm.name} Saved! Villagers present +45 Gold Tribute (+25 Standing)!`, 'text-emerald-300 font-bold');
            } else {
                logEvent(`🛡️ ${lm.name} Militia drove off the ${raid.type}.`, 'text-slate-300');
            }
        } else if (raid.timer <= 0) {
            const s = WorldState.settlements[raid.settlementId];
            s.raidActive = false;
            s.state = raid.faction === 'VAELGARD' ? 'OCCUPIED' : 'PROSPEROUS';
            if (raid.faction === 'BANDITS') s.hp = Math.max(25, s.hp - 35);
            WorldState.activeRaid = null;
            logEvent(`🔥 ${lm.name} fell to the ${raid.type}!`, 'text-orange-300');
        }
    }
};

let nearestInspectedTarget = null;

function updateEntitiesAndCombat(dt) {
    nearestInspectedTarget = null;
    let closestInspectDist = 42;

    for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const prevX = e.x, prevZ = e.z;
        e.attackCd = Math.max(0, e.attackCd - dt);
        e.animAttackTimer = Math.max(0, (e.animAttackTimer || 0) - dt);
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.chillTimer = Math.max(0, e.chillTimer - dt);
        e.moraleBuff = Math.max(0, e.moraleBuff - dt);

        if (e.burnTimer > 0) {
            e.burnTimer -= dt;
            e.hp -= 9.5 * dt;
            if (Math.random() < 0.2) spawnParticleBurst(e.x, e.y + 1, e.z, 0xf97316, 1, 2);
            if (e.hp <= 0) {
                createCarcass(e);
                createSoulEcho(e);
                scene.remove(e.mesh);
                entities.splice(i, 1);
                if (e.isSovereign) onSovereignDied(e);
                continue;
            }
        }

        const distToPlayer = Math.hypot(e.x - Player.x, e.z - Player.z, e.y - Player.y);
        if (distToPlayer < closestInspectDist) {
            closestInspectDist = distToPlayer;
            nearestInspectedTarget = { isCarcass: false, entity: e };
        }

        if (e.stunTimer > 0) continue;
        if (e.isElderIntruder && typeof ElderDirector !== 'undefined') {
            ElderDirector.updateEntity(e, dt);
            continue;
        }
        if (e.isHerald && Player.herald && Player.herald.isMounted) continue;
        const speedMult = (e.chillTimer > 0 ? 0.5 : 1.0) * (e.moraleBuff > 0 ? 1.15 : 1.0);
        const dmgMult = e.moraleBuff > 0 ? 1.20 : 1.0;

        // Stampede Roar Directional Flush
        if (e.stampedeTimer > 0) {
            e.stampedeTimer -= dt;
            e.yaw = Math.atan2(e.stampedeVx, e.stampedeVz);
            e.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.x + e.stampedeVx * e.speed * 1.35 * dt));
            e.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.z + e.stampedeVz * e.speed * 1.35 * dt));
            const sgy = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(e.x, e.z));
            e.y = e.typeKey === 'WYVERN' ? sgy + 1.4 : sgy;
            e.mesh.position.set(e.x, e.y, e.z);
            e.mesh.rotation.y = e.yaw;
            continue;
        }

        // Essence Bait & Gold Bribe Lure Steering
        if (!e.isSovereign && !e.herdedToSovereign) {
            if (baits.length > 0 && ['WYVERNS', 'BANDITS', 'WILDLIFE'].includes(e.faction)) {
                const b = baits[0];
                if (Math.hypot(b.x - e.x, b.z - e.z) < 95) {
                    e.destX = b.x;
                    e.destZ = b.z;
                    e.stateLabel = 'Drawn to Essence Bait';
                }
            } else if (goldDrops.length > 0 && ['BANDITS', 'SILVERLANCE', 'VAELGARD'].includes(e.faction)) {
                const g = goldDrops[0];
                if (Math.hypot(g.x - e.x, g.z - e.z) < 75) {
                    e.destX = g.x;
                    e.destZ = g.z;
                    e.stateLabel = 'Drawn to Bribe Gold';
                }
            }
        }

        // Kingdom Scout Vision Cone Detection (Isle + Tall Grass Stealth Counterplay)
        const grassStealth = typeof GrassSystem !== 'undefined' ? GrassSystem.getStealthProfile() : { visibilityMult: 1.0 };
        if (e.behavior === 'SCOUT' && !Player.isDead && !Player.isComa) {
            const baseVision = Player.isManifested || Player.isFlying ? 38 : (Player.isCrouching ? 12 : 26);
            const visionRange = baseVision * grassStealth.visibilityMult;
            if (visionRange > 0 && distToPlayer < visionRange) {
                const fwdX = Math.sin(e.yaw), fwdZ = Math.cos(e.yaw);
                const toPX = (Player.x - e.x) / (distToPlayer || 1);
                const toPZ = (Player.z - e.z) / (distToPlayer || 1);
                const dot = fwdX * toPX + fwdZ * toPZ;
                if (dot > 0.55) {
                    e.stateLabel = 'SPOTTED DRAGON!';
                    if (WarDirector.sightingCooldown <= 0) {
                        WarDirector.sightingCooldown = 28;
                        SoundFX.playWarHorn();
                        spawnFloatingText(e.x, e.y + 2.6, e.z, '👁️ SIGHTING!', '#fbbf24');
                        logEvent(`👁️ ${e.name} spotted you and blew the Sighting Horn! Pursuit squad dispatched!`, 'text-orange-300 font-bold');
                        const unitKey = e.faction === 'VAELGARD' ? 'PIKEMAN' : 'KNIGHT';
                        spawnNPC(unitKey, e.x + 12, e.z + 10, Player.x, Player.z, { destX: Player.x, destZ: Player.z });
                        spawnNPC(e.faction === 'VAELGARD' ? 'ARBALEST' : 'CROSSBOW', e.x + 15, e.z + 12, Player.x, Player.z, { destX: Player.x, destZ: Player.z });
                    }
                }
            }
        }

        if ((e.behavior === 'PREY' && !e.herdedToSovereign) || (e.behavior === 'MILITIA' && Player.stageIdx >= 2 && Player.standings.FREEFOLK < 15)) {
            if (distToPlayer < 24 && !Player.isComa) {
                e.stateLabel = 'Fleeing in Terror!';
                e.yaw = Math.atan2(e.x - Player.x, e.z - Player.z);
                e.x += Math.sin(e.yaw) * e.speed * 1.15 * speedMult * dt;
                e.z += Math.cos(e.yaw) * e.speed * 1.15 * speedMult * dt;
            } else {
                wanderOrPatrol(e, dt, speedMult);
            }
        } else {
            let target = null;
            let bestDist = e.herdedToSovereign ? 250 : 34;

            if (e.herdedToSovereign) {
                const sov = getSovereignEntity();
                if (sov) {
                    target = { isPlayer: false, ref: sov, x: sov.x, y: sov.y, z: sov.z };
                    bestDist = Math.hypot(sov.x - e.x, sov.z - e.z);
                } else {
                    e.herdedToSovereign = false;
                }
            }

            if (!target && !Player.isDead && !Player.isComa && areFactionsHostile(e.faction, 'DRAGON')) {
                const stealthFactor = Player.isManifested || Player.isFlying ? 1.25 : (Player.isCrouching ? 0.48 : 0.72);
                const playerAggroRange = (e.behavior === 'DEFENSIVE' ? 8.5 : (22 + Player.growth * 15)) * stealthFactor * grassStealth.visibilityMult;
                if (playerAggroRange > 0 && distToPlayer < playerAggroRange) {
                    bestDist = distToPlayer;
                    target = { isPlayer: true, x: Player.x, y: Player.y, z: Player.z };
                }
            }

            if (!e.herdedToSovereign) {
                for (let j = 0; j < entities.length; j++) {
                    if (i === j) continue;
                    const other = entities[j];
                    if (areFactionsHostile(e.faction, other.faction)) {
                        const d = Math.hypot(other.x - e.x, other.z - e.z);
                        if (d < bestDist) {
                            bestDist = d;
                            target = { isPlayer: false, idx: j, ref: other, x: other.x, y: other.y, z: other.z };
                        }
                    }
                }
            }

            // Hostile factions also fight player's summoned Shades
            if (areFactionsHostile(e.faction, 'DRAGON')) {
                for (let sIdx = 0; sIdx < shades.length; sIdx++) {
                    const sh = shades[sIdx];
                    const d = Math.hypot(sh.x - e.x, sh.z - e.z);
                    if (d < bestDist) {
                        bestDist = d;
                        target = { isPlayer: false, isShade: true, ref: sh, x: sh.x, y: sh.y, z: sh.z };
                    }
                }
            }

            if (target) {
                e.stateLabel = target.isPlayer ? 'Engaging Dragon!' : `Fighting ${target.ref.name}`;
                e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
                const dist3D = Math.hypot(target.x - e.x, target.z - e.z, target.y - e.y);

                if (dist3D > e.range) {
                    const horizDist = Math.hypot(target.x - e.x, target.z - e.z);
                    if (horizDist > 1.8) {
                        e.x += Math.sin(e.yaw) * e.speed * speedMult * dt;
                        e.z += Math.cos(e.yaw) * e.speed * speedMult * dt;
                    }
                } else if (e.attackCd <= 0) {
                    e.attackCd = e.behavior === 'RANGED' ? 1.85 : 1.25;
                    e.animAttackTimer = 0.45;
                    if (e.behavior === 'RANGED') {
                        const dx = target.x - e.x;
                        const dy = (target.y + 1.0) - (e.y + 1.5);
                        const dz = target.z - e.z;
                        const len = Math.hypot(dx, dy, dz) || 1;
                        const pSpeed = e.isMagic ? 22 : 26;
                        spawnProjectile(
                            e.x, e.y + 1.5, e.z,
                            (dx / len) * pSpeed, (dy / len) * pSpeed, (dz / len) * pSpeed,
                            e.dmg * dmgMult, e.isMagic, e.projColor, e.faction, e.typeKey === 'SLAYER'
                        );
                    } else if (target.isPlayer) {
                        applyLocationalDamageToPlayer(e.dmg * dmgMult, false, e.name);
                    } else if (target.isShade && target.ref) {
                        target.ref.hp -= e.dmg * dmgMult;
                        spawnParticleBurst(target.ref.x, target.ref.y + 1, target.ref.z, getShadeStyle().accentColor, 3, 3);
                    } else if (target.ref) {
                        target.ref.hp -= e.dmg * dmgMult;
                        spawnParticleBurst(target.ref.x, target.ref.y + 1, target.ref.z, 0xdc2626, 3, 3);
                        if (target.ref.hp <= 0) {
                            e.kills = (e.kills || 0) + 1;
                            if (!e.isSovereign && !e.isBoss && e.kills === 2 && e.infamyRank === 0 && ['SILVERLANCE', 'VAELGARD', 'BANDITS', 'MAGES', 'FREEFOLK'].includes(e.faction)) {
                                e.infamyRank = 1;
                                e.name = `Veteran ${e.name}`;
                                e.maxHp = Math.round(e.maxHp * 1.25);
                                e.hp = e.maxHp;
                                e.dmg = Math.round(e.dmg * 1.2);
                            }
                            if (e.isSovereign || e.isPawnOfSovereign) {
                                awardSovereignKill(target.ref);
                            }
                            if (e.isHerald && typeof HeraldDirector !== 'undefined') {
                                HeraldDirector.awardXP(target.ref.isBoss ? 65 : 35);
                            }
                            const deadIdx = entities.indexOf(target.ref);
                            if (deadIdx !== -1) {
                                const deadEnt = target.ref;
                                createCarcass(deadEnt);
                                createSoulEcho(deadEnt);
                                scene.remove(deadEnt.mesh);
                                entities.splice(deadIdx, 1);
                                if (deadIdx < i) i--;
                                if (deadEnt.isSovereign) onSovereignDied(deadEnt);
                                if (deadEnt.isHerald && typeof HeraldDirector !== 'undefined') HeraldDirector.onHeraldSlain(deadEnt);
                            }
                        }
                    }
                }
            } else {
                wanderOrPatrol(e, dt, speedMult);
            }
        }

        e.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.x));
        e.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.z));
        if (e.typeKey !== 'WYVERN' && typeof getTerrainType === 'function' && getTerrainType(e.x, e.z) === 'OCEAN') {
            e.x = prevX; e.z = prevZ; e.wanderAngle += Math.PI * 0.7;
        }
        const gy = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(e.x, e.z));
        e.y = e.typeKey === 'WYVERN' ? gy + Math.sin(performance.now() * 0.004 + i) * 0.8 + 1.2 : gy;
        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.y = e.yaw;
        const stepDist = Math.hypot(e.x - prevX, e.z - prevZ);
        const npcMoveMag = Math.min(1, stepDist / Math.max(0.001, e.speed * dt));
        if (e.mesh.userData && e.mesh.userData.pegRig && typeof animatePegActor === 'function') {
            animatePegActor(e.mesh, npcMoveMag, (e.animAttackTimer || 0) > 0, i * 1.7);
        } else if (typeof RigAnimator !== 'undefined' && e.mesh.userData && (e.mesh.userData.rig || e.mesh.userData.clipRoles)) {
            RigAnimator.update(e.mesh, {
                moveMag: npcMoveMag,
                isFlying: e.typeKey === 'WYVERN',
                isAttacking: (e.animAttackTimer || 0) > 0,
                isResting: false,
                isComa: false,
                isSprinting: false
            }, dt, i * 1.7);
        }
    }

    for (let i = carcasses.length - 1; i >= 0; i--) {
        const c = carcasses[i];
        c.ttl -= dt;
        if (c.ttl <= 0) {
            scene.remove(c.mesh);
            carcasses.splice(i, 1);
            continue;
        }
        const d = Math.hypot(c.x - Player.x, c.z - Player.z);
        if (d < 12 && d < closestInspectDist) {
            closestInspectDist = d;
            nearestInspectedTarget = { isCarcass: true, carcass: c };
        }
    }

    for (let i = baits.length - 1; i >= 0; i--) {
        baits[i].ttl -= dt;
        baits[i].mesh.rotation.y += dt * 2.2;
        if (baits[i].ttl <= 0) {
            scene.remove(baits[i].mesh);
            baits.splice(i, 1);
        }
    }

    for (let i = goldDrops.length - 1; i >= 0; i--) {
        goldDrops[i].ttl -= dt;
        if (goldDrops[i].ttl <= 0) {
            scene.remove(goldDrops[i].mesh);
            goldDrops.splice(i, 1);
        }
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);

        let hit = false;
        if (!Player.isDead && areFactionsHostile(p.ownerFaction, 'DRAGON') &&
            Math.hypot(p.x - Player.x, p.y - (Player.y + 1.1), p.z - Player.z) < 1.6 + Player.growth * 1.4) {
            applyLocationalDamageToPlayer(p.dmg, p.isMagic, FACTIONS[p.ownerFaction]?.short || 'Marksman');
            if (p.isHarpoon) {
                Player.tetherCount = Math.min(3, Player.tetherCount + 1);
                logEvent(`⛓️ HARPOON TETHERED (${Player.tetherCount}/3)! Use Tail Sweep [3] to snap chains!`, 'text-sky-300 font-bold');
            }
            hit = true;
        } else {
            for (let j = entities.length - 1; j >= 0; j--) {
                const e = entities[j];
                if (areFactionsHostile(p.ownerFaction, e.faction) &&
                    Math.hypot(p.x - e.x, p.y - (e.y + 1), p.z - e.z) < 1.3) {
                    e.hp -= p.dmg;
                    spawnParticleBurst(e.x, e.y + 1, e.z, 0xc084fc, 3, 3);
                    if (e.hp <= 0) {
                        if (p.ownerFaction === 'SOVEREIGN_HERO') {
                            awardSovereignKill(e);
                        }
                        createCarcass(e);
                        createSoulEcho(e);
                        scene.remove(e.mesh);
                        entities.splice(j, 1);
                        if (e.isSovereign) onSovereignDied(e);
                    }
                    hit = true;
                    break;
                }
            }
        }

        if (hit || p.life <= 0 || p.y < getTerrainHeight(p.x, p.z)) {
            scene.remove(p.mesh);
            projectiles.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.6));
        if (pt.life <= 0) {
            scene.remove(pt.mesh);
            particles.splice(i, 1);
        }
    }
}

function wanderOrPatrol(e, dt, speedMult) {
    if (e.destX !== null && e.destZ !== null) {
        const dDest = Math.hypot(e.destX - e.x, e.destZ - e.z);
        if (dDest > 8) {
            e.stateLabel = e.behavior === 'CARAVAN' ? 'Hauling Supplies' : 'Marching';
            e.yaw = Math.atan2(e.destX - e.x, e.destZ - e.z);
            e.x += Math.sin(e.yaw) * e.speed * 0.72 * speedMult * dt;
            e.z += Math.cos(e.yaw) * e.speed * 0.72 * speedMult * dt;
            return;
        } else if (e.behavior === 'CARAVAN') {
            // Caravan reached Fort Silverlance safely: bolster Might & despawn
            WorldState.kingdoms.SILVERLANCE.might = Math.min(100, WorldState.kingdoms.SILVERLANCE.might + 4);
            const idx = entities.indexOf(e);
            if (idx !== -1) {
                scene.remove(e.mesh);
                entities.splice(idx, 1);
            }
            return;
        }
    }

    e.stateLabel = 'Patrolling';
    if (Math.random() < 0.015) {
        const dHome = Math.hypot(e.homeX - e.x, e.homeZ - e.z);
        if (dHome > 22) {
            e.wanderAngle = Math.atan2(e.homeX - e.x, e.homeZ - e.z);
        } else {
            e.wanderAngle += (Math.random() - 0.5) * 1.8;
        }
    }
    e.yaw = e.wanderAngle;
    e.x += Math.sin(e.yaw) * e.speed * 0.42 * speedMult * dt;
    e.z += Math.cos(e.yaw) * e.speed * 0.42 * speedMult * dt;
}





