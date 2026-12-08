/* ============================================================================
 * SCALES OF RUIN: SOVEREIGN CATALYST, PAWNS & CALAMITY HERDING
 * ============================================================================ */

const SOVEREIGN_CRUCIBLE_RANKS = [
    { rank: 1, title: 'Rank I: Pawn',       minTrials: 0, capBonus: 0.10, traitAbsorb: false },
    { rank: 2, title: 'Rank II: Aspirant',  minTrials: 2, capBonus: 0.30, traitAbsorb: false },
    { rank: 3, title: 'Rank III: Champion', minTrials: 3, capBonus: 0.65, traitAbsorb: false },
    { rank: 4, title: 'Rank IV: Warlord',   minTrials: 5, capBonus: 0.85, traitAbsorb: true  },
    { rank: 5, title: 'Rank V: God-Slayer', minTrials: 6, capBonus: 1.00, traitAbsorb: true  }
];

function getSovereignCrucibleRank(slayerPts = Player.sovereign.slayerPoints) {
    let best = SOVEREIGN_CRUCIBLE_RANKS[0];
    for (const r of SOVEREIGN_CRUCIBLE_RANKS) {
        if (slayerPts >= r.minTrials) best = r;
    }
    return best;
}

const SOVEREIGN_GEAR_TIERS = [
    { name: 'Mortal Steel',       dmgMult: 1.0,  hpBonus: 0   },
    { name: 'Wyrm-Forged Plate',  dmgMult: 1.25, hpBonus: 120 },
    { name: 'Spite-Tempered Edge',dmgMult: 1.55, hpBonus: 260 },
    { name: 'God-Slayer Regalia', dmgMult: 1.95, hpBonus: 450 }
];

function getSovereignEntity() {
    if (!Player.sovereign.bonded || !Player.sovereign.entityId) return null;
    return entities.find(e => e.id === Player.sovereign.entityId) || null;
}

function getSovereignCandidates() {
    return entities.filter(e =>
        !e.isSovereign &&
        !e.isPawnOfSovereign &&
        ['SILVERLANCE', 'VAELGARD', 'FREEFOLK', 'MAGES', 'BANDITS'].includes(e.faction)
    ).sort((a, b) => {
        const scoreA = (a.isBoss ? 1000 : 0) - Math.hypot(a.x - Player.x, a.z - Player.z);
        const scoreB = (b.isBoss ? 1000 : 0) - Math.hypot(b.x - Player.x, b.z - Player.z);
        return scoreB - scoreA;
    }).slice(0, 6);
}

function forgeSovereign(entityId) {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (!Player.isManifested) {
        logEvent('⚠️ Manifest into Deity Form [Q] to forge a Sovereign Catalyst!', 'text-red-300');
        return;
    }
    if (Player.sovereign.bonded) {
        logEvent('⚠️ You already have a living Sovereign bound to your heart!', 'text-amber-300');
        return;
    }
    if (Player.stageIdx < 3) {
        logEvent('⚠️ Requires Stage IV (Elder Drake) to forge a Sovereign Catalyst!', 'text-amber-300');
        return;
    }
    if (Player.mythos.dread < 50) {
        logEvent('⚠️ Requires Dread >= 50 to brand a mortal with the Dragon\'s Dogma Catalyst!', 'text-red-300');
        return;
    }
    if (Player.mana < 30 || Player.stamina < 25) {
        logEvent('⚠️ Requires 30 Essence and 25 Stamina to perform the Ritual of the Sovereign!', 'text-purple-300');
        return;
    }

    const hero = entities.find(e => e.id === entityId);
    if (!hero) return;

    Player.mana -= 30;
    Player.stamina -= 25;

    hero.isSovereign = true;
    hero.originalFaction = hero.faction;
    hero.faction = 'SOVEREIGN_HERO';
    hero.maxHp = Math.round(hero.maxHp * 2.2);
    hero.hp = hero.maxHp;
    hero.dmg = Math.round(hero.dmg * 1.6);
    hero.speed *= 1.15;
    hero.name = `${hero.name} [Sovereign]`;

    // Add glowing lineage catalyst halo to the Sovereign mesh
    const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.09, 6, 16),
        new THREE.MeshBasicMaterial({ color: lin.accent })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.45;
    hero.mesh.add(halo);
    hero.sovereignHalo = halo;

    Player.sovereign = {
        bonded: true,
        entityId: hero.id,
        name: hero.name,
        stage: 1,
        xp: 0,
        slayerPoints: 0,
        loathing: 15,
        independent: false,
        gearTier: 0,
        idleTimer: 0,
        pawnIds: [],
        trophies: [],
        counterTraits: []
    };

    SoundFX.playRoar();
    CamState.shake = 0.45;
    spawnParticleBurst(hero.x, hero.y + 1.5, hero.z, lin.accent, 18, 7);
    spawnFloatingText(hero.x, hero.y + 3, hero.z, 'SOVEREIGN FORGED!', '#f87171');
    logEvent(`👑 ${hero.name} has been branded with your draconic heart! Herd calamities to force their growth.`, 'text-red-300 font-bold');
    renderSovereignPanel();
}

