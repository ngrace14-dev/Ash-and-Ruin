/* ============================================================================
 * SCALES OF RUIN: PROCEDURAL 3D ARTICULATED DRAGON RIG
 * ============================================================================ */

function buildDragonModel() {
    dragonGroup = new THREE.Group();

    const scaleMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.18, clearcoat: 0.2, flatShading: true });
    const bellyMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.2, emissive: 0x7c2d12, emissiveIntensity: 0.35, clearcoat: 0.2, flatShading: true });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.3 });
    const wingMembraneMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.65,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92
    });

    dragonRefs.scaleMat = scaleMat;
    dragonRefs.bellyMat = bellyMat;
    dragonRefs.wingMat = wingMembraneMat;

    const bodyRoot = new THREE.Group();
    dragonGroup.add(bodyRoot);
    dragonRefs.bodyRoot = bodyRoot;

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 2.4), scaleMat);
    chest.position.set(0, 1.25, 0);
    chest.castShadow = true;
    bodyRoot.add(chest);

    const underbelly = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 2.2), bellyMat);
    underbelly.position.set(0, 0.72, 0);
    bodyRoot.add(underbelly);

    dragonRefs.spines = [];
    for (let i = 0; i < 4; i++) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), hornMat);
        spine.position.set(0, 1.95, -0.8 + i * 0.55);
        spine.rotation.x = -0.25;
        bodyRoot.add(spine);
        dragonRefs.spines.push(spine);
    }

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.45, 1.15);
    bodyRoot.add(neckPivot);
    dragonRefs.neckPivot = neckPivot;

    const neckMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 1.35), scaleMat);
    neckMesh.position.set(0, 0.32, 0.55);
    neckMesh.rotation.x = -0.35;
    neckMesh.castShadow = true;
    neckPivot.add(neckMesh);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.68, 1.15);
    neckPivot.add(headGroup);
    dragonRefs.headGroup = headGroup;

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 1.15), scaleMat);
    skull.position.set(0, 0.1, 0.45);
    skull.castShadow = true;
    headGroup.add(skull);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.2), eyeMat);
    eyeL.position.set(0.4, 0.2, 0.55);
    const eyeR = eyeL.clone();
    eyeR.position.x = -0.4;
    headGroup.add(eyeL, eyeR);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.12, 0.15);
    headGroup.add(jawPivot);
    dragonRefs.jawPivot = jawPivot;

    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.98), bellyMat);
    jawMesh.position.set(0, -0.05, 0.42);
    jawPivot.add(jawMesh);

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.15, 5), hornMat);
    hornL.position.set(0.28, 0.48, -0.15);
    hornL.rotation.x = -1.1;
    hornL.rotation.z = -0.22;
    const hornR = hornL.clone();
    hornR.position.x = -0.28;
    hornR.rotation.z = 0.22;
    headGroup.add(hornL, hornR);
    dragonRefs.horns = [hornL, hornR];

    function createWing(side) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.62, 1.72, 0.45);

        const bone1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.22), scaleMat);
        bone1.position.set(side * 0.88, 0, 0);
        bone1.castShadow = true;
        pivot.add(bone1);

        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 1.72, 0, 0);
        pivot.add(outerPivot);

        const bone2 = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.13, 0.18), hornMat);
        bone2.position.set(side * 0.95, 0, -0.15);
        outerPivot.add(bone2);

        const memInner = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.85), wingMembraneMat);
        memInner.rotation.x = Math.PI / 2;
        memInner.position.set(side * 0.88, -0.02, -0.85);
        pivot.add(memInner);

        const memOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.65), wingMembraneMat);
        memOuter.rotation.x = Math.PI / 2;
        memOuter.position.set(side * 0.95, -0.02, -0.88);
        outerPivot.add(memOuter);

        bodyRoot.add(pivot);
        return { pivot, outerPivot };
    }
    dragonRefs.wingL = createWing(1);
    dragonRefs.wingR = createWing(-1);

    dragonRefs.legs = [];
    const legCoords = [
        [ 0.58, 0.85,  0.78],
        [-0.58, 0.85,  0.78],
        [ 0.62, 0.85, -0.82],
        [-0.62, 0.85, -0.82]
    ];
    legCoords.forEach(([lx, ly, lz]) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, ly, lz);
        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.95, 0.42), scaleMat);
        thigh.position.y = -0.42;
        thigh.castShadow = true;
        legPivot.add(thigh);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.62), hornMat);
        foot.position.set(0, -0.85, 0.14);
        legPivot.add(foot);

        bodyRoot.add(legPivot);
        dragonRefs.legs.push(legPivot);
    });

    dragonRefs.tailSegments = [];
    let parentTail = bodyRoot;
    for (let i = 0; i < 4; i++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(0, i === 0 ? 1.25 : 0, i === 0 ? -1.18 : -0.88);
        const w = 0.72 - i * 0.14;
        const segMesh = new THREE.Mesh(new THREE.BoxGeometry(w, w, 0.95), scaleMat);
        segMesh.position.z = -0.45;
        segMesh.castShadow = true;
        segPivot.add(segMesh);

        if (i === 3) {
            const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), bellyMat);
            tailTip.position.z = -1.0;
            segPivot.add(tailTip);
            dragonRefs.tailTip = tailTip;
        }

        parentTail.add(segPivot);
        dragonRefs.tailSegments.push(segPivot);
        parentTail = segPivot;
    }

    Player.y = getTerrainHeight(Player.x, Player.z);
    dragonGroup.position.set(Player.x, Player.y, Player.z);
    scene.add(dragonGroup);
    buildEggMesh();
    applyDragonAppearance();
}

