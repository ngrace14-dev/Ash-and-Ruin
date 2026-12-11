/* ============================================================================
 * SCALES OF RUIN: 7-FACTION MATRIX, WITNESS RULE, MYTHOS & SOVEREIGN ROAR
 * ============================================================================ */

function getStandingTier(factionId) {
    const score = Player.standings[factionId] ?? 0;
    for (const tier of STANDING_TIERS) {
        if (score >= tier.min && score <= tier.max) return tier;
    }
    return STANDING_TIERS[2];
}

function getMythosTitle() {
    const r = Player.mythos.reverence;
    const d = Player.mythos.dread;
    if (r >= 60 && d < 40)  return 'Benevolent Guardian';
    if (r >= 60 && d >= 60) return 'Wrathful Titan War-God';
    if (d >= 60 && r < 40)  return 'Apocalyptic World-Eater';
    if (d >= 35)            return 'Feared Marauder';
    if (r >= 30)            return 'Respected Omen';
    return 'Untamed Wild Beast';
}

function shiftStanding(factionId, delta, reason) {
    if (!(factionId in Player.standings) || delta === 0) return;
    const prevTier = getStandingTier(factionId).title;
    Player.standings[factionId] = Math.max(-100, Math.min(100, Player.standings[factionId] + delta));
    const nextTier = getStandingTier(factionId).title;

    if (prevTier !== nextTier) {
        const fName = FACTIONS[factionId]?.short || factionId;
        logEvent(`⚖️ ${fName} Standing shifted to: ${nextTier} (${reason})`, delta > 0 ? 'text-emerald-300' : 'text-orange-300');
    }

    // Sanctuary promotion if Freefolk reach Guardian Deity (+80)
    if (factionId === 'FREEFOLK' && Player.standings.FREEFOLK >= 80) {
        ['oakhaven', 'millford'].forEach(sid => {
            if (WorldState.settlements[sid].state === 'PROSPEROUS') {
                WorldState.settlements[sid].state = 'SANCTUARY';
                updateSettlementVisuals(sid);
            }
        });
    }
    checkCoalitionArmistice();
}

function checkCoalitionArmistice() {
    const bothHostile = Player.standings.SILVERLANCE <= -60 && Player.standings.VAELGARD <= -60;
    const highDread = Player.mythos.dread >= 80;
    if (!WorldState.coalitionActive && bothHostile && highDread) {
        WorldState.coalitionActive = true;
        SoundFX.playWarHorn();
        logEvent('📯 HORN OF ARMISTICE! Silverlance & Vaelgard sign a Mortal Coalition against you!', 'text-red-300 font-bold');
    } else if (WorldState.coalitionActive && (!bothHostile || Player.mythos.dread < 50)) {
        WorldState.coalitionActive = false;
        logEvent('⚔️ The Mortal Coalition fractures; Silverlance and Vaelgard resume war!', 'text-amber-300');
    }
}

