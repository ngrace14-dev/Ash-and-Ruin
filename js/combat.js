/* ============================================================================
 * SCALES OF RUIN: COMBAT, KENSHI ANATOMY DAMAGE, CARCASSES & INTERACTION
 * ============================================================================ */

function createCarcass(ent) {
    const cGroup = new THREE.Group();
    const meatMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75, flatShading: true });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.6 });

    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), meatMat);
    chunk.scale.set(1.3, 0.65, 1.0);
    chunk.position.y = 0.3;
    cGroup.add(chunk);

    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 5, 8, Math.PI), boneMat);
    rib.position.y = 0.35;
    cGroup.add(rib);

    if (ent.gold > 0) {
        const pouch = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28, 0),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.5 })
        );
        pouch.position.set(0.45, 0.35, 0.25);
        cGroup.add(pouch);
    }

    const y = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(ent.x, ent.z));
    cGroup.position.set(ent.x, y, ent.z);
    scene.add(cGroup);

    carcasses.push({
        name: `${ent.name} Remains`,
        faction: ent.faction,
        isHuman: !['WILDLIFE', 'WYVERNS'].includes(ent.faction),
        x: ent.x,
        y,
        z: ent.z,
        meat: ent.meat,
        gold: ent.gold,
        growthXP: ent.growthXP,
        ttl: 150,
        mesh: cGroup
    });
}

function spawnProjectile(x, y, z, vx, vy, vz, dmg, isMagic, color, ownerFaction, isHarpoon = false) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(isHarpoon ? 0.24 : (isMagic ? 0.34 : 0.18), 6, 6),
        new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
    projectiles.push({ x, y, z, vx, vy, vz, dmg, isMagic, isHarpoon, ownerFaction, life: 2.6, mesh });
}

function spawnParticleBurst(x, y, z, color, count = 8, speed = 5) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * speed,
            vy: Math.random() * speed * 0.8 + 1.2,
            vz: (Math.random() - 0.5) * speed,
            life: 0.45 + Math.random() * 0.35
        });
    }
}

function applyLocationalDamageToPlayer(rawDmg, isMagic, attackerName) {
    if (Player.isDead) return;

    if (Player.isResting) {
        Player.isResting = false;
        logEvent('⚠️ Ambush! Torn out of rest!', 'text-red-400');
    }

    let mult = 1 - Math.min(0.55, (Player.skills.toughness - 1) * 0.022);
    if (!isMagic && Player.equippedHide === 'ironhide') mult *= 0.70;
    if (isMagic && Player.equippedHide === 'spellward') mult *= 0.55;
    if (!isMagic && /Slayer|Marksman|Arbalest|Successor/i.test(attackerName) && Player.harpoonResist > 0) {
        mult *= Math.max(0.4, 1 - Player.harpoonResist);
    }

    const finalDmg = Math.max(1.5, rawDmg * mult);

    const roll = Math.random();
    let part = 'core';
    if (Player.isFlying) {
        if (roll < 0.28) part = 'lwing';
        else if (roll < 0.56) part = 'rwing';
        else if (roll < 0.78) part = 'core';
        else part = 'tail';
    } else {
        if (roll < 0.22) part = 'head';
        else if (roll < 0.52) part = 'core';
        else if (roll < 0.65) part = 'claws';
        else if (roll < 0.78) part = 'lwing';
        else if (roll < 0.90) part = 'rwing';
        else part = 'tail';
    }

    Player.parts[part] -= finalDmg;
    Player.skills.toughness = Math.min(50, Player.skills.toughness + finalDmg * 0.018);

    if (!isMagic && Math.random() < 0.28) {
        Player.bleedRate = Math.min(3.5, Player.bleedRate + 0.45);
    }

    SoundFX.playHit();
    const vig = document.getElementById('damage-vignette');
    vig.style.opacity = '0.85';
    setTimeout(() => { if (!Player.isComa) vig.style.opacity = '0'; }, 210);
    spawnFloatingText(Player.x, Player.y + 2, Player.z, `-${Math.round(finalDmg)} ${part.toUpperCase()}`, '#f87171');

    if (Player.isFlying && (Player.parts.lwing < Player.maxPartHp * 0.22 || Player.parts.rwing < Player.maxPartHp * 0.22)) {
        Player.isFlying = false;
        logEvent('🩸 WING CRIPPLED! You plummet from the sky!', 'text-red-400 font-bold');
    }

    const fatalThreshold = -(35 + Player.skills.toughness * 2.2);
    if (Player.parts.core <= fatalThreshold || Player.parts.head <= fatalThreshold) {
        triggerPlayerDeath(`Slain by ${attackerName} after catastrophic vital trauma.`);
    } else if (!Player.isComa && (Player.parts.core <= 0 || Player.parts.head <= 0)) {
        Player.isComa = true;
        Player.isFlying = false;
        Player.comaTimer = 6.5;
        Player.skills.toughness = Math.min(50, Player.skills.toughness + 0.85);
        logEvent('💫 KNOCKED INTO RECOVERY COMA! Scales harden from trauma (+Toughness).', 'text-amber-300 font-bold');
    }
}

