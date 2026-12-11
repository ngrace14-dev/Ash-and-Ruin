/* ============================================================================
 * SCALES OF RUIN: HUD, MINIMAP, EVOLUTION & FACTIONS/WAR DRAWER
 * ============================================================================ */

function devSetStage(targetIdx) {
    if (Player.isHatching && typeof completeHatching === 'function') completeHatching();
    const idx = Math.max(0, Math.min(STAGES.length - 1, targetIdx));
    const targetMin = STAGES[idx].minGrowth;
    Player.growthCap = Math.max(Player.growthCap, targetMin + 0.25);
    Player.growth = targetMin + 0.02;
    Player.evoPoints += 2;
    if (idx === STAGES.length - 1 && !Player.isWorldTitan) {
        Player.isWorldTitan = true;
        if (typeof TitanHostSystem !== 'undefined') TitanHostSystem.initHostGrid();
    }
    applyDragonAppearance();
    for (const k in Player.parts) Player.parts[k] = Player.maxPartHp;
    const em = document.getElementById('evo-modal');
    if (em && !em.classList.contains('hidden') && typeof renderEvolutionModal === 'function') renderEvolutionModal();
    logEvent(`🛠️ DEV: Advanced to ${STAGES[Player.stageIdx].name} (${Math.round(Player.growth * 100)}%)`, 'text-amber-300 font-bold');
}

function devStageUp() {
    if (Player.isHatching && typeof completeHatching === 'function') {
        completeHatching();
        return;
    }
    devSetStage(Math.min(STAGES.length - 1, Player.stageIdx + 1));
}

function devGrowBurst(amt = 0.25) {
    if (Player.isHatching && typeof completeHatching === 'function') completeHatching();
    Player.growthCap = Math.max(Player.growthCap, Player.growth + amt);
    Player.growth += amt;
    applyDragonAppearance();
    const em = document.getElementById('evo-modal');
    if (em && !em.classList.contains('hidden') && typeof renderEvolutionModal === 'function') renderEvolutionModal();
    logEvent(`🛠️ DEV: +${Math.round(amt * 100)}% Growth (${STAGES[Player.stageIdx].name})`, 'text-emerald-300');
}

function devAddResources() {
    Player.stamina = Player.maxStamina;
    Player.mana = Player.maxMana;
    Player.hunger = 100;
    Player.thirst = 100;
    Player.hoard += 250;
    Player.evoPoints += 3;
    Player.metals.steel += 3;
    Player.metals.arcane += 3;
    Player.metals.obsidian += 3;
    for (const k in Player.parts) Player.parts[k] = Player.maxPartHp;
    if (typeof updateHoardVisuals === 'function') updateHoardVisuals();
    logEvent('🛠️ DEV: Vitals restored, +250 Gold, +3 Metals, +3 Evo Pts!', 'text-sky-300');
}

function logEvent(msg, colorClass = 'text-slate-200') {
    const feed = document.getElementById('event-log');
    if (!feed) return;
    const item = document.createElement('div');
    item.className = `panel-dark rounded-lg px-2.5 py-1 ${colorClass} transition-opacity duration-500`;
    item.textContent = msg;
    feed.appendChild(item);
    while (feed.children.length > 5) {
        feed.removeChild(feed.firstChild);
    }
    setTimeout(() => {
        item.style.opacity = '0';
        setTimeout(() => item.remove(), 550);
    }, 7000);
}

