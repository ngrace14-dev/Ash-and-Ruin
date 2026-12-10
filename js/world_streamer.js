/* ============================================================================
 * SCALES OF RUIN: PLANETARY PANGEA CHUNK STREAMER & HYDRO-DESICCATION
 * ============================================================================ */

const WorldStreamer = {
    CHUNK_SIZE: 320,
    CHUNK_SEGS: 34,
    activeChunks: new Map(), // "cx,cz" -> { group, mesh, cx, cz }
    oceanPlane: null,
    mirrorLakeMesh: null,
    lakeDryness: 0,
    lastChunkX: null,
    lastChunkZ: null,

    init(oceanWaterMesh, mirrorLakeMesh) {
        this.oceanPlane = oceanWaterMesh;
        this.mirrorLakeMesh = mirrorLakeMesh;
        this.update(Player.x, Player.z, true);
    },

    _chunkKey(cx, cz) {
        return `${cx},${cz}`;
    },

    _buildChunk(cx, cz) {
        const S = this.CHUNK_SIZE;
        const segs = this.CHUNK_SEGS;
        const originX = cx * S;
        const originZ = cz * S;

        const group = new THREE.Group();
        group.position.set(originX, 0, originZ);

        const geo = new THREE.PlaneGeometry(S, S, segs, segs);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = [];

        const cGrass = new THREE.Color(0x2d4c2b);
        const cHighland = new THREE.Color(0x3f3f46);
        const cSand = new THREE.Color(0x786548);
        const cRoad = new THREE.Color(0x574c3f);
        const cAsh = new THREE.Color(0x272024);
        const cVolcanic = new THREE.Color(0x3b1815);
        const cTundra = new THREE.Color(0xcbd5e1);
        const cSeafloor = new THREE.Color(0x0f293a);
        const cDesiccated = new THREE.Color(0x92704a);

        let landCount = 0;
        for (let i = 0; i < pos.count; i++) {
            const vx = originX + pos.getX(i);
            const vz = originZ + pos.getZ(i);
            const vy = getTerrainHeight(vx, vz);
            pos.setY(i, vy);

            let dryFactor = 0;
            for (let d = 0; d < desiccatedZones.length; d++) {
                const dz = desiccatedZones[d];
                const dist = Math.hypot(vx - dz.x, vz - dz.z);
                if (dist < dz.radius) {
                    dryFactor = Math.max(dryFactor, (1 - dist / dz.radius) * dz.intensity);
                }
            }

            const tType = getTerrainType(vx, vz);
            if (vy > WATER_LEVEL) landCount++;

            let col = cGrass.clone();
            if (tType === 'CONTINENT_EMBERCROWN') {
                col.copy(cVolcanic).lerp(cAsh, Math.min(1, Math.max(0, (vy - 2) / 10)));
            } else if (tType === 'CONTINENT_FROSTVEIL') {
                col.copy(cTundra).lerp(cHighland, vy < 2.0 ? 0.35 : 0.08);
            } else if (vy <= WATER_LEVEL - 1.5) {
                col.copy(cSeafloor);
            } else if (vy < WATER_LEVEL + 1.0) {
                col.copy(cSand);
            }

            if (tType === 'CONTINENT_HEARTLAND') {
                const dNest = Math.hypot(vx + 175, vz + 175);
                const dVael = Math.hypot(vx + 176, vz - 185);
                if (dNest < 48) col.lerp(cAsh, 1 - dNest / 48);
                else if (dVael < 55) col.lerp(cVolcanic, 1 - dVael / 55);
                else if (vy > 4.6) col.lerp(cHighland, Math.min(1, (vy - 4.6) / 6));

                const onMainWarRoad = Math.abs((vx - 18) + (vz + 12) * 0.95) < 4.5 && vx > -185 && vx < 185;
                const onWestRoad = Math.abs((vx + 148) * 0.52 - (vz - 88) * -0.95) < 4.2 && vx > -165 && vx < 25;
                const onSouthRoad = Math.abs(vx - 14) < 4.0 && vz > -15 && vz < 195;
                if (vy > WATER_LEVEL + 0.8 && (onMainWarRoad || onWestRoad || onSouthRoad)) {
                    col.lerp(cRoad, 0.72);
                }
            }

            if (dryFactor > 0.05) col.lerp(cDesiccated, Math.min(1, dryFactor));
            colors.push(col.r, col.g, col.b);
        }

        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.92, metalness: 0.04, flatShading: true
        }));
        mesh.receiveShadow = true;
        group.add(mesh);

        if (landCount > 0 && (Math.abs(cx) > 1 || Math.abs(cz) > 1)) {
            const propMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, flatShading: true });
            const floraMat = new THREE.MeshStandardMaterial({ color: 0x1e3f20, roughness: 0.85, flatShading: true });
            for (let p = 0; p < 12; p++) {
                const seed = Math.abs(Math.sin(cx * 127.1 + cz * 311.7 + p * 74.7) * 43758.5453) % 1;
                const seed2 = Math.abs(Math.sin(cx * 269.5 + cz * 183.3 + p * 19.3) * 43758.5453) % 1;
                const lx = (seed - 0.5) * (S * 0.88);
                const lz = (seed2 - 0.5) * (S * 0.88);
                const wx = originX + lx, wz = originZ + lz;
                const wy = getTerrainHeight(wx, wz);
                if (wy < WATER_LEVEL + 1.0) continue;
                const cType = getTerrainType(wx, wz);
                const spire = new THREE.Mesh(
                    new THREE.ConeGeometry(cType === 'CONTINENT_EMBERCROWN' ? 2.6 : 2.1, cType === 'CONTINENT_EMBERCROWN' ? 8.5 : 5.5, 6),
                    cType === 'CONTINENT_EMBERCROWN' ? propMat : floraMat
                );
                spire.position.set(lx, wy + 2.6, lz);
                group.add(spire);
            }
        }

        scene.add(group);
        return { group, mesh, cx, cz };
    },

    update(px, pz, force = false) {
        const S = this.CHUNK_SIZE;
        const curCx = Math.round(px / S);
        const curCz = Math.round(pz / S);
        if (!force && curCx === this.lastChunkX && curCz === this.lastChunkZ) return;

        this.lastChunkX = curCx;
        this.lastChunkZ = curCz;

        if (this.oceanPlane) {
            this.oceanPlane.position.set(curCx * S, WATER_LEVEL, curCz * S);
        }

        const wanted = new Set();
        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
                const cx = curCx + dx, cz = curCz + dz;
                const key = this._chunkKey(cx, cz);
                wanted.add(key);
                if (!this.activeChunks.has(key)) {
                    this.activeChunks.set(key, this._buildChunk(cx, cz));
                }
            }
        }
        for (const [key, ch] of this.activeChunks.entries()) {
            if (!wanted.has(key)) {
                scene.remove(ch.group);
                ch.group.traverse(n => {
                    if (n.geometry) n.geometry.dispose();
                    if (n.material) n.material.dispose();
                });
                this.activeChunks.delete(key);
            }
        }
    },

    desiccateAt(x, z, radius, durationFactor) {
        const dLake = Math.hypot(x - 0, z - 12);
        if (dLake < 60 + radius && this.mirrorLakeMesh) {
            const distFalloff = Math.max(0.15, 1 - dLake / (65 + radius));
            this.lakeDryness = Math.min(1.0, this.lakeDryness + durationFactor * distFalloff * 0.25);
            const scaleRem = Math.max(0.05, 1 - this.lakeDryness * 0.92);
            this.mirrorLakeMesh.scale.setScalar(scaleRem);
            this.mirrorLakeMesh.position.y = WATER_LEVEL - this.lakeDryness * 0.9;
            if (this.lakeDryness > 0.35 && this.lakeDryness < 0.42 && typeof logEvent === 'function') {
                logEvent('🔥 Your searing breath is evaporating Mirror Lake!', 'text-amber-300 font-bold');
            }
        }

        const existing = desiccatedZones.find(dz => Math.hypot(dz.x - x, dz.z - z) < radius * 0.6);
        if (existing) {
            existing.intensity = Math.min(1.0, existing.intensity + durationFactor * 0.4);
            existing.radius = Math.max(existing.radius, radius);
        } else {
            desiccatedZones.push({ x, z, radius, intensity: Math.min(1.0, durationFactor * 0.45) });
            if (desiccatedZones.length > 24) desiccatedZones.shift();
        }
    }
};
