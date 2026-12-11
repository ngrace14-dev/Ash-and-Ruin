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

function calculateThermalComfort() {
    const bellyPlate = Player.armor.core;
    const mobileWarmth = (bellyPlate && bellyPlate.mat && bellyPlate.buffer > 0 && MATERIAL_PROPS[bellyPlate.mat])
        ? MATERIAL_PROPS[bellyPlate.mat].heat
        : 0;

    const dNest = Math.hypot(Player.x + 175, Player.z + 175);
    let nestWarmth = 0;
    if (dNest < 36) {
        const rHoard = 2.0 + 0.18 * Math.sqrt(Math.max(0, Player.hoard));
        const rBody = 2.2 + Player.growth * 4.2;
        nestWarmth = Math.min(1.0, (rHoard * rHoard) / (rBody * rBody));
    }
    return Math.min(1.0, Math.max(mobileWarmth, nestWarmth));
}

function getArmorWeightPenalty() {
    let w = 0;
    for (const k in Player.armor) {
        const p = Player.armor[k];
        if (p && p.mat && p.buffer > 0 && MATERIAL_PROPS[p.mat]) {
            w += MATERIAL_PROPS[p.mat].weight;
        }
    }
    return Math.min(0.35, w);
}

function patchMissingScales(partKey = null) {
    if (!Player.isResting && Math.hypot(Player.x + 175, Player.z + 175) > 36) {
        logEvent('⚠️ Rest [R] at Ashcrag Geothermal Hoard to patch missing scales!', 'text-amber-300');
        return;
    }
    const keys = partKey ? [partKey] : Object.keys(Player.parts);
    let patched = 0;
    for (const k of keys) {
        if (Player.parts[k] >= Player.maxPartHp - 1) continue;
        if (Player.hoard >= 25) {
            Player.hoard -= 25;
            Player.parts[k] = Player.maxPartHp;
            patched++;
        } else if (Player.metals.steel >= 1) {
            Player.metals.steel -= 1;
            Player.parts[k] = Player.maxPartHp;
            patched++;
        }
    }
    if (patched > 0) {
        updateHoardVisuals();
        SoundFX.playMilestone();
        spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, 0xfbbf24, 12, 5);
        logEvent(`🛠️ Patched ${patched} scale zone(s) with precious metal!`, 'text-amber-300 font-bold');
        if (typeof renderArmorPanel === 'function') renderArmorPanel();
    } else {
        logEvent('⚠️ Need 25 Gold or 1 Steel per damaged limb (or scales are already intact).', 'text-slate-300');
    }
}

function overPlatePart(partKey, matKey) {
    if (Player.stageIdx < 3) {
        logEvent('⚠️ Requires Stage IV+ (Elder Drake) to Over-Plate scales!', 'text-amber-300');
        return;
    }
    if (matKey !== 'GOLD' && Player.stageIdx < 4) {
        logEvent('⚠️ Requires Stage V+ (Calamity) to forge Steel, Arcane, or Obsidian plating!', 'text-amber-300');
        return;
    }
    if (!Player.isResting && Math.hypot(Player.x + 175, Player.z + 175) > 36) {
        logEvent('⚠️ Rest [R] atop Ashcrag Geothermal Fissure to forge Over-Plates!', 'text-amber-300');
        return;
    }
    const mp = MATERIAL_PROPS[matKey];
    if (!mp) return;

    if (mp.metalKey && Player.metals[mp.metalKey] >= mp.metalCost) {
        Player.metals[mp.metalKey] -= mp.metalCost;
    } else if (Player.hoard >= mp.goldCost) {
        Player.hoard -= mp.goldCost;
        updateHoardVisuals();
    } else {
        logEvent(`⚠️ Need ${mp.goldCost} Gold${mp.metalKey ? ` or ${mp.metalCost} ${mp.metalKey}` : ''} to forge ${mp.name}!`, 'text-amber-300');
        return;
    }

    const scaledBuffer = Math.round(mp.bufferHp * (0.85 + Player.growth * 0.45));
    Player.armor[partKey] = { mat: matKey, buffer: scaledBuffer, maxBuffer: scaledBuffer };
    applyDragonAppearance();
    SoundFX.playMilestone();
    spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, mp.color, 16, 6);
    spawnFloatingText(Player.x, Player.y + 2.6, Player.z, `${mp.name} Plated!`, '#fbbf24');
    logEvent(`🛡️ Over-Plated ${partKey.toUpperCase()} with ${mp.name} (+${scaledBuffer} Ablative Shield)!`, 'text-amber-300 font-bold');
    if (typeof renderArmorPanel === 'function') renderArmorPanel();
}