function bindPawnToSovereign() {
    const sov = getSovereignEntity();
    if (!sov) return;
    if (Player.sovereign.independent) {
        logEvent('⚠️ The Sovereign has severed your control and raises their own army!', 'text-red-300');
        return;
    }
    if (Player.sovereign.pawnIds.length >= 3) {
        logEvent('⚠️ Sovereign already commands 3 sworn Pawns!', 'text-amber-300');
        return;
    }
    if (Player.mana < 15) {
        logEvent('⚠️ Requires 15 Essence to bind a mortal Pawn!', 'text-purple-300');
        return;
    }

    const candidate = entities.find(e =>
        !e.isSovereign &&
        !e.isPawnOfSovereign &&
        ['SILVERLANCE', 'VAELGARD', 'FREEFOLK', 'MAGES', 'BANDITS'].includes(e.faction)
    );
    if (!candidate) {
        logEvent('No mortal soldiers available to bind as a Pawn!', 'text-slate-400');
        return;
    }

    Player.mana -= 15;
    candidate.isPawnOfSovereign = true;
    candidate.faction = 'SOVEREIGN_HERO';
    candidate.name = `Pawn (${candidate.name})`;
    candidate.maxHp = Math.round(candidate.maxHp * 1.45);
    candidate.hp = candidate.maxHp;
    candidate.dmg = Math.round(candidate.dmg * 1.3);
    Player.sovereign.pawnIds.push(candidate.id);
    addSovereignLoathing(5, 'Bound Pawn');

    spawnParticleBurst(candidate.x, candidate.y + 1.2, candidate.z, 0x38bdf8, 10, 5);
    logEvent(`🛡️ ${candidate.name} bound to serve ${sov.name}!`, 'text-sky-300');
    renderSovereignPanel();
}

function addSovereignLoathing(amount, reason) {
    if (!Player.sovereign.bonded || Player.sovereign.independent) return;
    Player.sovereign.loathing = Math.min(100, Player.sovereign.loathing + amount);
    if (Player.sovereign.loathing >= 100 && !Player.sovereign.independent) {
        triggerSuccessorIncursion();
    }
}

function triggerSuccessorIncursion() {
    if (Player.sovereign.independent) return;
    Player.sovereign.independent = true;
    Player.sovereign.loathing = 100;

    // Adaptive Nemesis Counter-Builds based on Player's combat habits
    const counters = Player.sovereign.counterTraits || [];
    if ((Player.skills.wings >= 5 || Player.isFlying) && !counters.includes('ANTI_AIR_HARPOONS')) {
        counters.push('ANTI_AIR_HARPOONS');
    }
    if (Player.skills.arcana >= 5 && !counters.includes('ARCANE_AEGIS')) {
        counters.push('ARCANE_AEGIS');
    }
    if (Player.skills.savagery >= 5 && !counters.includes('TITAN_PARRY')) {
        counters.push('TITAN_PARRY');
    }
    Player.sovereign.counterTraits = counters;

    const sov = getSovereignEntity();
    if (sov) {
        sov.name = sov.name.replace('[Sovereign]', '[THE SUCCESSOR]');
        Player.sovereign.name = sov.name;
        if (sov.sovereignHalo) sov.sovereignHalo.material.color.setHex(0xef4444);

        const warbandCount = (Player.sovereign.trophies || []).includes('REBEL_WARBAND') ? 3 : 2;
        const needed = Math.max(0, warbandCount - Player.sovereign.pawnIds.length);
        for (let i = 0; i < needed; i++) {
            const escort = spawnNPC('SLAYER', sov.x + (i + 1) * 4, sov.z + 3, Player.x, Player.z, { force: true });
            if (escort) {
                escort.faction = 'SOVEREIGN_HERO';
                escort.isPawnOfSovereign = true;
                escort.name = `Successor Slayer`;
                Player.sovereign.pawnIds.push(escort.id);
            }
        }
        spawnFloatingText(sov.x, sov.y + 3, sov.z, 'THE SUCCESSOR AWAKENS!', '#ef4444');
    }
    SoundFX.playWarHorn();
    const counterText = counters.length > 0 ? ` Counter-Builds: ${counters.join(', ')}.` : '';
    logEvent(`⚔️ SUCCESSION INCURSION! ${Player.sovereign.name} severs your chains and marches with Dragon-Slayers!${counterText}`, 'text-red-400 font-bold');
}