function spawnFloatingText(wx, wy, wz, text, color = '#ffffff') {
    const vec = new THREE.Vector3(wx, wy, wz);
    vec.project(camera);
    if (vec.z > 1) return;
    const sx = (vec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-vec.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = 'floating-text text-xs sm:text-sm';
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.color = color;
    el.textContent = text;
    document.getElementById('floating-text-layer').appendChild(el);
    setTimeout(() => el.remove(), 1150);
}

function updateHUD() {
    document.getElementById('hud-stage-badge').textContent = STAGES[Player.stageIdx].name;
    const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
    document.getElementById('hud-lineage-tag').textContent = lin.name.split(' ')[0];
    document.getElementById('icon-breath').textContent = lin.icon;

    const mythEl = document.getElementById('hud-mythos-tag');
    if (mythEl) mythEl.textContent = Player.generation > 1 ? `${getMythosTitle()} • Gen ${Player.generation}` : getMythosTitle();

    const formEl = document.getElementById('hud-form-badge');
    if (formEl) {
        const gStealth = typeof GrassSystem !== 'undefined' ? GrassSystem.getStealthProfile() : { label: null };
        if (Player.isManifested) {
            formEl.textContent = '✨ Deity Form';
            formEl.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 border border-amber-400/60';
        } else if (gStealth.label) {
            formEl.textContent = gStealth.label;
            formEl.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/60';
        } else if (Player.isCrouching) {
            formEl.textContent = '🐾 Stealth Crouch';
            formEl.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40';
        } else {
            formEl.textContent = '🐾 Feral Form';
            formEl.className = 'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700';
        }
    }

    const dietEl = document.getElementById('hud-diet-tag');
    if (dietEl) {
        const dSt = getDietStatus();
        dietEl.textContent = `P:${Math.round(Player.diet.protein)} V:${Math.round(Player.diet.vitality)} E:${Math.round(Player.diet.essence)} • ${dSt.label}`;
        dietEl.className = `text-[10px] mt-1 ${dSt.css}`;
    }

    const thermEl = document.getElementById('hud-thermal-tag');
    if (thermEl) {
        const warmPct = Math.round(Player.thermalComfort * 100);
        const mobileBelly = Player.armor.core.mat && Player.armor.core.buffer > 0;
        if (mobileBelly) {
            thermEl.textContent = `🔥 Mobile Belly Warmth ${warmPct}% (${MATERIAL_PROPS[Player.armor.core.mat].name})`;
            thermEl.className = 'text-[10px] font-semibold text-amber-300 mt-0.5';
        } else if (Math.hypot(Player.x + 175, Player.z + 175) < 36) {
            thermEl.textContent = warmPct >= 80
                ? `🔥 Well-Warmed Den (${warmPct}%)`
                : `❄️ Cold-Stiffened Den (${warmPct}% — Need More Gold!)`;
            thermEl.className = `text-[10px] font-semibold mt-0.5 ${warmPct >= 80 ? 'text-amber-300' : 'text-sky-300'}`;
        } else {
            thermEl.textContent = `Metals: ⚙️${Player.metals.steel} 🔮${Player.metals.arcane} 🪨${Player.metals.obsidian}`;
            thermEl.className = 'text-[10px] text-slate-400 mt-0.5';
        }
    }

    const titanBar = document.getElementById('hud-titan-bar');
    if (titanBar) {
        if (Player.isWorldTitan && typeof TitanHostSystem !== 'undefined') {
            const suitPct = Math.round(TitanHostSystem.getClimateSuitability() * 100);
            const techStr = typeof WorldTech !== 'undefined' ? ` • Tech T${WorldTech.level} (Loath ${Math.round(WorldTech.globalLoathing)}%)` : '';
            const modeStr = Player.isMountainDormant ? ' • ⛰️ MOUNTAIN' : (Player.isSubmerged ? ' • 🐍 SUBMERGED' : (TitanHostSystem.forceOfNatureMode ? ' • 🌪️ Force of Nature' : ''));
            titanBar.classList.remove('hidden');
            titanBar.textContent = `🌍 Titan: Flora ${TitanHostState.floraCount} • Pegs ${TitanHostState.pegCount} • Flock ${TitanHostState.nestedDragons} • Clim ${suitPct}%${techStr}${modeStr}`;
        } else {
            titanBar.classList.add('hidden');
        }
    }

    const heraldBar = document.getElementById('hud-herald-bar');
    if (heraldBar) {
        if (Player.herald && Player.herald.active) {
            const hEnt = typeof HeraldDirector !== 'undefined' ? HeraldDirector.getEntity() : null;
            const pathTag = Player.herald.duelActive ? '⚔️ CHALLENGER DUEL' : (Player.herald.path === 'RIDER' ? (Player.herald.isMounted ? '🐉 Mounted [N]' : '🕊️ Rider [N Mount]') : '⚔️ Challenger');
            heraldBar.classList.remove('hidden');
            heraldBar.textContent = `${pathTag}: ${Player.herald.name} (Rk ${Player.herald.rank}/5${hEnt ? ` • ${Math.ceil(hEnt.hp)}HP` : ''})`;
        } else {
            heraldBar.classList.add('hidden');
        }
    }

    const pct = (Player.growth * 100).toFixed(1) + '%';
    document.getElementById('hud-growth-pct').textContent = Player.growthCap > 1.0 ? `${pct} / ${Math.round(Player.growthCap * 100)}%` : pct;
    document.getElementById('hud-growth-bar').style.width = `${Math.min(100, (Player.growth / Player.growthCap) * 100)}%`;
    document.getElementById('hud-hoard').textContent = Player.hoard;

    const q = Player.quests[Player.questIndex];
    document.getElementById('hud-quest-text').textContent = q ? q.text : 'Apex Sovereign of the Realm!';
    document.getElementById('hud-evo-pts').textContent = `${Player.evoPoints} Evo Pt`;

    const btnEvo = document.getElementById('btn-open-evo');
    if (Player.evoPoints > 0) btnEvo.classList.add('evo-ready');
    else btnEvo.classList.remove('evo-ready');

    const partsList = ['head', 'core', 'lwing', 'rwing', 'claws', 'tail'];
    partsList.forEach(p => {
        const val = Math.round(Player.parts[p]);
        const ratio = Math.max(0, Math.min(100, (Player.parts[p] / Player.maxPartHp) * 100));
        const plate = Player.armor[p];
        const bufTxt = (plate && plate.buffer > 0) ? ` +${Math.round(plate.buffer)}🛡️` : '';
        document.getElementById(`hp-txt-${p}`).textContent = `${val}${bufTxt}`;
        const bar = document.getElementById(`hp-bar-${p}`);
        bar.style.width = `${ratio}%`;
        bar.className = `h-full transition-all ${plate && plate.buffer > 0 ? 'bg-amber-300' : (ratio < 25 ? 'bg-red-500' : ratio < 60 ? 'bg-amber-400' : 'bg-emerald-500')}`;
    });

    const bleedTag = document.getElementById('hud-bleed-tag');
    if (Player.tetherCount > 0) {
        bleedTag.textContent = `⛓️ TETHERED x${Player.tetherCount}`;
        bleedTag.classList.remove('hidden');
    } else if (Player.bleedRate > 0.05) {
        bleedTag.textContent = '🩸 BLEEDING';
        bleedTag.classList.remove('hidden');
    } else {
        bleedTag.classList.add('hidden');
    }

    const hbEl = document.getElementById('hud-heartbeat');
    if (hbEl) {
        const sov = typeof getSovereignEntity === 'function' ? getSovereignEntity() : null;
        if (Player.sovereign.bonded && sov) {
            const hpPct = Math.round((sov.hp / sov.maxHp) * 100);
            hbEl.classList.remove('hidden');
            if (Player.sovereign.independent) {
                hbEl.textContent = `⚔️ SUCCESSOR HUNTING (${hpPct}% HP)`;
                hbEl.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-600/35 text-red-200 border border-red-500/60 animate-pulse';
            } else if (hpPct < 35) {
                hbEl.textContent = `💓 SOVEREIGN CRITICAL (${hpPct}% HP!)`;
                hbEl.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-600/35 text-red-200 border border-red-500/60 animate-pulse';
            } else {
                hbEl.textContent = `💓 Brand: ${hpPct}% HP • Loath ${Player.sovereign.loathing}%`;
                hbEl.className = 'text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-amber-200 border border-amber-500/30';
            }
        } else {
            hbEl.classList.add('hidden');
        }
    }

    document.getElementById('sk-tough').textContent = Player.skills.toughness.toFixed(1);
    document.getElementById('sk-savage').textContent = Player.skills.savagery.toFixed(1);
    document.getElementById('sk-arcana').textContent = Player.skills.arcana.toFixed(1);
    document.getElementById('sk-wings').textContent = Player.skills.wings.toFixed(1);

    const setMeter = (id, v) => {
        const cl = Math.max(0, Math.min(100, Math.round(v)));
        document.getElementById(`val-${id}`).textContent = `${cl}%`;
        document.getElementById(`bar-${id}`).style.width = `${cl}%`;
    };
    setMeter('stam', Player.stamina);
    setMeter('mana', Player.mana);
    setMeter('hunger', Player.hunger);
    setMeter('thirst', Player.thirst);

    const flyMods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { canFly: true };
    document.getElementById('lbl-fly').textContent = Player.isFlying ? 'Flap' : ((STAGES[Player.stageIdx].canTrueFly && flyMods.canFly) ? 'Fly' : 'Leap');
    const nearLake = Math.hypot(Player.x, Player.z - 12) < 48 && Player.y < WATER_LEVEL + 2.5;
    const tType = typeof getTerrainType === 'function' ? getTerrainType(Player.x, Player.z) : 'CONTINENT_HEARTLAND';
    const nearSpring = tType !== 'OCEAN' && tType !== 'CONTINENT_HEARTLAND' && Player.y < WATER_LEVEL + 3.0;
    const nearHeraldCand = typeof HeraldDirector !== 'undefined' && HeraldDirector.getNearestCandidate(11);
    const interLbl = (nearLake || nearSpring) && (!nearestInspectedTarget || !nearestInspectedTarget.isCarcass) ? 'Drink'
        : (nearHeraldCand && (!nearestInspectedTarget || !nearestInspectedTarget.isCarcass) ? 'Mark Herald' : 'Feast');
    document.getElementById('lbl-interact').textContent = interLbl;

    const comaBanner = document.getElementById('coma-banner');
    if (Player.isComa) {
        comaBanner.classList.remove('hidden');
        document.getElementById('coma-timer').textContent = Math.max(0, Player.comaTimer).toFixed(1);
    } else {
        comaBanner.classList.add('hidden');
    }

    const restBanner = document.getElementById('rest-banner');
    if (Player.isResting) restBanner.classList.remove('hidden');
    else restBanner.classList.add('hidden');

    const tPanel = document.getElementById('target-panel');
    if (nearestInspectedTarget) {
        tPanel.style.opacity = '1';
        if (nearestInspectedTarget.isCarcass) {
            const c = nearestInspectedTarget.carcass;
            document.getElementById('target-faction-badge').textContent = 'CARCASS';
            document.getElementById('target-name').textContent = c.name;
            document.getElementById('target-hp-bar').style.width = '100%';
            document.getElementById('target-status').textContent = `Press [E] to Feast (+${c.meat} Meat${c.gold ? `, +${c.gold} Gold` : ''})`;
        } else {
            const e = nearestInspectedTarget.entity;
            document.getElementById('target-faction-badge').textContent = FACTIONS[e.faction]?.short || e.faction;
            document.getElementById('target-name').textContent = e.name;
            document.getElementById('target-hp-bar').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
            document.getElementById('target-status').textContent = `${e.stateLabel} • HP ${Math.ceil(e.hp)}/${e.maxHp}`;
        }
    } else {
        tPanel.style.opacity = '0';
    }

    renderMinimap();
}

function renderMinimap() {
    const canvas = document.getElementById('minimap-canvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, w, h);

    const scale = Player.isWorldTitan ? 0.012 : 0.24; // Planetary radar zoom for World Titan vs Valley radar
    const toMapX = (wx) => w / 2 + (wx - Player.x) * scale;
    const toMapY = (wz) => h / 2 + (wz - Player.z) * scale;

    ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
    ctx.beginPath();
    ctx.arc(toMapX(0), toMapY(12), 48 * scale, 0, Math.PI * 2);
    ctx.fill();

    let currentBiome = typeof getClimateZone === 'function' ? getClimateZone(Player.x, Player.z).label : 'Heartland Valley';
    if (typeof CONTINENTS !== 'undefined') {
        CONTINENTS.forEach(c => {
            if (c.id === 'HEARTLAND') return;
            const mx = toMapX(c.x), my = toMapY(c.z);
            ctx.strokeStyle = c.climate === 'VOLCANIC' ? '#f97316' : '#bae6fd';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(mx, my, Math.max(4, c.radius * scale), 0, Math.PI * 2);
            ctx.stroke();
        });
    }
    if (typeof oceanShips !== 'undefined') {
        ctx.fillStyle = '#fef08a';
        oceanShips.forEach(s => {
            const mx = toMapX(s.x), my = toMapY(s.z);
            if (mx > 2 && mx < w - 2 && my > 2 && my < h - 2) {
                ctx.fillStyle = s.isResearchShip ? '#38bdf8' : (s.isAirship ? '#c084fc' : '#fef08a');
                ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
            }
        });
    }
    if (typeof mobileCities !== 'undefined') {
        mobileCities.forEach(c => {
            const mx = toMapX(c.x), my = toMapY(c.z);
            if (mx > 2 && mx < w - 2 && my > 2 && my < h - 2) {
                ctx.fillStyle = c.kind === 'ABYSSAL_SUB' ? '#06b6d4' : '#f97316';
                ctx.fillRect(mx - 3, my - 3, 6, 6);
            }
        });
    }
    if (typeof aiTitans !== 'undefined') {
        aiTitans.forEach(t => {
            const mx = toMapX(t.x), my = toMapY(t.z);
            if (mx > 4 && mx < w - 4 && my > 4 && my < h - 4) {
                ctx.strokeStyle = t.disposition === 'HOSTILE' ? '#ef4444' : (t.disposition === 'SYMBIOTIC' ? '#22c55e' : '#fbbf24');
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(mx, my, 5, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }
    LANDMARKS.forEach(lm => {
        const mx = toMapX(lm.x), my = toMapY(lm.z);
        if (Math.hypot(Player.x - lm.x, Player.z - lm.z) < lm.radius + 12) {
            currentBiome = lm.name;
        }
        ctx.strokeStyle = lm.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(mx, my, 4, 0, Math.PI * 2);
        ctx.stroke();
    });
    document.getElementById('hud-biome-label').textContent = currentBiome;

    // Pulse Gold Ring on Active Village Raid!
    if (WorldState.activeRaid) {
        const lm = LANDMARKS.find(l => l.id === WorldState.activeRaid.settlementId);
        if (lm) {
            const pulse = 5 + Math.sin(performance.now() * 0.01) * 3;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(toMapX(lm.x), toMapY(lm.z), pulse, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // Ancestral Titan Landmarks (Purple/Gold Diamonds)
    WorldState.ancestralSites.forEach(site => {
        const mx = toMapX(site.x), my = toMapY(site.z);
        if (mx > 3 && mx < w - 3 && my > 3 && my < h - 3) {
            ctx.fillStyle = site.mythosType === 'EVIL' ? '#c084fc' : '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(mx, my - 4);
            ctx.lineTo(mx + 4, my);
            ctx.lineTo(mx, my + 4);
            ctx.lineTo(mx - 4, my);
            ctx.closePath();
            ctx.fill();
        }
    });

    ctx.fillStyle = Player.scentTimer > 0 ? '#fb7185' : '#fda4af';
    carcasses.forEach(c => {
        const mx = toMapX(c.x), my = toMapY(c.z);
        if (mx > 2 && mx < w - 2 && my > 2 && my < h - 2) {
            const sz = Player.scentTimer > 0 ? 4.5 : 3;
            ctx.fillRect(mx - sz / 2, my - sz / 2, sz, sz);
        }
    });

    const shadeStyle = getShadeStyle();
    ctx.fillStyle = shadeStyle.cssColor;
    soulEchoes.forEach(echo => {
        const mx = toMapX(echo.x), my = toMapY(echo.z);
        if (mx > 2 && mx < w - 2 && my > 2 && my < h - 2) {
            ctx.beginPath();
            ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
            ctx.stroke();
        }
    });

    shades.forEach(s => {
        const mx = toMapX(s.x), my = toMapY(s.z);
        if (mx > 3 && mx < w - 3 && my > 3 && my < h - 3) {
            ctx.fillStyle = shadeStyle.cssColor;
            ctx.fillRect(mx - 2, my - 2, 4, 4);
        }
    });

    entities.forEach(e => {
        const mx = toMapX(e.x), my = toMapY(e.z);
        if (mx < 3 || mx > w - 3 || my < 3 || my > h - 3) return;
        if (e.behavior === 'SCOUT') {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.beginPath();
            ctx.moveTo(mx, my);
            const rAng = -e.yaw + Math.PI * 0.5;
            ctx.arc(mx, my, 28 * scale, rAng - 0.55, rAng + 0.55);
            ctx.closePath();
            ctx.fill();
        }
        if (e.isElderIntruder) {
            ctx.fillStyle = Math.sin(performance.now() * 0.01) > 0 ? '#ef4444' : '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(mx, my - 5);
            ctx.lineTo(mx + 4.5, my + 4);
            ctx.lineTo(mx - 4.5, my + 4);
            ctx.closePath();
            ctx.fill();
            return;
        }
        if (e.isHerald) {
            ctx.fillStyle = Player.herald && Player.herald.duelActive ? '#ef4444' : '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(mx, my - 4.5);
            ctx.lineTo(mx + 4, my);
            ctx.lineTo(mx, my + 4.5);
            ctx.lineTo(mx - 4, my);
            ctx.closePath();
            ctx.fill();
            return;
        }
        if (e.isSovereign) {
            ctx.fillStyle = Player.sovereign.independent ? '#ef4444' : '#facc15';
            ctx.beginPath();
            ctx.arc(mx, my, 4.0, 0, Math.PI * 2);
            ctx.fill();
            return;
        }
        ctx.fillStyle = e.herdedToSovereign ? '#dc2626' : (FACTIONS[e.faction]?.color || '#a3e635');
        ctx.beginPath();
        ctx.arc(mx, my, e.isBoss ? 3.5 : 2.1, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Player.yaw + Math.PI);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function renderEvolutionModal() {
    document.getElementById('modal-evo-pts').textContent = Player.evoPoints;
    const nearNest = Math.hypot(Player.x + 175, Player.z + 175) < 34;
    const canMutate = Player.isResting || nearNest;
    const note = document.getElementById('evo-rest-note');
    note.textContent = canMutate
        ? '✅ Resting / At Ashcrag Nest: You may splice and equip mutations freely!'
        : '⚠️ You must Rest [R] on the ground (or return to Ashcrag Nest) to change mutations!';
    note.className = `text-xs mt-0.5 ${canMutate ? 'text-emerald-300' : 'text-amber-300'}`;

    // 0A. Folklore Body Plan Grid
    const bpGrid = document.getElementById('evo-bodyplan-grid');
    if (bpGrid && typeof BODY_PLANS !== 'undefined') {
        bpGrid.innerHTML = '';
        const stageUnlocked = Player.stageIdx >= 1;
        BODY_PLANS.forEach(bp => {
            const active = Player.evolution && Player.evolution.bodyPlan === bp.id;
            const card = document.createElement('button');
            card.className = `text-left rounded-xl p-2.5 border transition ${active ? 'bg-purple-500/20 border-purple-400' : 'bg-slate-900/80 border-slate-700 hover:border-purple-500/50'} ${!stageUnlocked ? 'opacity-60' : ''}`;
            card.innerHTML = `
                <div class="flex items-center justify-between gap-1">
                    <span class="font-cinzel font-bold text-[11px] text-white truncate">${bp.icon} ${bp.name}</span>
                    ${active ? '<span class="text-[9px] font-bold text-purple-300 shrink-0">ACTIVE</span>' : ''}
                </div>
                <div class="text-[9px] text-amber-200/80 mt-0.5">${bp.limbs}</div>
                <p class="text-[10px] text-slate-300 mt-1 leading-snug">${bp.desc}</p>
            `;
            card.onclick = () => {
                if (!stageUnlocked) {
                    logEvent('🔒 Reach Stage II (20% Maturity) to evolve into a Folklore Body Plan!', 'text-amber-300');
                    return;
                }
                if (!canMutate) return;
                Player.evolution.bodyPlan = bp.id;
                applyDragonAppearance();
                if (typeof AssetForge !== 'undefined') AssetForge.hotSwapLiveModels('dragon_player');
                SoundFX.playMilestone();
                logEvent(`🐉 Morphed Body Plan: ${bp.name}!`, 'text-purple-300 font-bold');
                renderEvolutionModal();
            };
            bpGrid.appendChild(card);
        });
    }

    // 0B. 13 D&D Bloodlines Grid
    const blGrid = document.getElementById('evo-bloodline-grid');
    if (blGrid && typeof BLOODLINES !== 'undefined') {
        blGrid.innerHTML = '';
        BLOODLINES.forEach(bl => {
            const active = Player.evolution && Player.evolution.bloodline === bl.id;
            const hexStr = '#' + bl.color.toString(16).padStart(6, '0');
            const card = document.createElement('button');
            card.className = `text-left rounded-lg p-2 border transition ${active ? 'bg-sky-500/20 border-sky-400' : 'bg-slate-900/80 border-slate-700 hover:border-sky-500/50'}`;
            card.title = bl.desc;
            card.innerHTML = `
                <div class="flex items-center gap-1.5">
                    <span class="w-3 h-3 rounded-full border border-white/40 shrink-0" style="background:${hexStr}"></span>
                    <span class="font-cinzel font-bold text-[10px] text-white truncate">${bl.name}</span>
                </div>
                <div class="text-[9px] text-slate-400 mt-0.5 flex justify-between">
                    <span>${bl.group}</span>
                    ${active ? '<span class="text-sky-300 font-bold">ACTIVE</span>' : ''}
                </div>
            `;
            card.onclick = () => {
                if (!canMutate) return;
                Player.evolution.bloodline = bl.id;
                Player.lineage = bl.lineageMap;
                applyDragonAppearance();
                SoundFX.playMilestone();
                logEvent(`🎨 Bloodline Awakened: ${bl.name}!`, 'text-sky-300 font-bold');
                renderEvolutionModal();
            };
            blGrid.appendChild(card);
        });
    }

    // 0C. Forbidden Stage V+ Ascensions
    const ascGrid = document.getElementById('evo-ascension-grid');
    if (ascGrid && typeof ASCENSIONS !== 'undefined') {
        ascGrid.innerHTML = '';
        const ascUnlocked = Player.stageIdx >= 4;
        ASCENSIONS.forEach(asc => {
            const active = Player.evolution && Player.evolution.ascension === asc.id;
            const card = document.createElement('button');
            card.className = `text-left rounded-xl p-2.5 border transition ${active ? 'bg-red-500/20 border-red-400' : 'bg-slate-900/80 border-slate-700 hover:border-red-500/50'} ${!ascUnlocked ? 'opacity-55' : ''}`;
            card.innerHTML = `
                <div class="flex items-center justify-between">
                    <span class="font-cinzel font-bold text-xs text-red-200">${asc.icon} ${asc.name}</span>
                    <span class="text-[9px] font-bold ${active ? 'text-red-300' : 'text-slate-400'}">${active ? 'ASCENDED' : (ascUnlocked ? 'FORGE' : 'STAGE V+')}</span>
                </div>
                <p class="text-[10px] text-slate-300 mt-1">${asc.desc}</p>
            `;
            card.onclick = () => {
                if (!ascUnlocked) {
                    logEvent('🔒 Requires Stage V: Calamity (95%+ Maturity) for Forbidden Ascension!', 'text-red-300');
                    return;
                }
                if (!canMutate) return;
                Player.evolution.ascension = active ? null : asc.id;
                applyDragonAppearance();
                if (typeof AssetForge !== 'undefined') AssetForge.hotSwapLiveModels('dragon_player');
                SoundFX.playMilestone();
                renderEvolutionModal();
            };
            ascGrid.appendChild(card);
        });
    }

    // 0D. World-Class Titan Awakening (Gated behind Stage VIII+ & Open Ocean)
    const wtBox = document.getElementById('evo-world-titan-box');
    if (wtBox && typeof TitanHostSystem !== 'undefined') {
        const chk = TitanHostSystem.canAwakenWorldTitan();
        const devStageBtns = STAGES.map((s, idx) => `<button onclick="devSetStage(${idx})" class="action-btn rounded px-1.5 py-0.5 text-[9px] font-bold ${Player.stageIdx === idx ? 'text-amber-300 border-amber-400' : 'text-slate-300'}">S${idx + 1}</button>`).join('');
        const devBarHtml = `<div class="mt-2 rounded-lg p-2 bg-slate-950/70 border border-slate-800 flex flex-wrap items-center gap-1.5"><span class="text-[9px] font-bold text-slate-400">🛠️ DEV STAGE JUMP:</span>${devStageBtns}<button onclick="devAddResources()" class="action-btn rounded px-2 py-0.5 text-[9px] font-bold text-sky-300 ml-auto">+Res & Gold</button></div>`;
        if (Player.isWorldTitan) {
            const arch = typeof getTitanArchetype === 'function' ? getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) : 'WING';
            wtBox.innerHTML = `<div class="rounded-xl p-3 bg-emerald-950/60 border border-emerald-400/50 text-xs text-emerald-200 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span>🌍 <strong>World Titan (${arch})</strong> — Tech T${WorldTech.level} • Flora ${TitanHostState.floraCount} • Pegs ${TitanHostState.pegCount} • Flock ${TitanHostState.nestedDragons}</span>
                    <div class="flex flex-wrap gap-1.5">
                        <button id="btn-toggle-crowseye" class="action-btn rounded-lg px-2 py-1 text-[10px] font-bold text-sky-200">🦅 CrowsEye [Tab]</button>
                        <button id="btn-toggle-fon" class="action-btn rounded-lg px-2 py-1 text-[10px] font-bold text-orange-200">${TitanHostSystem.forceOfNatureMode ? '🌱 Enable Host' : '🌪️ Force of Nature'}</button>
                        ${arch === 'DRAKE' ? `<button id="btn-mtn-dormant" class="action-btn rounded-lg px-2 py-1 text-[10px] font-bold text-slate-200">⛰️ Mountain [R]</button>` : ''}
                        ${(arch === 'DRAKE' || arch === 'WYRM') ? `<button id="btn-draw-lava" class="action-btn rounded-lg px-2 py-1 text-[10px] font-bold text-amber-300">🌋 Draw Lava [H]</button>` : ''}
                        ${arch === 'SERPENT' ? `<button id="btn-submerge" class="action-btn rounded-lg px-2 py-1 text-[10px] font-bold text-cyan-300">🐍 Submerge [C]</button>` : ''}
                    </div>
                </div>
                ${Player.pendingAwakeningChoice ? `<div class="flex gap-2 pt-1"><button onclick="TitanHostSystem.awakenFromMountain(true)" class="action-btn rounded px-2.5 py-1 text-[10px] font-bold text-red-300">💥 Violent Awakening [1]</button><button onclick="TitanHostSystem.awakenFromMountain(false)" class="action-btn rounded px-2.5 py-1 text-[10px] font-bold text-emerald-300">🌱 Gentle Awakening [2]</button></div>` : ''}
            </div>`;
            const ceBtn = document.getElementById('btn-toggle-crowseye');
            if (ceBtn) ceBtn.onclick = () => TitanHostSystem.toggleCrowsEye();
            const fonBtn = document.getElementById('btn-toggle-fon');
            if (fonBtn) fonBtn.onclick = () => { TitanHostSystem.toggleForceOfNature(); renderEvolutionModal(); };
            const mtnBtn = document.getElementById('btn-mtn-dormant');
            if (mtnBtn) mtnBtn.onclick = () => { TitanHostSystem.toggleMountainDormancy(); renderEvolutionModal(); };
            const lavaBtn = document.getElementById('btn-draw-lava');
            if (lavaBtn) lavaBtn.onclick = () => TitanHostSystem.drawLiquidMetal();
            const subBtn = document.getElementById('btn-submerge');
            if (subBtn) subBtn.onclick = () => { TitanHostSystem.toggleSubmerge(); renderEvolutionModal(); };
        } else {
            wtBox.innerHTML = `<div class="rounded-xl p-3 bg-slate-900/80 border border-sky-500/40 flex items-center justify-between gap-3">
                <div>
                    <div class="font-cinzel font-bold text-xs text-sky-300">🌊 Stage IX: World-Class Continent Titan (Gated)</div>
                    <p class="text-[10px] text-slate-300 mt-0.5">Become a living continent hosting human Family Pegs & Dragon Flocks. Requires <strong>Stage VIII Leviathan (235%+)</strong> & immersion in the <strong>Open Ocean</strong>.</p>
                </div>
                <button id="btn-awaken-world-titan" class="action-btn rounded-lg px-3 py-2 text-[11px] font-bold shrink-0 ${chk.ok ? 'text-amber-300 border-amber-400' : 'text-slate-400 opacity-60'}">
                    ${chk.ok ? '🌍 Awaken Titan' : (!chk.hasMaturity ? '🔒 Need Stage VIII' : '🌊 Enter Open Ocean')}
                </button>
            </div>`;
            const awBtn = document.getElementById('btn-awaken-world-titan');
            if (awBtn) awBtn.onclick = () => { if (TitanHostSystem.awakenWorldTitan()) renderEvolutionModal(); };
        }
        wtBox.insertAdjacentHTML('beforeend', devBarHtml);
    }

    const linGrid = document.getElementById('evo-lineage-grid');
    linGrid.innerHTML = '';
    MUTATIONS.lineages.forEach(lin => {
        const active = Player.lineage === lin.id;
        const card = document.createElement('button');
        card.className = `text-left rounded-xl p-3 border transition ${active ? 'bg-amber-500/20 border-amber-400' : 'bg-slate-900/80 border-slate-700 hover:border-amber-500/50'}`;
        card.innerHTML = `
            <div class="flex items-center justify-between">
                <span class="font-cinzel font-bold text-xs text-white">${lin.icon} ${lin.name}</span>
                ${active ? '<span class="text-[10px] font-bold text-amber-300">ACTIVE</span>' : ''}
            </div>
            <p class="text-[11px] text-slate-300 mt-1">${lin.desc}</p>
        `;
        card.onclick = () => {
            if (!canMutate) return;
            Player.lineage = lin.id;
            applyDragonAppearance();
            SoundFX.playMilestone();
            renderEvolutionModal();
        };
        linGrid.appendChild(card);
    });

    function populateSlotGrid(containerId, items, unlockedArr, equippedKey) {
        const grid = document.getElementById(containerId);
        grid.innerHTML = '';
        items.forEach(item => {
            const isUnlocked = unlockedArr.includes(item.id);
            const isEquipped = Player[equippedKey] === item.id;
            const card = document.createElement('button');
            card.className = `text-left rounded-xl p-3 border transition ${isEquipped ? 'bg-emerald-500/20 border-emerald-400' : isUnlocked ? 'bg-slate-900/90 border-amber-500/40' : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'}`;
            card.innerHTML = `
                <div class="flex items-center justify-between gap-1">
                    <span class="font-cinzel font-bold text-xs text-amber-100">${item.name}</span>
                    <span class="text-[10px] font-bold ${isEquipped ? 'text-emerald-300' : isUnlocked ? 'text-amber-300' : 'text-slate-400'}">
                        ${isEquipped ? 'EQUIPPED' : isUnlocked ? 'EQUIP' : '1 PT'}
                    </span>
                </div>
                <p class="text-[11px] text-slate-300 mt-1">${item.desc}</p>
            `;
            card.onclick = () => {
                if (!canMutate) return;
                if (!isUnlocked) {
                    if (Player.evoPoints <= 0) {
                        logEvent('⚠️ Not enough Evolution Points! Grow or fulfill Instincts.', 'text-amber-300');
                        return;
                    }
                    Player.evoPoints -= 1;
                    unlockedArr.push(item.id);
                }
                Player[equippedKey] = item.id;
                applyDragonAppearance();
                SoundFX.playMilestone();
                renderEvolutionModal();
            };
            grid.appendChild(card);
        });
    }

    populateSlotGrid('evo-hide-grid', MUTATIONS.hides, Player.unlockedHides, 'equippedHide');
    populateSlotGrid('evo-weapon-grid', MUTATIONS.weapons, Player.unlockedWeapons, 'equippedWeapon');
    renderArmorPanel();
}

function renderArmorPanel() {
    const container = document.getElementById('armor-forge-panel');
    if (!container) return;

    const atDen = Math.hypot(Player.x + 175, Player.z + 175) < 36;
    const warmPct = Math.round(Player.thermalComfort * 100);
    const elderNote = Player.stageIdx >= 3
        ? '🔒 Elder Biological Lock active: Scales no longer self-heal. Patch with Gold/Steel or Over-Plate!'
        : 'Stage I–III: Biological healing active. Over-Plating unlocks at Stage IV (Gold) & V (Metals).';

    let html = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="text-[11px] text-slate-300">${elderNote}</div>
            <button class="action-btn rounded-lg px-2.5 py-1 text-[11px] font-bold text-amber-300" onclick="patchMissingScales()">🛠️ Patch All Scales (25g/limb)</button>
        </div>
        <div class="text-[10px] text-slate-400 mb-2">
            Hoard: <strong class="text-amber-300">${Player.hoard}g</strong> • Metals: <strong class="text-slate-200">⚙️${Player.metals.steel} Steel</strong> | <strong class="text-purple-300">🔮${Player.metals.arcane} Arcane</strong> | <strong class="text-slate-300">🪨${Player.metals.obsidian} Obsidian</strong> • Den Warmth: <strong class="${warmPct >= 80 ? 'text-amber-300' : 'text-sky-300'}">${warmPct}%</strong> ${atDen ? '(At Fissure)' : '(Return to Nest to Forge)'}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
    `;

    const labels = { core: 'Belly / Core (Mobile Heat!)', head: 'Head / Jaws', lwing: 'Left Wing', rwing: 'Right Wing', claws: 'Foreclaws', tail: 'Tail' };
    Object.keys(labels).forEach(part => {
        const plate = Player.armor[part];
        const status = plate && plate.buffer > 0
            ? `<span class="text-amber-300">${MATERIAL_PROPS[plate.mat].name} (${Math.round(plate.buffer)}/${plate.maxBuffer})</span>`
            : `<span class="text-slate-500">Unplated (${Math.round(Player.parts[part])}/${Player.maxPartHp} HP)</span>`;
        html += `
            <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-2">
                <div class="flex justify-between text-[11px] font-semibold text-slate-200 mb-1.5">
                    <span>${labels[part]}</span>
                    <span>${status}</span>
                </div>
                <div class="grid grid-cols-4 gap-1">
                    <button class="action-btn rounded py-1 text-[9px] font-bold text-amber-300" onclick="overPlatePart('${part}','GOLD')" title="45g • Mobile Heat">Gold</button>
                    <button class="action-btn rounded py-1 text-[9px] font-bold text-slate-200" onclick="overPlatePart('${part}','STEEL')" title="2 Steel or 70g • High HP">Steel</button>
                    <button class="action-btn rounded py-1 text-[9px] font-bold text-purple-300" onclick="overPlatePart('${part}','ARCANE')" title="2 Arcane or 85g • Magic Res">Arcane</button>
                    <button class="action-btn rounded py-1 text-[9px] font-bold text-sky-200" onclick="overPlatePart('${part}','OBSIDIAN')" title="2 Obsidian or 95g • Max HP">Obsid</button>
                </div>
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}

function renderFactionsModal() {
    document.getElementById('fac-mythos-title').textContent = getMythosTitle();
    document.getElementById('fac-rev-val').textContent = `${Math.round(Player.mythos.reverence)}/100`;
    document.getElementById('fac-rev-bar').style.width = `${Player.mythos.reverence}%`;
    document.getElementById('fac-dread-val').textContent = `${Math.round(Player.mythos.dread)}/100`;
    document.getElementById('fac-dread-bar').style.width = `${Player.mythos.dread}%`;

    const usurperNote = WorldState.usurper
        ? ` | 👑 USURPER REIGN: ${WorldState.usurper.name} holds Crossroads!`
        : '';
    const warStatus = WorldState.coalitionActive
        ? `📯 MORTAL COALITION CEASEFIRE (Targeting YOU!)${usurperNote}`
        : `⚔️ War Phase: ${WorldState.warPhase} (${WorldState.nodes[WorldState.warTargetNode]?.name}) • Silverlance Might ${WorldState.kingdoms.SILVERLANCE.might} vs Vaelgard Might ${WorldState.kingdoms.VAELGARD.might}${usurperNote}`;
    document.getElementById('fac-war-status').textContent = warStatus;

    const list = document.getElementById('fac-standings-list');
    list.innerHTML = '';
    Object.keys(Player.standings).forEach(fid => {
        const score = Player.standings[fid];
        const tier = getStandingTier(fid);
        const fInfo = FACTIONS[fid];
        const row = document.createElement('div');
        row.className = 'bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2';
        row.innerHTML = `
            <div>
                <div class="font-cinzel font-bold text-xs" style="color:${fInfo.color}">${fInfo.name}</div>
                <div class="text-[10px] text-slate-400">Standing: <strong class="text-slate-200">${score > 0 ? '+' : ''}${score}</strong></div>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded border ${tier.badgeClass}">${tier.title}</span>
        `;
        list.appendChild(row);
    });

    renderShadeRoster();
    renderResonancePanel();
    if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
    renderSovereignPanel();
}

function renderHeraldPanel() {
    const container = document.getElementById('herald-panel');
    if (!container || typeof HeraldDirector === 'undefined') return;

    if (!Player.herald || !Player.herald.active) {
        const unlocked = Player.stageIdx >= 2;
        const cands = HeraldDirector.getCandidates(4);
        let html = `<div class="text-[11px] text-slate-300 mb-2">${unlocked
            ? 'Optional: Offer the Mark of the Scale ([E] nearby or pick below) to cultivate a Dragon Rider or Hero Challenger!'
            : `🔒 Unlocks at <strong>Stage III: Young Wyrm (Sub-Adult)</strong> (Current: ${STAGES[Player.stageIdx].name}).`}</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">`;
        cands.forEach(c => {
            html += `<div class="bg-slate-900/80 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2">
                <div><div class="font-cinzel font-bold text-xs text-sky-100">${c.name}</div><div class="text-[10px] text-slate-400">${FACTIONS[c.faction]?.short || c.faction} • ${Math.round(Math.hypot(c.x - Player.x, c.z - Player.z))}m</div></div>
                <div class="flex gap-1">
                    <button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-sky-300 ${unlocked ? '' : 'opacity-40'}" onclick="HeraldDirector.markHerald(${c.id},'RIDER')">Rider</button>
                    <button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-amber-300 ${unlocked ? '' : 'opacity-40'}" onclick="HeraldDirector.markHerald(${c.id},'CHALLENGER')">Hero</button>
                </div></div>`;
        });
        html += '</div>';
        container.innerHTML = html;
        return;
    }

    const h = HeraldDirector.getEntity();
    const rk = HERALD_RANKS[Math.min(HERALD_RANKS.length - 1, Player.herald.rank - 1)];
    const isRider = Player.herald.path === 'RIDER';
    container.innerHTML = `<div class="bg-slate-900/90 border ${Player.herald.duelActive ? 'border-red-500/70' : 'border-sky-500/40'} rounded-xl p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
                <div class="font-cinzel font-bold text-xs ${Player.herald.duelActive ? 'text-red-400' : 'text-sky-300'}">${Player.herald.name}</div>
                <div class="text-[10px] text-slate-300">Rank ${Player.herald.rank}/5 (${rk.title}) • Path: <strong>${isRider ? '🐉 Dragon Rider' : '⚔️ Hero Challenger'}</strong> • XP ${Player.herald.xp}</div>
                ${h ? `<div class="text-[10px] text-slate-400">HP ${Math.ceil(h.hp)}/${h.maxHp} • DMG ${h.dmg} • ${Player.herald.isMounted ? 'Mounted on Back' : h.stateLabel}</div>` : ''}
            </div>
            <div class="flex flex-wrap gap-1.5">
                ${isRider ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-sky-300" onclick="HeraldDirector.toggleMount()">${Player.herald.isMounted ? '🥾 Dismount [N]' : '🐉 Mount [N]'}</button>` : ''}
                ${!Player.herald.duelActive ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-amber-300" onclick="HeraldDirector.cultivate('gold')">🪙 Gift 30g</button>` : ''}
                ${!Player.herald.duelActive ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-slate-200" onclick="HeraldDirector.cultivate('steel')">⚙️ 1 Steel</button>` : ''}
                ${!Player.herald.duelActive ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-purple-300" onclick="HeraldDirector.sendTrial()">🔥 Trial (15🔥)</button>` : ''}
                ${!Player.herald.duelActive ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-orange-300" onclick="HeraldDirector.switchPath('${isRider ? 'CHALLENGER' : 'RIDER'}')">⇄ ${isRider ? 'To Hero' : 'To Rider'}</button>` : ''}
                ${!isRider && !Player.herald.duelActive ? `<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-red-300" onclick="HeraldDirector.triggerHeroDuel()">⚔️ Duel Now</button>` : ''}
            </div>
        </div>
    </div>`;
}

function renderResonancePanel() {
    const container = document.getElementById('resonance-panel');
    if (!container) return;

    const st = getResonanceState();
    const modeLabel = st.isPact
        ? '<span class="text-purple-300 font-bold">🩸 Demonic Pact Mode (Dread ≥ 60)</span>'
        : '<span class="text-amber-300 font-bold">✨ Sacred Blessing Mode</span>';

    let html = `
        <div class="text-[11px] text-slate-300 mb-2">
            ${modeLabel} • ${st.canPerform
                ? `✅ Channeling at <strong>${st.shrine.name}</strong> (Cost: 25 Essence, 20 Stam)`
                : `🔒 Requires <strong>Stage IV+</strong>, <strong>Rest [R]</strong> near a Village Shrine, and <strong>Freefolk ≥ +60</strong> or <strong>Dread ≥ 60</strong>.`}
        </div>
    `;

    if (Player.divineBlessings.length > 0) {
        html += '<div class="flex flex-wrap gap-1.5 mb-2">';
        Player.divineBlessings.forEach(b => {
            html += `<span class="text-[10px] px-2 py-0.5 rounded border ${b.isPact ? 'bg-purple-600/25 border-purple-500/50 text-purple-200' : 'bg-amber-500/20 border-amber-400/50 text-amber-200'}">${b.name}</span>`;
        });
        html += '</div>';
    }

    const candidates = getResonanceCandidates();
    html += '<div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">';
    candidates.forEach(c => {
        const tier = getBlessingTierForNPC(c);
        const tierLabel = tier === 'BLOOD_BONDED' ? 'Blood-Bonded Heir' : (tier === 'ESSENCE_TOUCHED' ? 'Shrine Custodian' : 'Dragon-Knight Retinue');
        html += `
            <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2">
                <div>
                    <div class="font-cinzel font-bold text-xs text-slate-100">${c.name}</div>
                    <div class="text-[10px] text-slate-400">${tierLabel}</div>
                </div>
                <button class="action-btn rounded px-2 py-1 text-[10px] font-bold ${st.isPact ? 'text-purple-300' : 'text-amber-300'} ${st.canPerform ? '' : 'opacity-40'}" onclick="performDivineResonance(${c.id})">
                    ${st.isPact ? 'Pact' : 'Bless'}
                </button>
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}

function renderSovereignPanel() {
    const container = document.getElementById('sovereign-panel');
    if (!container) return;

    if (!Player.sovereign.bonded) {
        const eligible = Player.stageIdx >= 3 && Player.mythos.dread >= 50;
        const candidates = getSovereignCandidates();
        let html = `
            <div class="text-[11px] text-slate-300 mb-2">
                ${eligible
                    ? '🔥 Ready: Brand a living hero with your draconic heart (30 Essence, 25 Stam) to forge an autonomous Sovereign.'
                    : `🔒 Requires <strong>Stage IV+ (Elder Drake)</strong> & <strong>Dread ≥ 50</strong> (Current: ${STAGES[Player.stageIdx].name}, Dread ${Math.round(Player.mythos.dread)}).`}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        `;
        candidates.forEach(c => {
            html += `
                <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2">
                    <div>
                        <div class="font-cinzel font-bold text-xs text-amber-100">${c.name}</div>
                        <div class="text-[10px] text-slate-400">${FACTIONS[c.faction]?.short || c.faction} • HP ${Math.ceil(c.hp)}</div>
                    </div>
                    <button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-red-300 ${eligible ? '' : 'opacity-40'}" onclick="forgeSovereign(${c.id})">Forge</button>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
        return;
    }

    const sov = getSovereignEntity();
    const gear = SOVEREIGN_GEAR_TIERS[Player.sovereign.gearTier];
    const rankInfo = getSovereignCrucibleRank(Player.sovereign.slayerPoints);
    const trophies = Player.sovereign.trophies || [];
    const counters = Player.sovereign.counterTraits || [];
    const adaptiveList = [...trophies, ...counters];
    const idleNotice = Player.sovereign.idleTimer > 20 && !Player.sovereign.independent
        ? '<span class="text-orange-300 font-bold"> • Idle: Herd a monster!</span>'
        : '';

    let html = `
        <div class="bg-slate-900/90 border ${Player.sovereign.independent ? 'border-red-500/70' : 'border-amber-500/40'} rounded-xl p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <div class="font-cinzel font-bold text-xs ${Player.sovereign.independent ? 'text-red-400' : 'text-amber-300'}">${Player.sovereign.name}</div>
                    <div class="text-[10px] text-amber-200/90 font-semibold">${rankInfo.title} (Devour Reward: +${Math.round(rankInfo.capBonus * 100)}% Cap)</div>
                    <div class="text-[10px] text-slate-300">Stage ${Player.sovereign.stage}/5 (${gear.name}) • Trials: ${Player.sovereign.slayerPoints} • Pawns: ${Player.sovereign.pawnIds.length}/3${idleNotice}</div>
                </div>
                <div class="flex flex-wrap gap-1.5">
                    ${!Player.sovereign.independent ? '<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-amber-300" onclick="fundSovereignFromHoard()">🪙 Fund 50g</button>' : ''}
                    ${!Player.sovereign.independent ? '<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-sky-300" onclick="bindPawnToSovereign()">+ Bind Pawn (15⚡)</button>' : ''}
                    ${!Player.sovereign.independent ? '<button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-red-300" onclick="summonAndHerdCalamity()">👹 Lure Wyvern (15🔥)</button>' : ''}
                </div>
            </div>
            ${adaptiveList.length > 0 ? `<div class="flex flex-wrap gap-1 mt-1.5">${adaptiveList.map(t => `<span class="text-[9px] px-1.5 py-0.5 rounded bg-red-950/70 border border-red-500/40 text-red-200">${t}</span>`).join('')}</div>` : ''}
            <div class="grid grid-cols-2 gap-3 mt-2 text-[10px]">
                <div>
                    <div class="flex justify-between text-amber-200"><span>Growth XP</span><span>${Player.sovereign.xp}/100</span></div>
                    <div class="h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5"><div class="h-full bg-amber-400" style="width:${Math.min(100, Player.sovereign.xp)}%"></div></div>
                </div>
                <div>
                    <div class="flex justify-between text-red-300"><span>Creator's Loathing</span><span>${Player.sovereign.loathing}/100</span></div>
                    <div class="h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5"><div class="h-full bg-red-500" style="width:${Player.sovereign.loathing}%"></div></div>
                </div>
            </div>
            ${sov ? `<div class="text-[10px] text-slate-400 mt-1.5">Status: ${sov.stateLabel} • HP ${Math.ceil(sov.hp)}/${sov.maxHp} • DMG ${sov.dmg}</div>` : ''}
        </div>
    `;

    if (!Player.sovereign.independent) {
        const herdables = getHerdableMonsters();
        html += '<div class="mt-2"><div class="text-[10px] font-bold uppercase tracking-wider text-red-300 mb-1">Herd Calamity Into Sovereign\'s Path (+15 Loathing):</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">';
        if (herdables.length === 0) {
            html += '<div class="text-[10px] text-slate-400 italic">No nearby monsters—use "Lure Wyvern" above!</div>';
        } else {
            herdables.forEach(m => {
                const dist = sov ? Math.round(Math.hypot(m.x - sov.x, m.z - sov.z)) : '?';
                html += `
                    <div class="bg-slate-900/75 border border-slate-800 rounded-lg px-2 py-1.5 flex items-center justify-between gap-2">
                        <span class="text-[10px] text-slate-200 truncate">${m.name} (${dist}m away)</span>
                        <button class="action-btn rounded px-2 py-0.5 text-[10px] font-bold text-red-300" onclick="herdMonsterToSovereign(${m.id})">Herd</button>
                    </div>
                `;
            });
        }
        html += '</div></div>';
    }
    container.innerHTML = html;
}

function renderShadeRoster() {
    const style = getShadeStyle();
    const badge = document.getElementById('shade-alignment-badge');
    const auraEl = document.getElementById('shade-aura-desc');
    const listEl = document.getElementById('shade-list');
    const cmdBar = document.getElementById('shade-cmd-bar');
    if (!badge || !listEl || !cmdBar) return;

    badge.textContent = `${style.title} (${shades.length}/${Player.maxShades})`;
    badge.className = `text-[10px] font-bold px-2 py-0.5 rounded border ${style.badgeClass}`;
    auraEl.textContent = style.auraDesc;

    cmdBar.innerHTML = '';
    ['FOLLOW', 'ATTACK', 'DEFEND'].forEach(cmd => {
        const btn = document.createElement('button');
        const active = !Player.lairGarrison && Player.shadeCommand === cmd;
        btn.className = `px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${active ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'}`;
        btn.textContent = cmd;
        btn.onclick = () => {
            Player.lairGarrison = false;
            setShadeCommand(cmd);
            renderShadeRoster();
        };
        cmdBar.appendChild(btn);
    });
    const garBtn = document.createElement('button');
    garBtn.className = `px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${Player.lairGarrison ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'}`;
    garBtn.textContent = 'GUARD NEST';
    garBtn.onclick = () => {
        Player.lairGarrison = !Player.lairGarrison;
        logEvent(Player.lairGarrison ? '🏰 Shades assigned to guard Ashcrag Nest Hoard!' : '👻 Shades recalled to your side.', 'text-sky-300');
        renderShadeRoster();
    };
    cmdBar.appendChild(garBtn);

    listEl.innerHTML = '';
    if (shades.length === 0) {
        listEl.innerHTML = '<div class="text-[11px] text-slate-400 italic col-span-2">No Shades bound. Slay a beast or wyvern and press [B] near its glowing Soul Echo.</div>';
        return;
    }

    shades.forEach((s, idx) => {
        const card = document.createElement('div');
        card.className = 'bg-slate-900/85 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2';
        card.innerHTML = `
            <div>
                <div class="font-cinzel font-bold text-xs" style="color:${style.cssColor}">${s.name}</div>
                <div class="text-[10px] text-slate-400">${s.stateLabel} • HP ${Math.ceil(s.hp)}/${s.maxHp} • DMG ${s.dmg}</div>
            </div>
            <button class="action-btn rounded px-2 py-1 text-[10px] font-bold text-red-300" data-release="${idx}">Release</button>
        `;
        card.querySelector('button').onclick = () => {
            releaseShade(idx);
            renderShadeRoster();
        };
        listEl.appendChild(card);
    });
}

function toggleEvoModal() {
    const modal = document.getElementById('evo-modal');
    if (modal.classList.contains('hidden')) {
        renderEvolutionModal();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function toggleFactionsModal() {
    const modal = document.getElementById('factions-modal');
    if (!modal) return;
    if (modal.classList.contains('hidden')) {
        renderFactionsModal();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

let assetForgeCategory = 'all';

function renderAssetForgeModal() {
    const list = document.getElementById('asset-forge-list');
    const tabsEl = document.getElementById('asset-forge-tabs');
    const counterEl = document.getElementById('asset-forge-counter');
    if (!list || typeof ASSET_SLOTS === 'undefined') return;

    const loadedCount = ASSET_SLOTS.filter(s => !!AssetForge.cache[s.id]).length;
    if (counterEl) counterEl.textContent = `${loadedCount}/${ASSET_SLOTS.length} Loaded`;

    if (tabsEl) {
        tabsEl.innerHTML = '';
        const cats = [
            { id: 'all',       label: `All (${ASSET_SLOTS.length})` },
            { id: 'core',      label: 'Egg & Proto' },
            { id: 'dragon',    label: '8 Dragon Species (24)' },
            { id: 'ascension', label: 'Ascensions & Legacy' },
            { id: 'npc',       label: 'NPCs & Fauna' }
        ];
        cats.forEach(c => {
            const btn = document.createElement('button');
            const active = assetForgeCategory === c.id;
            btn.className = `px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${active ? 'bg-purple-500/25 border-purple-400 text-purple-200' : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-purple-500/40'}`;
            btn.textContent = c.label;
            btn.onclick = () => { assetForgeCategory = c.id; renderAssetForgeModal(); };
            tabsEl.appendChild(btn);
        });
    }

    list.innerHTML = '';
    const filteredSlots = assetForgeCategory === 'all'
        ? ASSET_SLOTS
        : ASSET_SLOTS.filter(s => s.category === assetForgeCategory);

    filteredSlots.forEach(slot => {
        const loaded = AssetForge.cache[slot.id];
        const card = document.createElement('div');
        card.className = `bg-slate-900/85 border rounded-xl p-3 transition ${loaded ? 'border-purple-400/70' : 'border-slate-800 hover:border-purple-500/40'}`;

        let subline = 'Procedural Mesh (Drop rigged/static .glb)';
        let clipHtml = '';
        if (loaded) {
            const srcBadge = loaded.source === 'manifest'
                ? '<span class="text-amber-300 font-semibold">[Manifest]</span>'
                : '<span class="text-sky-300 font-semibold">[Local]</span>';
            const clipCount = loaded.animations ? loaded.animations.length : 0;
            let rigCount = 0;
            if (loaded.gltfScene) loaded.gltfScene.traverse(n => { if (n.isBone) rigCount++; });
            const rigLabel = clipCount > 0 ? ` • 🦴 ${clipCount} clip(s)` : (rigCount > 0 ? ` • 🦴 Simple Rig (${rigCount} bones, Auto-Animated)` : '');
            subline = `${srcBadge} ${loaded.fileName}${rigLabel}`;
            if (clipCount > 0) {
                const opts = loaded.animations.map((c, idx) =>
                    `<option value="${idx}" ${(loaded.defaultClipIdx || 0) === idx ? 'selected' : ''}>${c.name || `Clip ${idx + 1}`}</option>`
                ).join('');
                clipHtml = `<div class="mt-2 flex items-center gap-2 text-[10px] text-slate-300"><span>Default Anim:</span><select data-clip="${slot.id}" class="bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-purple-200">${opts}</select></div>`;
            }
        }

        card.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                    <div class="font-cinzel font-bold text-xs text-purple-200">${slot.label}</div>
                    <div class="text-[10px] text-slate-400 truncate">${subline}</div>
                </div>
                <div class="flex gap-1 shrink-0">
                    ${loaded ? `<button class="action-btn rounded px-1.5 py-1 text-[10px]" data-rot="${slot.id}" title="Rotate 90°">🔄</button>` : ''}
                    ${loaded ? `<button class="action-btn rounded px-1.5 py-1 text-[10px] text-red-300" data-clr="${slot.id}" title="Remove loaded .glb">✕</button>` : ''}
                    <label class="action-btn rounded px-2 py-1 text-[10px] font-bold text-purple-300 cursor-pointer">
                        Drop/.GLB
                        <input type="file" accept=".glb" class="hidden" />
                    </label>
                </div>
            </div>
            ${clipHtml}
        `;

        const handleFile = (file) => {
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (ev) => {
                try {
                    await AssetForge.parseAndStore(slot.id, ev.target.result, file.name, 0, true, 'indexeddb', 0);
                    logEvent(`📦 Loaded ${file.name} into ${slot.label}!`, 'text-purple-300 font-bold');
                    renderAssetForgeModal();
                } catch (err) {
                    logEvent(`⚠️ Failed to parse ${file.name}: ${err.message}`, 'text-red-400');
                }
            };
            reader.readAsArrayBuffer(file);
        };

        card.querySelector('input[type="file"]').onchange = (e) => handleFile(e.target.files[0]);
        card.ondragover = (e) => { e.preventDefault(); card.classList.add('border-amber-400'); };
        card.ondragleave = () => { card.classList.remove('border-amber-400'); };
        card.ondrop = (e) => {
            e.preventDefault();
            card.classList.remove('border-amber-400');
            if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
        };

        const rotBtn = card.querySelector('[data-rot]');
        if (rotBtn) rotBtn.onclick = () => { AssetForge.rotateSlot(slot.id); renderAssetForgeModal(); };
        const clrBtn = card.querySelector('[data-clr]');
        if (clrBtn) clrBtn.onclick = () => { AssetForge.clearSlot(slot.id); renderAssetForgeModal(); };
        const clipSel = card.querySelector('[data-clip]');
        if (clipSel) clipSel.onchange = (e) => { AssetForge.setClip(slot.id, Number(e.target.value)); };

        list.appendChild(card);
    });
}

function toggleAssetForgeModal() {
    const modal = document.getElementById('asset-forge-modal');
    if (!modal) return;
    if (modal.classList.contains('hidden')) {
        renderAssetForgeModal();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}