function applyLocationalDamageToPlayer(rawDmg, isMagic, attackerName) {
    if (Player.isDead) return;

    if (Player.isResting) {
        Player.isResting = false;
        logEvent('⚠️ Ambush! Torn out of rest!', 'text-red-400');
    }

    // Stage IV+ Near-Impenetrable Scales: light non-siege strikes deflect!
    const isHeavyThreat = isMagic || /Slayer|Paladin|Warmaster|Archmage|Warchief|Successor|Usurper|Wyvern/i.test(attackerName);
    if (Player.stageIdx >= 3 && !isHeavyThreat && rawDmg < (13 + Player.growth * 6)) {
        SoundFX.playHit();
        spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, 0xfbbf24, 3, 4);
        spawnFloatingText(Player.x, Player.y + 2.2, Player.z, 'DEFLECTED!', '#e2e8f0');
        return;
    }

    const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { armorBonus: 0, bleedImmune: false };
    let mult = 1 - Math.min(0.55, (Player.skills.toughness - 1) * 0.022);
    if (!isMagic && mods.armorBonus > 0) mult *= Math.max(0.5, 1 - mods.armorBonus);
    if (!isMagic && Player.equippedHide === 'ironhide') mult *= 0.70;
    if (isMagic && Player.equippedHide === 'spellward') mult *= 0.55;
    if (!isMagic && /Slayer|Marksman|Arbalest|Successor/i.test(attackerName) && Player.harpoonResist > 0) {
        mult *= Math.max(0.4, 1 - Player.harpoonResist);
    }

    const wingGuardReady = Player.isBlocking && !Player.isFlying && !Player.isComa &&
        Player.parts.lwing >= Player.maxPartHp * 0.22 && Player.parts.rwing >= Player.maxPartHp * 0.22;
    if (wingGuardReady) {
        mult *= (isMagic ? 0.65 : 0.45);
        Player.stamina = Math.max(0, Player.stamina - 4);
    }

    const roll = Math.random();
    let part = 'core';
    if (wingGuardReady) {
        part = roll < 0.45 ? 'lwing' : (roll < 0.90 ? 'rwing' : 'core');
    } else if (Player.isFlying) {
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

    const plate = Player.armor[part];
    if (isMagic && plate && plate.mat && plate.buffer > 0 && MATERIAL_PROPS[plate.mat]) {
        mult *= (1 - MATERIAL_PROPS[plate.mat].magicResist);
    }

    let finalDmg = Math.max(1.5, rawDmg * mult);

    if (plate && plate.buffer > 0) {
        plate.buffer -= finalDmg;
        SoundFX.playHit();
        spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, MATERIAL_PROPS[plate.mat]?.color || 0xfbbf24, 6, 5);
        spawnFloatingText(Player.x, Player.y + 2, Player.z, `🛡️ -${Math.round(finalDmg)} ${part.toUpperCase()}`, '#cbd5e1');
        if (plate.buffer <= 0) {
            const overflow = Math.abs(plate.buffer);
            const brokenMat = plate.mat;
            plate.buffer = 0;
            plate.mat = null;
            applyDragonAppearance();
            logEvent(`💥 ${part.toUpperCase()} ${MATERIAL_PROPS[brokenMat]?.name || 'Plate'} SHATTERED!`, 'text-orange-300 font-bold');
            const gy = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(Player.x, Player.z));
            const shard = new THREE.Mesh(
                new THREE.BoxGeometry(0.75, 0.4, 0.75),
                new THREE.MeshStandardMaterial({ color: MATERIAL_PROPS[brokenMat]?.color || 0xfbbf24, metalness: 0.8 })
            );
            shard.position.set(Player.x + 1.5, gy + 0.25, Player.z + 1.5);
            scene.add(shard);
            goldDrops.push({ x: Player.x + 1.5, y: gy, z: Player.z + 1.5, gold: 25, ttl: 40, mesh: shard });
            if (overflow <= 0.5) return;
            finalDmg = overflow;
        } else {
            return;
        }
    }

    Player.parts[part] -= finalDmg;
    Player.skills.toughness = Math.min(50, Player.skills.toughness + finalDmg * 0.018);

    const mods2 = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { bleedImmune: false };
    if (!isMagic && !mods2.bleedImmune && Math.random() < 0.28) {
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

    const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { biteMult: 1.0 };
    const scaleMult = 0.75 + Player.growth * 1.9;
    const clawHealthFactor = Player.parts.claws < Player.maxPartHp * 0.25 ? 0.65 : 1.0;
    const savageMult = 1 + (Player.skills.savagery - 1) * 0.04;
    const fangBonus = Player.equippedWeapon === 'bloodfang' ? 1.28 : 1.0;
    const dmg = 20 * scaleMult * clawHealthFactor * savageMult * fangBonus * mods.biteMult * getActiveShadeAuraBonuses().dmgMult;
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
    if (Player.isWorldTitan && typeof TitanDirector !== 'undefined') {
        TitanDirector.damageMobileCitiesAt(Player.x + fwdX * (reach * 0.5), Player.z + fwdZ * (reach * 0.5), Player.y, reach + 24, dmg * 1.4, Player.isSubmerged);
    }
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

    const colProf = typeof getDragonColorProfile === 'function' ? getDragonColorProfile() : (MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0]);
    const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { breathMult: 1.0 };
    const lungBonus = Player.equippedWeapon === 'cataclysm' ? 1.40 : 1.0;
    const arcanaMult = 1 + (Player.skills.arcana - 1) * 0.045;
    const scaleMult = 0.85 + Player.growth * 2.1;
    const dmg = 28 * scaleMult * arcanaMult * lungBonus * mods.breathMult * getActiveShadeAuraBonuses().dmgMult;
    const range = (11 + Player.growth * 12) * lungBonus;

    const fwdX = Math.sin(Player.yaw);
    const fwdZ = Math.cos(Player.yaw);

    for (let p = 1; p <= 10; p++) {
        const dist = (p / 10) * range;
        spawnParticleBurst(
            Player.x + fwdX * dist,
            Player.y + 1.3 + (Player.isFlying ? -0.15 * dist : 0),
            Player.z + fwdZ * dist,
            colProf.breathColor,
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
    if (typeof WorldStreamer !== 'undefined' && getTerrainType(Player.x, Player.z) !== 'OCEAN') {
        const bx = Player.x + fwdX * (range * 0.55);
        const bz = Player.z + fwdZ * (range * 0.55);
        WorldStreamer.desiccateAt(bx, bz, 12 + Player.growth * 14, Player.isWorldTitan ? 0.85 : 0.25);
    }
    if (Player.isWorldTitan && typeof TitanDirector !== 'undefined') {
        TitanDirector.damageMobileCitiesAt(Player.x + fwdX * (range * 0.55), Player.z + fwdZ * (range * 0.55), Player.y, range * 0.65, dmg * 1.25, true);
    }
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
    Player.animTailTimer = 0.55;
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

function performWingAttack() {
    if (!gameStarted || Player.isDead || Player.isComa || (Player.cdWing || 0) > 0 || Player.stamina < 14) return;
    if (Player.parts.lwing < Player.maxPartHp * 0.22 && Player.parts.rwing < Player.maxPartHp * 0.22) {
        logEvent('⚠️ Both wings crippled! Cannot execute Wing Buffet!', 'text-red-300');
        return;
    }
    Player.isResting = false;
    Player.isBlocking = false;
    Player.cdWing = 2.4;
    Player.stamina -= 14;
    Player.animWingAttackTimer = 0.55;
    SoundFX.playWing();

    const scaleMult = 0.75 + Player.growth * 1.75;
    const wingMult = 1 + (Player.skills.wings - 1) * 0.03;
    const dmg = 14 * scaleMult * wingMult * getActiveShadeAuraBonuses().dmgMult;
    const radius = 4.8 + Player.growth * 4.5;
    const fwdX = Math.sin(Player.yaw), fwdZ = Math.cos(Player.yaw);

    spawnParticleBurst(Player.x + fwdX * 1.5, Player.y + 1.2, Player.z + fwdZ * 1.5, 0xe2e8f0, 10, 6.5);
    for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const dx = e.x - Player.x;
        const dz = e.z - Player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= radius && Math.abs(e.y - Player.y) < 5) {
            const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
            if (dot > -0.15) {
                const nx = dx / (dist || 1), nz = dz / (dist || 1);
                e.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.x + nx * 5.2));
                e.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, e.z + nz * 5.2));
                e.stunTimer = Math.max(e.stunTimer || 0, 1.1);
                damageNPC(i, dmg, false);
            }
        }
    }
    Player.skills.wings = Math.min(50, Player.skills.wings + 0.18);
    if (typeof OceanSystem !== 'undefined' && (Player.stageIdx >= 5 || Player.isWorldTitan)) {
        OceanSystem.emitHurricane(Player.x + fwdX * 12, Player.z + fwdZ * 12, 48 + Player.growth * 35, Player.isWorldTitan ? 1.8 : 0.9);
    }
    if (typeof TitanHostSystem !== 'undefined' && Player.isWorldTitan) {
        TitanHostSystem.cullSettlements(0.45);
        if (typeof TitanDirector !== 'undefined') {
            TitanDirector.damageMobileCitiesAt(Player.x, Player.z, Player.y, 65 + Player.growth * 30, dmg * 1.2, true);
        }
    }
}