function triggerPlayerDeath(reason) {
    Player.isDead = true;
    Player.isFlying = false;
    Player.isComa = false;
    document.getElementById('coma-banner').classList.add('hidden');
    const bySuccessor = Player.sovereign.independent || /Successor/i.test(reason);
    document.getElementById('death-reason').textContent = bySuccessor
        ? `${reason} The Cycle of Succession is complete—your creation claims the Dragon's Heart!`
        : reason;
    document.getElementById('death-growth').textContent = `${(Player.growth * 100).toFixed(1)}% (${STAGES[Player.stageIdx].name})`;
    document.getElementById('death-hoard').textContent = `${Player.hoard} Gold`;
    const succBtn = document.getElementById('btn-death-succession');
    if (succBtn) {
        if (bySuccessor) succBtn.classList.remove('hidden');
        else succBtn.classList.add('hidden');
    }
    document.getElementById('death-modal').classList.remove('hidden');
    document.getElementById('death-modal').classList.add('flex');
}

function performBite() {
    if (!gameStarted || Player.isDead || Player.isComa || Player.cdBite > 0 || Player.stamina < 8) return;
    Player.isResting = false;
    Player.cdBite = 0.55;
    Player.stamina -= 8;
    Player.animAttackTimer = 0.35;
    SoundFX.playBite();

    const scaleMult = 0.75 + Player.growth * 1.9;
    const clawHealthFactor = Player.parts.claws < Player.maxPartHp * 0.25 ? 0.65 : 1.0;
    const savageMult = 1 + (Player.skills.savagery - 1) * 0.04;
    const fangBonus = Player.equippedWeapon === 'bloodfang' ? 1.28 : 1.0;
    const dmg = 20 * scaleMult * clawHealthFactor * savageMult * fangBonus * getActiveShadeAuraBonuses().dmgMult;
    const reach = 3.8 + Player.growth * 4.5;

    const fwdX = Math.sin(Player.yaw);
    const fwdZ = Math.cos(Player.yaw);

    let hitAny = false;
    for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const dx = e.x - Player.x;
        const dz = e.z - Player.z;
        const dist = Math.hypot(dx, dz, (e.y - Player.y) * 0.7);
        if (dist <= reach) {
            const dot = (dx * fwdX + dz * fwdZ) / (Math.hypot(dx, dz) || 1);
            if (dot > 0.15 || dist < 2.4) {
                damageNPC(i, dmg, false);
                if (Player.equippedWeapon === 'bloodfang' && entities[i]) {
                    entities[i].burnTimer = Math.max(entities[i].burnTimer, 3.0);
                }
                hitAny = true;
            }
        }
    }
    damageNearbyStructures(reach, dmg * 0.85, false);
    if (hitAny) {
        Player.skills.savagery = Math.min(50, Player.skills.savagery + 0.22);
    }
}

