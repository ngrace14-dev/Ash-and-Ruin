/* ============================================================================
 * SCALES OF RUIN: WORLD-CLASS TITAN AWAKENING & GARDENER HOST ECOLOGY
 * ============================================================================ */

const TitanHostSystem = {
    gridGroup: null,
    initialized: false,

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
        if (!Player.isWorldTitan || !this.initialized) return;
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