function buildEggMesh() {
    if (!dragonGroup) return;
    if (dragonRefs.eggGroup) {
        dragonGroup.remove(dragonRefs.eggGroup);
        dragonRefs.eggGroup = null;
    }

    let egg = null;
    if (typeof AssetForge !== 'undefined') {
        egg = AssetForge.instantiateSlot('dragon_egg_chrysalis') || AssetForge.instantiateSlot('egg_hatchling');
    }
    if (!egg) {
        egg = new THREE.Group();
        const shellMat = new THREE.MeshPhysicalMaterial({ color: 0x451a03, roughness: 0.55, metalness: 0.15, clearcoat: 0.35, flatShading: true });
        const crackMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), shellMat);
        shell.scale.set(0.85, 1.25, 0.85);
        shell.position.y = 1.05;
        shell.castShadow = true;
        egg.add(shell);

        const crackRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 5, 12), crackMat);
        crackRing.rotation.x = Math.PI / 2.2;
        crackRing.position.y = 1.1;
        egg.add(crackRing);
    }

    egg.visible = Player.isHatching;
    dragonRefs.eggGroup = egg;
    dragonGroup.add(egg);
}

function startEggHatchSequence() {
    Player.isHatching = true;
    Player.hatchProgress = 0;
    Player.eggShakeTimer = 0;
    Player.isFlying = false;
    Player.isResting = false;

    if (dragonRefs.bodyRoot) dragonRefs.bodyRoot.visible = false;
    if (dragonRefs.customGlbMesh) dragonRefs.customGlbMesh.visible = false;
    if (!dragonRefs.eggGroup) buildEggMesh();
    if (dragonRefs.eggGroup) dragonRefs.eggGroup.visible = true;

    const banner = document.getElementById('hatch-banner');
    if (banner) {
        banner.classList.remove('hidden');
        document.getElementById('hatch-bar').style.width = '0%';
        document.getElementById('hatch-pct').textContent = '0% Cracked';
    }
    logEvent('🥚 You stir inside your shell at Ashcrag Nest. Wiggle [A]/[D]/[Space] to hatch!', 'text-amber-300');
}

function wiggleEgg() {
    if (!Player.isHatching || Player.isDead) return;
    Player.hatchProgress = Math.min(100, Player.hatchProgress + 17);
    Player.eggShakeTimer = 0.28;
    SoundFX.playHit();
    spawnParticleBurst(Player.x, Player.y + 1.0, Player.z, 0xfbbf24, 5, 4);

    const bar = document.getElementById('hatch-bar');
    const pct = document.getElementById('hatch-pct');
    if (bar) bar.style.width = `${Player.hatchProgress}%`;
    if (pct) pct.textContent = `${Math.round(Player.hatchProgress)}% Cracked`;

    if (Player.hatchProgress >= 100) {
        completeHatching();
    }
}

function completeHatching() {
    Player.isHatching = false;
    Player.hatchProgress = 100;
    if (dragonRefs.eggGroup) dragonRefs.eggGroup.visible = false;
    if (dragonRefs.customGlbMesh) {
        dragonRefs.customGlbMesh.visible = true;
    } else if (dragonRefs.bodyRoot) {
        dragonRefs.bodyRoot.visible = true;
    }
    const banner = document.getElementById('hatch-banner');
    if (banner) banner.classList.add('hidden');

    CamState.shake = 0.45;
    SoundFX.playRoar();
    spawnParticleBurst(Player.x, Player.y + 1.2, Player.z, 0xf59e0b, 22, 8);
    spawnFloatingText(Player.x, Player.y + 2.5, Player.z, 'HATCHED!', '#fbbf24');
    logEvent('🐣 YOU SHATTER YOUR SHELL! Hunt stags or scavenge battlefields to grow!', 'text-amber-300 font-bold');
}