function performBreath() {
    if (!gameStarted || Player.isDead || Player.isComa || Player.cdBreath > 0 || Player.mana < 20) return;
    if (Player.parts.head < Player.maxPartHp * 0.15) {
        logEvent('⚠️ Jaws too mangled to channel elemental breath!', 'text-red-300');
        return;
    }
    Player.isResting = false;
    Player.cdBreath = 1.35;
    Player.mana -= 20;
    Player.animBreathTimer = 0.65;
    SoundFX.playBreath();

    const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
    const lungBonus = Player.equippedWeapon === 'cataclysm' ? 1.40 : 1.0;
    const arcanaMult = 1 + (Player.skills.arcana - 1) * 0.045;
    const scaleMult = 0.85 + Player.growth * 2.1;
    const dmg = 28 * scaleMult * arcanaMult * lungBonus * getActiveShadeAuraBonuses().dmgMult;
    const range = (11 + Player.growth * 12) * lungBonus;

    const fwdX = Math.sin(Player.yaw);
    const fwdZ = Math.cos(Player.yaw);

    for (let p = 1; p <= 10; p++) {
        const dist = (p / 10) * range;
        spawnParticleBurst(
            Player.x + fwdX * dist,
            Player.y + 1.3 + (Player.isFlying ? -0.15 * dist : 0),
            Player.z + fwdZ * dist,
            lin.breathColor,
            3,
            4.2
        );
    }

    let hitCount = 0;
    for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const dx = e.x - Player.x;
        const dz = e.z - Player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= range && Math.abs(e.y - Player.y) < 9) {
            const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
            if (dot > 0.58) {
                damageNPC(i, dmg, true);
                if (entities[i]) {
                    if (Player.lineage === 'infernal') entities[i].burnTimer = 4.0;
                    if (Player.lineage === 'tempest') entities[i].stunTimer = 1.3;
                    if (Player.lineage === 'voidfrost') entities[i].chillTimer = 4.5;
                }
                hitCount++;
            }
        }
    }
    damageNearbyStructures(range * 0.75, dmg, true);
    Player.skills.arcana = Math.min(50, Player.skills.arcana + 0.2 + hitCount * 0.15);
}

function performTailSweep() {
    if (!gameStarted || Player.isDead || Player.isComa || Player.cdTail > 0 || Player.stamina < 16) return;
    if (Player.parts.tail < Player.maxPartHp * 0.2) {
        logEvent('⚠️ Tail crippled! Cannot execute sweep!', 'text-red-300');
        return;
    }
    Player.isResting = false;
    Player.cdTail = 2.2;
    Player.stamina -= 16;
    SoundFX.playWing();

    const maceBonus = Player.equippedWeapon === 'tailmace' ? 1.65 : 1.0;
    const scaleMult = 0.8 + Player.growth * 1.85;
    const savageMult = 1 + (Player.skills.savagery - 1) * 0.035;
    const dmg = 18 * scaleMult * savageMult * maceBonus;
    const radius = 5.2 + Player.growth * 5.0;

    spawnParticleBurst(Player.x, Player.y + 0.8, Player.z, 0xfbbf24, 12, 7.5);
    if (Player.tetherCount > 0) {
        Player.tetherCount = 0;
        spawnFloatingText(Player.x, Player.y + 2.5, Player.z, '⛓️ CHAINS SNAPPED!', '#fbbf24');
        logEvent('⛓️ Tail Sweep snapped all Harpoon Tethers!', 'text-amber-300 font-bold');
    }

    for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const dx = e.x - Player.x;
        const dz = e.z - Player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= radius && Math.abs(e.y - Player.y) < 5) {
            const nx = dx / (dist || 1);
            const nz = dz / (dist || 1);
            const push = Player.equippedWeapon === 'tailmace' ? 6.5 : 4.0;
            e.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.x + nx * push));
            e.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.z + nz * push));
            e.stunTimer = 0.9;
            damageNPC(i, dmg, false);
        }
    }
}

function damageNPC(idx, dmg, isElemental) {
    const e = entities[idx];
    if (!e) return;

    // Apply Sovereign Adaptive Resistances
    let finalDmg = dmg;
    if (e.isSovereign) {
        const trophies = Player.sovereign.trophies || [];
        const counters = Player.sovereign.counterTraits || [];
        if (isElemental && (trophies.includes('SPELL_WARD') || counters.includes('ARCANE_AEGIS'))) {
            finalDmg *= 0.65;
        } else if (!isElemental && counters.includes('TITAN_PARRY')) {
            finalDmg *= 0.75;
        }
    }

    e.hp -= finalDmg;
    spawnParticleBurst(e.x, e.y + 1.2, e.z, isElemental ? 0xf97316 : 0xdc2626, 5, 4);
    spawnFloatingText(e.x, e.y + 2.1, e.z, `-${Math.round(finalDmg)}`, isElemental ? '#fb923c' : '#fde047');

    if (e.faction in Player.standings && e.hp > 0) {
        shiftStanding(e.faction, -4, 'Aggression');
    }

    if (e.hp <= 0) {
        logEvent(`💀 Slain ${e.name}! Feast or loot remains [E].`, 'text-amber-200');
        if (e.isBoss && Player.questIndex === 5) completeQuest();

        if (e.faction === 'BANDITS') {
            broadcastDeed({ type: 'SLAY_RAIDER', x: e.x, z: e.z, targetFaction: 'FREEFOLK', standingDelta: 12, revDelta: 4, label: 'Defended Realm' });
            shiftStanding('BANDITS', -8, 'Slain Raider');
        } else if (e.faction === 'WYVERNS') {
            broadcastDeed({ type: 'SLAY_WYVERN', x: e.x, z: e.z, targetFaction: 'FREEFOLK', standingDelta: 15, revDelta: 5, label: 'Slain Wyvern' });
        } else if (e.faction in Player.standings) {
            const penalty = e.faction === 'FREEFOLK' ? -25 : -15;
            broadcastDeed({ type: 'SLAY_MORTAL', x: e.x, z: e.z, targetFaction: e.faction, standingDelta: penalty, dreadDelta: 5, label: `Slain ${e.name}` });
        }

        createCarcass(e);
        createSoulEcho(e);
        scene.remove(e.mesh);
        entities.splice(idx, 1);
        if (e.isSovereign) onSovereignDied(e);
    }
}