function awardSovereignKill(victim) {
    const sov = getSovereignEntity();
    if (!sov) return;

    const xpGain = victim.herdedToSovereign ? 55 : (victim.isBoss ? 70 : 28);
    Player.sovereign.xp += xpGain;
    Player.sovereign.slayerPoints += victim.herdedToSovereign ? 2 : 1;
    Player.sovereign.idleTimer = 0;

    // Adaptive Monster-Slayer Trophies
    const trophies = Player.sovereign.trophies || [];
    if (victim.faction === 'WYVERNS' && !trophies.includes('AERIAL_GRAPNEL')) {
        trophies.push('AERIAL_GRAPNEL');
        logEvent(`🪝 ${sov.name} mastered AERIAL GRAPNEL from slaying Wyverns!`, 'text-orange-300');
    } else if (victim.faction === 'MAGES' && !trophies.includes('SPELL_WARD')) {
        trophies.push('SPELL_WARD');
        logEvent(`🛡️ ${sov.name} forged a SPELL-PARRY WARD from slaying Astral Mages!`, 'text-purple-300');
    } else if (victim.isBoss && !trophies.includes('REBEL_WARBAND')) {
        trophies.push('REBEL_WARBAND');
        logEvent(`⚔️ ${sov.name} rallied a REBEL WARBAND after felling a Commander!`, 'text-amber-300');
    } else if (victim.faction === 'WILDLIFE' && !trophies.includes('IRON_VITALITY')) {
        trophies.push('IRON_VITALITY');
        logEvent(`❤️ ${sov.name} gained IRON VITALITY from hunting wild beasts!`, 'text-emerald-300');
    }
    Player.sovereign.trophies = trophies;

    // Level up Sovereign Stage (I -> V) every 100 XP
    while (Player.sovereign.xp >= 100 && Player.sovereign.stage < 5) {
        Player.sovereign.xp -= 100;
        Player.sovereign.stage += 1;
        Player.sovereign.gearTier = Math.min(SOVEREIGN_GEAR_TIERS.length - 1, Math.floor((Player.sovereign.stage - 1) * 0.8));

        const gear = SOVEREIGN_GEAR_TIERS[Player.sovereign.gearTier];
        sov.maxHp = Math.round(sov.maxHp * 1.28 + gear.hpBonus * 0.25);
        sov.hp = sov.maxHp;
        sov.dmg = Math.round(sov.dmg * 1.24);
        sov.mesh.scale.setScalar(1.15 + Player.sovereign.stage * 0.14);

        SoundFX.playMilestone();
        spawnParticleBurst(sov.x, sov.y + 1.5, sov.z, 0xfbbf24, 14, 6);
        spawnFloatingText(sov.x, sov.y + 2.8, sov.z, `Sovereign Stage ${Player.sovereign.stage}!`, '#fbbf24');
        logEvent(`👑 ${sov.name} ascended to Stage ${Player.sovereign.stage} (${gear.name})!`, 'text-amber-300 font-bold');
        if (Player.sovereign.stage >= 5 && !Player.sovereign.independent) {
            triggerSuccessorIncursion();
        }
    }
}