function getDragonColorProfile() {
    const evo = Player.evolution || {};
    if (Player.stageIdx >= 4 && evo.ascension && typeof ASCENSIONS !== 'undefined') {
        const asc = ASCENSIONS.find(a => a.id === evo.ascension);
        if (asc) return { color: asc.color, accent: asc.breathColor, breathColor: asc.breathColor, metalness: 0.35, roughness: 0.40 };
    }
    if (evo.bloodline && evo.bloodline !== 'UNTAMED' && typeof BLOODLINES !== 'undefined') {
        const bl = BLOODLINES.find(b => b.id === evo.bloodline);
        if (bl) return bl;
    }
    const lin = MUTATIONS.lineages.find(l => l.id === Player.lineage) || MUTATIONS.lineages[0];
    return { color: lin.color, accent: lin.accent, breathColor: lin.breathColor, metalness: 0.18, roughness: 0.55 };
}

function getDragonBodyModifiers() {
    const evo = Player.evolution || {};
    const bp = (typeof BODY_PLANS !== 'undefined' && evo.bodyPlan && evo.bodyPlan !== 'PROTO')
        ? BODY_PLANS.find(b => b.id === evo.bodyPlan)
        : null;
    const asc = (Player.stageIdx >= 4 && evo.ascension && typeof ASCENSIONS !== 'undefined')
        ? ASCENSIONS.find(a => a.id === evo.ascension)
        : null;
    return {
        canFly: bp ? bp.canFly : true,
        flightMult: bp ? bp.flightMult : 1.0,
        groundMult: bp ? bp.groundMult : 1.0,
        armorBonus: bp ? bp.armorBonus : 0.0,
        biteMult: bp ? bp.biteMult : 1.0,
        breathMult: (bp ? bp.breathMult : 1.0) * (asc && asc.id === 'SHADOW' ? 1.35 : 1.0),
        manaRegenMult: bp ? bp.manaRegenMult : 1.0,
        stealthBonus: (bp && bp.id === 'LINDWORM' ? 0.25 : 0) + (asc && asc.id === 'SHADOW' ? 0.35 : 0),
        bleedImmune: !!(asc && asc.id === 'DRACOLICH'),
        extraShades: (bp ? bp.extraShades : 0) + (asc && asc.id === 'DRACOLICH' ? 3 : 0)
    };
}

