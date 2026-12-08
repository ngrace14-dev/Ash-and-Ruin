/* ============================================================================
 * SCALES OF RUIN: DIVINE RESONANCE (SACRED BLESSINGS & DEMONIC PACTS)
 * ============================================================================ */

function getNearestVillageShrine() {
    let best = null;
    let bestDist = Infinity;
    ['oakhaven', 'millford'].forEach(sid => {
        const lm = LANDMARKS.find(l => l.id === sid);
        if (!lm) return;
        const d = Math.hypot(Player.x - lm.x, Player.z - lm.z);
        if (d < bestDist) {
            bestDist = d;
            best = { settlementId: sid, name: lm.name, x: lm.x, z: lm.z, dist: d };
        }
    });
    return best;
}

function getResonanceState() {
    const shrine = getNearestVillageShrine();
    const nearShrine = shrine && shrine.dist <= 45;
    const isPact = Player.mythos.dread >= 60;
    const standingOk = isPact || Player.standings.FREEFOLK >= 60;
    const stageOk = Player.stageIdx >= 3;
    const restOk = Player.isResting;
    const canPerform = stageOk && restOk && nearShrine && standingOk;

    return { shrine, nearShrine, isPact, standingOk, stageOk, restOk, canPerform };
}

function getResonanceCandidates() {
    return entities.filter(e =>
        !e.isBlessed &&
        !e.isSovereign &&
        !e.isPawnOfSovereign &&
        ['FREEFOLK', 'SILVERLANCE', 'VAELGARD', 'MAGES', 'BANDITS'].includes(e.faction)
    ).sort((a, b) => {
        const dA = Math.hypot(a.x - Player.x, a.z - Player.z);
        const dB = Math.hypot(b.x - Player.x, b.z - Player.z);
        return dA - dB;
    }).slice(0, 6);
}

function getBlessingTierForNPC(ent) {
    if (ent.isBoss) return 'BLOOD_BONDED';
    if (ent.typeKey === 'PEASANT' || ent.typeKey === 'CARAVAN') return 'ESSENCE_TOUCHED';
    return 'SCALE_WARDED';
}

