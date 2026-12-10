/* ============================================================================
 * SCALES OF RUIN: HERALD CULTIVATION (DRAGON RIDER & HERO CHALLENGER PATHS)
 * ============================================================================ */

const HERALD_RANKS = [
    { rank: 1, title: 'Initiate Herald',   xpReq: 0,   dmgMult: 1.0, hpBonus: 0   },
    { rank: 2, title: 'Sworn Squire',      xpReq: 80,  dmgMult: 1.3, hpBonus: 90  },
    { rank: 3, title: 'Scale Vanguard',    xpReq: 180, dmgMult: 1.6, hpBonus: 200 },
    { rank: 4, title: 'Dragon-Lord',       xpReq: 300, dmgMult: 2.0, hpBonus: 360 },
    { rank: 5, title: 'Mythic Champion',   xpReq: 450, dmgMult: 2.5, hpBonus: 580 }
];

const HeraldDirector = {
    reset() {
        if (Player.herald && Player.herald.isMounted) this._detachMountedMesh();
        Player.herald = {
            active: false, entityId: null, name: '', path: 'RIDER',
            rank: 1, xp: 0, gearTier: 0, isMounted: false,
            slayerPoints: 0, loyalty: 85, duelActive: false, boltCd: 0
        };
    },

    getEntity() {
        if (!Player.herald || !Player.herald.active || !Player.herald.entityId) return null;
        return entities.find(e => e.id === Player.herald.entityId) || null;
    },

    getNearestCandidate(maxDist = 12) {
        if (Player.stageIdx < 2 || (Player.herald && Player.herald.active)) return null;
        let best = null, bestD = maxDist;
        entities.forEach(e => {
            if (e.isSovereign || e.isPawnOfSovereign || e.isElderIntruder || e.isHerald) return;
            if (!['FREEFOLK', 'SILVERLANCE', 'VAELGARD', 'MAGES', 'BANDITS'].includes(e.faction)) return;
            const d = Math.hypot(e.x - Player.x, e.z - Player.z);
            if (d < bestD) { bestD = d; best = e; }
        });
        return best;
    },

    getCandidates(limit = 6) {
        return entities.filter(e =>
            !e.isSovereign && !e.isPawnOfSovereign && !e.isElderIntruder && !e.isHerald &&
            ['FREEFOLK', 'SILVERLANCE', 'VAELGARD', 'MAGES', 'BANDITS'].includes(e.faction)
        ).sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z))
         .slice(0, limit);
    },

    markHerald(entityId, initialPath = 'RIDER') {
        if (!gameStarted || Player.isDead || Player.isComa) return false;
        if (Player.stageIdx < 2) {
            logEvent('🔒 Reach Stage III: Young Wyrm (Sub-Adult) to Offer the Mark of the Scale!', 'text-amber-300');
            return false;
        }
        if (Player.herald && Player.herald.active) {
            logEvent('⚠️ You already have an active Herald!', 'text-amber-300');
            return false;
        }
        const npc = entities.find(e => e.id === entityId);
        if (!npc) return false;

        npc.isHerald = true;
        npc.originalFaction = npc.faction;
        npc.faction = initialPath === 'RIDER' ? 'DRAGON_ALLY' : 'SOVEREIGN_HERO';
        npc.maxHp = Math.round(npc.maxHp * 1.85);
        npc.hp = npc.maxHp;
        npc.dmg = Math.round(Math.max(14, npc.dmg) * 1.45);
        npc.speed = Math.max(6.8, npc.speed * 1.15);
        npc.name = `${npc.name} [Herald]`;

        const lin = (typeof MUTATIONS !== 'undefined' && MUTATIONS.lineages.find(l => l.id === Player.lineage)) || { accent: 0x38bdf8 };
        const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.62, 0.08, 6, 16),
            new THREE.MeshBasicMaterial({ color: initialPath === 'RIDER' ? 0x38bdf8 : 0xfbbf24 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 2.15;
        npc.mesh.add(halo);
        npc.heraldHalo = halo;

        Player.herald = {
            active: true, entityId: npc.id, name: npc.name, path: initialPath,
            rank: 1, xp: 0, gearTier: 0, isMounted: false,
            slayerPoints: 0, loyalty: initialPath === 'RIDER' ? 85 : 35, duelActive: false, boltCd: 0
        };

        if (typeof SoundFX !== 'undefined') SoundFX.playMilestone();
        spawnParticleBurst(npc.x, npc.y + 1.4, npc.z, lin.accent, 14, 6);
        spawnFloatingText(npc.x, npc.y + 2.6, npc.z, 'MARK OF THE SCALE!', '#38bdf8');
        logEvent(`🕊️ Marked ${npc.name}! Cultivate them into a Dragon Rider [N] or a Hero Challenger in Realm [F].`, 'text-sky-300 font-bold');
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
        return true;
    },

    _detachMountedMesh() {
        const h = this.getEntity();
        if (h && h.mesh && dragonRefs.thoraxPivot && h.mesh.parent === dragonRefs.thoraxPivot) {
            dragonRefs.thoraxPivot.remove(h.mesh);
            h.mesh.scale.setScalar(1.0);
            h.mesh.position.set(Player.x, Player.y, Player.z);
            h.mesh.rotation.set(0, Player.yaw, 0);
            scene.add(h.mesh);
        }
    },

    toggleMount() {
        const h = this.getEntity();
        if (!Player.herald || !Player.herald.active || !h) return false;
        if (Player.herald.path !== 'RIDER') {
            logEvent('⚠️ Only a Dragon-Rider Herald can mount your back! Switch path in [F] Realm.', 'text-amber-300');
            return false;
        }
        if (!Player.herald.isMounted) {
            if (Math.hypot(h.x - Player.x, h.z - Player.z) > 22) {
                logEvent('🦅 Calling Herald to you—move within 22m to mount!', 'text-sky-300');
                h.destX = Player.x; h.destZ = Player.z;
                return false;
            }
            Player.herald.isMounted = true;
            if (dragonRefs.thoraxPivot) {
                scene.remove(h.mesh);
                h.mesh.position.set(0, 0.72, 0.35);
                h.mesh.rotation.set(0, 0, 0);
                h.mesh.scale.setScalar(0.55 / Math.max(0.52, dragonGroup ? dragonGroup.scale.x : 1));
                dragonRefs.thoraxPivot.add(h.mesh);
            }
            SoundFX.playWing();
            logEvent(`🐉 ${h.name} mounted your dorsal ridge! Fires bolts in flight & battle.`, 'text-sky-300 font-bold');
        } else {
            Player.herald.isMounted = false;
            this._detachMountedMesh();
            h.x = Player.x + 2.5; h.z = Player.z + 2.5;
            logEvent(`🥾 ${h.name} dismounted to fight & claim territory on foot.`, 'text-slate-200');
        }
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
        return true;
    },

    cultivate(resourceType = 'gold') {
        const h = this.getEntity();
        if (!h || !Player.herald.active) return false;
        let xpGain = 0;
        if (resourceType === 'gold') {
            if (Player.hoard < 30) { logEvent('⚠️ Need 30 Gold to cultivate your Herald!', 'text-amber-300'); return false; }
            Player.hoard -= 30;
            if (typeof updateHoardVisuals === 'function') updateHoardVisuals();
            xpGain = 55;
        } else if (resourceType === 'steel') {
            if (Player.metals.steel < 1) { logEvent('⚠️ Need 1 Steel to forge Herald armor!', 'text-amber-300'); return false; }
            Player.metals.steel -= 1;
            xpGain = 85;
        } else {
            if (Player.mana < 20) { logEvent('⚠️ Need 20 Essence to empower your Herald!', 'text-purple-300'); return false; }
            Player.mana -= 20;
            xpGain = 65;
        }

        h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.4));
        this.awardXP(xpGain);
        spawnParticleBurst(h.x, h.y + 1.5, h.z, 0xfbbf24, 10, 5);
        logEvent(`⚔️ Cultivated ${h.name} (+${xpGain} Herald XP)!`, 'text-amber-300 font-bold');
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
        return true;
    },

    awardXP(amt) {
        const h = this.getEntity();
        if (!h || !Player.herald.active) return;
        Player.herald.xp += amt;
        let nextRank = HERALD_RANKS[0];
        for (const r of HERALD_RANKS) {
            if (Player.herald.xp >= r.xpReq) nextRank = r;
        }
        if (nextRank.rank > Player.herald.rank) {
            Player.herald.rank = nextRank.rank;
            Player.herald.slayerPoints += 1;
            h.maxHp = Math.round(h.maxHp * 1.25 + nextRank.hpBonus * 0.2);
            h.hp = h.maxHp;
            h.dmg = Math.round(h.dmg * 1.22);
            if (!Player.herald.isMounted) h.mesh.scale.setScalar(1.0 + Player.herald.rank * 0.08);
            SoundFX.playMilestone();
            logEvent(`🌟 ${h.name} ascended to Rank ${nextRank.rank}: ${nextRank.title}!`, 'text-amber-300 font-bold');
            if (Player.herald.path === 'CHALLENGER' && Player.herald.rank >= 5 && !Player.herald.duelActive) {
                this.triggerHeroDuel();
            }
        }
    },

    switchPath(newPath) {
        const h = this.getEntity();
        if (!h || !Player.herald.active || Player.herald.duelActive) return false;
        if (newPath !== 'RIDER' && Player.herald.isMounted) this.toggleMount();
        Player.herald.path = newPath;
        if (newPath === 'RIDER') {
            h.faction = 'DRAGON_ALLY';
            if (h.heraldHalo) h.heraldHalo.material.color.setHex(0x38bdf8);
            logEvent(`🐉 ${h.name} walks the Dragon-Rider Symbiont Path! Press [N] nearby to mount.`, 'text-sky-300 font-bold');
        } else {
            h.faction = 'SOVEREIGN_HERO';
            if (h.heraldHalo) h.heraldHalo.material.color.setHex(0xfbbf24);
            logEvent(`⚔️ ${h.name} walks the Hero Challenger Path! Forge them through trials to test your might.`, 'text-amber-300 font-bold');
        }
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
        return true;
    },

    sendTrial() {
        const h = this.getEntity();
        if (!h || !Player.herald.active) return false;
        if (Player.mana < 15) { logEvent('⚠️ Need 15 Essence to summon a Trial challenger!', 'text-purple-300'); return false; }
        Player.mana -= 15;
        const ang = Math.random() * Math.PI * 2;
        const sx = h.x + Math.cos(ang) * 24, sz = h.z + Math.sin(ang) * 24;
        const foe = spawnNPC(Player.stageIdx >= 3 ? 'WYVERN' : 'BANDIT', sx, sz, h.x, h.z, { destX: h.x, destZ: h.z, force: true });
        if (foe) {
            foe.name = `Trial ${foe.name}`;
            logEvent(`🔥 Summoned ${foe.name} to test ${h.name}!`, 'text-orange-300');
        }
        return true;
    },

    triggerHeroDuel() {
        const h = this.getEntity();
        if (!h || Player.herald.duelActive) return;
        if (Player.herald.isMounted) {
            Player.herald.isMounted = false;
            this._detachMountedMesh();
        }
        Player.herald.duelActive = true;
        h.faction = 'SILVER_BOLT';
        h.name = h.name.replace('[Herald]', '[HERO CHALLENGER]');
        Player.herald.name = h.name;
        if (h.heraldHalo) h.heraldHalo.material.color.setHex(0xef4444);
        SoundFX.playWarHorn();
        spawnFloatingText(h.x, h.y + 3, h.z, 'CHAMPION STANDS AGAINST YOU!', '#ef4444');
        logEvent(`⚔️ YOUR CULTIVATED HERO ${h.name} STANDS AGAINST YOU! Defeat your creation to prove Apex Supremacy!`, 'text-red-400 font-bold');
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
    },

    onHeraldSlain(h) {
        if (!h || !h.isHerald) return;
        const wasDuel = Player.herald && Player.herald.duelActive;
        const pts = (Player.herald && Player.herald.slayerPoints) || 1;
        this.reset();
        if (wasDuel && !Player.isDead) {
            Player.growthCap = Math.min(3.5, Player.growthCap + 0.65);
            Player.growth = Math.min(Player.growthCap, Player.growth + 0.14 + pts * 0.02);
            Player.evoPoints += 2;
            Player.mythos.dread = Math.min(100, Player.mythos.dread + 15);
            SoundFX.playMilestone();
            logEvent(`👑 CHAMPION DEFEATED! Limit-Break Cap raised to ${Math.round(Player.growthCap * 100)}% (+2 Evo Pts)!`, 'text-amber-300 font-bold');
        } else {
            logEvent(`💀 Your Herald ${h.name} fell in battle.`, 'text-slate-300');
        }
        if (typeof renderHeraldPanel === 'function') renderHeraldPanel();
    },

    update(dt) {
        if (!Player.herald || !Player.herald.active) return;
        const h = this.getEntity();
        if (!h) { this.reset(); return; }
        if (h.heraldHalo) h.heraldHalo.rotation.z += dt * 1.4;

        Player.herald.boltCd = Math.max(0, (Player.herald.boltCd || 0) - dt);
        if (Player.herald.isMounted) {
            h.x = Player.x; h.y = Player.y + 1.5; h.z = Player.z; h.yaw = Player.yaw;
            Player.stamina = Math.min(Player.maxStamina, Player.stamina + 2.5 * dt);

            if (Player.herald.boltCd <= 0 && !Player.isDead && !Player.isComa) {
                let target = null, bestD = 38;
                entities.forEach(o => {
                    if (o === h || o.isHerald || o.faction === 'DRAGON_ALLY') return;
                    if (areFactionsHostile('DRAGON_ALLY', o.faction) || o.isElderIntruder) {
                        const d = Math.hypot(o.x - Player.x, o.z - Player.z);
                        if (d < bestD) { bestD = d; target = o; }
                    }
                });
                if (target) {
                    Player.herald.boltCd = 1.6;
                    const dx = target.x - Player.x, dy = (target.y + 1.0) - (Player.y + 2.0), dz = target.z - Player.z;
                    const len = Math.hypot(dx, dy, dz) || 1;
                    spawnProjectile(Player.x, Player.y + 2.0, Player.z, (dx / len) * 28, (dy / len) * 28, (dz / len) * 28, h.dmg, false, 0x38bdf8, 'DRAGON_ALLY', false);
                }
            }
            return;
        }

        if (Player.herald.duelActive) {
            h.destX = Player.x; h.destZ = Player.z;
            h.stateLabel = 'Challenging You!';
        } else if (Player.herald.path === 'RIDER') {
            const node = typeof WorldState !== 'undefined' && WorldState.nodes && WorldState.nodes.crossroads;
            if (node && node.owner !== 'DRAGON_ALLY' && Math.hypot(node.x - h.x, node.z - h.z) < 28) {
                node.owner = 'DRAGON_ALLY';
                Player.hoard += 25;
                this.awardXP(40);
                logEvent(`🏳️ ${h.name} claimed ${node.name} under your banner (+25g, +40 Herald XP)!`, 'text-sky-300 font-bold');
            }
            if (Math.hypot(Player.x - h.x, Player.z - h.z) > 20) {
                h.destX = Player.x - Math.sin(Player.yaw) * 6;
                h.destZ = Player.z - Math.cos(Player.yaw) * 6;
                h.stateLabel = 'Following Dragon';
            }
        } else if (Math.hypot(Player.x - h.x, Player.z - h.z) > 45) {
            h.destX = 18; h.destZ = -12;
            h.stateLabel = 'Seeking Trials';
        }
    }
};