function applyDragonAppearance() {
    const colProf = getDragonColorProfile();
    const mods = getDragonBodyModifiers();
    Player.maxShades = 5 + mods.extraShades;

    // Material Sheen Engine: apply metallic sheen if scale/belly armor plates are equipped
    const plateMatKey = Player.armor.head.mat || Player.armor.lwing.mat || Player.armor.rwing.mat || Player.armor.core.mat;
    if (plateMatKey && typeof MATERIAL_PROPS !== 'undefined' && MATERIAL_PROPS[plateMatKey]) {
        const mp = MATERIAL_PROPS[plateMatKey];
        const blendedCol = new THREE.Color(colProf.color).lerp(new THREE.Color(mp.color), 0.65);
        dragonRefs.scaleMat.color.copy(blendedCol);
        dragonRefs.scaleMat.metalness = Math.max(colProf.metalness || 0.18, mp.metalness);
        dragonRefs.scaleMat.roughness = mp.roughness;
        dragonRefs.scaleMat.clearcoat = 0.7;
    } else {
        dragonRefs.scaleMat.color.setHex(colProf.color);
        dragonRefs.scaleMat.metalness = colProf.metalness !== undefined ? colProf.metalness : 0.18;
        dragonRefs.scaleMat.roughness = colProf.roughness !== undefined ? colProf.roughness : 0.55;
        dragonRefs.scaleMat.clearcoat = (colProf.metalness || 0) > 0.4 ? 0.65 : 0.2;
    }

    const bellyPlateKey = Player.armor.core.mat;
    if (bellyPlateKey && typeof MATERIAL_PROPS !== 'undefined' && MATERIAL_PROPS[bellyPlateKey]) {
        const bmp = MATERIAL_PROPS[bellyPlateKey];
        dragonRefs.bellyMat.color.setHex(bmp.color);
        dragonRefs.bellyMat.metalness = bmp.metalness;
        dragonRefs.bellyMat.roughness = bmp.roughness;
        dragonRefs.bellyMat.emissive.setHex(bellyPlateKey === 'ARCANE' ? 0x7e22ce : 0x92400e);
        dragonRefs.bellyMat.emissiveIntensity = Player.isManifested ? 1.15 : 0.45;
    } else {
        dragonRefs.bellyMat.color.setHex(colProf.accent);
        dragonRefs.bellyMat.metalness = 0.2;
        dragonRefs.bellyMat.roughness = 0.45;
        dragonRefs.bellyMat.emissive.setHex(0x7c2d12);
        dragonRefs.bellyMat.emissiveIntensity = Player.isManifested ? 1.15 : 0.25;
    }

    dragonRefs.wingMat.color.setHex(colProf.color);
    const hideProceduralWings = ['DRAKE', 'LINDWORM', 'GUIVRE', 'LUNG', 'HYDRA'].includes((Player.evolution && Player.evolution.bodyPlan) || '');
    if (dragonRefs.wingL && dragonRefs.wingL.pivot) dragonRefs.wingL.pivot.visible = !hideProceduralWings;
    if (dragonRefs.wingR && dragonRefs.wingR.pivot) dragonRefs.wingR.pivot.visible = !hideProceduralWings;

    if (dragonRefs.customGlbMesh) {
        const customCol = dragonRefs.scaleMat.color.getHex();
        dragonRefs.customGlbMesh.traverse(n => {
            if (n.isMesh && n.material) {
                n.material.color.setHex(customCol);
                n.material.metalness = dragonRefs.scaleMat.metalness;
                n.material.roughness = dragonRefs.scaleMat.roughness;
            }
        });
    }

    let stIdx = 0;
    for (let i = 0; i < STAGES.length; i++) {
        if (Player.growth >= STAGES[i].minGrowth) stIdx = i;
    }
    if (stIdx > Player.stageIdx) {
        Player.stageIdx = stIdx;
        Player.evoPoints += 1;
        SoundFX.playMilestone();
        logEvent(`🔥 EVOLVED TO ${STAGES[stIdx].name.toUpperCase()}! (+1 Evo Pt)`, 'text-amber-300 font-bold');
        spawnFloatingText(Player.x, Player.y + 3, Player.z, STAGES[stIdx].name, '#fbbf24');
        if (stIdx === 1 && Player.evolution && Player.evolution.bodyPlan === 'PROTO') {
            logEvent('🧬 STAGE II REACHED! Open Evolution [M] to choose your permanent Folklore Body Plan!', 'text-purple-300 font-bold');
        }
        if (stIdx >= 1 && Player.questIndex === 2) completeQuest();
    } else {
        Player.stageIdx = stIdx;
    }

    // Automatically swap to per-species/tier .glb model if uploaded in Asset Forge
    if (typeof AssetForge !== 'undefined') {
        const wantedSlot = AssetForge.getActiveDragonSlot();
        if (wantedSlot !== dragonRefs.activeDragonSlotId) {
            AssetForge.hotSwapLiveModels('dragon_player');
        }
    }

    const visualScale = 0.52 + Player.growth * 1.98;
    dragonGroup.scale.setScalar(visualScale);

    const hornGrow = 0.65 + Player.growth * 1.15;
    dragonRefs.horns.forEach(h => h.scale.set(1, hornGrow, 1));
    if (dragonRefs.tailTip) {
        const maceScale = Player.equippedWeapon === 'tailmace' ? 1.85 : 1.0;
        dragonRefs.tailTip.scale.setScalar(maceScale);
    }

    const newMax = Math.round(75 + Player.growth * 345);
    if (newMax !== Player.maxPartHp) {
        const ratio = newMax / Player.maxPartHp;
        for (const k in Player.parts) {
            Player.parts[k] = Math.min(newMax, Player.parts[k] * ratio);
        }
        Player.maxPartHp = newMax;
    }

    CamState.distance = Math.max(CamState.distance, 10 + visualScale * 4.8);
}