function performDivineResonance(entityId) {
    if (!Player.isManifested) {
        logEvent('⚠️ Manifest into Deity Form [Q] before channeling Divine Resonance!', 'text-amber-300');
        return;
    }
    const state = getResonanceState();
    if (!state.stageOk) {
        logEvent('⚠️ Requires Stage IV+ (Elder Drake) to channel Divine Resonance!', 'text-amber-300');
        return;
    }
    if (!state.nearShrine || !state.restOk) {
        logEvent('⚠️ Land and Rest [R] beside Oakhaven or Millford Shrine (within 45m) to perform the ritual!', 'text-amber-300');
        return;
    }
    if (!state.standingOk) {
        logEvent('⚠️ Requires Freefolk Standing >= +60 (Sacred Blessing) or Dread >= 60 (Demonic Pact)!', 'text-amber-300');
        return;
    }
    if (Player.mana < 25 || Player.stamina < 20) {
        logEvent('⚠️ Requires 25 Essence and 20 Stamina for Divine Resonance!', 'text-purple-300');
        return;
    }

    const ent = entities.find(e => e.id === entityId);
    if (!ent || ent.isBlessed) return;

    Player.mana -= 25;
    Player.stamina -= 20;

    const isPact = state.isPact;
    const tier = getBlessingTierForNPC(ent);
    const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
    const auraColor = isPact ? lin.breathColor : 0xfbbf24;

    ent.isBlessed = true;
    ent.blessingTier = tier;
    ent.isDemonicPact = isPact;

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.85, 16),
        new THREE.MeshBasicMaterial({ color: auraColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;
    ent.mesh.add(ring);

    if (tier === 'ESSENCE_TOUCHED') {
        ent.name = isPact ? `Cursed Zealot (${ent.name})` : `Shrine Custodian (${ent.name})`;
        ent.maxHp = Math.round(ent.maxHp * 1.6);
        ent.hp = ent.maxHp;
        if (isPact) ent.dmg = Math.round(ent.dmg * 1.5);

        const s = WorldState.settlements[state.shrine.settlementId];
        if (s) s.custodians += 1;
        Player.hoard += 40;
        updateHoardVisuals();
        logEvent(`✨ ${ent.name} consecrated at ${state.shrine.name}! (+40 Gold & 2x Shrine Healing)`, 'text-amber-300 font-bold');
    } else if (tier === 'SCALE_WARDED') {
        ent.faction = 'DRAGON_ALLY';
        ent.isRetinue = true;
        ent.maxHp = Math.round(ent.maxHp * 2.0);
        ent.hp = ent.maxHp;
        ent.dmg = Math.round(ent.dmg * (isPact ? 1.85 : 1.5));
        ent.name = isPact ? `Pact-Reaver (${ent.name})` : `Dragon-Knight (${ent.name})`;
        Player.swornRetinue.push(ent.id);
        logEvent(`🛡️ ${ent.name} joins your Sworn Retinue!`, 'text-sky-300 font-bold');
    } else {
        const origFac = ent.faction;
        if (origFac in WorldState.kingdoms) {
            WorldState.kingdoms[origFac].might = Math.max(15, WorldState.kingdoms[origFac].might - 20);
        }
        ent.faction = 'DRAGON_ALLY';
        ent.maxHp = Math.round(ent.maxHp * 1.5);
        ent.hp = ent.maxHp;
        ent.dmg = Math.round(ent.dmg * (isPact ? 1.6 : 1.35));
        ent.name = isPact ? `Dread-Vassal (${ent.name})` : `Blood-Bonded Heir (${ent.name})`;
        logEvent(`👑 ${ent.name} severs kingdom fealty (-20 ${FACTIONS[origFac]?.short || origFac} Might)!`, 'text-amber-300 font-bold');
    }

    Player.divineBlessings.push({
        id: ent.id,
        name: ent.name,
        tier,
        isPact,
        settlementId: state.shrine.settlementId
    });

    if (isPact) {
        const s = WorldState.settlements[state.shrine.settlementId];
        if (s) {
            s.state = 'CURSED';
            updateSettlementVisuals(state.shrine.settlementId);
        }
        Player.mythos.dread = Math.min(100, Player.mythos.dread + 15);
        Player.mythos.reverence = Math.max(0, Player.mythos.reverence - 12);
        shiftStanding('FREEFOLK', -15, 'Demonic Pact Corruption');
        spawnFloatingText(ent.x, ent.y + 2.6, ent.z, 'DEMONIC PACT!', '#c084fc');
    } else {
        const s = WorldState.settlements[state.shrine.settlementId];
        if (s && s.state === 'PROSPEROUS') {
            s.state = 'SANCTUARY';
            updateSettlementVisuals(state.shrine.settlementId);
        }
        Player.mythos.reverence = Math.min(100, Player.mythos.reverence + 12);
        shiftStanding('FREEFOLK', 10, 'Sacred Blessing');
        spawnFloatingText(ent.x, ent.y + 2.6, ent.z, 'BLESSED!', '#fbbf24');
    }

    SoundFX.playMilestone();
    spawnParticleBurst(ent.x, ent.y + 1.4, ent.z, auraColor, 16, 6);
    renderFactionsModal();
}

let resonanceTributeTimer = 0;
function updateResonanceSystem(dt) {
    Player.swornRetinue = Player.swornRetinue.filter(rid => {
        const r = entities.find(e => e.id === rid);
        if (!r) return false;
        if (Math.hypot(r.x - Player.x, r.z - Player.z) > 12) {
            r.destX = Player.x + (Math.random() - 0.5) * 6;
            r.destZ = Player.z + (Math.random() - 0.5) * 6;
        } else {
            r.destX = null;
            r.destZ = null;
        }
        return true;
    });

    Player.divineBlessings = Player.divineBlessings.filter(b => entities.some(e => e.id === b.id));

    resonanceTributeTimer += dt;
    if (resonanceTributeTimer >= 22) {
        resonanceTributeTimer = 0;
        let tribute = 0;
        let vassalCount = 0;
        ['oakhaven', 'millford'].forEach(sid => {
            const s = WorldState.settlements[sid];
            if (s.state === 'SANCTUARY' || s.state === 'CURSED' || s.state === 'EXTORTED') {
                tribute += 15;
                vassalCount++;
            }
            tribute += s.custodians * 12;
        });
        if (Player.cultSubjugated) {
            tribute += 25;
            vassalCount++;
        }
        if (vassalCount >= 2) {
            Player.metals.steel += 1;
            if (Player.mythos.dread >= 50) Player.metals.obsidian += 1;
            else Player.metals.arcane += 1;
        }
        if (tribute > 0) {
            Player.hoard += tribute;
            updateHoardVisuals();
            logEvent(`🪙 Vassals & Shrine Custodians deliver +${tribute} Gold${vassalCount >= 2 ? ' + Precious Metals' : ''}!`, 'text-amber-300');
        }
    }
}