function getHerdableMonsters() {
    const sov = getSovereignEntity();
    if (!sov) return [];
    return entities.filter(e =>
        !e.isSovereign &&
        !e.isPawnOfSovereign &&
        !e.herdedToSovereign &&
        ['WYVERNS', 'BANDITS', 'WILDLIFE', 'MAGES', 'SILVER_BOLT'].includes(e.faction)
    ).sort((a, b) => {
        const dA = Math.hypot(a.x - sov.x, a.z - sov.z);
        const dB = Math.hypot(b.x - sov.x, b.z - sov.z);
        return dA - dB;
    }).slice(0, 5);
}

function herdMonsterToSovereign(monsterId) {
    const sov = getSovereignEntity();
    const monster = entities.find(e => e.id === monsterId);
    if (!sov || !monster) return;

    monster.herdedToSovereign = true;
    monster.destX = sov.x;
    monster.destZ = sov.z;
    monster.stateLabel = `Herded → ${sov.name}`;

    addSovereignLoathing(15, 'Calamity Herding');
    spawnParticleBurst(monster.x, monster.y + 1.5, monster.z, 0xdc2626, 12, 6);
    spawnFloatingText(monster.x, monster.y + 2.5, monster.z, 'HERDED!', '#ef4444');
    logEvent(`👹 Forced ${monster.name} into ${sov.name}'s path (+15 Loathing)!`, 'text-red-300 font-bold');
    renderSovereignPanel();
}

function summonAndHerdCalamity() {
    const sov = getSovereignEntity();
    if (!sov) return;
    if (Player.mana < 15) {
        logEvent('⚠️ Requires 15 Essence to lure a Crag-Wyvern toward your Sovereign!', 'text-purple-300');
        return;
    }
    Player.mana -= 15;
    const ang = Math.random() * Math.PI * 2;
    const sx = Math.max(-WORLD_LIMIT + 15, Math.min(WORLD_LIMIT - 15, sov.x + Math.cos(ang) * 48));
    const sz = Math.max(-WORLD_LIMIT + 15, Math.min(WORLD_LIMIT - 15, sov.z + Math.sin(ang) * 48));
    const wyv = spawnNPC('WYVERN', sx, sz, sov.x, sov.z, { force: true });
    if (wyv) {
        herdMonsterToSovereign(wyv.id);
    }
}

function onSovereignDied(sov) {
    if (Player.sovereign.independent && !Player.isDead) {
        handleSuccessorDefeated(sov);
        return;
    }
    logEvent(`💀 Your Sovereign ${sov.name} perished before reaching Ascension!`, 'text-slate-300');
    Player.sovereign.bonded = false;
    Player.sovereign.entityId = null;
    Player.sovereign.independent = false;
    Player.sovereign.pawnIds = [];
}

function handleSuccessorDefeated(sov) {
    const slayerPts = Player.sovereign.slayerPoints;
    const rankInfo = getSovereignCrucibleRank(slayerPts);
    const bonusGrowth = Math.round((0.12 + slayerPts * 0.02) * 100);
    document.getElementById('succ-name').textContent = sov.name || Player.sovereign.name;
    document.getElementById('succ-stats').textContent = `${rankInfo.title} • Stage ${Player.sovereign.stage} • ${slayerPts} Trials • +${Math.round(rankInfo.capBonus * 100)}% Cap (+${bonusGrowth}% Growth)`;
    document.getElementById('succession-modal').classList.remove('hidden');
    document.getElementById('succession-modal').classList.add('flex');

    Player.sovereign.bonded = false;
    Player.sovereign.entityId = null;
    Player.sovereign.independent = false;
    Player.sovereign.pawnIds = [];
}

function devourSuccessor() {
    const slayerPts = Player.sovereign.slayerPoints;
    const rankInfo = getSovereignCrucibleRank(slayerPts);
    Player.sovereign.slayerPoints = 0;
    const growthGain = 0.12 + slayerPts * 0.02;
    Player.growthCap = Math.min(3.0, Player.growthCap + rankInfo.capBonus);
    Player.growth = Math.min(Player.growthCap, Player.growth + growthGain);
    Player.evoPoints += rankInfo.rank >= 3 ? 2 : 1;
    Player.successorWins += 1;
    Player.harpoonResist = Math.min(0.6, Player.harpoonResist + (rankInfo.traitAbsorb ? 0.20 : 0.08));
    Player.skills.toughness = Math.min(50, Player.skills.toughness + 1.5 + rankInfo.rank * 0.5);
    Player.parts.core = Math.min(Player.maxPartHp, Player.parts.core + Player.maxPartHp * 0.45);

    applyDragonAppearance();
    SoundFX.playMilestone();
    document.getElementById('succession-modal').classList.add('hidden');
    document.getElementById('succession-modal').classList.remove('flex');
    logEvent(`🔥 DEVOURED ${rankInfo.title}! Limit-Break Cap raised to ${Math.round(Player.growthCap * 100)}% (+${Math.round(rankInfo.capBonus * 100)}%)!`, 'text-amber-300 font-bold');
}

