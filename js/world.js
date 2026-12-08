/* ============================================================================
 * SCALES OF RUIN: 720x720 WORLD, STRONGHOLDS, VILLAGES & SHRINES
 * ============================================================================ */

function buildTerrainAndLandmarks() {
    // 1. Vertex-Colored 720x720 Valley Terrain
    const size = 720;
    const segs = 160;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const cGrass = new THREE.Color(0x2d4c2b);
    const cHighland = new THREE.Color(0x3f3f46);
    const cSand = new THREE.Color(0x786548);
    const cRoad = new THREE.Color(0x574c3f);
    const cAsh = new THREE.Color(0x272024);
    const cBadlands = new THREE.Color(0x4a251d);

    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getTerrainHeight(vx, vz);
        pos.setY(i, vy);

        let col = cGrass.clone();
        if (vy < WATER_LEVEL + 1.0) {
            col.copy(cSand);
        }

        const dNest = Math.hypot(vx + 175, vz + 175);
        const dVael = Math.hypot(vx + 176, vz - 185);
        if (dNest < 48) {
            col.lerp(cAsh, 1 - dNest / 48);
        } else if (dVael < 55) {
            col.lerp(cBadlands, 1 - dVael / 55);
        } else if (vy > 4.6) {
            col.lerp(cHighland, Math.min(1, (vy - 4.6) / 6));
        }

        // Valley Trade & War Roads connecting Strongholds through Crossroads (18, -12)
        const onMainWarRoad = Math.abs((vx - 18) + (vz + 12) * 0.95) < 4.5 && vx > -185 && vx < 185;
        const onWestRoad = Math.abs((vx + 148) * 0.52 - (vz - 88) * -0.95) < 4.2 && vx > -165 && vx < 25;
        const onSouthRoad = Math.abs(vx - 14) < 4.0 && vz > -15 && vz < 195;
        if (vy > WATER_LEVEL + 0.8 && (onMainWarRoad || onWestRoad || onSouthRoad)) {
            col.lerp(cRoad, 0.72);
        }

        colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.04,
        flatShading: true
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // 2. Mirror Lake Water Plane
    const waterGeo = new THREE.CircleGeometry(48, 48);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.78,
        roughness: 0.16,
        metalness: 0.35
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0, WATER_LEVEL, 12);
    scene.add(water);

    // 3. Ashcrag Dragon Nest & Geothermal Fissure (-175, -175)
    const nestY = getTerrainHeight(-175, -175);
    const fissureGlow = new THREE.Mesh(
        new THREE.CircleGeometry(3.8, 18),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    fissureGlow.rotation.x = -Math.PI / 2;
    fissureGlow.position.set(-175, nestY + 0.14, -175);
    scene.add(fissureGlow);

    const nestRing = new THREE.Mesh(
        new THREE.TorusGeometry(6.0, 1.1, 8, 22),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95, flatShading: true })
    );
    nestRing.rotation.x = Math.PI / 2;
    nestRing.position.set(-175, nestY + 0.4, -175);
    scene.add(nestRing);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const rx = -175 + Math.cos(ang) * 15;
        const rz = -175 + Math.sin(ang) * 15;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.8 + (i % 2), 9 + (i % 3) * 3, 6), rockMat);
        spire.position.set(rx, getTerrainHeight(rx, rz) + 3.5, rz);
        spire.castShadow = true;
        scene.add(spire);
    }

    hoardVisualGroup = new THREE.Group();
    hoardVisualGroup.position.set(-175, nestY + 0.2, -175);
    scene.add(hoardVisualGroup);
    updateHoardVisuals();

    // 4. Strongholds & Strategic Nodes
    buildFortSilverlance(178, -158);
    buildBastionVaelgard(-176, 185);
    buildAstralSpire(168, 155);
    buildWatchtower(18, -12);
    buildVillage('oakhaven', -148, 88);
    buildVillage('millford', -52, 58);
    buildBanditCamp(16, 188);

    // 5. Scatter Wilderness Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x452712, roughness: 0.95 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1e3f20, roughness: 0.85, flatShading: true });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2b5329, roughness: 0.85, flatShading: true });

    for (let i = 0; i < 240; i++) {
        const tx = (Math.random() - 0.5) * 630;
        const tz = (Math.random() - 0.5) * 630;
        const ty = getTerrainHeight(tx, tz);
        if (ty < WATER_LEVEL + 1.2) continue;

        let nearLandmark = false;
        for (const lm of LANDMARKS) {
            if (Math.hypot(tx - lm.x, tz - lm.z) < lm.radius * 0.95) nearLandmark = true;
        }
        if (nearLandmark) continue;

        const tree = new THREE.Group();
        const s = 0.9 + Math.random() * 0.85;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.45 * s, 2.6 * s, 6), trunkMat);
        trunk.position.y = 1.3 * s;
        trunk.castShadow = true;
        tree.add(trunk);

        const foliage = new THREE.Mesh(
            new THREE.ConeGeometry(1.9 * s, 5.0 * s, 7),
            i % 2 === 0 ? leafMat1 : leafMat2
        );
        foliage.position.y = 4.1 * s;
        foliage.castShadow = true;
        tree.add(foliage);

        tree.position.set(tx, ty, tz);
        scene.add(tree);
    }
}