// Dynamic 7x7 Hostility Resolver (NPC vs NPC and NPC vs Player)
function areFactionsHostile(facA, facB) {
    if (facA === facB) return false;
    if (facA === 'WILDLIFE') return false;

    if (facB === 'DRAGON') {
        if (facA === 'DRAGON_ALLY') return false;
        if (facA === 'RIVAL_DRAGON') return false;
        if (facA === 'SOVEREIGN_HERO') return Player.sovereign.independent;
        if (facA === 'WYVERNS') return Player.standings.WYVERNS < 15;
        if (facA === 'BANDITS' && Player.cultSubjugated) return false;
        const st = Player.standings[facA] ?? 0;
        return st <= -30;
    }

    if (facA === 'DRAGON_ALLY') {
        return ['BANDITS', 'WYVERNS'].includes(facB) || (Player.sovereign.independent && facB === 'SOVEREIGN_HERO') || (Player.standings[facB] !== undefined && Player.standings[facB] <= -30);
    }

    if (facB === 'DRAGON_ALLY') {
        return ['BANDITS', 'WYVERNS'].includes(facA) || (Player.standings[facA] !== undefined && Player.standings[facA] <= -30);
    }

    if (facA === 'SOVEREIGN_HERO') {
        if (Player.sovereign.independent) {
            return ['BANDITS', 'WYVERNS', 'SILVERLANCE', 'VAELGARD', 'MAGES'].includes(facB);
        }
        return ['BANDITS', 'WYVERNS', 'VAELGARD'].includes(facB);
    }

    if (facB === 'SOVEREIGN_HERO') {
        return ['BANDITS', 'WYVERNS'].includes(facA) || (Player.sovereign.independent && ['SILVERLANCE', 'VAELGARD', 'MAGES'].includes(facA));
    }

    if (WorldState.coalitionActive) {
        if ((facA === 'SILVERLANCE' && facB === 'VAELGARD') || (facA === 'VAELGARD' && facB === 'SILVERLANCE')) {
            return false;
        }
    }

    const matrix = {
        FREEFOLK:    ['BANDITS', 'WYVERNS'],
        BANDITS:     ['FREEFOLK', 'SILVERLANCE', 'VAELGARD', 'MAGES', 'SILVER_BOLT', 'WYVERNS'],
        SILVERLANCE: ['VAELGARD', 'BANDITS', 'WYVERNS'],
        VAELGARD:    ['SILVERLANCE', 'BANDITS', 'WYVERNS'],
        MAGES:       ['BANDITS', 'WYVERNS'],
        SILVER_BOLT: ['WYVERNS'],
        WYVERNS:     ['WILDLIFE', 'FREEFOLK', 'BANDITS', 'SILVERLANCE', 'VAELGARD', 'MAGES', 'SILVER_BOLT']
    };
    return (matrix[facA] || []).includes(facB);
}

// Kenshi Witness & Rumor Rule: deeds only shift standing fully if witnessed within 42m
function broadcastDeed({ type, x, z, targetFaction, standingDelta = 0, dreadDelta = 0, revDelta = 0, label = '' }) {
    if (dreadDelta) Player.mythos.dread = Math.max(0, Math.min(100, Player.mythos.dread + dreadDelta));
    if (revDelta)   Player.mythos.reverence = Math.max(0, Math.min(100, Player.mythos.reverence + revDelta));

    if (!targetFaction || !(targetFaction in Player.standings)) return;

    let witnessed = false;
    let witnessFaction = null;
    for (const e of entities) {
        if (e.hp <= 0 || e.faction === 'WILDLIFE' || e.faction === 'WYVERNS') continue;
        if (Math.hypot(e.x - x, e.z - z) <= WITNESS_RADIUS) {
            witnessed = true;
            witnessFaction = e.faction;
            break;
        }
    }

    if (witnessed) {
        shiftStanding(targetFaction, standingDelta, label || type);
        if (witnessFaction && witnessFaction !== targetFaction && standingDelta > 0) {
            shiftStanding(witnessFaction, Math.round(standingDelta * 0.5), label || type);
        }
    } else if (standingDelta < 0) {
        shiftStanding(targetFaction, -2, 'Missing Patrol Rumor');
        if (WorldState.rumorCooldown <= 0) {
            WorldState.rumorCooldown = 10;
            logEvent('👁️ No witnesses survived! Only a minor Missing Patrol rumor (-2) spreads.', 'text-slate-300');
        }
    }
}

