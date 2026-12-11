/* ============================================================================
 * SCALES OF RUIN: OCEANIC NAVAL TRAFFIC (GALLEONS/MERCHANTS) & HURRICANES
 * ============================================================================ */

const OceanSystem = {
    MAX_SHIPS: 14,
    spawnTimer: 1.5,

    _createShipMesh(isGalleon) {
        const g = new THREE.Group();
        const hullMat = new THREE.MeshStandardMaterial({ color: isGalleon ? 0x451a03 : 0x78350f, roughness: 0.85, flatShading: true });
        const sailMat = new THREE.MeshStandardMaterial({ color: isGalleon ? 0xe2e8f0 : 0xfde68a, roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
        const trimMat = new THREE.MeshStandardMaterial({ color: isGalleon ? 0xb91c1c : 0x0284c7, roughness: 0.5 });

        const len = isGalleon ? 11.5 : 7.5;
        const wid = isGalleon ? 3.8 : 2.6;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(wid, 1.8, len), hullMat);
        hull.position.y = 0.7;
        hull.castShadow = true;
        g.add(hull);

        const prow = new THREE.Mesh(new THREE.ConeGeometry(wid * 0.52, 3.2, 4), trimMat);
        prow.rotation.x = Math.PI / 2;
        prow.rotation.y = Math.PI / 4;
        prow.position.set(0, 0.8, len * 0.5 + 1.4);
        g.add(prow);

        const mastCount = isGalleon ? 2 : 1;
        for (let m = 0; m < mastCount; m++) {
            const mz = mastCount === 2 ? (m === 0 ? 1.8 : -2.2) : 0;
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, isGalleon ? 8.5 : 6.0, 6), hullMat);
            mast.position.set(0, isGalleon ? 4.8 : 3.6, mz);
            g.add(mast);

            const sail = new THREE.Mesh(new THREE.BoxGeometry(isGalleon ? 5.2 : 3.8, isGalleon ? 4.4 : 3.2, 0.14), sailMat);
            sail.position.set(0, isGalleon ? 5.4 : 4.0, mz + 0.35);
            sail.castShadow = true;
            g.add(sail);
        }

        if (typeof createPegMesh === 'function') {
            const cap = createPegMesh('SAILOR', { faction: isGalleon ? 'SILVERLANCE' : 'FREEFOLK', color: isGalleon ? 0x1e40af : 0xca8a04, scale: 0.75 });
            cap.position.set(0, 1.55, -len * 0.32);
            g.add(cap);
        }
        return g;
    },

    spawnShipAroundPlayer() {
        if (oceanShips.length >= this.MAX_SHIPS) return;
        const ang = Math.random() * Math.PI * 2;
        const dist = 140 + Math.random() * 240;
        const sx = Math.max(-WORLD_LIMIT + 100, Math.min(WORLD_LIMIT - 100, Player.x + Math.cos(ang) * dist));
        const sz = Math.max(-WORLD_LIMIT + 100, Math.min(WORLD_LIMIT - 100, Player.z + Math.sin(ang) * dist));
        if (getTerrainType(sx, sz) !== 'OCEAN') return;

        const isGalleon = Math.random() < 0.42;
        const isResearchShip = Player.isWorldTitan && Math.random() < 0.35;
        const isAirship = Player.isWorldTitan && WorldTech.level >= 1 && Math.random() < 0.35;
        const mesh = this._createShipMesh(isGalleon || isAirship);
        if (isResearchShip) {
            const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            beacon.position.y = 9.5;
            mesh.add(beacon);
        }
        const cur = getOceanCurrent(sx, sz);
        const startY = isAirship ? 34 : WATER_LEVEL;
        mesh.position.set(sx, startY, sz);
        mesh.rotation.y = cur.angle;
        scene.add(mesh);

        oceanShips.push({
            id: nextEntityId++,
            isGalleon,
            isResearchShip,
            isAirship,
            observedTitan: false,
            name: isAirship ? 'Coalition War Airship' : (isResearchShip ? 'Royal Research Vessel' : (isGalleon ? 'Kingdom War Galleon' : 'Pangea Merchant Cog')),
            faction: isGalleon || isAirship ? 'SILVERLANCE' : 'FREEFOLK',
            hp: isAirship ? 280 : (isGalleon ? 240 : 120),
            maxHp: isAirship ? 280 : (isGalleon ? 240 : 120),
            x: sx, y: startY, z: sz, yaw: cur.angle,
            speed: isAirship ? 14 : (isResearchShip ? 11.5 : (isGalleon ? 9.5 : 7.2)),
            gold: isGalleon ? 95 : 65,
            attackCd: 0, wakeVx: 0, wakeVz: 0, mesh
        });
    },

    emitHurricane(wx, wz, radius, strength) {
        WorldWeather.stormIntensity = Math.min(1.0, WorldWeather.stormIntensity + 0.65);
        WorldWeather.hurricaneTimer = Math.max(WorldWeather.hurricaneTimer, 5.5);
        WorldWeather.windX = Math.sin(Player.yaw) * 1.4;
        WorldWeather.windZ = Math.cos(Player.yaw) * 1.4;

        spawnParticleBurst(wx, Math.max(WATER_LEVEL + 1, Player.y + 1), wz, 0xbae6fd, 16, 12);
        for (let i = oceanShips.length - 1; i >= 0; i--) {
            const s = oceanShips[i];
            const dx = s.x - wx, dz = s.z - wz;
            const d = Math.hypot(dx, dz);
            if (d < radius) {
                const push = (1 - d / radius) * strength * 18;
                s.wakeVx += (dx / (d || 1)) * push;
                s.wakeVz += (dz / (d || 1)) * push;
                s.hp -= strength * 24;
                if (s.hp <= 0) this._sinkShip(i);
            }
        }
        if (typeof logEvent === 'function' && Player.stageIdx >= 5) {
            logEvent('🌀 Wing-Buffet Hurricane! Coastal winds & waves surge!', 'text-sky-300 font-bold');
        }
    },

    _sinkShip(idx) {
        const s = oceanShips[idx];
        if (!s) return;
        spawnParticleBurst(s.x, WATER_LEVEL + 1.5, s.z, 0xfbbf24, 14, 7);
        Player.hoard += s.gold;
        Player.growth = Math.min(Player.growthCap, Player.growth + 0.04);
        if (typeof updateHoardVisuals === 'function') updateHoardVisuals();
        if (typeof spawnFloatingText === 'function') spawnFloatingText(s.x, WATER_LEVEL + 4, s.z, `⚓ +${s.gold}g Plunder`, '#fbbf24');
        scene.remove(s.mesh);
        oceanShips.splice(idx, 1);
    },

    update(dt) {
        if (WorldWeather.hurricaneTimer > 0) WorldWeather.hurricaneTimer = Math.max(0, WorldWeather.hurricaneTimer - dt);
        else WorldWeather.stormIntensity = Math.max(0, WorldWeather.stormIntensity - dt * 0.18);

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnTimer = 2.0;
            this.spawnShipAroundPlayer();
        }

        const t = performance.now() * 0.001;
        for (let i = oceanShips.length - 1; i >= 0; i--) {
            const s = oceanShips[i];
            const dPlayer = Math.hypot(s.x - Player.x, s.z - Player.z);
            if (s.isResearchShip && Player.isWorldTitan) {
                if (dPlayer < 320 && !s.observedTitan) {
                    s.observedTitan = true;
                    if (typeof logEvent === 'function') logEvent(`🔭 ${s.name} observed your Titan! Destroy it before it escapes!`, 'text-sky-300 font-bold');
                }
                if (s.observedTitan && dPlayer > 680) {
                    if (typeof TitanDirector !== 'undefined') TitanDirector.onResearchReturned(s.name);
                    scene.remove(s.mesh);
                    oceanShips.splice(i, 1);
                    continue;
                }
            } else if (dPlayer > 650) {
                scene.remove(s.mesh);
                oceanShips.splice(i, 1);
                continue;
            }

            const cur = getOceanCurrent(s.x, s.z);
            let targetAngle = Math.atan2(cur.vx + WorldWeather.windX * 0.35, cur.vz + WorldWeather.windZ * 0.35);
            const aheadX = s.x + Math.sin(s.yaw) * 26, aheadZ = s.z + Math.cos(s.yaw) * 26;
            if (!s.isAirship && getTerrainType(aheadX, aheadZ) !== 'OCEAN') targetAngle += Math.PI * 0.65;

            if (s.isResearchShip && s.observedTitan) targetAngle = Math.atan2(s.x - Player.x, s.z - Player.z);
            else if (s.isAirship && Player.isWorldTitan && dPlayer > 140) targetAngle = Math.atan2(Player.x - s.x, Player.z - s.z);
            else if (Player.stageIdx >= 4 && dPlayer < 65) targetAngle = Math.atan2(s.x - Player.x, s.z - Player.z);

            let diff = targetAngle - s.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            s.yaw += diff * Math.min(1, dt * 1.8);

            s.wakeVx *= Math.pow(0.2, dt);
            s.wakeVz *= Math.pow(0.2, dt);
            const nextX = s.x + (Math.sin(s.yaw) * s.speed + s.wakeVx) * dt;
            const nextZ = s.z + (Math.cos(s.yaw) * s.speed + s.wakeVz) * dt;
            if (s.isAirship || getTerrainType(nextX, nextZ) === 'OCEAN') {
                s.x = nextX; s.z = nextZ;
            } else {
                s.yaw += Math.PI * 0.5;
            }

            s.y = s.isAirship ? (34 + Math.sin(t * 1.5 + i) * 1.2) : (WATER_LEVEL + Math.sin(t * 2.1 + i) * 0.22);
            s.mesh.position.set(s.x, s.y, s.z);
            s.mesh.rotation.y = s.yaw;
            s.mesh.rotation.z = Math.sin(t * 1.9 + i) * (0.05 + WorldWeather.stormIntensity * 0.18);

            s.attackCd = Math.max(0, s.attackCd - dt);
            if ((s.isGalleon || s.isAirship) && dPlayer < (s.isAirship ? 140 : 72) && Player.standings.SILVERLANCE < 15 && s.attackCd <= 0 && !Player.isDead) {
                s.attackCd = s.isAirship ? 2.4 : 3.2;
                const dx = Player.x - s.x, dy = (Player.y + 1.5) - (s.y + 2.0), dz = Player.z - s.z;
                const len = Math.hypot(dx, dy, dz) || 1;
                if (typeof spawnProjectile === 'function') {
                    spawnProjectile(s.x, s.y + 2.2, s.z, (dx / len) * 28, (dy / len) * 28, (dz / len) * 28, s.isAirship ? 22 : 16, s.isAirship, s.isAirship ? 0x38bdf8 : 0xfbbf24, 'SILVERLANCE', true);
                }
            }
        }
    }
};