function fundSovereignFromHoard() {
    const sov = getSovereignEntity();
    if (!sov) return;
    if (Player.hoard < 50) {
        logEvent('⚠️ Need 50 Gold in your Hoard to fund your Sovereign\'s warband!', 'text-amber-300');
        return;
    }
    Player.hoard -= 50;
    updateHoardVisuals();
    sov.hp = Math.min(sov.maxHp, sov.hp + Math.round(sov.maxHp * 0.35));
    Player.sovereign.xp += 35;
    Player.sovereign.slayerPoints += 1;
    addSovereignLoathing(10, 'Funded War-Chest');
    spawnParticleBurst(sov.x, sov.y + 1.5, sov.z, 0xfbbf24, 12, 5);
    spawnFloatingText(sov.x, sov.y + 2.6, sov.z, '+50 🪙 War-Chest!', '#fbbf24');
    logEvent(`🪙 Dropped 50 Gold War-Chest for ${sov.name} (+35% HP, +35 XP, +10 Loathing)!`, 'text-amber-300');
    renderSovereignPanel();
}

function startNextGenerationRebirth() {
    // 4c: Generational World Memory — Ancestral Titan Monument & Surviving Orders
    const monX = Math.hypot(Player.x + 168, Player.z + 168) < 28 ? -105 : Player.x;
    const monZ = Math.hypot(Player.x + 168, Player.z + 168) < 28 ? -105 : Player.z;
    const site = {
        gen: Player.generation,
        x: monX,
        z: monZ,
        scale: 0.52 + Player.growth * 1.98,
        lineage: Player.lineage,
        mythosType: Player.mythos.dread >= Player.mythos.reverence ? 'EVIL' : 'GOOD'
    };
    WorldState.ancestralSites.push(site);
    spawnAncestralMonument(site);

    // Preserve surviving Dragon-Knights as an Ancestral Order
    Player.swornRetinue.forEach(rid => {
        const knight = entities.find(e => e.id === rid);
        if (knight) {
            knight.isAncestralOrder = true;
            knight.destX = null;
            knight.destZ = null;
            knight.name = `Ancestral ${knight.name}`;
        }
    });
    Player.swornRetinue = [];
    Player.divineBlessings = [];
    Player.maxShades = Math.min(7, 5 + WorldState.ancestralSites.length);

    Player.generation += 1;
    Player.growth = 0.05;
    Player.growthCap = Math.max(1.0, Player.growthCap);
    Player.stageIdx = 0;
    Player.hoard = Math.round(Player.hoard * 0.5);
    Player.evoPoints += 2;
    Player.questIndex = 0;

    // Inherit Generational Lineage Seed + 50% of previous generation's forged skills!
    if (Player.successorWins > 0) {
        Player.lineageSeed = 'SUCCESSOR';
        Player.skills.savagery += 2.0;
    } else if (Player.mythos.reverence >= Player.mythos.dread) {
        Player.lineageSeed = 'GUARDIAN';
        Player.mythos.reverence = 20;
        Player.skills.arcana += 2.0;
    } else {
        Player.lineageSeed = 'CALAMITY';
        Player.mythos.dread = 20;
        Player.skills.toughness += 2.0;
    }
    for (const k in Player.skills) {
        Player.skills[k] = Math.max(1.5, Number((Player.skills[k] * 0.5 + 1.0).toFixed(2)));
    }

    // Age of the Usurper: if defeated by [THE SUCCESSOR], persist them as the valley's Usurper Emperor!
    const livingSov = getSovereignEntity();
    if (Player.isDead && Player.sovereign.independent && livingSov) {
        const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
        livingSov.name = livingSov.name.replace('[THE SUCCESSOR]', '[THE USURPER]');
        livingSov.isSovereign = false;
        livingSov.isUsurper = true;
        livingSov.faction = 'SILVER_BOLT';
        livingSov.homeX = 18;
        livingSov.homeZ = -12;
        livingSov.destX = 18;
        livingSov.destZ = -12;
        if (livingSov.sovereignHalo) livingSov.sovereignHalo.material.color.setHex(lin.color);
        WorldState.usurper = { id: livingSov.id, name: livingSov.name, lineageColor: lin.color };
    }

    Player.sovereign = {
        bonded: false, entityId: null, name: '', stage: 1, xp: 0,
        slayerPoints: 0, loathing: 0, independent: false, gearTier: 0, idleTimer: 0, pawnIds: [],
        trophies: [], counterTraits: []
    };
    Player.tetherCount = 0;
    Player.x = WorldState.usurper ? -110 : -168;
    Player.z = WorldState.usurper ? -140 : -168;
    Player.y = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
    Player.vy = 0;
    Player.isDead = false;
    Player.isComa = false;
    Player.isFlying = false;
    Player.isResting = false;
    Player.bleedRate = 0;
    Player.hunger = 90;
    Player.thirst = 95;
    Player.stamina = 100;
    Player.mana = 100;

    updateHoardVisuals();
    applyDragonAppearance();
    for (const k in Player.parts) {
        Player.parts[k] = Player.maxPartHp;
    }

    document.getElementById('damage-vignette').style.opacity = '0';
    document.getElementById('succession-modal').classList.add('hidden');
    document.getElementById('succession-modal').classList.remove('flex');
    document.getElementById('death-modal').classList.add('hidden');
    document.getElementById('death-modal').classList.remove('flex');
    SoundFX.playMilestone();
    logEvent(`🐉 GENERATION ${Player.generation} AWAKENS! Inherited bloodline skills (+2 Evo Pts) from your fallen cycle!`, 'text-amber-300 font-bold');
    startEggHatchSequence();
}