function toggleWingBlock(forceState = null) {
    if (!gameStarted || Player.isDead || Player.isComa || Player.isFlying) {
        Player.isBlocking = false;
        return;
    }
    Player.isResting = false;
    const next = forceState !== null ? !!forceState : !Player.isBlocking;
    if (next && (Player.parts.lwing < Player.maxPartHp * 0.22 || Player.parts.rwing < Player.maxPartHp * 0.22)) {
        if (forceState === null) logEvent('⚠️ Wing crippled! Cannot raise Wing Guard!', 'text-red-300');
        Player.isBlocking = false;
        return;
    }
    Player.isBlocking = next;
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

        // Savior Humiliation: rescuing a critical (<35% HP) Sovereign spikes Loathing (+15)!
        const sov = typeof getSovereignEntity === 'function' ? getSovereignEntity() : null;
        if (sov && sov.hp < sov.maxHp * 0.35 && Math.hypot(e.x - sov.x, e.z - sov.z) < 28 && !Player.sovereign.independent) {
            addSovereignLoathing(15, 'Humiliating Rescue');
            logEvent(`😤 ${sov.name} resents being rescued at death's door (+15 Loathing)!`, 'text-orange-300');
        }

        createCarcass(e);
        createSoulEcho(e);
        scene.remove(e.mesh);
        entities.splice(idx, 1);
        if (e.isSovereign) onSovereignDied(e);
        if (e.isElderIntruder && typeof ElderDirector !== 'undefined') ElderDirector.onElderSlain(e);
        if (e.isHerald && typeof HeraldDirector !== 'undefined') HeraldDirector.onHeraldSlain(e);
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

function getDietStatus() {
    const { protein, vitality, essence } = Player.diet;
    if (protein >= 30 && vitality >= 30 && essence >= 30) {
        return { label: 'Perfect Diet (+50% Growth)', growthMult: 1.5, healMult: 1.35, css: 'text-emerald-300' };
    }
    if (protein < 15 && vitality < 15 && essence < 15) {
        return { label: 'Malnourished (0.6x Growth)', growthMult: 0.6, healMult: 0.75, css: 'text-red-300' };
    }
    return { label: 'Balanced Diet (1.0x)', growthMult: 1.0, healMult: 1.0, css: 'text-amber-200' };
}

function toggleManifestation() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (!Player.isManifested) {
        if (Player.mana < 12) {
            logEvent('⚠️ Need at least 12 Essence to Manifest Deity Form!', 'text-purple-300');
            return;
        }
        Player.isManifested = true;
        Player.isCrouching = false;
        SoundFX.playMilestone();
        const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
        spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, lin.accent, 18, 7);
        spawnFloatingText(Player.x, Player.y + 2.8, Player.z, 'DEITY FORM MANIFESTED!', '#fbbf24');
        logEvent('✨ DEITY FORM MANIFESTED! Sovereign/Spirit powers unlocked—Scouts & Kingdoms sense your aura!', 'text-amber-300 font-bold');
        if (typeof WarDirector !== 'undefined' && WarDirector.onDeityManifested) {
            WarDirector.onDeityManifested();
        }
    } else {
        Player.isManifested = false;
        logEvent('🐾 Returned to Feral Form (Stealthy, low detection profile).', 'text-emerald-300');
    }
    applyDragonAppearance();
}