function buildFortSilverlance(cx, cz) {
    const cy = getTerrainHeight(cx, cz);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 });

    const keep = new THREE.Mesh(new THREE.BoxGeometry(13, 13, 13), stoneMat);
    keep.position.set(cx, cy + 6.5, cz);
    keep.castShadow = true;
    keep.receiveShadow = true;
    scene.add(keep);

    const offsets = [[-16, -16], [16, -16], [-16, 16], [16, 16]];
    offsets.forEach(([ox, oz]) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 15, 10), stoneMat);
        tower.position.set(cx + ox, cy + 7.5, cz + oz);
        tower.castShadow = true;
        scene.add(tower);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5.0, 10), roofMat);
        roof.position.set(cx + ox, cy + 17.5, cz + oz);
        scene.add(roof);
    });

    const wallN = new THREE.Mesh(new THREE.BoxGeometry(32, 7.0, 2.4), stoneMat);
    wallN.position.set(cx, cy + 3.5, cz - 16);
    wallN.castShadow = true;
    scene.add(wallN);

    const wallE = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.0, 32), stoneMat);
    wallE.position.set(cx + 16, cy + 3.5, cz);
    wallE.castShadow = true;
    scene.add(wallE);
}

function buildBastionVaelgard(cx, cz) {
    const cy = getTerrainHeight(cx, cz);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.72, metalness: 0.45, flatShading: true });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });

    const citadel = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), ironMat);
    citadel.position.set(cx, cy + 7, cz);
    citadel.castShadow = true;
    citadel.receiveShadow = true;
    scene.add(citadel);

    const offsets = [[-16, -16], [16, -16], [-16, 16], [16, 16]];
    offsets.forEach(([ox, oz]) => {
        const bastion = new THREE.Mesh(new THREE.BoxGeometry(6, 15, 6), ironMat);
        bastion.position.set(cx + ox, cy + 7.5, cz + oz);
        bastion.castShadow = true;
        scene.add(bastion);

        const spike = new THREE.Mesh(new THREE.ConeGeometry(3.2, 5.5, 4), bannerMat);
        spike.rotation.y = Math.PI / 4;
        spike.position.set(cx + ox, cy + 17.7, cz + oz);
        scene.add(spike);
    });

    const wallS = new THREE.Mesh(new THREE.BoxGeometry(32, 7.0, 2.6), ironMat);
    wallS.position.set(cx, cy + 3.5, cz + 16);
    scene.add(wallS);

    const wallW = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.0, 32), ironMat);
    wallW.position.set(cx - 16, cy + 3.5, cz);
    scene.add(wallW);
}

