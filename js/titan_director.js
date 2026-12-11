/* ============================================================================
 * SCALES OF RUIN: AI WORLD TITANS, TECH ESCALATION & MOBILE / ABYSSAL CITIES
 * ============================================================================ */

const TitanDirector = {
    initialized: false,
    citySpawnTimer: 8,
    researchTimer: 12,
    divisionTimer: 22,

    reset() {
        aiTitans.forEach(t => { if (t.mesh) scene.remove(t.mesh); });
        mobileCities.forEach(c => { if (c.mesh) scene.remove(c.mesh); });
        aiTitans.length = 0;
        mobileCities.length = 0;
        WorldTech.level = 0;
        WorldTech.intel = 0;
        WorldTech.globalLoathing = 0;
        WorldTech.adaptations = [];
        WorldTech.warshipsSpawned = 0;
        this.initialized = false;
    },

    _createAITitanMesh(archetype, colorHex) {
        const g = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, flatShading: true });
        const crestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, flatShading: true });

        // Colossal distant silhouette mesh (readable from thousands of units away!)
        const body = new THREE.Mesh(new THREE.BoxGeometry(36, 26, 78), bodyMat);
        body.position.y = 14;
        g.add(body);

        const neck = new THREE.Mesh(new THREE.BoxGeometry(16, 24, 34), bodyMat);
        neck.position.set(0, 28, 44);
        neck.rotation.x = -0.35;
        g.add(neck);

        if (archetype === 'WING') {
            [-1, 1].forEach(s => {
                const wing = new THREE.Mesh(new THREE.BoxGeometry(88, 3, 34), bodyMat);
                wing.position.set(s * 54, 24, 4);
                wing.rotation.z = s * 0.28;
                g.add(wing);
            });
        } else if (archetype === 'DRAKE') {
            for (let i = 0; i < 5; i++) {
                const sp = new THREE.Mesh(new THREE.ConeGeometry(8, 22, 4), crestMat);
                sp.position.set(0, 32, 24 - i * 13);
                g.add(sp);
            }
        } else if (archetype === 'SERPENT') {
            body.scale.set(0.65, 0.75, 1.85);
            const sail = new THREE.Mesh(new THREE.BoxGeometry(3, 18, 95), crestMat);
            sail.position.set(0, 26, -12);
            g.add(sail);
        } else {
            const antler = new THREE.Mesh(new THREE.ConeGeometry(7, 26, 5), crestMat);
            antler.position.set(0, 42, 48);
            g.add(antler);
        }
        return g;
    },

    initRivalTitans() {
        if (this.initialized) return;
        this.initialized = true;
        const playerArch = typeof getTitanArchetype === 'function' ? getTitanArchetype(Player.evolution && Player.evolution.bodyPlan) : 'WING';
        const defs = [
            { arch: 'WING',    name: 'Aetherwing Sky-Titan',    x: 14500,  z: 12000,  color: 0x38bdf8 },
            { arch: 'DRAKE',   name: 'Obsidian Mountain-Drake', x: 11800,  z: -10500, color: 0x78350f },
            { arch: 'SERPENT', name: 'Jörmungandr Abyss-Wyrm',  x: -14000, z: -11500, color: 0x0f766e },
            { arch: 'WYRM',    name: 'Shenlong Astral-Wyrm',    x: -12500, z: 11200,  color: 0xf59e0b }
        ];

        defs.filter(d => d.arch !== playerArch).forEach((d, idx) => {
            const mesh = this._createAITitanMesh(d.arch, d.color);
            const gy = Math.max(WATER_LEVEL, getTerrainHeight(d.x, d.z));
            mesh.position.set(d.x, gy, d.z);
            scene.add(mesh);
            const disp = (TITAN_RELATIONS[d.arch] && TITAN_RELATIONS[d.arch][playerArch]) || 'NEUTRAL';
            aiTitans.push({
                id: nextEntityId++,
                archetype: d.arch,
                name: d.name,
                disposition: disp, // SYMBIOTIC | NEUTRAL | TERRITORIAL | HOSTILE
                hp: 4500, maxHp: 4500,
                x: d.x, y: gy, z: d.z,
                yaw: idx * 1.4,
                speed: 14,
                attackCd: 0,
                mesh
            });
        });
    },

    _createMobileCityMesh(kind) {
        const g = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({ color: kind === 'ABYSSAL_SUB' ? 0x1e293b : 0x64748b, roughness: 0.7, metalness: 0.45, flatShading: true });
        const trimMat = new THREE.MeshStandardMaterial({ color: kind === 'SKY_CAPITAL' ? 0x38bdf8 : (kind === 'ABYSSAL_SUB' ? 0x06b6d4 : 0xf59e0b), emissive: kind === 'ABYSSAL_SUB' ? 0x0891b2 : 0x000000, emissiveIntensity: 0.7, flatShading: true });

        if (kind === 'ABYSSAL_SUB') {
            const hull = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 28, 8), stoneMat);
            hull.rotation.x = Math.PI / 2;
            hull.position.y = 4;
            const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 8, 6), trimMat);
            dome.position.set(0, 7.5, 2);
            const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.5, 6.5), stoneMat);
            tower.position.set(0, 10.5, -2);
            g.add(hull, dome, tower);
        } else if (kind === 'SKY_CAPITAL') {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(14, 9, 4.5, 8), stoneMat);
            const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 6), trimMat);
            spire.position.y = 10;
            g.add(plate, spire);
        } else {
            // Rolling Land Fortress
            const base = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 24), stoneMat);
            base.position.y = 5.5;
            const keep = new THREE.Mesh(new THREE.BoxGeometry(9, 12, 9), trimMat);
            keep.position.y = 14;
            g.add(base, keep);
        }
        return g;
    },

    onResearchReturned(sourceName = 'Research Vessel') {
        WorldTech.intel += 40;
        WorldTech.globalLoathing = Math.min(100, WorldTech.globalLoathing + 12);
        if (WorldTech.intel >= 100 && WorldTech.level < 3) {
            WorldTech.intel -= 100;
            WorldTech.level += 1;
            if (Player.lineage === 'infernal' && !WorldTech.adaptations.includes('HEAT_HULLS')) WorldTech.adaptations.push('HEAT_HULLS');
            else if (Player.isFlying && !WorldTech.adaptations.includes('ANTI_AIR_FLAK')) WorldTech.adaptations.push('ANTI_AIR_FLAK');
            else if (!WorldTech.adaptations.includes('ARCANE_RAIL')) WorldTech.adaptations.push('ARCANE_RAIL');

            const tierNames = ['Primitive Sail', 'Steam Ironclads & Airships', 'Mobile Sky-Fortresses & Arcane Rail', '20k-Leagues Abyssal Submarine Cities'];
            if (typeof SoundFX !== 'undefined') SoundFX.playWarHorn();
            if (typeof logEvent === 'function') {
                logEvent(`⚙️ WORLD TECH ESCALATED TO TIER ${WorldTech.level}: ${tierNames[WorldTech.level]}! (${sourceName} returned intel)`, 'text-red-300 font-bold');
            }
            this.spawnMobileCity();
        }
    },

    spawnMobileCity() {
        if (mobileCities.length >= 4) return;
        const kind = WorldTech.level >= 3 ? (Math.random() < 0.55 ? 'ABYSSAL_SUB' : 'SKY_CAPITAL')
            : (WorldTech.level >= 2 ? 'SKY_CAPITAL' : 'ROLLING_FORTRESS');
        const ang = Math.random() * Math.PI * 2;
        const dist = 320 + Math.random() * 260;
        let cx = Math.max(-WORLD_LIMIT + 300, Math.min(WORLD_LIMIT - 300, Player.x + Math.cos(ang) * dist));
        let cz = Math.max(-WORLD_LIMIT + 300, Math.min(WORLD_LIMIT - 300, Player.z + Math.sin(ang) * dist));
        if (kind === 'ABYSSAL_SUB' && getTerrainType(cx, cz) !== 'OCEAN') return;

        const mesh = this._createMobileCityMesh(kind);
        const cy = kind === 'SKY_CAPITAL' ? 58 : (kind === 'ABYSSAL_SUB' ? WATER_LEVEL - 14 : Math.max(WATER_LEVEL, getTerrainHeight(cx, cz)));
        mesh.position.set(cx, cy, cz);
        scene.add(mesh);

        const city = {
            id: nextEntityId++,
            kind,
            name: kind === 'ABYSSAL_SUB' ? 'Nautilus Abyssal City' : (kind === 'SKY_CAPITAL' ? 'Coalition Sky-Citadel' : 'Rolling Siege-City'),
            isSubmerged: kind === 'ABYSSAL_SUB',
            hp: 650 + WorldTech.level * 280,
            maxHp: 650 + WorldTech.level * 280,
            x: cx, y: cy, z: cz,
            yaw: Math.random() * Math.PI * 2,
            speed: kind === 'SKY_CAPITAL' ? 14 : (kind === 'ABYSSAL_SUB' ? 11 : 7),
            strikeCd: 6,
            surfaceTimer: 0,
            mesh
        };
        mobileCities.push(city);
        if (typeof logEvent === 'function') logEvent(`🏙️ MOBILE CITADEL DEPLOYED: ${city.name} maneuvers at maximum range!`, 'text-orange-300 font-bold');
    },

    damageMobileCitiesAt(wx, wz, wy, radius, dmg, depthPenetrating = false) {
        for (let i = mobileCities.length - 1; i >= 0; i--) {
            const c = mobileCities[i];
            const d = Math.hypot(c.x - wx, c.z - wz);
            if (d > radius) continue;
            if (c.isSubmerged && !Player.isSubmerged && !depthPenetrating) continue; // Submarine immunity unless submerged or deep shockwave!
            c.hp -= dmg;
            if (c.isSubmerged && depthPenetrating) {
                c.surfaceTimer = 8.0; // Forced to surface!
                c.isSubmerged = false;
            }
            spawnParticleBurst(c.x, c.y + 4, c.z, 0xf97316, 10, 8);
            if (c.hp <= 0) {
                Player.hoard += 350;
                Player.growth = Math.min(Player.growthCap, Player.growth + 0.12);
                if (typeof updateHoardVisuals === 'function') updateHoardVisuals();
                if (typeof logEvent === 'function') logEvent(`💥 RAZED ${c.name}! (+350g Hoard, World Tech Intel disrupted!)`, 'text-amber-300 font-bold');
                WorldTech.intel = Math.max(0, WorldTech.intel - 30);
                scene.remove(c.mesh);
                mobileCities.splice(i, 1);
            }
        }
    },

    onPlayerRoar() {
        if (!Player.isWorldTitan) return;
        aiTitans.forEach(t => {
            const d = Math.hypot(t.x - Player.x, t.z - Player.z);
            if (d < 850) {
                if (t.disposition === 'NEUTRAL') {
                    t.disposition = Player.mythos.dread >= 60 ? 'HOSTILE' : 'SYMBIOTIC';
                    logEvent(`🐉 ${t.name} answers your Roar — Disposition shifted to ${t.disposition}!`, 'text-amber-300 font-bold');
                }
            }
        });
    },

    update(dt) {
        if (!gameStarted || !Player.isWorldTitan || Player.isDead) return;
        if (!this.initialized) this.initRivalTitans();

        // 1. Update Autonomous AI World Titans across the vast planet
        aiTitans.forEach((t, idx) => {
            const dx = Player.x - t.x, dz = Player.z - t.z;
            const dPlayer = Math.hypot(dx, dz);
            let targetYaw = t.yaw + Math.sin(performance.now() * 0.0002 + idx) * 0.15 * dt;
            if (t.disposition === 'HOSTILE' && dPlayer < 6500) targetYaw = Math.atan2(dx, dz);
            else if (t.disposition === 'TERRITORIAL' && dPlayer < 2200) targetYaw = Math.atan2(dx, dz);

            t.yaw = targetYaw;
            t.x = Math.max(-WORLD_LIMIT + 500, Math.min(WORLD_LIMIT - 500, t.x + Math.sin(t.yaw) * t.speed * dt));
            t.z = Math.max(-WORLD_LIMIT + 500, Math.min(WORLD_LIMIT - 500, t.z + Math.cos(t.yaw) * t.speed * dt));
            const gy = getTerrainHeight(t.x, t.z);
            t.y = t.archetype === 'WING' ? Math.max(WATER_LEVEL + 20, gy + 24) : Math.max(WATER_LEVEL - 4, gy);
            t.mesh.position.set(t.x, t.y, t.z);
            t.mesh.rotation.y = t.yaw;

            t.attackCd = Math.max(0, t.attackCd - dt);
            if ((t.disposition === 'HOSTILE' || t.disposition === 'TERRITORIAL') && dPlayer < 220 && t.attackCd <= 0) {
                t.attackCd = 4.5;
                if (typeof applyLocationalDamageToPlayer === 'function') applyLocationalDamageToPlayer(55, false, t.name);
            }
        });

        // 2. Escalate Global Loathing & Mobile Cities
        if (WorldTech.globalLoathing >= 20) {
            this.citySpawnTimer -= dt;
            if (this.citySpawnTimer <= 0) {
                this.citySpawnTimer = 28;
                if (WorldTech.level >= 1 && mobileCities.length < 1 + WorldTech.level) this.spawnMobileCity();
            }
        }

        // 3. Mobile Cities evade Titan at max distance & launch Strike Forces / Torpedoes
        for (let i = mobileCities.length - 1; i >= 0; i--) {
            const c = mobileCities[i];
            if (c.surfaceTimer > 0) {
                c.surfaceTimer = Math.max(0, c.surfaceTimer - dt);
                if (c.surfaceTimer <= 0 && c.kind === 'ABYSSAL_SUB') c.isSubmerged = true;
            }

            const dx = c.x - Player.x, dz = c.z - Player.z;
            const dPlayer = Math.hypot(dx, dz);
            let fleeYaw = Math.atan2(dx, dz);
            if (dPlayer > 820) fleeYaw += Math.PI * 0.4; // Orbit at edge of planetary radar
            if (c.kind === 'ABYSSAL_SUB' && getTerrainType(c.x + Math.sin(fleeYaw) * 30, c.z + Math.cos(fleeYaw) * 30) !== 'OCEAN') {
                fleeYaw += Math.PI * 0.65;
            }
            c.yaw = fleeYaw;
            c.x = Math.max(-WORLD_LIMIT + 300, Math.min(WORLD_LIMIT - 300, c.x + Math.sin(c.yaw) * c.speed * dt));
            c.z = Math.max(-WORLD_LIMIT + 300, Math.min(WORLD_LIMIT - 300, c.z + Math.cos(c.yaw) * c.speed * dt));
            c.y = c.kind === 'SKY_CAPITAL' ? 58 : (c.kind === 'ABYSSAL_SUB' ? (c.isSubmerged ? WATER_LEVEL - 14 : WATER_LEVEL + 1.5) : Math.max(WATER_LEVEL, getTerrainHeight(c.x, c.z)));
            c.mesh.position.set(c.x, c.y, c.z);
            c.mesh.rotation.y = c.yaw;

            // Bubbling wake visible on surface / ScentPulse detection for Abyssal Sub Cities
            if (c.isSubmerged && Math.random() < 0.25) {
                spawnParticleBurst(c.x, WATER_LEVEL + 0.3, c.z, Player.scentTimer > 0 ? 0x38bdf8 : 0xe0f2fe, 2, 2.5);
            }

            c.strikeCd -= dt;
            if (c.strikeCd <= 0 && dPlayer < 650) {
                c.strikeCd = Math.max(3.5, 8.0 - WorldTech.level * 1.2);
                const len = Math.hypot(Player.x - c.x, Player.y - c.y, Player.z - c.z) || 1;
                const pCol = c.kind === 'ABYSSAL_SUB' ? 0x06b6d4 : (WorldTech.adaptations.includes('ARCANE_RAIL') ? 0xc084fc : 0xfbbf24);
                if (typeof spawnProjectile === 'function') {
                    spawnProjectile(c.x, c.y + 4, c.z, ((Player.x - c.x) / len) * 34, ((Player.y - c.y) / len) * 34, ((Player.z - c.z) / len) * 34, 24 + WorldTech.level * 8, WorldTech.level >= 2, pCol, 'SILVER_BOLT', true);
                }
            }
        }
    }
};