function toggleCrouch() {
    if (!gameStarted || Player.isDead || Player.isComa || Player.isFlying) return;
    Player.isCrouching = !Player.isCrouching;
    if (Player.isCrouching && Player.isManifested) {
        Player.isManifested = false;
        applyDragonAppearance();
    }
    logEvent(Player.isCrouching ? '🐾 Crouching low in Stealth (Scout detection reduced).' : 'Standing upright.', 'text-slate-300');
}

function performScentPulse() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    Player.scentTimer = 8.0;
    SoundFX.playWing();
    spawnParticleBurst(Player.x, Player.y + 1.5, Player.z, 0x38bdf8, 8, 5);

    // Highlight nearest Carcass, Water, and Threat
    let nearCarcass = null, cDist = Infinity;
    carcasses.forEach(c => {
        const d = Math.hypot(c.x - Player.x, c.z - Player.z);
        if (d < cDist) { cDist = d; nearCarcass = c; }
    });
    if (nearCarcass) {
        spawnFloatingText(nearCarcass.x, nearCarcass.y + 2, nearCarcass.z, `🥩 ${Math.round(cDist)}m`, '#fb7185');
    }

    let nearScout = null, sDist = Infinity;
    let nearVet = null, vDist = Infinity;
    entities.forEach(e => {
        if (e.behavior === 'SCOUT' || e.faction === 'SILVER_BOLT') {
            const d = Math.hypot(e.x - Player.x, e.z - Player.z);
            if (d < sDist) { sDist = d; nearScout = e; }
        }
        if ((e.infamyRank || 0) >= 1 && !e.isSovereign) {
            const d = Math.hypot(e.x - Player.x, e.z - Player.z);
            if (d < vDist) { vDist = d; nearVet = e; }
        }
    });
    if (nearScout && sDist < 120) {
        spawnFloatingText(nearScout.x, nearScout.y + 2.5, nearScout.z, `👁️ Scout ${Math.round(sDist)}m`, '#38bdf8');
    }
    if (nearVet && vDist < 140) {
        spawnFloatingText(nearVet.x, nearVet.y + 2.8, nearVet.z, `⭐ Veteran ${nearVet.name} (${Math.round(vDist)}m)`, '#fbbf24');
    }

    const dLake = Math.max(0, Math.round(Math.hypot(Player.x, Player.z - 12) - 42));
    logEvent(`👃 Scent Pulse (8s): Lake ${dLake}m${nearCarcass ? ` • Carcass ${Math.round(cDist)}m` : ''}${nearVet ? ` • Veteran ${Math.round(vDist)}m` : ''}`, 'text-sky-300');
}