function buildAstralSpire(cx, cz) {
    const cy = getTerrainHeight(cx, cz);
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45, metalness: 0.3 });
    const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.85,
        roughness: 0.2
    });

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 6.0, 26, 8), spireMat);
    tower.position.set(cx, cy + 13, cz);
    tower.castShadow = true;
    scene.add(tower);

    const apexCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), crystalMat);
    apexCrystal.position.set(cx, cy + 29.8, cz);
    scene.add(apexCrystal);
    dragonRefs.astralCrystal = apexCrystal;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.35, 8, 24), crystalMat);
    ring.rotation.x = Math.PI / 2.3;
    ring.position.set(cx, cy + 18, cz);
    scene.add(ring);
    dragonRefs.astralRing = ring;
}

function buildWatchtower(cx, cz) {
    const cy = getTerrainHeight(cx, cz);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85, flatShading: true });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 11, 5.5), stoneMat);
    tower.position.set(cx, cy + 5.5, cz);
    tower.castShadow = true;
    scene.add(tower);

    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.5, 2.2), bannerMat);
    banner.position.set(cx, cy + 12.5, cz);
    scene.add(banner);
    dragonRefs.crossroadsBanner = banner;
}

function buildVillage(id, cx, cz) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95, flatShading: true });
    const spots = [[-11, -8], [10, -7], [-8, 10], [11, 9], [0, -12]];

    spots.forEach(([ox, oz], idx) => {
        const hx = cx + ox, hz = cz + oz;
        const hy = getTerrainHeight(hx, hz);
        const hutGroup = new THREE.Group();

        const hut = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 5.4), woodMat.clone());
        hut.position.y = 1.7;
        hut.castShadow = true;
        hutGroup.add(hut);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 3.0, 4), thatchMat.clone());
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 4.8;
        hutGroup.add(roof);

        hutGroup.position.set(hx, hy, hz);
        scene.add(hutGroup);

        structures.push({
            id: `${id}_hut_${idx}`,
            settlementId: id,
            faction: 'FREEFOLK',
            type: 'HUT',
            x: hx, y: hy, z: hz,
            hp: 65, maxHp: 65,
            gold: 25,
            destroyed: false,
            mesh: hutGroup,
            roofMesh: roof,
            bodyMesh: hut
        });
    });

    // Dragon Shrine / Offering Altar at center of village
    const sy = getTerrainHeight(cx, cz);
    const shrineGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8, flatShading: true });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.2, 8), stoneMat);
    base.position.y = 0.6;
    shrineGroup.add(base);

    const brazier = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x000000, emissiveIntensity: 0 })
    );
    brazier.position.y = 1.9;
    shrineGroup.add(brazier);

    shrineGroup.position.set(cx, sy, cz);
    scene.add(shrineGroup);

    structures.push({
        id: `${id}_shrine`,
        settlementId: id,
        faction: 'FREEFOLK',
        type: 'SHRINE',
        x: cx, y: sy, z: cz,
        hp: 999, maxHp: 999,
        gold: 0,
        destroyed: false,
        mesh: shrineGroup,
        brazierMesh: brazier
    });
}

function buildBanditCamp(cx, cz) {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
    const tentMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88, flatShading: true });
    const cy = getTerrainHeight(cx, cz);

    const fireCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 0),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1 })
    );
    fireCrystal.position.set(cx, cy + 0.9, cz);
    scene.add(fireCrystal);

    [[-9, -5], [9, -4], [0, 9]].forEach(([ox, oz], idx) => {
        const ty = getTerrainHeight(cx + ox, cz + oz);
        const tent = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4.0, 4), tentMat.clone());
        tent.position.set(cx + ox, ty + 2.0, cz + oz);
        tent.castShadow = true;
        scene.add(tent);
        structures.push({
            id: `bandit_tent_${idx}`,
            settlementId: null,
            faction: 'BANDITS',
            type: 'TENT',
            x: cx + ox, y: ty, z: cz + oz,
            hp: 55, maxHp: 55,
            gold: 30,
            destroyed: false,
            mesh: tent
        });
    });

    for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        if (Math.sin(ang) < -0.7) continue;
        const sx = cx + Math.cos(ang) * 16;
        const sz = cz + Math.sin(ang) * 16;
        const stake = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4.2, 5), logMat);
        stake.position.set(sx, getTerrainHeight(sx, sz) + 1.9, sz);
        stake.castShadow = true;
        scene.add(stake);
    }
}

