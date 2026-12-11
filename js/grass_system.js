/* ============================================================================
 * SCALES OF RUIN: DENSE LOW-POLY SWAYING GRASS & HATCHLING STEALTH SYSTEM
 * ============================================================================ */

const GrassSystem = {
    GRID_RADIUS: 46, // 93x93 = 8,649 multi-blade tufts (~26,000 blades) around player
    CELL_STEP: 2.1,
    SNAP_STEP: 12.0,
    instancedMesh: null,
    grassMat: null,
    uniforms: {
        uTime: { value: 0 },
        uWind: { value: null }
    },
    lastSnapX: null,
    lastSnapZ: null,

    isOnRoad(x, z) {
        const onMainWarRoad = Math.abs((x - 18) + (z + 12) * 0.95) < 5.0 && x > -190 && x < 190;
        const onWestRoad = Math.abs((x + 148) * 0.52 - (z - 88) * -0.95) < 4.6 && x > -170 && x < 30;
        const onSouthRoad = Math.abs(x - 14) < 4.5 && z > -20 && z < 200;
        return onMainWarRoad || onWestRoad || onSouthRoad;
    },

    isInTallGrass(x, z) {
        const tType = typeof getTerrainType === 'function' ? getTerrainType(x, z) : 'CONTINENT_HEARTLAND';
        if (tType !== 'CONTINENT_HEARTLAND' && tType !== 'ISLAND') return false;
        if (this.isOnRoad(x, z)) return false;
        const h = getTerrainHeight(x, z);
        if (h < WATER_LEVEL + 0.65) return false;
        if (typeof desiccatedZones !== 'undefined') {
            for (let i = 0; i < desiccatedZones.length; i++) {
                const dz = desiccatedZones[i];
                if (dz.intensity > 0.55 && Math.hypot(x - dz.x, z - dz.z) < dz.radius * 0.75) return false;
            }
        }
        return true;
    },

    getStealthProfile() {
        const inGrass = !Player.isFlying && !Player.isManifested && this.isInTallGrass(Player.x, Player.z);
        if (Player.isCrouching && inGrass) {
            if (Player.stageIdx === 0) {
                return { inGrass: true, visibilityMult: 0.0, stealthPct: 100, label: '🌿 Hidden in Grass (100%)' };
            }
            if (Player.stageIdx === 1) {
                return { inGrass: true, visibilityMult: 0.50, stealthPct: 50, label: '🌿 Grass Cover (50%)' };
            }
        }
        return { inGrass, visibilityMult: 1.0, stealthPct: 0, label: null };
    },

    _createTuftGeometry() {
        const verts = [
            -0.22, 0,  0.04,   0.22, 0,  0.04,   0.04, 1.08, -0.06,
            -0.06, 0, -0.20,   0.08, 0,  0.22,  -0.12, 0.96,  0.10,
             0.18, 0, -0.14,  -0.18, 0,  0.14,   0.14, 1.02,  0.12
        ];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        return geo;
    },

    init() {
        if (typeof THREE.InstancedMesh !== 'function') return;
        this.uniforms.uWind.value = new THREE.Vector3(0.45, 0.25, 0.20);
        const geo = this._createTuftGeometry();
        this.grassMat = new THREE.MeshStandardMaterial({
            color: 0x226b2a,
            roughness: 0.92,
            metalness: 0.02,
            side: THREE.DoubleSide,
            flatShading: true
        });
        this.grassMat.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = this.uniforms.uTime;
            shader.uniforms.uWind = this.uniforms.uWind;
            shader.vertexShader = 'uniform float uTime;\nuniform vec3 uWind;\n' + shader.vertexShader;
            shader.vertexShader = shader.vertexShader.replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                 vec3 instPos = vec3(0.0);
                 #ifdef USE_INSTANCING
                     instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
                 #endif
                 float hFactor = max(0.0, transformed.y);
                 float gust = sin(uTime * 2.3 + instPos.x * 0.24 + instPos.z * 0.19)
                            + 0.45 * cos(uTime * 3.9 + instPos.x * 0.55 - instPos.z * 0.42);
                 float amp = (0.16 + uWind.y * 0.45) * hFactor;
                 transformed.x += gust * amp * (0.65 + uWind.x * 0.5);
                 transformed.z += gust * amp * (0.45 + uWind.z * 0.5);`
            );
        };

        const dim = this.GRID_RADIUS * 2 + 1;
        this.instancedMesh = new THREE.InstancedMesh(geo, this.grassMat, dim * dim);
        this.instancedMesh.frustumCulled = false;
        this.instancedMesh.receiveShadow = true;
        scene.add(this.instancedMesh);
        this._rebuildMatrixGrid(Player.x, Player.z, true);
    },

    _hash(gx, gz, salt) {
        const s = Math.sin(gx * 127.1 + gz * 311.7 + salt * 74.7) * 43758.5453;
        return s - Math.floor(s);
    },

    _rebuildMatrixGrid(px, pz, force = false) {
        if (!this.instancedMesh) return;
        const sx = Math.round(px / this.SNAP_STEP) * this.SNAP_STEP;
        const sz = Math.round(pz / this.SNAP_STEP) * this.SNAP_STEP;
        if (!force && sx === this.lastSnapX && sz === this.lastSnapZ) return;

        this.lastSnapX = sx;
        this.lastSnapZ = sz;

        const baseGx = Math.round(sx / this.CELL_STEP);
        const baseGz = Math.round(sz / this.CELL_STEP);
        const dummy = new THREE.Object3D();
        let idx = 0;

        for (let dx = -this.GRID_RADIUS; dx <= this.GRID_RADIUS; dx++) {
            for (let dz = -this.GRID_RADIUS; dz <= this.GRID_RADIUS; dz++) {
                const gx = baseGx + dx;
                const gz = baseGz + dz;
                const jx = (this._hash(gx, gz, 1) - 0.5) * this.CELL_STEP * 0.85;
                const jz = (this._hash(gx, gz, 2) - 0.5) * this.CELL_STEP * 0.85;
                const wx = gx * this.CELL_STEP + jx;
                const wz = gz * this.CELL_STEP + jz;

                if (this.isInTallGrass(wx, wz)) {
                    const wy = getTerrainHeight(wx, wz);
                    const hScale = 0.85 + this._hash(gx, gz, 3) * 0.35;
                    const wScale = 0.90 + this._hash(gx, gz, 4) * 0.45;
                    dummy.position.set(wx, wy - 0.04, wz);
                    dummy.rotation.set(0, this._hash(gx, gz, 5) * Math.PI * 2, 0);
                    dummy.scale.set(wScale, hScale, wScale);
                } else {
                    dummy.position.set(0, -500, 0);
                    dummy.scale.setScalar(0.001);
                }
                dummy.updateMatrix();
                this.instancedMesh.setMatrixAt(idx++, dummy.matrix);
            }
        }
        this.instancedMesh.instanceMatrix.needsUpdate = true;
    },

    update(dt) {
        this.uniforms.uTime.value = performance.now() * 0.001;
        if (this.uniforms.uWind.value && typeof WorldWeather !== 'undefined') {
            this.uniforms.uWind.value.set(WorldWeather.windX, WorldWeather.stormIntensity, WorldWeather.windZ);
        }
        this._rebuildMatrixGrid(Player.x, Player.z, false);
    }
};