function animateDragonRig(dt, moveMag, sprinting) {
    const t = performance.now() * 0.001;
    if (typeof AssetForge !== 'undefined') {
        AssetForge.shaderUniforms.uTime.value = t;
        AssetForge.shaderUniforms.uFlap.value = THREE.MathUtils.lerp(AssetForge.shaderUniforms.uFlap.value, Player.isFlying ? 1.0 : 0.15, dt * 6);
    }
    dragonGroup.position.set(Player.x, Player.y, Player.z);
    dragonGroup.rotation.y = Player.yaw;

    if (Player.isHatching && dragonRefs.eggGroup) {
        const shake = Player.eggShakeTimer > 0 ? Math.sin(t * 48) * 0.28 : Math.sin(t * 2.5) * 0.04;
        dragonRefs.eggGroup.rotation.z = shake;
        dragonRefs.eggGroup.rotation.x = Player.eggShakeTimer > 0 ? Math.cos(t * 42) * 0.16 : 0;
        return;
    }

    if (dragonRefs.customGlbMesh && typeof RigAnimator !== 'undefined') {
        RigAnimator.update(dragonRefs.customGlbMesh, {
            moveMag,
            isFlying: Player.isFlying,
            isAttacking: Player.animAttackTimer > 0 || Player.animBreathTimer > 0,
            isResting: Player.isResting,
            isComa: Player.isComa,
            isSprinting: sprinting
        }, dt, 0);
    }

    const br = dragonRefs.bodyRoot;
    if (Player.isComa) {
        br.rotation.z = THREE.MathUtils.lerp(br.rotation.z, 1.35, dt * 6);
        br.position.y = THREE.MathUtils.lerp(br.position.y, -0.45, dt * 6);
        return;
    }
    if (Player.isResting) {
        br.rotation.z = THREE.MathUtils.lerp(br.rotation.z, 0, dt * 5);
        br.position.y = THREE.MathUtils.lerp(br.position.y, -0.58, dt * 5);
        dragonRefs.wingL.pivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingL.pivot.rotation.z, -0.7, dt * 5);
        dragonRefs.wingR.pivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingR.pivot.rotation.z, 0.7, dt * 5);
        dragonRefs.neckPivot.rotation.x = THREE.MathUtils.lerp(dragonRefs.neckPivot.rotation.x, 0.4, dt * 5);
        return;
    }

    const crouchOffset = (Player.isCrouching && !Player.isFlying) ? -0.32 : 0;
    br.position.y = THREE.MathUtils.lerp(br.position.y, crouchOffset, dt * 7);
    br.rotation.z = Player.roll;

    const lCrippled = Player.parts.lwing < Player.maxPartHp * 0.22;
    const rCrippled = Player.parts.rwing < Player.maxPartHp * 0.22;

    if (Player.isFlying) {
        const flapSpeed = sprinting ? 9.5 : 6.5;
        const flap = Math.sin(t * flapSpeed) * 0.58;
        dragonRefs.wingL.pivot.rotation.z = flap;
        dragonRefs.wingL.outerPivot.rotation.z = flap * 0.55;
        dragonRefs.wingR.pivot.rotation.z = -flap;
        dragonRefs.wingR.outerPivot.rotation.z = -flap * 0.55;
        br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, THREE.MathUtils.clamp(-Player.vy * 0.04, -0.35, 0.35), dt * 6);
    } else {
        br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, 0, dt * 6);
        dragonRefs.wingL.pivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingL.pivot.rotation.z, lCrippled ? -0.85 : 0.25, dt * 6);
        dragonRefs.wingL.outerPivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingL.outerPivot.rotation.z, -0.95, dt * 6);
        dragonRefs.wingR.pivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingR.pivot.rotation.z, rCrippled ? 0.85 : -0.25, dt * 6);
        dragonRefs.wingR.outerPivot.rotation.z = THREE.MathUtils.lerp(dragonRefs.wingR.outerPivot.rotation.z, 0.95, dt * 6);
    }

    const strideSpeed = sprinting ? 14 : 9.5;
    dragonRefs.legs.forEach((leg, idx) => {
        if (Player.isFlying) {
            leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, -0.55, dt * 6);
        } else if (moveMag > 0.08) {
            const phase = (idx === 0 || idx === 3) ? 0 : Math.PI;
            leg.rotation.x = Math.sin(t * strideSpeed + phase) * 0.55 * moveMag;
        } else {
            leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, dt * 8);
        }
    });

    dragonRefs.tailSegments.forEach((seg, idx) => {
        seg.rotation.y = Math.sin(t * 4.2 - idx * 0.65) * (0.14 + moveMag * 0.12);
    });

    const jawOpen = (Player.animAttackTimer > 0 || Player.animBreathTimer > 0) ? 0.62 : 0.04;
    dragonRefs.jawPivot.rotation.x = THREE.MathUtils.lerp(dragonRefs.jawPivot.rotation.x, jawOpen, dt * 16);
    dragonRefs.neckPivot.rotation.x = Player.animAttackTimer > 0 ? 0.28 : 0;
}