// V Key: Sovereign Presence / Tyrant Extortion / Bandit Cult Subjugation Roar
function performSovereignRoar() {
    if (!gameStarted || Player.isDead || Player.isComa || Player.cdRoar > 0 || Player.stamina < 10) return;
    if (!Player.isManifested) {
        logEvent('⚠️ Manifest into Deity Form [Q] to unleash your Sovereign Roar!', 'text-amber-300');
        return;
    }
    Player.isResting = false;
    Player.cdRoar = 4.0;
    Player.stamina -= 10;
    Player.animRoarTimer = 0.70;
    CamState.shake = 0.35 + Player.growth * 0.3;
    SoundFX.playRoar();
    if (typeof TitanDirector !== 'undefined') TitanDirector.onPlayerRoar();
    if (typeof TitanHostSystem !== 'undefined' && Player.isWorldTitan) TitanHostSystem.cullSettlements(0.3);
    spawnParticleBurst(Player.x, Player.y + 1.8, Player.z, 0xfbbf24, 14, 7.5);

    // 1. Check Skullridge Bandit Cult Subjugation (Dread >= 75, Stage III+)
    const dSkull = Math.hypot(Player.x - 16, Player.z - 188);
    if (!Player.cultSubjugated && dSkull < 45 && Player.mythos.dread >= 75 && Player.stageIdx >= 2) {
        Player.cultSubjugated = true;
        Player.standings.BANDITS = 85;
        logEvent('🏴 SKULLRIDGE BOWS! Ironfang Raiders swear fealty as the Cult of the Scale!', 'text-orange-300 font-bold');
        spawnFloatingText(Player.x, Player.y + 3, Player.z, 'CULT SUBJUGATED!', '#fb923c');
        return;
    }

    // 2. Check Village Sovereign Blessing vs Tyrant Extortion
    for (const sid of ['oakhaven', 'millford']) {
        const lm = LANDMARKS.find(l => l.id === sid);
        const s = WorldState.settlements[sid];
        if (lm && Math.hypot(Player.x - lm.x, Player.z - lm.z) < 44 && s.state !== 'RUINS') {
            if (Player.mythos.dread >= 60 && Player.standings.FREEFOLK < 40 && s.state !== 'EXTORTED') {
                s.state = 'EXTORTED';
                updateSettlementVisuals(sid);
                const gold = 65 + Math.round(Player.growth * 35);
                Player.hoard += gold;
                updateHoardVisuals();
                shiftStanding('FREEFOLK', -15, 'Blood-Tax Extortion');
                Player.mythos.dread = Math.min(100, Player.mythos.dread + 8);
                logEvent(`👑 ${lm.name} elders yield a Blood-Tax Gold Wagon (+${gold} Gold)!`, 'text-amber-300 font-bold');
                spawnFloatingText(Player.x, Player.y + 2.8, Player.z, `+${gold} 🪙 Blood-Tax`, '#fbbf24');
                return;
            } else if (Player.mythos.reverence >= 45 || Player.standings.FREEFOLK >= 40) {
                let buffed = 0;
                entities.forEach(e => {
                    if (e.faction === 'FREEFOLK' && Math.hypot(e.x - Player.x, e.z - Player.z) < 55) {
                        e.moraleBuff = 15;
                        buffed++;
                    }
                });
                Player.mythos.reverence = Math.min(100, Player.mythos.reverence + 3);
                logEvent(`✨ Sovereign Roar inspires ${buffed} defenders (+20% Morale Damage)!`, 'text-amber-200');
                spawnFloatingText(Player.x, Player.y + 2.6, Player.z, 'Sovereign Inspiration!', '#fde047');
                return;
            }
        }
    }

    // 3. Battlefield Roar: Inspire Allied Soldiers, Provoke Sovereign, Command Shades
    if (Player.sovereign.bonded) {
        const sov = getSovereignEntity();
        if (sov && Math.hypot(sov.x - Player.x, sov.z - Player.z) < 65) {
            addSovereignLoathing(10, 'Puppet Roar');
        }
    }
    if (shades.length > 0) {
        setShadeCommand('ATTACK');
    }
    let alliedBuffed = 0;
    entities.forEach(e => {
        const d = Math.hypot(e.x - Player.x, e.z - Player.z);
        if (d > 52) return;
        if ((Player.standings[e.faction] ?? 0) >= 35 || e.faction === 'DRAGON_ALLY') {
            e.moraleBuff = 15;
            alliedBuffed++;
        } else if (!e.isBoss && !e.isSovereign && (e.behavior === 'PREY' || e.faction === 'BANDITS' || (Player.mythos.dread >= 40 && e.hp < 140))) {
            // Directional Stampede Roar: flush herds & raiders away from your jaws for 6s!
            const nx = (e.x - Player.x) / (d || 1);
            const nz = (e.z - Player.z) / (d || 1);
            e.stampedeTimer = 6.0;
            e.stampedeVx = nx;
            e.stampedeVz = nz;
            e.stateLabel = 'Stampeding!';
        }
    });
    if (alliedBuffed > 0) {
        logEvent(`🦁 War-Roar rallies ${alliedBuffed} allied soldiers!`, 'text-amber-200');
    } else {
        logEvent('🦁 Draconic Roar echoes across the valley!', 'text-amber-300');
    }
}