function damageNearbyStructures(reach, dmg, isElemental) {
    for (const st of structures) {
        if (st.destroyed) continue;
        const d = Math.hypot(st.x - Player.x, st.z - Player.z);
        if (d > reach + 2.5) continue;

        if (st.type === 'SHRINE' && isElemental) {
            const s = WorldState.settlements[st.settlementId];
            if (s && !s.shrineLit) {
                s.shrineLit = true;
                updateSettlementVisuals(st.settlementId);
                shiftStanding('FREEFOLK', 15, 'Lit Shrine Brazier');
                Player.mythos.reverence = Math.min(100, Player.mythos.reverence + 8);
                logEvent('🔥 Lit the Village Dragon Shrine (+15 Freefolk Standing, +8 Reverence)!', 'text-amber-300 font-bold');
                spawnFloatingText(st.x, st.y + 3, st.z, 'Shrine Lit! +Reverence', '#fbbf24');
            }
            continue;
        }

        if (st.type === 'HUT' || st.type === 'TENT') {
            st.hp -= dmg;
            spawnParticleBurst(st.x, st.y + 2, st.z, isElemental ? 0xf97316 : 0x78350f, 5, 4);
            if (st.hp <= 0) {
                st.destroyed = true;
                if (st.roofMesh) st.roofMesh.visible = false;
                if (st.bodyMesh) st.bodyMesh.material.color.setHex(0x1f2937);
                else st.mesh.scale.y = 0.25;

                Player.hoard += st.gold;
                updateHoardVisuals();
                broadcastDeed({
                    type: 'RAZE_STRUCTURE', x: st.x, z: st.z,
                    targetFaction: st.faction, standingDelta: -25, dreadDelta: 10, label: 'Razed Settlement'
                });
                if (st.settlementId) {
                    const hutsLeft = structures.filter(x => x.settlementId === st.settlementId && x.type === 'HUT' && !x.destroyed).length;
                    if (hutsLeft === 0) {
                        WorldState.settlements[st.settlementId].state = 'RUINS';
                    }
                }
                spawnFloatingText(st.x, st.y + 2.5, st.z, `+${st.gold} 🪙 Plundered!`, '#fbbf24');
                logEvent(`🏚️ Razed structure for +${st.gold} Gold!`, 'text-orange-300');
            }
        }
    }
}