function performDropBait() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (Player.mana < 10 || Player.hunger < 12) {
        logEvent('⚠️ Requires 10 Essence and 12 Hunger to regurgitate Essence Bait!', 'text-amber-300');
        return;
    }
    Player.mana -= 10;
    Player.hunger -= 8;

    const y = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(Player.x, Player.z));
    const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.6, 0),
        new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 1.0 })
    );
    mesh.position.set(Player.x, y + 0.35, Player.z);
    scene.add(mesh);

    baits.push({ x: Player.x, y, z: Player.z, ttl: 28, mesh });
    SoundFX.playBite();
    spawnFloatingText(Player.x, Player.y + 2.0, Player.z, '🍖 Essence Bait Dropped!', '#c084fc');
    logEvent('🍖 Dropped volatile Essence Bait! Nearby Wyverns, Raiders & Beasts will swarm it.', 'text-purple-300');
}

function dropGoldBribe() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (Player.hoard < 50) {
        logEvent('⚠️ Need 50 Gold in your Hoard to drop a Bribe Chest!', 'text-amber-300');
        return;
    }
    Player.hoard -= 50;
    updateHoardVisuals();

    const y = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(Player.x, Player.z));
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.7, 0.75),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.6, metalness: 0.7 })
    );
    mesh.position.set(Player.x, y + 0.35, Player.z);
    scene.add(mesh);

    goldDrops.push({ x: Player.x, y, z: Player.z, gold: 50, ttl: 45, mesh });
    spawnFloatingText(Player.x, Player.y + 2.0, Player.z, '🪙 50g Bribe Chest!', '#fbbf24');
    logEvent('🪙 Dropped a 50g Bribe Chest—nearby Soldiers & Bandits will clash over the gold!', 'text-amber-300');
}

