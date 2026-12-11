/* ============================================================================
 * SCALES OF RUIN: WORLD-CLASS TITAN AWAKENING & GARDENER HOST ECOLOGY
 * ============================================================================ */

const TitanHostSystem = {
    gridGroup: null,
    initialized: false,
    forceOfNatureMode: false,

    toggleForceOfNature() {
        this.forceOfNatureMode = !this.forceOfNatureMode;
        if (this.forceOfNatureMode) this.cullSettlements(1.0);
        logEvent(this.forceOfNatureMode ? '🌪️ Force of Nature Mode: Back-settlements disabled—pure cataclysm!' : '🌱 Gardener Mode: Settlements & flocks may settle on your back.', 'text-amber-300 font-bold');
    },

    drawLiquidMetal() {
        if (!Player.isWorldTitan) return false;
        const arch = typeof getTitanArchetype === 'function' ? getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) : 'WING';
        if (arch !== 'DRAKE' && arch !== 'WYRM') {
            logEvent('⚠️ Only Earth/Wyrm Titans can draw molten lava & liquid metal from the earth!', 'text-amber-300');
            return false;
        }
        if (Player.mana < 25) { logEvent('⚠️ Need 25 Essence to draw molten metal!', 'text-purple-300'); return false; }
        Player.mana -= 25;
        Player.metals.steel += 2;
        Player.metals.obsidian += 2;
        for (const k in Player.parts) Player.parts[k] = Math.min(Player.maxPartHp, Player.parts[k] + Player.maxPartHp * 0.35);

        const pool = new THREE.Mesh(
            new THREE.CircleGeometry(28, 24),
            new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 })
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(Player.x, Math.max(WATER_LEVEL + 0.15, getTerrainHeight(Player.x, Player.z) + 0.25), Player.z);
        scene.add(pool);
        if (typeof WorldStreamer !== 'undefined') WorldStreamer.desiccateAt(Player.x, Player.z, 45, 0.9);
        SoundFX.playRoar();
        logEvent('🌋 DREW MOLTEN METAL & LAVA! Terraformed a volcanic nest (+2 Steel, +2 Obsidian, +35% Scale Repair).', 'text-orange-300 font-bold');
        return true;
    },

    toggleMountainDormancy() {
        if (!Player.isWorldTitan) return;
        const arch = typeof getTitanArchetype === 'function' ? getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) : 'WING';
        if (arch !== 'DRAKE') {
            logEvent('⚠️ Only Armored Earth-Drake Titans can harden into a Mountain Disguise!', 'text-amber-300');
            return;
        }
        if (!Player.isMountainDormant) {
            Player.isMountainDormant = true;
            Player.isResting = true;
            if (dragonRefs.scaleMat) {
                dragonRefs.scaleMat.color.setHex(0x57534e);
                dragonRefs.scaleMat.roughness = 0.95;
                dragonRefs.scaleMat.metalness = 0.05;
            }
            logEvent('⛰️ MOUNTAIN HARDENING ACTIVE: You resemble a solid stone mountain—kingdoms will settle atop you!', 'text-slate-200 font-bold');
        } else {
            // Leaving Mountain Dormancy offers Violent vs Gentle Awakening!
            Player.pendingAwakeningChoice = true;
            logEvent('⚡ Leaving Mountain Dormancy! Choose [1] VIOLENT AWAKENING (Shatter & Plunder) or [2] GENTLE AWAKENING (Fuse City to Back)!', 'text-amber-300 font-bold');
            if (typeof renderTitanAwakenChoice === 'function') renderTitanAwakenChoice(true);
        }
    },

    awakenFromMountain(violent = true) {
        Player.isMountainDormant = false;
        Player.pendingAwakeningChoice = false;
        Player.isResting = false;
        if (typeof applyDragonAppearance === 'function') applyDragonAppearance();
        if (typeof renderTitanAwakenChoice === 'function') renderTitanAwakenChoice(false);

        if (violent) {
            const culled = this.cullSettlements(1.0);
            const plunder = 180 + culled * 65;
            Player.hoard += plunder;
            Player.metals.steel += 3;
            WorldTech.globalLoathing = Math.min(100, WorldTech.globalLoathing + 25);
            if (typeof updateHoardVisuals === 'function') updateHoardVisuals();
            CamState.shake = 1.4;
            SoundFX.playRoar();
            logEvent(`💥 VIOLENT AWAKENING! Erupted from your mountain disguise, shattering settlements for +${plunder}g & +3 Steel!`, 'text-red-400 font-bold');
        } else {
            TitanHostState.slots.forEach(s => {
                if (s.zone === 'FLANK' && s.state === 'EMPTY' && Math.random() < 0.7) {
                    s.state = 'PEG_SETTLEMENT';
                    s.pegs = 3;
                    this._rebuildSlotMesh(s);
                }
            });
            logEvent('🌱 GENTLE AWAKENING! Hardened the settled kingdom directly onto your armored back!', 'text-emerald-300 font-bold');
        }
    },

    toggleSubmerge() {
        if (!Player.isWorldTitan) return;
        const arch = typeof getTitanArchetype === 'function' ? getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) : 'WING';
        if (arch !== 'SERPENT') {
            logEvent('⚠️ Only Serpent Titans (Lindworm/Guivre) can dive deep like Jörmungandr!', 'text-sky-300');
            return;
        }
        if (getTerrainType(Player.x, Player.z) !== 'OCEAN') {
            logEvent('🌊 Move into Open Ocean to dive beneath the waves!', 'text-sky-300');
            return;
        }
        Player.isSubmerged = !Player.isSubmerged;
        logEvent(Player.isSubmerged ? '🐍 JÖRMUNGANDR DIVE: Submerged beneath the ocean to hunt Abyssal Cities!' : '🌊 Surfaced above the waves!', 'text-cyan-300 font-bold');
    },

    canAwakenWorldTitan() {
        const tType = typeof getTerrainType === 'function' ? getTerrainType(Player.x, Player.z) : 'OCEAN';
        const isOcean = tType === 'OCEAN';
        const isDeepOrLow = Player.y <= WATER_LEVEL + 6.0;
        const hasMaturity = Player.growth >= 2.35 && Player.stageIdx >= 7;
        return { ok: hasMaturity && isOcean && isDeepOrLow && !Player.isWorldTitan, hasMaturity, isOcean, isDeepOrLow };
    },

    awakenWorldTitan() {
        const chk = this.canAwakenWorldTitan();
        if (!chk.ok) {
            if (!chk.hasMaturity) logEvent('🔒 Requires Stage VIII: Leviathan (235%+ Maturity) before World-Titan Awakening!', 'text-amber-300');
            else if (!chk.isOcean || !chk.isDeepOrLow) logEvent('🌊 Swim/descend into the Open Ocean to undergo World-Class Awakening!', 'text-sky-300 font-bold');
            return false;
        }
        Player.isWorldTitan = true;
        Player.growthCap = Math.max(Player.growthCap, 4.20);
        Player.growth = Math.max(Player.growth, 3.25);
        Player.crowsEyeActive = true;
        this.initHostGrid();
        applyDragonAppearance();
        CamState.distance = Math.max(CamState.distance, 68);
        SoundFX.playMilestone();
        SoundFX.playRoar();
        CamState.shake = 1.2;
        logEvent('🌍 WORLD-CLASS TITAN AWAKENED! You are now a living continent! [Tab] toggles CrowsEye View.', 'text-amber-300 font-bold');
        spawnFloatingText(Player.x, Player.y + 8, Player.z, 'WORLD-CLASS TITAN!', '#fbbf24');
        return true;
    },

    initHostGrid() {
        if (!dragonRefs.thoraxPivot || !dragonRefs.pelvisPivot) return;
        if (this.gridGroup && this.gridGroup.parent) this.gridGroup.parent.remove(this.gridGroup);

        this.gridGroup = new THREE.Group();
        dragonRefs.thoraxPivot.add(this.gridGroup);
        TitanHostState.slots = [];

        // 4x4 Dorsal Surface Grid: Ridge (center cols 1,2) & Flanks (outer cols 0,3)
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const lx = (c - 1.5) * 0.34;
                const lz = 0.85 - r * 0.45;
                const ly = (c === 1 || c === 2) ? 0.60 : 0.46;
                const anchor = new THREE.Group();
                anchor.position.set(lx, ly, lz);
                this.gridGroup.add(anchor);

                TitanHostState.slots.push({
                    row: r, col: c,
                    zone: (c === 1 || c === 2) ? 'RIDGE' : 'FLANK',
                    state: 'EMPTY', // EMPTY | FLORA | PEG_SETTLEMENT | DRAGON_NEST
                    pegs: 0,
                    flora: 0,
                    integrity: 100,
                    anchor
                });
            }
        }
        this.initialized = true;
    },

    _rebuildSlotMesh(slot) {
        while (slot.anchor.children.length > 0) slot.anchor.remove(slot.anchor.children[0]);
        if (slot.state === 'EMPTY') return;

        if (slot.state === 'FLORA') {
            const bush = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.11, 0),
                new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, flatShading: true })
            );
            bush.position.y = 0.06;
            slot.anchor.add(bush);
        } else if (slot.state === 'PEG_SETTLEMENT') {
            const hut = new THREE.Mesh(
                new THREE.BoxGeometry(0.14, 0.11, 0.14),
                new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9, flatShading: true })
            );
            hut.position.y = 0.055;
            const roof = new THREE.Mesh(
                new THREE.ConeGeometry(0.12, 0.09, 4),
                new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8, flatShading: true })
            );
            roof.rotation.y = Math.PI / 4;
            roof.position.y = 0.15;
            slot.anchor.add(hut, roof);

            if (typeof createPegMesh === 'function') {
                const count = Math.min(3, Math.max(1, slot.pegs));
                for (let p = 0; p < count; p++) {
                    const peg = createPegMesh('SETTLER', { faction: 'FREEFOLK', color: p % 2 === 0 ? 0x65a30d : 0xe2e8f0, scale: 0.11 });
                    peg.position.set((p - 1) * 0.09, 0.02, 0.10);
                    slot.anchor.add(peg);
                }
            }
        } else if (slot.state === 'DRAGON_NEST') {
            const drake = new THREE.Mesh(
                new THREE.ConeGeometry(0.10, 0.24, 5),
                new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6, flatShading: true })
            );
            drake.rotation.x = Math.PI / 2;
            drake.position.y = 0.09;
            slot.anchor.add(drake);
        }
    },

    _countNeighbors(idx) {
        const s = TitanHostState.slots[idx];
        let count = 0;
        for (const n of TitanHostState.slots) {
            if (n === s) continue;
            if (Math.abs(n.row - s.row) <= 1 && Math.abs(n.col - s.col) <= 1 && n.state !== 'EMPTY') count++;
        }
        return count;
    },

    getClimateSuitability() {
        const cz = typeof getClimateZone === 'function' ? getClimateZone(Player.x, Player.z) : { id: 'TEMPERATE', temp: 0.5, moisture: 0.5 };
        if (Player.lineage === 'infernal') return cz.id === 'VOLCANIC' ? 1.0 : (cz.id === 'TUNDRA' ? 0.25 : 0.65);
        if (Player.lineage === 'voidfrost') return cz.id === 'TUNDRA' ? 1.0 : (cz.id === 'VOLCANIC' ? 0.25 : 0.65);
        return cz.id === 'TEMPERATE' || cz.id === 'ISLAND' ? 1.0 : 0.6;
    },

    tickEcology() {
        if (!Player.isWorldTitan || !this.initialized || this.forceOfNatureMode) return;
        const suit = this.getClimateSuitability();
        const cz = getClimateZone(Player.x, Player.z);
        const slots = TitanHostState.slots;

        // Conway-style Game of Life dorsal ecology tick
        const nextStates = slots.map((slot, idx) => {
            const nb = this._countNeighbors(idx);
            if (slot.state === 'EMPTY') {
                if (TitanHostState.surfaceDormancy > 0.35 && (nb === 3 || (Math.random() < 0.14 * suit))) {
                    return slot.zone === 'RIDGE' && Math.random() < 0.45 ? 'DRAGON_NEST' : (Math.random() < 0.55 ? 'FLORA' : 'PEG_SETTLEMENT');
                }
                return 'EMPTY';
            }
            if (slot.state === 'FLORA') {
                if (cz.id === 'VOLCANIC' && Math.random() < 0.25) return 'EMPTY';
                if (nb >= 1 && Math.random() < 0.30 * suit) return 'PEG_SETTLEMENT';
                return 'FLORA';
            }
            if (slot.state === 'PEG_SETTLEMENT') {
                if (nb > 6 || (suit < 0.35 && Math.random() < 0.4)) return 'EMPTY'; // Starvation / overcrowding
                return 'PEG_SETTLEMENT';
            }
            if (slot.state === 'DRAGON_NEST') {
                if (suit < 0.3 && Math.random() < 0.25) return 'EMPTY';
                return 'DRAGON_NEST';
            }
            return slot.state;
        });

        let flora = 0, pegs = 0, dragons = 0;
        slots.forEach((slot, i) => {
            const ns = nextStates[i];
            if (ns !== slot.state) {
                slot.state = ns;
                slot.pegs = ns === 'PEG_SETTLEMENT' ? 1 : 0;
                this._rebuildSlotMesh(slot);
            } else if (ns === 'PEG_SETTLEMENT' && suit >= 0.6 && Math.random() < 0.45) {
                slot.pegs = Math.min(3, slot.pegs + 1);
                this._rebuildSlotMesh(slot);
            }
            if (slot.state === 'FLORA') flora++;
            if (slot.state === 'PEG_SETTLEMENT') pegs += Math.max(1, slot.pegs);
            if (slot.state === 'DRAGON_NEST') dragons++;
        });

        TitanHostState.floraCount = flora;
        TitanHostState.pegCount = pegs;
        TitanHostState.nestedDragons = dragons;

        // Symbiotic tribute vs Parasitic drain
        if (pegs > 0) {
            const goldGain = Math.round(pegs * suit * 2);
            Player.hoard += goldGain;
            if (pegs > 14 && dragons < 2) {
                Player.parts.core = Math.max(10, Player.parts.core - (pegs - 14) * 1.5);
            }
        }
        if (dragons > 0) {
            for (const k in Player.parts) Player.parts[k] = Math.min(Player.maxPartHp, Player.parts[k] + dragons * 3.5);
        }
    },

    cullSettlements(fraction = 0.5) {
        if (!Player.isWorldTitan || !this.initialized) return 0;
        let culled = 0;
        TitanHostState.slots.forEach(slot => {
            if (slot.state === 'PEG_SETTLEMENT' && Math.random() < fraction) {
                slot.state = 'EMPTY';
                slot.pegs = 0;
                this._rebuildSlotMesh(slot);
                culled++;
            }
        });
        if (culled > 0) {
            TitanHostState.pegCount = TitanHostState.slots.reduce((a, s) => a + (s.state === 'PEG_SETTLEMENT' ? Math.max(1, s.pegs) : 0), 0);
            if (typeof logEvent === 'function') logEvent(`🔥 Shook off ${culled} parasitic settlement cluster(s) from your back!`, 'text-orange-300');
        }
        return culled;
    },

    toggleCrowsEye() {
        if (!Player.isWorldTitan) return;
        Player.crowsEyeActive = !Player.crowsEyeActive;
        logEvent(Player.crowsEyeActive ? '🦅 CrowsEye World-View Enabled.' : '🐉 Close Titan Camera Enabled.', 'text-sky-300');
    },

    update(dt, moveMag) {
        if (!Player.isWorldTitan) return;
        if (!this.initialized) this.initHostGrid();
        TitanHostState.surfaceDormancy = Math.min(1.0, TitanHostState.surfaceDormancy + dt * (0.04 + moveMag * 0.08));
        TitanHostState.tickTimer += dt;
        if (TitanHostState.tickTimer >= 5.0) {
            TitanHostState.tickTimer = 0;
            this.tickEcology();
        }
    }
};