function performInteract() {
    if (!gameStarted || Player.isDead || Player.isComa) return;

    let bestIdx = -1;
    let bestDist = 5.5 + Player.growth * 3.5;
    for (let i = 0; i < carcasses.length; i++) {
        const d = Math.hypot(carcasses[i].x - Player.x, carcasses[i].z - Player.z);
        if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
        }
    }

    if (bestIdx !== -1) {
        const c = carcasses[bestIdx];
        const fangBonus = Player.equippedWeapon === 'bloodfang' ? 1.15 : 1.0;
        Player.hunger = Math.min(100, Player.hunger + c.meat * fangBonus);
        Player.parts.core = Math.min(Player.maxPartHp, Player.parts.core + 8);
        Player.growth = Math.min(Player.growthCap, Player.growth + c.growthXP);

        if (c.isHuman) {
            broadcastDeed({
                type: 'DEVOUR_HUMAN', x: c.x, z: c.z,
                targetFaction: c.faction, standingDelta: -14, dreadDelta: 7, label: 'Devoured Mortal'
            });
        }

        if (c.gold > 0) {
            Player.hoard += c.gold;
            Player.growth = Math.min(Player.growthCap, Player.growth + c.gold * 0.0005);
            updateHoardVisuals();
            spawnFloatingText(c.x, c.y + 2.4, c.z, `+${c.gold} 🪙 Hoard`, '#fbbf24');
            if (Player.questIndex === 4) completeQuest();
        }

        SoundFX.playBite();
        spawnFloatingText(Player.x, Player.y + 2.0, Player.z, `+${(c.growthXP * 100).toFixed(1)}% Growth`, '#4ade80');
        logEvent(`🥩 Devoured ${c.name} (+${(c.growthXP * 100).toFixed(1)}% Maturity).`, 'text-emerald-300');

        scene.remove(c.mesh);
        carcasses.splice(bestIdx, 1);

        if (Player.questIndex === 0) completeQuest();
        applyDragonAppearance();
        return;
    }

    const dLake = Math.hypot(Player.x - 0, Player.z - 12);
    if (dLake < 48 && Player.y < WATER_LEVEL + 2.5) {
        Player.thirst = 100;
        Player.stamina = Math.min(Player.maxStamina, Player.stamina + 25);
        spawnFloatingText(Player.x, Player.y + 2, Player.z, '💧 Thirst Quenched!', '#38bdf8');
        logEvent('💧 Drank cool water from Mirror Lake.', 'text-sky-300');
        if (Player.questIndex === 1) completeQuest();
        return;
    }

    logEvent('Nothing nearby to feast on or drink. Hunt prey or visit Mirror Lake!', 'text-slate-400');
}

function toggleFlightOrLeap() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    Player.isResting = false;

    const wingHealthy = Player.parts.lwing >= Player.maxPartHp * 0.22 && Player.parts.rwing >= Player.maxPartHp * 0.22;
    if (!wingHealthy) {
        logEvent('🩸 Wings are crippled (<22% HP)! Rest [R] to mend membranes before flying!', 'text-red-400');
        return;
    }

    if (STAGES[Player.stageIdx].canTrueFly) {
        if (!Player.isFlying) {
            if (Player.stamina < 12) return;
            Player.isFlying = true;
            Player.vy = 6.5;
            Player.stamina -= 8;
            SoundFX.playWing();
            if (Player.questIndex === 3) completeQuest();
        } else if (Player.stamina >= 6) {
            Player.vy = 7.0;
            Player.stamina -= 5;
            SoundFX.playWing();
        }
    } else {
        const groundY = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
        if (Player.y - groundY < 1.0 && Player.stamina >= 12) {
            Player.vy = 8.2;
            Player.stamina -= 12;
            SoundFX.playWing();
            spawnFloatingText(Player.x, Player.y + 1.8, Player.z, 'Wing Leap! (Fly at Stage II)', '#7dd3fc');
        }
    }
}

function toggleRest() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (Player.isFlying) {
        Player.isFlying = false;
        return;
    }
    Player.isResting = !Player.isResting;
    if (Player.isResting) {
        Player.bleedRate = 0;
        const dNest = Math.hypot(Player.x + 175, Player.z + 175);
        const nearSanctuary = ['oakhaven', 'millford'].some(sid => {
            const lm = LANDMARKS.find(l => l.id === sid);
            return WorldState.settlements[sid].state === 'SANCTUARY' && Math.hypot(Player.x - lm.x, Player.z - lm.z) < 42;
        });
        if (nearSanctuary) {
            logEvent('🛌 Resting at a Sacred Titan Sanctuary (3.0x rapid limb regeneration!).', 'text-amber-300');
        } else if (dNest < 34) {
            logEvent('🛌 Resting safely at Ashcrag Nest (2.5x rapid limb regeneration!).', 'text-emerald-300');
        } else {
            logEvent('🛌 Curled up to mend wounds & unlock Mutations [M]. Stay alert!', 'text-emerald-200');
        }
    }
}

function completeQuest() {
    const q = Player.quests[Player.questIndex];
    if (!q) return;
    Player.growth = Math.min(Player.growthCap, Player.growth + q.rewardGrowth);
    Player.evoPoints += q.rewardEvo;
    SoundFX.playMilestone();
    logEvent(`✨ INSTINCT FULFILLED! +${Math.round(q.rewardGrowth * 100)}% Growth & +${q.rewardEvo} Evo Pt!`, 'text-amber-300 font-bold');
    Player.questIndex = Math.min(Player.quests.length - 1, Player.questIndex + 1);
    applyDragonAppearance();
}