function getRegionalGrowthMult(carcass) {
    const tType = typeof getTerrainType === 'function' ? getTerrainType(Player.x, Player.z) : 'CONTINENT_HEARTLAND';
    if (Player.stageIdx >= 2 && tType === 'CONTINENT_HEARTLAND' && carcass.faction === 'WILDLIFE') {
        return { mult: 0.30, note: 'Heartland Over-Hunted (-70%)' };
    }
    if (['CONTINENT_EMBERCROWN', 'CONTINENT_FROSTVEIL', 'ISLAND'].includes(tType)) {
        return { mult: 1.45, note: 'Unspoiled Frontier (+45%)' };
    }
    return { mult: 1.0, note: '' };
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
        const dietStatus = getDietStatus();
        const reg = getRegionalGrowthMult(c);
        const gainedGrowth = c.growthXP * dietStatus.growthMult * reg.mult;
        Player.hunger = Math.min(100, Player.hunger + c.meat * fangBonus);

        // Update 3 Nutritional Diet Axes (Diet Scarcity Steering: Stags=Protein, Wars=Vitality, Mages/Wyverns=Essence)
        if (c.faction === 'WILDLIFE') {
            Player.diet.protein = Math.min(100, Player.diet.protein + 34);
        } else if (c.faction === 'MAGES' || c.faction === 'WYVERNS' || c.faction === 'SILVER_BOLT') {
            Player.diet.essence = Math.min(100, Player.diet.essence + 34);
            Player.diet.protein = Math.min(100, Player.diet.protein + 12);
        } else {
            Player.diet.vitality = Math.min(100, Player.diet.vitality + 34);
            Player.diet.protein = Math.min(100, Player.diet.protein + 14);
        }

        Player.parts.core = Math.min(Player.maxPartHp, Player.parts.core + 8);
        Player.growth = Math.min(Player.growthCap, Player.growth + gainedGrowth);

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
        if (c.faction === 'SILVERLANCE' || c.faction === 'VAELGARD') {
            Player.metals.steel += 1;
        } else if (c.faction === 'MAGES' || c.faction === 'SILVER_BOLT') {
            Player.metals.arcane += 1;
        } else if (c.faction === 'WYVERNS' || c.faction === 'BANDITS') {
            Player.metals.obsidian += 1;
        }

        SoundFX.playBite();
        spawnFloatingText(Player.x, Player.y + 2.0, Player.z, `+${(gainedGrowth * 100).toFixed(1)}% Growth`, '#4ade80');
        logEvent(`🥩 Devoured ${c.name} (+${(gainedGrowth * 100).toFixed(1)}% Maturity • ${dietStatus.label}${reg.note ? ` • ${reg.note}` : ''}).`, 'text-emerald-300');

        scene.remove(c.mesh);
        carcasses.splice(bestIdx, 1);

        if (Player.questIndex === 0) completeQuest();
        applyDragonAppearance();
        return;
    }

    const dLake = Math.hypot(Player.x - 0, Player.z - 12);
    const tType = typeof getTerrainType === 'function' ? getTerrainType(Player.x, Player.z) : 'CONTINENT_HEARTLAND';
    const nearFrontierSpring = tType !== 'OCEAN' && tType !== 'CONTINENT_HEARTLAND' && Player.y < WATER_LEVEL + 3.0;
    if ((dLake < 48 && Player.y < WATER_LEVEL + 2.5) || nearFrontierSpring) {
        Player.thirst = 100;
        Player.stamina = Math.min(Player.maxStamina, Player.stamina + 25);
        spawnFloatingText(Player.x, Player.y + 2, Player.z, '💧 Thirst Quenched!', '#38bdf8');
        logEvent(nearFrontierSpring ? '💧 Drank from a fresh coastal spring.' : '💧 Drank cool water from Mirror Lake.', 'text-sky-300');
        if (Player.questIndex === 1) completeQuest();
        return;
    }

    if (typeof HeraldDirector !== 'undefined') {
        const cand = HeraldDirector.getNearestCandidate(11);
        if (cand && HeraldDirector.markHerald(cand.id, 'RIDER')) return;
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

    const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { canFly: true };
    if (STAGES[Player.stageIdx].canTrueFly && mods.canFly) {
        const groundY = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
        if (!Player.isFlying) {
            if (Player.stamina < 8) return;
            Player.isFlying = true;
            Player.isCrouching = false;
            Player.y = Math.max(Player.y + 0.85, groundY + 0.85);
            Player.vy = 11.0;
            Player.stamina -= 6;
            Player.animJumpTimer = 0.45;
            SoundFX.playWing();
            if (Player.questIndex === 3) completeQuest();
        } else if (Player.stamina >= 4) {
            Player.vy = 11.5;
            Player.stamina -= 4;
            Player.animJumpTimer = 0.32;
            SoundFX.playWing();
        }
    } else {
        const groundY = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
        if (Player.y - groundY < 1.0 && Player.stamina >= 12) {
            Player.vy = 8.2;
            Player.stamina -= 12;
            Player.animJumpTimer = 0.45;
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
    if (Player.isWorldTitan && typeof getTitanArchetype === 'function' && getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) === 'DRAKE' && typeof TitanHostSystem !== 'undefined') {
        TitanHostSystem.toggleMountainDormancy();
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