function updateSovereignSystem(dt) {
    if (!Player.sovereign.bonded) return;
    const sov = getSovereignEntity();
    if (!sov) {
        onSovereignDied({ name: Player.sovereign.name });
        return;
    }

    Player.sovereign.idleTimer += dt;
    if (sov.sovereignHalo) {
        sov.sovereignHalo.rotation.z += dt * 1.5;
    }

    // Prune dead pawns & keep living pawns marching near the Sovereign
    Player.sovereign.pawnIds = Player.sovereign.pawnIds.filter(pid => {
        const pawn = entities.find(e => e.id === pid);
        if (!pawn) return false;
        pawn.destX = sov.x + (Math.random() - 0.5) * 8;
        pawn.destZ = sov.z + (Math.random() - 0.5) * 8;
        return true;
    });

    // Update herded monsters to keep tracking the Sovereign's live position
    entities.forEach(e => {
        if (e.herdedToSovereign) {
            e.destX = sov.x;
            e.destZ = sov.z;
            if (Math.random() < 0.08) {
                spawnParticleBurst(e.x, e.y + 0.8, e.z, 0xdc2626, 1, 1.5);
            }
        }
    });

    // Independent Successor marches toward Player & uses Adaptive Grapnel Harpoons
    if (Player.sovereign.independent && !Player.isDead) {
        sov.destX = Player.x;
        sov.destZ = Player.z;
        const trophies = Player.sovereign.trophies || [];
        const counters = Player.sovereign.counterTraits || [];
        if (trophies.includes('IRON_VITALITY')) {
            sov.hp = Math.min(sov.maxHp, sov.hp + 1.5 * dt);
        }
        const dPlayer = Math.hypot(Player.x - sov.x, Player.z - sov.z);
        if ((trophies.includes('AERIAL_GRAPNEL') || counters.includes('ANTI_AIR_HARPOONS')) &&
            dPlayer < 36 && dPlayer > 5 && sov.attackCd <= 0) {
            sov.attackCd = 2.4;
            const dx = Player.x - sov.x, dy = (Player.y + 1.2) - (sov.y + 1.5), dz = Player.z - sov.z;
            const len = Math.hypot(dx, dy, dz) || 1;
            spawnProjectile(sov.x, sov.y + 1.5, sov.z, (dx / len) * 28, (dy / len) * 28, (dz / len) * 28, 16, false, 0xfbbf24, 'SOVEREIGN_HERO', true);
        }
    }
}