function updateHoardVisuals() {
    if (!hoardVisualGroup) return;
    while (hoardVisualGroup.children.length > 0) {
        hoardVisualGroup.remove(hoardVisualGroup.children[0]);
    }
    const rHoard = 2.0 + 0.18 * Math.sqrt(Math.max(0, Player.hoard));
    const goldCount = Math.min(64, 4 + Math.floor(Player.hoard / 10));
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22, emissive: 0x78350f, emissiveIntensity: 0.25 });
    const gemMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 });

    for (let i = 0; i < goldCount; i++) {
        const r = Math.sqrt(Math.random()) * rHoard;
        const a = Math.random() * Math.PI * 2;
        const nugget = new THREE.Mesh(
            i % 6 === 0 ? new THREE.OctahedronGeometry(0.45, 0) : new THREE.DodecahedronGeometry(0.42, 0),
            i % 6 === 0 ? gemMat : goldMat
        );
        nugget.position.set(Math.cos(a) * r, 0.2 + (1 - r / (rHoard + 1)) * 0.65, Math.sin(a) * r);
        hoardVisualGroup.add(nugget);
    }
}

function updateSettlementVisuals(settlementId) {
    const s = WorldState.settlements[settlementId];
    if (!s) return;
    structures.forEach(st => {
        if (st.settlementId !== settlementId) return;
        if (st.type === 'SHRINE' && st.brazierMesh) {
            if (s.state === 'CURSED') {
                st.brazierMesh.material.color.setHex(0xa855f7);
                st.brazierMesh.material.emissive.setHex(0x7e22ce);
                st.brazierMesh.material.emissiveIntensity = 1.4;
            } else if (s.state === 'SANCTUARY' || s.shrineLit) {
                st.brazierMesh.material.color.setHex(0xfbbf24);
                st.brazierMesh.material.emissive.setHex(0xf59e0b);
                st.brazierMesh.material.emissiveIntensity = 1.2;
            } else if (s.state === 'EXTORTED') {
                st.brazierMesh.material.color.setHex(0x991b1b);
                st.brazierMesh.material.emissive.setHex(0x7f1d1d);
                st.brazierMesh.material.emissiveIntensity = 0.6;
            }
        }
        if (st.type === 'HUT' || st.type === 'TENT') {
            if (st.roofMesh && s.state === 'CURSED') {
                st.roofMesh.material.color.setHex(0x4c1d95);
            }
        }
    });
}

function spawnAncestralMonument(site) {
    const sy = getTerrainHeight(site.x, site.z);
    const monGroup = new THREE.Group();
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.7, flatShading: true });
    const glowColor = site.mythosType === 'EVIL' ? 0x9333ea : 0xfbbf24;
    const gemMat = new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 0.9 });

    // Ossified Titan Ribcage Arches
    for (let i = -1; i <= 1; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.32, 6, 14, Math.PI), boneMat);
        rib.position.set(0, 0.2, i * 2.1);
        rib.castShadow = true;
        monGroup.add(rib);
    }

    // Ancestral Leyline Obelisk / Crystal
    const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), gemMat);
    obelisk.position.set(0, 3.2, 0);
    monGroup.add(obelisk);

    monGroup.scale.setScalar(Math.max(0.9, Math.min(2.4, site.scale * 0.5)));
    monGroup.position.set(site.x, sy, site.z);
    scene.add(monGroup);
}


