/* ============================================================================
 * SCALES OF RUIN: PROCEDURAL 3D ARTICULATED DRAGON RIG & BIOMECHANICS ENGINE
 * ============================================================================ */

function _createWingMembraneMesh(points, mat) {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array(points.flat());
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function buildDragonModel() {
    dragonGroup = new THREE.Group();

    const scaleMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.20, clearcoat: 0.25, flatShading: true });
    const bellyMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.22, emissive: 0x7c2d12, emissiveIntensity: 0.32, clearcoat: 0.25, flatShading: true });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.38, metalness: 0.35, flatShading: true });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.3, metalness: 0.1 });
    const wingMembraneMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        flatShading: true
    });

    dragonRefs.scaleMat = scaleMat;
    dragonRefs.bellyMat = bellyMat;
    dragonRefs.wingMat = wingMembraneMat;
    dragonRefs.hornMat = hornMat;
    dragonRefs.emberMat = emberMat;
    dragonRefs.fangMat = fangMat;

    // Root sits cleanly on floor Y = 0.0; pelvis/thorax carry vertical bob, tilt & breath
    const bodyRoot = new THREE.Group();
    dragonGroup.add(bodyRoot);
    dragonRefs.bodyRoot = bodyRoot;

    // 1. PELVIS & LUMBAR HUB
    const pelvisPivot = new THREE.Group();
    pelvisPivot.position.set(0, 1.04, -0.34);
    bodyRoot.add(pelvisPivot);
    dragonRefs.pelvisPivot = pelvisPivot;

    const pelvisHull = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 1.12, 6), scaleMat);
    pelvisHull.rotation.x = Math.PI / 2;
    pelvisHull.scale.set(1.08, 1.0, 0.88);
    pelvisHull.position.set(0, 0.06, -0.06);
    pelvisHull.castShadow = true;
    pelvisPivot.add(pelvisHull);

    [-1, 1].forEach((side) => {
        const haunch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), scaleMat);
        haunch.scale.set(0.72, 0.92, 1.22);
        haunch.position.set(side * 0.44, 0.04, -0.32);
        haunch.castShadow = true;
        pelvisPivot.add(haunch);
    });

    for (let i = 0; i < 3; i++) {
        const scute = new THREE.Mesh(new THREE.BoxGeometry(0.74 - i * 0.06, 0.16, 0.34), bellyMat);
        scute.position.set(0, -0.36, 0.25 - i * 0.34);
        scute.rotation.x = 0.08;
        pelvisPivot.add(scute);
    }

    // 2. THORAX & PECTORAL HUB
    const thoraxPivot = new THREE.Group();
    thoraxPivot.position.set(0, 0.06, 0.48);
    pelvisPivot.add(thoraxPivot);
    dragonRefs.thoraxPivot = thoraxPivot;

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 1.38, 6), scaleMat);
    chest.rotation.x = Math.PI / 2;
    chest.scale.set(1.12, 1.0, 0.94);
    chest.position.set(0, 0.10, 0.52);
    chest.castShadow = true;
    thoraxPivot.add(chest);

    [-1, 1].forEach((side) => {
        const shoulderPlate = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), scaleMat);
        shoulderPlate.scale.set(0.75, 0.95, 1.15);
        shoulderPlate.position.set(side * 0.52, 0.14, 0.68);
        shoulderPlate.castShadow = true;
        thoraxPivot.add(shoulderPlate);
    });

    for (let i = 0; i < 4; i++) {
        const scute = new THREE.Mesh(new THREE.BoxGeometry(0.86 - i * 0.03, 0.18, 0.36), bellyMat);
        scute.position.set(0, -0.42 + i * 0.02, 0.05 + i * 0.34);
        scute.rotation.x = -0.10 - i * 0.04;
        thoraxPivot.add(scute);
    }

    dragonRefs.spines = [];
    for (let i = 0; i < 4; i++) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.54 - i * 0.03, 4), hornMat);
        spine.position.set(0, 0.72, 0.96 - i * 0.42);
        spine.rotation.x = -0.32;
        spine.castShadow = true;
        thoraxPivot.add(spine);
        dragonRefs.spines.push(spine);
    }
    for (let i = 0; i < 2; i++) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44 - i * 0.04, 4), hornMat);
        spine.position.set(0, 0.60, -0.05 - i * 0.42);
        spine.rotation.x = -0.35;
        spine.castShadow = true;
        pelvisPivot.add(spine);
        dragonRefs.spines.push(spine);
    }

    // 3. TWO-SEGMENT ARTICULATED NECK & EXPRESSIVE DRAGON HEAD
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.24, 1.12);
    thoraxPivot.add(neckPivot);
    dragonRefs.neckPivot = neckPivot;

    const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.78, 6), scaleMat);
    neckLower.rotation.x = Math.PI / 2 - 0.36;
    neckLower.position.set(0, 0.14, 0.34);
    neckLower.castShadow = true;
    neckPivot.add(neckLower);

    const neckLowerBelly = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.72), bellyMat);
    neckLowerBelly.position.set(0, -0.04, 0.36);
    neckLowerBelly.rotation.x = -0.36;
    neckPivot.add(neckLowerBelly);

    const neckSpine1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), hornMat);
    neckSpine1.position.set(0, 0.44, 0.32);
    neckSpine1.rotation.x = -0.45;
    neckPivot.add(neckSpine1);
    dragonRefs.spines.push(neckSpine1);

    const neckMidPivot = new THREE.Group();
    neckMidPivot.position.set(0, 0.28, 0.66);
    neckPivot.add(neckMidPivot);
    dragonRefs.neckMidPivot = neckMidPivot;

    const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.33, 0.68, 6), scaleMat);
    neckUpper.rotation.x = Math.PI / 2 - 0.24;
    neckUpper.position.set(0, 0.10, 0.30);
    neckUpper.castShadow = true;
    neckMidPivot.add(neckUpper);

    const neckUpperBelly = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.60), bellyMat);
    neckUpperBelly.position.set(0, -0.05, 0.30);
    neckUpperBelly.rotation.x = -0.24;
    neckMidPivot.add(neckUpperBelly);

    const neckSpine2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.30, 4), hornMat);
    neckSpine2.position.set(0, 0.38, 0.28);
    neckSpine2.rotation.x = -0.42;
    neckMidPivot.add(neckSpine2);
    dragonRefs.spines.push(neckSpine2);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.24, 0.58);
    neckMidPivot.add(headGroup);
    dragonRefs.headGroup = headGroup;

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.68), scaleMat);
    skull.position.set(0, 0.10, 0.28);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.66, 6), scaleMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1.05, 1.0, 0.72);
    snout.position.set(0, 0.05, 0.80);
    snout.castShadow = true;
    headGroup.add(snout);

    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.62), hornMat);
    noseBridge.position.set(0, 0.24, 0.68);
    noseBridge.rotation.x = 0.12;
    headGroup.add(noseBridge);

    const throatGlow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.38), emberMat);
    throatGlow.position.set(0, -0.04, 0.36);
    headGroup.add(throatGlow);

    dragonRefs.brows = [];
    [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.18), eyeMat);
        eye.position.set(side * 0.36, 0.16, 0.44);
        headGroup.add(eye);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.32), hornMat);
        brow.position.set(side * 0.35, 0.25, 0.42);
        brow.rotation.z = side * -0.18;
        headGroup.add(brow);
        dragonRefs.brows.push(brow);

        const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.08), emberMat);
        nostril.position.set(side * 0.14, 0.14, 1.08);
        headGroup.add(nostril);

        const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), hornMat);
        cheekSpike.position.set(side * 0.40, 0.02, 0.06);
        cheekSpike.rotation.x = -1.25;
        cheekSpike.rotation.z = side * -0.45;
        headGroup.add(cheekSpike);

        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 4), fangMat);
        fang.position.set(side * 0.18, -0.12, 0.94);
        fang.rotation.x = Math.PI;
        headGroup.add(fang);
    });

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.08, 0.16);
    headGroup.add(jawPivot);
    dragonRefs.jawPivot = jawPivot;

    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.18, 0.88), bellyMat);
    jawMesh.position.set(0, -0.06, 0.44);
    jawPivot.add(jawMesh);

    [-1, 1].forEach((side) => {
        const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 4), fangMat);
        lFang.position.set(side * 0.15, 0.06, 0.80);
        jawPivot.add(lFang);
    });

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.15, 5), hornMat);
    hornL.position.set(0.24, 0.40, -0.08);
    hornL.rotation.x = -1.08;
    hornL.rotation.z = -0.24;
    const hornR = hornL.clone();
    hornR.position.x = -0.24;
    hornR.rotation.z = 0.24;
    headGroup.add(hornL, hornR);
    dragonRefs.horns = [hornL, hornR];

    // 4. ARTICULATED 3-SEGMENT BAT/DRAGON WINGS (Shoulder -> Elbow -> Wrist + 3 Finger Spars)
    function createWing(side) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.58, 0.44, 0.34);

        const humLen = 1.15;
        const bone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, humLen, 5), scaleMat);
        bone1.rotation.z = -side * Math.PI / 2;
        bone1.position.set(side * (humLen * 0.5), 0, 0);
        bone1.castShadow = true;
        pivot.add(bone1);

        const memInner = _createWingMembraneMesh([
            [0, 0, 0],
            [side * humLen, 0, 0],
            [side * 0.10, -0.18, -1.25],
            [side * humLen, 0, 0],
            [side * (humLen * 0.85), -0.04, -1.15],
            [side * 0.10, -0.18, -1.25]
        ], wingMembraneMat);
        pivot.add(memInner);

        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * humLen, 0, 0);
        pivot.add(outerPivot);

        const foreLen = 1.28;
        const bone2 = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.082, foreLen, 5), scaleMat);
        bone2.rotation.z = -side * Math.PI / 2;
        bone2.position.set(side * (foreLen * 0.5), 0, 0.07);
        bone2.rotation.y = side * -0.08;
        bone2.castShadow = true;
        outerPivot.add(bone2);

        const memMid = _createWingMembraneMesh([
            [0, 0, 0],
            [side * foreLen, 0, 0.14],
            [side * -0.15, -0.04, -1.15],
            [side * foreLen, 0, 0.14],
            [side * (foreLen * 0.75), -0.03, -1.30],
            [side * -0.15, -0.04, -1.15]
        ], wingMembraneMat);
        outerPivot.add(memMid);

        const wristPivot = new THREE.Group();
        wristPivot.position.set(side * foreLen, 0, 0.14);
        outerPivot.add(wristPivot);

        const wingClaw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.30, 4), hornMat);
        wingClaw.position.set(side * 0.06, 0.04, 0.16);
        wingClaw.rotation.x = 1.25;
        wristPivot.add(wingClaw);

        const f1Tip = [side * 1.45, 0.02, -0.18];
        const f2Tip = [side * 1.18, -0.02, -0.95];
        const f3Tip = [side * 0.55, -0.04, -1.45];

        [f1Tip, f2Tip, f3Tip].forEach((tip, fi) => {
            const v = new THREE.Vector3(tip[0], tip[1], tip[2]);
            const len = v.length();
            const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.045 - fi * 0.006, len, 4), hornMat);
            spar.position.copy(v).multiplyScalar(0.5);
            spar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
            spar.castShadow = true;
            wristPivot.add(spar);
        });

        const memOuter = _createWingMembraneMesh([
            [0, 0, 0], f1Tip, f2Tip,
            [0, 0, 0], f2Tip, f3Tip,
            [0, 0, 0], f3Tip, [side * -0.32, -0.03, -1.44]
        ], wingMembraneMat);
        wristPivot.add(memOuter);

        thoraxPivot.add(pivot);
        return { pivot, outerPivot, wristPivot };
    }
    dragonRefs.wingL = createWing(1);
    dragonRefs.wingR = createWing(-1);

    // 5. FOUR MULTI-JOINT ARTICULATED LEGS (Fore: Shoulder->Elbow->Wrist; Hind: Hip->Stifle->Hock->Paw)
    dragonRefs.legs = [];
    dragonRefs.legRigs = [];

    function createForeLeg(side) {
        const shoulderPivot = new THREE.Group();
        shoulderPivot.position.set(side * 0.62, -0.10, 0.56);

        const upperLen = 0.48;
        const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.30, upperLen, 0.34), scaleMat);
        upperMesh.position.y = -upperLen * 0.5;
        upperMesh.castShadow = true;
        shoulderPivot.add(upperMesh);

        const elbowPivot = new THREE.Group();
        elbowPivot.position.set(0, -upperLen, 0);
        shoulderPivot.add(elbowPivot);

        const foreLen = 0.48;
        const foreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, foreLen, 0.26), scaleMat);
        foreMesh.position.y = -foreLen * 0.5;
        foreMesh.castShadow = true;
        elbowPivot.add(foreMesh);

        const wristPivot = new THREE.Group();
        wristPivot.position.set(0, -foreLen, 0);
        elbowPivot.add(wristPivot);

        const pawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.42), hornMat);
        pawMesh.position.set(0, -0.02, 0.12);
        pawMesh.castShadow = true;
        wristPivot.add(pawMesh);

        for (let c = -1; c <= 1; c++) {
            const claw = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.20, 4), fangMat);
            claw.rotation.x = Math.PI / 2;
            claw.position.set(c * 0.10, -0.05, 0.38);
            wristPivot.add(claw);
        }

        thoraxPivot.add(shoulderPivot);
        dragonRefs.legs.push(shoulderPivot);
        return { isFore: true, side, root: shoulderPivot, mid: elbowPivot, ankle: null, paw: wristPivot };
    }

    function createHindLeg(side) {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(side * 0.64, -0.04, -0.40);

        const thighLen = 0.46;
        const thighMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, thighLen, 0.42), scaleMat);
        thighMesh.position.y = -thighLen * 0.5;
        thighMesh.castShadow = true;
        hipPivot.add(thighMesh);

        const stiflePivot = new THREE.Group();
        stiflePivot.position.set(0, -thighLen, 0);
        hipPivot.add(stiflePivot);

        const crusLen = 0.40;
        const crusMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, crusLen, 0.28), scaleMat);
        crusMesh.position.y = -crusLen * 0.5;
        crusMesh.castShadow = true;
        stiflePivot.add(crusMesh);

        const hockPivot = new THREE.Group();
        hockPivot.position.set(0, -crusLen, 0);
        stiflePivot.add(hockPivot);

        const metaLen = 0.22;
        const metaMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, metaLen, 0.22), scaleMat);
        metaMesh.position.y = -metaLen * 0.5;
        metaMesh.castShadow = true;
        hockPivot.add(metaMesh);

        const pawPivot = new THREE.Group();
        pawPivot.position.set(0, -metaLen, 0);
        hockPivot.add(pawPivot);

        const pawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.44), hornMat);
        pawMesh.position.set(0, -0.02, 0.14);
        pawMesh.castShadow = true;
        pawPivot.add(pawMesh);

        for (let c = -1; c <= 1; c++) {
            const claw = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 4), fangMat);
            claw.rotation.x = Math.PI / 2;
            claw.position.set(c * 0.10, -0.05, 0.40);
            pawPivot.add(claw);
        }

        pelvisPivot.add(hipPivot);
        dragonRefs.legs.push(hipPivot);
        return { isFore: false, side, root: hipPivot, mid: stiflePivot, ankle: hockPivot, paw: pawPivot };
    }

    dragonRefs.legRigs.push(createForeLeg(1));
    dragonRefs.legRigs.push(createForeLeg(-1));
    dragonRefs.legRigs.push(createHindLeg(1));
    dragonRefs.legRigs.push(createHindLeg(-1));

    // 6. 5-SEGMENT TAPERED ARTICULATED TAIL WITH DORSAL FIN SPINES & SPADE/MACE TIP
    dragonRefs.tailSegments = [];
    let parentTail = pelvisPivot;
    const segLengths = [0.85, 0.80, 0.74, 0.68, 0.62];
    for (let i = 0; i < 5; i++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(0, i === 0 ? 0.08 : 0, i === 0 ? -0.56 : -segLengths[i - 1]);
        const rFront = 0.34 - i * 0.052;
        const rBack = 0.29 - i * 0.052;
        const len = segLengths[i];

        const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(rFront, rBack, len, 6), scaleMat);
        segMesh.rotation.x = Math.PI / 2;
        segMesh.position.z = -len * 0.5;
        segMesh.castShadow = true;
        segPivot.add(segMesh);

        const tailScute = new THREE.Mesh(new THREE.BoxGeometry(rFront * 1.15, 0.10, len * 0.85), bellyMat);
        tailScute.position.set(0, -rFront * 0.72, -len * 0.5);
        segPivot.add(tailScute);

        const tSpine = new THREE.Mesh(new THREE.ConeGeometry(0.08 - i * 0.01, 0.32 - i * 0.04, 4), hornMat);
        tSpine.position.set(0, rFront + 0.08, -len * 0.45);
        tSpine.rotation.x = -0.5;
        segPivot.add(tSpine);

        if (i === 4) {
            const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), bellyMat);
            tailTip.scale.set(0.95, 0.62, 1.45);
            tailTip.position.z = -len - 0.16;
            segPivot.add(tailTip);
            dragonRefs.tailTip = tailTip;
        }

        parentTail.add(segPivot);
        dragonRefs.tailSegments.push(segPivot);
        parentTail = segPivot;
    }

    dragonRefs.animState = {
        walkPhase: 0,
        flapPhase: 0,
        breathPhase: 0,
        prevYaw: Player.yaw,
        yawVel: 0,
        gaitBlend: 0,
        wingState: 'FURL',
        wingUnfurl: 0
    };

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

function _attachMorph(parent, obj) {
    parent.add(obj);
    if (!dragonRefs.morphAttachments) dragonRefs.morphAttachments = [];
    dragonRefs.morphAttachments.push({ parent, obj });
    return obj;
}

function _buildSideNeckHead(angleY, offsetX, offsetY, scaleMat, bellyMat, hornMat, emberMat, fangMat) {
    const neck1 = new THREE.Group();
    neck1.position.set(offsetX, 0.20 + offsetY, 1.05);
    neck1.rotation.y = angleY;
    _attachMorph(dragonRefs.thoraxPivot, neck1);

    const nMesh1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.78, 6), scaleMat);
    nMesh1.rotation.x = Math.PI / 2 - 0.34;
    nMesh1.position.set(0, 0.14, 0.34);
    nMesh1.castShadow = true;
    neck1.add(nMesh1);

    const neck2 = new THREE.Group();
    neck2.position.set(0, 0.28, 0.66);
    neck1.add(neck2);

    const nMesh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.66, 6), scaleMat);
    nMesh2.rotation.x = Math.PI / 2 - 0.22;
    nMesh2.position.set(0, 0.10, 0.30);
    nMesh2.castShadow = true;
    neck2.add(nMesh2);

    const head = new THREE.Group();
    head.position.set(0, 0.22, 0.56);
    head.scale.setScalar(0.84);
    neck2.add(head);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.64), scaleMat);
    skull.position.set(0, 0.08, 0.26);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.32, 0.60, 6), scaleMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1.02, 1.0, 0.72);
    snout.position.set(0, 0.04, 0.74);
    head.add(snout);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-1, 1].forEach((s) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.15), eyeMat);
        eye.position.set(s * 0.33, 0.14, 0.40);
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.75, 4), hornMat);
        h.position.set(s * 0.20, 0.34, -0.05);
        h.rotation.x = -1.05;
        h.rotation.z = s * -0.22;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 4), fangMat);
        fang.position.set(s * 0.16, -0.10, 0.88);
        fang.rotation.x = Math.PI;
        head.add(eye, h, fang);
    });

    const jaw = new THREE.Group();
    jaw.position.set(0, -0.08, 0.14);
    head.add(jaw);
    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.82), bellyMat);
    jawMesh.position.set(0, -0.05, 0.42);
    jaw.add(jawMesh);

    return { neck1, neck2, head, jaw, baseYaw: angleY };
}

function _buildExtraSerpentTail(count, scaleMat, bellyMat, hornMat) {
    const segs = dragonRefs.tailSegments;
    let parent = segs[segs.length - 1];
    const extra = [];
    let zOff = -0.62;
    for (let i = 0; i < count; i++) {
        const p = new THREE.Group();
        p.position.set(0, 0, i === 0 ? zOff : -0.60);
        const r1 = Math.max(0.08, 0.14 - i * 0.015);
        const r2 = Math.max(0.05, r1 - 0.02);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, 0.62, 6), scaleMat);
        m.rotation.x = Math.PI / 2;
        m.position.z = -0.30;
        m.castShadow = true;
        p.add(m);

        const sc = new THREE.Mesh(new THREE.BoxGeometry(r1 * 1.1, 0.08, 0.52), bellyMat);
        sc.position.set(0, -r1 * 0.7, -0.30);
        p.add(sc);

        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 4), hornMat);
        sp.position.set(0, r1 + 0.05, -0.30);
        sp.rotation.x = -0.5;
        p.add(sp);

        _attachMorph(parent, p);
        extra.push(p);
        parent = p;
    }
    return extra;
}

function _applyQuadAndWingMorph(bp, tier, sMat, bMat, hMat) {
    const thorax = dragonRefs.thoraxPivot;
    const pelvis = dragonRefs.pelvisPivot;
    const head = dragonRefs.headGroup;
    const tailEnd = dragonRefs.tailSegments[dragonRefs.tailSegments.length - 1];

    if (bp === 'PROTO' || tier === 'proto') {
        head.scale.setScalar(1.14);
        dragonRefs.wingL.pivot.scale.setScalar(0.46);
        dragonRefs.wingR.pivot.scale.setScalar(0.46);
        return;
    }

    if (bp === 'WYVERN') {
        dragonRefs.wingL.pivot.scale.setScalar(1.18);
        dragonRefs.wingR.pivot.scale.setScalar(1.18);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), hMat);
        beak.position.set(0, -0.04, 1.16);
        beak.rotation.x = Math.PI * 0.72;
        _attachMorph(head, beak);

        const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 4), hMat);
        stinger.position.set(0, 0.22, -0.78);
        stinger.rotation.x = 0.75;
        _attachMorph(tailEnd, stinger);

        [dragonRefs.wingL, dragonRefs.wingR].forEach((w, wi) => {
            const side = wi === 0 ? 1 : -1;
            const scythe = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.52, 4), hMat);
            scythe.position.set(side * 0.14, 0.04, 0.24);
            scythe.rotation.x = 1.35;
            _attachMorph(w.wristPivot, scythe);
            if (tier === 'titan') {
                const scythe2 = scythe.clone();
                scythe2.position.set(side * 0.32, 0.02, 0.14);
                _attachMorph(w.wristPivot, scythe2);
            }
        });
    } else if (bp === 'DRAKE') {
        dragonRefs.legRigs.forEach(lr => lr.root.scale.set(1.22, 1.0, 1.22));
        const isTarrasque = (tier === 'titan');
        for (let i = 0; i < (isTarrasque ? 5 : 3); i++) {
            const plate = new THREE.Mesh(new THREE.BoxGeometry(isTarrasque ? 1.55 : 1.28, isTarrasque ? 0.28 : 0.18, 0.52), hMat);
            plate.position.set(0, isTarrasque ? 0.64 : 0.54, 0.95 - i * 0.48);
            plate.rotation.x = -0.18;
            _attachMorph(i < 3 ? thorax : pelvis, plate);
            if (isTarrasque) {
                [-0.45, 0, 0.45].forEach(sx => {
                    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 4), hMat);
                    sp.position.set(sx, 0.24, -0.05);
                    sp.rotation.x = -0.58;
                    plate.add(sp);
                });
            }
        }
        if (isTarrasque) {
            [-1, 1].forEach(s => {
                const tHorn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.25, 5), hMat);
                tHorn.position.set(s * 0.28, 0.34, 0.62);
                tHorn.rotation.x = 1.18;
                tHorn.rotation.z = s * -0.14;
                _attachMorph(head, tHorn);
            });
            thorax.scale.set(1.18, 1.14, 1.06);
        } else {
            const ram = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.45), hMat);
            ram.position.set(0, 0.24, 0.85);
            _attachMorph(head, ram);
        }
        for (let k = 0; k < 4; k++) {
            const clubSp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), hMat);
            const ang = (k / 4) * Math.PI * 2;
            clubSp.position.set(Math.cos(ang) * 0.26, Math.sin(ang) * 0.22, -0.78);
            clubSp.rotation.z = ang - Math.PI / 2;
            _attachMorph(tailEnd, clubSp);
        }
    }
}

function _applySerpentAndHydraMorph(bp, tier, sMat, bMat, hMat, wMat, eMat, fMat) {
    const thorax = dragonRefs.thoraxPivot;
    const head = dragonRefs.headGroup;
    const tailEnd = dragonRefs.tailSegments[dragonRefs.tailSegments.length - 1];
    const hooks = dragonRefs.morphHooks;

    if (bp === 'LINDWORM') {
        dragonRefs.legRigs[0].root.scale.set(1.32, 1.0, 1.32);
        dragonRefs.legRigs[1].root.scale.set(1.32, 1.0, 1.32);
        [-1, 1].forEach((side, idx) => {
            const digClaw = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.50, 4), hMat);
            digClaw.rotation.x = Math.PI / 2;
            digClaw.position.set(0, -0.04, 0.52);
            _attachMorph(dragonRefs.legRigs[idx].paw, digClaw);
        });
        hooks.extraTail = _buildExtraSerpentTail(4, sMat, bMat, hMat);
        if (tier === 'titan') {
            [-0.28, 0.28].forEach(ox => {
                for (let i = 0; i < 4; i++) {
                    const tsp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.40, 4), hMat);
                    tsp.position.set(ox, 0.62, 0.90 - i * 0.44);
                    tsp.rotation.x = -0.35;
                    _attachMorph(thorax, tsp);
                }
            });
        }
    } else if (bp === 'GUIVRE') {
        hooks.extraTail = _buildExtraSerpentTail(5, sMat, bMat, hMat);
        [-1, 1].forEach(s => {
            const hood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.14), bMat);
            hood.position.set(s * 0.40, 0.22, 0.30);
            hood.rotation.y = s * -0.35;
            _attachMorph(dragonRefs.neckMidPivot, hood);
        });
        const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), eMat);
        jewel.position.set(0, 0.36, 0.48);
        _attachMorph(head, jewel);
        const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.95), wMat);
        tailFin.position.set(0, 0.08, -0.95);
        _attachMorph(hooks.extraTail[hooks.extraTail.length - 1], tailFin);
    } else if (bp === 'AMPHIPTERE') {
        hooks.extraTail = _buildExtraSerpentTail(4, sMat, bMat, hMat);
        const tailFan = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.95), wMat);
        tailFan.position.set(0, 0.02, -0.92);
        _attachMorph(hooks.extraTail[hooks.extraTail.length - 1], tailFan);
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 4), wMat);
        crest.position.set(0, 0.42, -0.08);
        crest.rotation.x = -1.25;
        _attachMorph(head, crest);
        if (tier === 'titan') {
            [-1, 1].forEach(side => {
                const w2 = new THREE.Group();
                w2.position.set(side * 0.50, 0.36, -0.18);
                w2.scale.setScalar(0.84);
                const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.9, 5), sMat);
                spar.rotation.z = -side * Math.PI / 2;
                spar.position.set(side * 0.95, 0, 0);
                const mem = _createWingMembraneMesh([[0,0,0],[side*1.9,0,0],[side*0.2,-0.1,-1.3],[side*1.9,0,0],[side*1.5,-0.04,-1.2],[side*0.2,-0.1,-1.3]], wMat);
                w2.add(spar, mem);
                _attachMorph(thorax, w2);
                hooks.extraWings.push({ pivot: w2, side });
            });
        }
    } else if (bp === 'LUNG') {
        hooks.extraTail = _buildExtraSerpentTail(5, sMat, bMat, hMat);
        [-1, 1].forEach(s => {
            const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.95, 4), hMat);
            ant1.position.set(s * 0.24, 0.52, -0.02);
            ant1.rotation.set(-0.65, 0, s * -0.32);
            const tine = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 4), hMat);
            tine.position.set(s * 0.14, 0.16, 0.12);
            tine.rotation.z = s * -0.5;
            ant1.add(tine);
            const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.72, 4), bMat);
            whisker.position.set(s * 0.28, -0.02, 0.96);
            whisker.rotation.set(0.35, 0, s * -1.15);
            _attachMorph(head, ant1);
            _attachMorph(head, whisker);
        });
    } else if (bp === 'HYDRA') {
        const sideCount = tier === 'titan' ? 4 : 2;
        const angles = sideCount === 4 ? [-0.62, -0.32, 0.32, 0.62] : [-0.42, 0.42];
        const xOffs  = sideCount === 4 ? [-0.52, -0.26, 0.26, 0.52] : [-0.34, 0.34];
        angles.forEach((ang, idx) => {
            hooks.hydraNecks.push(_buildSideNeckHead(ang, xOffs[idx], idx % 2 === 0 ? -0.04 : 0.04, sMat, bMat, hMat, eMat, fMat));
        });
        [-1, 1].forEach(s => {
            const fork = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 4), sMat);
            fork.position.set(s * 0.24, 0, -0.78);
            fork.rotation.x = -Math.PI / 2;
            fork.rotation.z = s * -0.32;
            _attachMorph(tailEnd, fork);
        });
    }
}

function _applyTierAscensionAndBloodlineMorph(bp, tier, asc, bloodline, sMat, bMat, hMat, wMat, eMat) {
    const thorax = dragonRefs.thoraxPivot;
    const pelvis = dragonRefs.pelvisPivot;
    const head = dragonRefs.headGroup;
    const hooks = dragonRefs.morphHooks;

    if (tier === 'titan' && bp !== 'DRAKE') {
        // Elder 6-horn crown + tall dorsal spine sails + glowing geothermal fissures
        [-1, 1].forEach(s => {
            const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.95, 4), hMat);
            c1.position.set(s * 0.36, 0.32, -0.14);
            c1.rotation.set(-0.92, 0, s * -0.45);
            const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.72, 4), hMat);
            c2.position.set(s * 0.14, 0.44, -0.22);
            c2.rotation.set(-1.18, 0, s * -0.12);
            _attachMorph(head, c1);
            _attachMorph(head, c2);
        });
        for (let i = 0; i < 4; i++) {
            const sail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65 - i * 0.06, 0.32), wMat);
            sail.position.set(0, 0.78, 0.88 - i * 0.42);
            sail.rotation.x = -0.25;
            _attachMorph(thorax, sail);
        }
        [-1, 1].forEach(s => {
            const fissure = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 1.05), eMat);
            fissure.position.set(s * 0.62, 0.18, 0.48);
            _attachMorph(thorax, fissure);
        });
    }

    if (asc === 'DRACOLICH') {
        const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.55, metalness: 0.1, flatShading: true });
        for (let r = 0; r < 4; r++) {
            [-1, 1].forEach(s => {
                const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.10), boneMat);
                rib.position.set(s * 0.64, 0.06, 0.88 - r * 0.34);
                rib.rotation.z = s * 0.28;
                _attachMorph(thorax, rib);
            });
        }
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), eMat);
        core.position.set(0, 0.08, 0.46);
        _attachMorph(thorax, core);
        hooks.soulCore = core;
    } else if (asc === 'SHADOW') {
        [-1, 1].forEach(s => {
            for (let k = 0; k < 3; k++) {
                const shard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62 - k * 0.08, 4), hMat);
                shard.position.set(s * (0.48 + k * 0.05), 0.42, 0.80 - k * 0.36);
                shard.rotation.set(-0.55, 0, s * -0.45);
                _attachMorph(thorax, shard);
            }
        });
    }

    // Prompt Bible Section 12 Bloodline Skull/Horn Flair
    if (bloodline === 'BLUE') {
        const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 4), hMat);
        nasal.position.set(0, 0.28, 0.92);
        nasal.rotation.x = 0.42;
        _attachMorph(head, nasal);
    } else if (bloodline === 'GREEN') {
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.72), bMat);
        crest.position.set(0, 0.36, 0.32);
        _attachMorph(head, crest);
    } else if (bloodline === 'BLACK') {
        [-1, 1].forEach(s => {
            const bull = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 4), hMat);
            bull.position.set(s * 0.34, 0.24, 0.25);
            bull.rotation.set(0.95, 0, s * -0.25);
            _attachMorph(head, bull);
        });
    } else if (['AMETHYST', 'SAPPHIRE', 'EMERALD'].includes(bloodline)) {
        [-1, 1].forEach(s => {
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), eMat);
            gem.position.set(s * 0.42, 0.56, 0.12);
            _attachMorph(head, gem);
        });
    }
}

function syncProceduralMorphology(bodyPlan, tier, ascension, bloodline) {
    if (!dragonRefs.thoraxPivot || !dragonRefs.pelvisPivot) return;
    const key = `${bodyPlan}|${tier}|${ascension || ''}|${bloodline || ''}`;
    if (dragonRefs.activeMorphKey === key) return;
    dragonRefs.activeMorphKey = key;

    if (dragonRefs.morphAttachments) {
        dragonRefs.morphAttachments.forEach(({ parent, obj }) => { if (parent) parent.remove(obj); });
    }
    dragonRefs.morphAttachments = [];
    dragonRefs.morphHooks = { extraWings: [], extraTail: [], hydraNecks: [], soulCore: null };

    // Reset base scales
    dragonRefs.headGroup.scale.setScalar(1.0);
    dragonRefs.thoraxPivot.scale.setScalar(1.0);
    dragonRefs.wingL.pivot.scale.setScalar(1.0);
    dragonRefs.wingR.pivot.scale.setScalar(1.0);
    dragonRefs.legRigs.forEach(lr => lr.root.scale.setScalar(1.0));

    const sMat = dragonRefs.scaleMat, bMat = dragonRefs.bellyMat, hMat = dragonRefs.hornMat;
    const wMat = dragonRefs.wingMat, eMat = dragonRefs.emberMat, fMat = dragonRefs.fangMat;
    _applyQuadAndWingMorph(bodyPlan, tier, sMat, bMat, hMat);
    _applySerpentAndHydraMorph(bodyPlan, tier, sMat, bMat, hMat, wMat, eMat, fMat);
    _applyTierAscensionAndBloodlineMorph(bodyPlan, tier, ascension, bloodline, sMat, bMat, hMat, wMat, eMat);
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
    if (dragonRefs.emberMat) dragonRefs.emberMat.color.setHex(colProf.breathColor || 0xf97316);
    const bodyPlan = (Player.evolution && Player.evolution.bodyPlan) || 'PROTO';
    const hideProceduralWings = ['DRAKE', 'LINDWORM', 'GUIVRE', 'LUNG', 'HYDRA'].includes(bodyPlan);
    if (dragonRefs.wingL && dragonRefs.wingL.pivot) dragonRefs.wingL.pivot.visible = !hideProceduralWings;
    if (dragonRefs.wingR && dragonRefs.wingR.pivot) dragonRefs.wingR.pivot.visible = !hideProceduralWings;

    if (dragonRefs.legRigs && dragonRefs.legRigs.length === 4) {
        const hideFore = ['WYVERN', 'GUIVRE', 'AMPHIPTERE'].includes(bodyPlan);
        const hideHind = ['LINDWORM', 'GUIVRE', 'AMPHIPTERE'].includes(bodyPlan);
        dragonRefs.legRigs[0].root.visible = !hideFore;
        dragonRefs.legRigs[1].root.visible = !hideFore;
        dragonRefs.legRigs[2].root.visible = !hideHind;
        dragonRefs.legRigs[3].root.visible = !hideHind;
    }

    if (dragonRefs.customGlbMesh) {
        const customCol = dragonRefs.scaleMat.color.getHex();
        const bellyCol = dragonRefs.bellyMat.color.getHex();
        dragonRefs.customGlbMesh.traverse(n => {
            if (n.isMesh && n.material) {
                const role = (n.userData && n.userData.partRole) || 'scale';
                if (role === 'belly') {
                    n.material.color.setHex(bellyCol);
                    n.material.metalness = dragonRefs.bellyMat.metalness;
                    n.material.roughness = dragonRefs.bellyMat.roughness;
                } else if (role !== 'horn') {
                    n.material.color.setHex(customCol);
                    n.material.metalness = dragonRefs.scaleMat.metalness;
                    n.material.roughness = dragonRefs.scaleMat.roughness;
                }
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

    const evo = Player.evolution || {};
    const morphTier = stIdx === 0 ? 'proto' : (stIdx <= 2 ? 'juvenile' : (stIdx <= 4 ? 'adult' : 'titan'));
    syncProceduralMorphology(bodyPlan, morphTier, stIdx >= 4 ? evo.ascension : null, evo.bloodline);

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

function _animateDragonComaOrRest(dt, t, breath) {
    const br = dragonRefs.bodyRoot;
    const pelvis = dragonRefs.pelvisPivot;
    const thorax = dragonRefs.thoraxPivot;
    const neck1 = dragonRefs.neckPivot;
    const neck2 = dragonRefs.neckMidPivot;
    const head = dragonRefs.headGroup;
    const jaw = dragonRefs.jawPivot;

    if (Player.isComa) {
        br.rotation.z = THREE.MathUtils.lerp(br.rotation.z, 1.32, dt * 5);
        br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, 0.08, dt * 5);
        br.position.y = THREE.MathUtils.lerp(br.position.y, -0.42, dt * 5);
        pelvis.position.y = THREE.MathUtils.lerp(pelvis.position.y, 0.92, dt * 5);
        neck1.rotation.x = THREE.MathUtils.lerp(neck1.rotation.x, 0.32, dt * 4);
        neck2.rotation.x = THREE.MathUtils.lerp(neck2.rotation.x, 0.18, dt * 4);
        jaw.rotation.x = THREE.MathUtils.lerp(jaw.rotation.x, 0.22 + breath * 0.04, dt * 6);
        dragonRefs.legRigs.forEach((lr) => {
            lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, lr.isFore ? 0.5 : -0.4, dt * 5);
            lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, lr.isFore ? -0.3 : 0.4, dt * 5);
        });
        return true;
    }

    if (Player.isMountainDormant) {
        br.rotation.z = THREE.MathUtils.lerp(br.rotation.z, 0, dt * 4);
        br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, 0, dt * 4);
        pelvis.position.y = THREE.MathUtils.lerp(pelvis.position.y, 0.70, dt * 4);
        pelvis.rotation.set(0, 0, 0);
        thorax.rotation.set(0, 0, 0);
        neck1.rotation.set(0.35, 0, 0);
        neck2.rotation.set(0.25, 0, 0);
        head.rotation.set(-0.35, 0, 0);
        jaw.rotation.x = 0.02;
        return true;
    }

    if (Player.isResting) {
        br.rotation.z = THREE.MathUtils.lerp(br.rotation.z, 0, dt * 5);
        br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, 0, dt * 5);
        br.position.y = THREE.MathUtils.lerp(br.position.y, 0, dt * 5);
        pelvis.position.y = THREE.MathUtils.lerp(pelvis.position.y, 0.48 + breath * 0.025, dt * 5);
        pelvis.rotation.set(THREE.MathUtils.lerp(pelvis.rotation.x, 0.04, dt * 5), 0, 0);
        thorax.rotation.set(THREE.MathUtils.lerp(thorax.rotation.x, 0.06 - breath * 0.025, dt * 5), 0, 0);

        [dragonRefs.wingL, dragonRefs.wingR].forEach((w, wi) => {
            const side = wi === 0 ? 1 : -1;
            w.pivot.rotation.z = THREE.MathUtils.lerp(w.pivot.rotation.z, side * (0.42 + breath * 0.02), dt * 5);
            w.pivot.rotation.y = THREE.MathUtils.lerp(w.pivot.rotation.y, side * 1.24, dt * 5);
            w.pivot.rotation.x = THREE.MathUtils.lerp(w.pivot.rotation.x, -0.38, dt * 5);
            w.outerPivot.rotation.y = THREE.MathUtils.lerp(w.outerPivot.rotation.y, -side * 2.22, dt * 5);
            w.outerPivot.rotation.z = THREE.MathUtils.lerp(w.outerPivot.rotation.z, side * 0.40, dt * 5);
            w.outerPivot.rotation.x = THREE.MathUtils.lerp(w.outerPivot.rotation.x, 0.24, dt * 5);
            w.wristPivot.rotation.y = THREE.MathUtils.lerp(w.wristPivot.rotation.y, side * 2.42, dt * 5);
            w.wristPivot.rotation.z = THREE.MathUtils.lerp(w.wristPivot.rotation.z, -side * 0.78, dt * 5);
            w.wristPivot.rotation.x = THREE.MathUtils.lerp(w.wristPivot.rotation.x, -0.15, dt * 5);
        });

        dragonRefs.legRigs.forEach((lr) => {
            if (lr.isFore) {
                lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, 0.95, dt * 5);
                lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, -1.45, dt * 5);
                lr.paw.rotation.x = THREE.MathUtils.lerp(lr.paw.rotation.x, 0.50, dt * 5);
            } else {
                lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, -1.15, dt * 5);
                lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, 2.05, dt * 5);
                lr.ankle.rotation.x = THREE.MathUtils.lerp(lr.ankle.rotation.x, -1.45, dt * 5);
                lr.paw.rotation.x = THREE.MathUtils.lerp(lr.paw.rotation.x, 0.55, dt * 5);
            }
        });

        neck1.rotation.set(THREE.MathUtils.lerp(neck1.rotation.x, 0.42, dt * 4), THREE.MathUtils.lerp(neck1.rotation.y, 0.14, dt * 4), 0);
        neck2.rotation.set(THREE.MathUtils.lerp(neck2.rotation.x, 0.22, dt * 4), THREE.MathUtils.lerp(neck2.rotation.y, 0.10, dt * 4), 0);
        head.rotation.set(THREE.MathUtils.lerp(head.rotation.x, -0.38, dt * 4), THREE.MathUtils.lerp(head.rotation.y, -0.08, dt * 4), 0);
        jaw.rotation.x = THREE.MathUtils.lerp(jaw.rotation.x, 0.02 + Math.max(0, breath) * 0.02, dt * 6);
        dragonRefs.tailSegments.forEach((seg, idx) => {
            seg.rotation.y = THREE.MathUtils.lerp(seg.rotation.y, 0.26 + Math.sin(t * 1.1 - idx * 0.5) * 0.03, dt * 4);
            seg.rotation.x = THREE.MathUtils.lerp(seg.rotation.x, idx === 0 ? 0.14 : 0.02, dt * 4);
        });
        return true;
    }
    return false;
}

function _computeDragonActionEnvelopes(t) {
    let biteNeckX = 0, biteNeck2X = 0, biteHeadX = 0, biteJaw = 0;
    if (Player.animAttackTimer > 0) {
        const u = 1 - Math.min(1, Player.animAttackTimer / 0.35);
        if (u < 0.25) {
            const k = u / 0.25;
            biteNeckX = -0.22 * k; biteNeck2X = -0.14 * k; biteHeadX = -0.10 * k; biteJaw = 0.68 * k;
        } else if (u < 0.58) {
            const k = (u - 0.25) / 0.33;
            const snap = Math.sin(k * Math.PI * 0.5);
            biteNeckX = THREE.MathUtils.lerp(-0.22, 0.36, snap);
            biteNeck2X = THREE.MathUtils.lerp(-0.14, 0.20, snap);
            biteHeadX = THREE.MathUtils.lerp(-0.10, -0.12, snap);
            biteJaw = THREE.MathUtils.lerp(0.68, 0.03, Math.pow(k, 1.4));
        } else {
            const k = (u - 0.58) / 0.42;
            biteNeckX = THREE.MathUtils.lerp(0.36, 0, k);
            biteNeck2X = THREE.MathUtils.lerp(0.20, 0, k);
            biteHeadX = THREE.MathUtils.lerp(-0.12, 0, k);
            biteJaw = 0.03;
        }
    }

    let breathNeckX = 0, breathJaw = 0;
    if (Player.animBreathTimer > 0) {
        const u = 1 - Math.min(1, Player.animBreathTimer / 0.65);
        if (u < 0.20) {
            const k = u / 0.20;
            breathNeckX = -0.26 * k; breathJaw = 0.35 * k;
        } else if (u < 0.82) {
            const pulse = Math.sin((u - 0.20) * 28) * 0.04;
            breathNeckX = 0.14 + pulse; breathJaw = 0.68 + pulse;
        } else {
            const k = (u - 0.82) / 0.18;
            breathNeckX = THREE.MathUtils.lerp(0.14, 0, k);
            breathJaw = THREE.MathUtils.lerp(0.68, 0.04, k);
        }
    }

    let roarPitch = 0, roarNeckX = 0, roarJaw = 0, roarWingFlare = 0;
    if ((Player.animRoarTimer || 0) > 0) {
        const u = 1 - Math.min(1, Player.animRoarTimer / 0.70);
        const env = u < 0.20 ? (u / 0.20) : (u < 0.75 ? 1.0 : (1 - u) / 0.25);
        roarPitch = -0.26 * env; roarNeckX = -0.34 * env;
        roarJaw = (0.76 + Math.sin(t * 42) * 0.08) * env; roarWingFlare = 0.72 * env;
    }

    let wingAttackFlare = 0, wingAttackSweep = 0;
    if ((Player.animWingAttackTimer || 0) > 0) {
        const u = 1 - Math.min(1, Player.animWingAttackTimer / 0.55);
        if (u < 0.24) {
            const k = u / 0.24;
            wingAttackFlare = k; wingAttackSweep = 0.35 * k;
        } else if (u < 0.68) {
            const k = (u - 0.24) / 0.44;
            wingAttackFlare = 1.0;
            wingAttackSweep = THREE.MathUtils.lerp(0.35, -1.0, Math.sin(k * Math.PI * 0.5));
        } else {
            const k = (u - 0.68) / 0.32;
            wingAttackFlare = 1.0 - k;
            wingAttackSweep = THREE.MathUtils.lerp(-1.0, 0, k);
        }
    }

    let tailWhipYaw = 0, tailBodyYaw = 0;
    if ((Player.animTailTimer || 0) > 0) {
        const u = 1 - Math.min(1, Player.animTailTimer / 0.55);
        if (u < 0.22) {
            const k = u / 0.22;
            tailWhipYaw = 0.42 * k; tailBodyYaw = -0.18 * k;
        } else if (u < 0.68) {
            const k = (u - 0.22) / 0.46;
            const s = Math.sin(k * Math.PI * 0.5);
            tailWhipYaw = THREE.MathUtils.lerp(0.42, -0.58, s);
            tailBodyYaw = THREE.MathUtils.lerp(-0.18, 0.28, s);
        } else {
            const k = (u - 0.68) / 0.32;
            tailWhipYaw = THREE.MathUtils.lerp(-0.58, 0, k);
            tailBodyYaw = THREE.MathUtils.lerp(0.28, 0, k);
        }
    }

    let jumpCrouch = 0, jumpExtend = 0;
    if ((Player.animJumpTimer || 0) > 0) {
        const u = 1 - Math.min(1, Player.animJumpTimer / 0.45);
        if (u < 0.25) jumpCrouch = u / 0.25;
        else jumpExtend = Math.sin(((u - 0.25) / 0.75) * Math.PI);
    }

    return {
        biteNeckX, biteNeck2X, biteHeadX, biteJaw,
        breathNeckX, breathJaw,
        roarPitch, roarNeckX, roarJaw, roarWingFlare,
        wingAttackFlare, wingAttackSweep,
        tailWhipYaw, tailBodyYaw, jumpCrouch, jumpExtend
    };
}

function _animateDragonWingsAndLegs(dt, t, moveMag, breath, st, act, crouchFactor) {
    const lCrippled = Player.parts.lwing < Player.maxPartHp * 0.22;
    const rCrippled = Player.parts.rwing < Player.maxPartHp * 0.22;
    const diveBlend = Player.isFlying ? THREE.MathUtils.clamp((-Player.vy - 2.5) / 6.0, 0, 1) : 0;

    // Wing-State Controller: Default FURL; only unfurls for Flight, Wing Attack, Block, or Roar/Jump
    const wingState = Player.isFlying ? 'FLIGHT'
        : ((Player.animWingAttackTimer || 0) > 0 ? 'WING_ATTACK'
        : (Player.isBlocking ? 'BLOCK'
        : (((Player.animRoarTimer || 0) > 0 || (Player.animJumpTimer || 0) > 0) ? 'ROAR' : 'FURL')));
    st.wingState = wingState;
    st.wingUnfurl = THREE.MathUtils.lerp(st.wingUnfurl || 0, wingState === 'FURL' ? 0 : 1, dt * (wingState === 'FURL' ? 6 : 11));

    [dragonRefs.wingL, dragonRefs.wingR].forEach((w, wi) => {
        const side = wi === 0 ? 1 : -1;
        const crippled = wi === 0 ? lCrippled : rCrippled;
        if (wingState === 'FLIGHT') {
            const s = Math.sin(st.flapPhase), c = Math.cos(st.flapPhase);
            const upRecover = Math.max(0, c);
            const amp = crippled ? 0.28 : 1.0;

            const fPivZ = side * (0.12 + s * 0.62 * amp + act.jumpExtend * 0.25);
            const fPivY = side * (0.14 - c * 0.28 * amp);
            const fPivX = -0.10 - c * 0.24 * amp;
            const fOutZ = side * (s * 0.30 - upRecover * 0.28) * amp;
            const fOutY = -side * (0.10 + upRecover * 0.36 * amp);
            const fWriZ = side * (s * 0.24 - upRecover * 0.34) * amp;
            const fWriY = side * (0.08 + upRecover * 0.42 * amp);

            const dPivZ = side * (0.18 + Math.sin(t * 14) * 0.03), dPivY = side * 0.72, dPivX = -0.18;
            const dOutZ = side * -0.08, dOutY = -side * 0.62, dWriZ = side * 0.05, dWriY = side * 0.68;

            w.pivot.rotation.z = THREE.MathUtils.lerp(w.pivot.rotation.z, THREE.MathUtils.lerp(fPivZ, dPivZ, diveBlend), dt * 12);
            w.pivot.rotation.y = THREE.MathUtils.lerp(w.pivot.rotation.y, THREE.MathUtils.lerp(fPivY, dPivY, diveBlend), dt * 12);
            w.pivot.rotation.x = THREE.MathUtils.lerp(w.pivot.rotation.x, THREE.MathUtils.lerp(fPivX, dPivX, diveBlend), dt * 12);
            w.outerPivot.rotation.z = THREE.MathUtils.lerp(w.outerPivot.rotation.z, THREE.MathUtils.lerp(fOutZ, dOutZ, diveBlend), dt * 12);
            w.outerPivot.rotation.y = THREE.MathUtils.lerp(w.outerPivot.rotation.y, THREE.MathUtils.lerp(fOutY, dOutY, diveBlend), dt * 12);
            w.outerPivot.rotation.x = THREE.MathUtils.lerp(w.outerPivot.rotation.x, 0, dt * 12);
            w.wristPivot.rotation.z = THREE.MathUtils.lerp(w.wristPivot.rotation.z, THREE.MathUtils.lerp(fWriZ, dWriZ, diveBlend), dt * 12);
            w.wristPivot.rotation.y = THREE.MathUtils.lerp(w.wristPivot.rotation.y, THREE.MathUtils.lerp(fWriY, dWriY, diveBlend), dt * 12);
            w.wristPivot.rotation.x = THREE.MathUtils.lerp(w.wristPivot.rotation.x, 0, dt * 12);
        } else if (wingState === 'BLOCK') {
            w.pivot.rotation.z = THREE.MathUtils.lerp(w.pivot.rotation.z, side * 0.14, dt * 12);
            w.pivot.rotation.y = THREE.MathUtils.lerp(w.pivot.rotation.y, side * -0.45, dt * 12);
            w.pivot.rotation.x = THREE.MathUtils.lerp(w.pivot.rotation.x, 0.15, dt * 12);
            w.outerPivot.rotation.y = THREE.MathUtils.lerp(w.outerPivot.rotation.y, -side * 0.72, dt * 12);
            w.outerPivot.rotation.z = THREE.MathUtils.lerp(w.outerPivot.rotation.z, side * 0.18, dt * 12);
            w.outerPivot.rotation.x = THREE.MathUtils.lerp(w.outerPivot.rotation.x, 0.12, dt * 12);
            w.wristPivot.rotation.y = THREE.MathUtils.lerp(w.wristPivot.rotation.y, side * 0.35, dt * 12);
            w.wristPivot.rotation.z = THREE.MathUtils.lerp(w.wristPivot.rotation.z, -side * 0.55, dt * 12);
            w.wristPivot.rotation.x = THREE.MathUtils.lerp(w.wristPivot.rotation.x, 0.08, dt * 12);
        } else if (wingState === 'WING_ATTACK') {
            const uf = act.wingAttackFlare, sw = act.wingAttackSweep;
            w.pivot.rotation.z = THREE.MathUtils.lerp(w.pivot.rotation.z, side * (0.58 - uf * 0.44), dt * 16);
            w.pivot.rotation.y = THREE.MathUtils.lerp(w.pivot.rotation.y, side * (1.18 * (1 - uf) + sw * 0.72), dt * 16);
            w.pivot.rotation.x = THREE.MathUtils.lerp(w.pivot.rotation.x, -0.36 * (1 - uf) + 0.12 * uf, dt * 16);
            w.outerPivot.rotation.y = THREE.MathUtils.lerp(w.outerPivot.rotation.y, -side * (2.15 * (1 - uf) + 0.15 * uf), dt * 16);
            w.outerPivot.rotation.z = THREE.MathUtils.lerp(w.outerPivot.rotation.z, side * (0.42 * (1 - uf) + 0.15 * uf), dt * 16);
            w.outerPivot.rotation.x = THREE.MathUtils.lerp(w.outerPivot.rotation.x, 0.24 * (1 - uf), dt * 16);
            w.wristPivot.rotation.y = THREE.MathUtils.lerp(w.wristPivot.rotation.y, side * (2.38 * (1 - uf) + 0.10 * uf), dt * 16);
            w.wristPivot.rotation.z = THREE.MathUtils.lerp(w.wristPivot.rotation.z, -side * (0.72 * (1 - uf)), dt * 16);
            w.wristPivot.rotation.x = THREE.MathUtils.lerp(w.wristPivot.rotation.x, -0.15 * (1 - uf), dt * 16);
        } else {
            const flare = Math.min(1, Math.max(act.roarWingFlare, act.jumpExtend));
            const cDrop = crippled ? -0.35 : 0;
            const crouchTuck = crouchFactor * 0.14;
            w.pivot.rotation.z = THREE.MathUtils.lerp(w.pivot.rotation.z, side * (0.58 + breath * 0.02 - flare * 0.12 + cDrop - crouchTuck), dt * 7);
            w.pivot.rotation.y = THREE.MathUtils.lerp(w.pivot.rotation.y, side * (1.18 - flare * 0.92 + crouchTuck * 0.4), dt * 7);
            w.pivot.rotation.x = THREE.MathUtils.lerp(w.pivot.rotation.x, -0.36 + flare * 0.30, dt * 7);
            w.outerPivot.rotation.y = THREE.MathUtils.lerp(w.outerPivot.rotation.y, -side * (2.15 - flare * 1.85), dt * 7);
            w.outerPivot.rotation.z = THREE.MathUtils.lerp(w.outerPivot.rotation.z, side * (0.42 - flare * 0.28 + cDrop * 0.4), dt * 7);
            w.outerPivot.rotation.x = THREE.MathUtils.lerp(w.outerPivot.rotation.x, 0.24 * (1 - flare), dt * 7);
            w.wristPivot.rotation.y = THREE.MathUtils.lerp(w.wristPivot.rotation.y, side * (2.38 - flare * 2.05), dt * 7);
            w.wristPivot.rotation.z = THREE.MathUtils.lerp(w.wristPivot.rotation.z, -side * (0.72 - flare * 0.65), dt * 7);
            w.wristPivot.rotation.x = THREE.MathUtils.lerp(w.wristPivot.rotation.x, -0.15 * (1 - flare), dt * 7);
        }
    });

    if (dragonRefs.morphHooks && dragonRefs.morphHooks.extraWings.length > 0) {
        dragonRefs.morphHooks.extraWings.forEach(({ pivot, side }) => {
            if (wingState === 'FLIGHT') {
                const s2 = Math.sin(st.flapPhase - 0.55);
                pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, side * (0.08 + s2 * 0.52), dt * 12);
                pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, side * 0.25, dt * 12);
            } else if (wingState === 'BLOCK') {
                pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, side * 0.16, dt * 10);
                pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, side * -0.32, dt * 10);
            } else if (wingState === 'WING_ATTACK') {
                pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, side * 0.22, dt * 14);
                pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, side * act.wingAttackSweep * 0.55, dt * 14);
            } else {
                const flare = Math.min(1, Math.max(act.roarWingFlare, act.jumpExtend));
                pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, side * (0.50 + breath * 0.02), dt * 7);
                pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, side * (1.22 - flare * 0.85), dt * 7);
            }
        });
    }

    const walkOffsets = [Math.PI * 0.5, Math.PI * 1.5, 0.0, Math.PI];
    const gallopOffsets = [Math.PI * 1.0, Math.PI * 1.28, 0.0, Math.PI * 0.28];

    dragonRefs.legRigs.forEach((lr, idx) => {
        if (Player.isFlying) {
            if (lr.isFore) {
                lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, 0.72, dt * 7);
                lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, -1.65, dt * 7);
                lr.paw.rotation.x = THREE.MathUtils.lerp(lr.paw.rotation.x, 0.75, dt * 7);
            } else {
                lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, 0.65, dt * 7);
                lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, 0.45, dt * 7);
                lr.ankle.rotation.x = THREE.MathUtils.lerp(lr.ankle.rotation.x, -0.85, dt * 7);
                lr.paw.rotation.x = THREE.MathUtils.lerp(lr.paw.rotation.x, 0.55, dt * 7);
            }
            return;
        }

        const cFlex = crouchFactor * 0.45 + act.jumpCrouch * 0.40 - act.jumpExtend * 0.35;
        let rootRx = lr.isFore ? (0.26 + cFlex * 0.4) : (-0.45 - cFlex * 0.4);
        let midRx = lr.isFore ? (-0.54 - cFlex * 0.75) : (0.95 + cFlex * 0.85);
        let ankleRx = lr.isFore ? 0 : (-0.68 - cFlex * 0.55);
        let pawRx = lr.isFore ? (0.28 + cFlex * 0.35) : (0.18 + cFlex * 0.15);

        if (moveMag > 0.08) {
            const offset = THREE.MathUtils.lerp(walkOffsets[idx], gallopOffsets[idx], st.gaitBlend);
            const s = Math.sin(st.walkPhase + offset);
            const amp = (0.36 + st.gaitBlend * 0.20) * moveMag;
            const swingLift = Math.max(0, s) * moveMag;
            const stanceLoad = Math.max(0, -s) * moveMag;

            rootRx += -s * amp;
            if (lr.isFore) {
                midRx += -swingLift * 0.65 - stanceLoad * 0.16;
                pawRx += swingLift * 0.42 + s * amp * 0.65;
            } else {
                midRx += swingLift * 0.72 + stanceLoad * 0.18;
                ankleRx += -swingLift * 0.52 - stanceLoad * 0.14;
                pawRx += swingLift * 0.38 + s * amp * 0.55;
            }
        }

        lr.root.rotation.x = THREE.MathUtils.lerp(lr.root.rotation.x, rootRx, dt * 14);
        lr.mid.rotation.x = THREE.MathUtils.lerp(lr.mid.rotation.x, midRx, dt * 14);
        if (lr.ankle) lr.ankle.rotation.x = THREE.MathUtils.lerp(lr.ankle.rotation.x, ankleRx, dt * 14);
        lr.paw.rotation.x = THREE.MathUtils.lerp(lr.paw.rotation.x, pawRx, dt * 14);
    });
}

function _animateDragonHeadAndTail(dt, t, moveMag, breath, st, act, crouchFactor) {
    const neck1 = dragonRefs.neckPivot;
    const neck2 = dragonRefs.neckMidPivot;
    const head = dragonRefs.headGroup;
    const jaw = dragonRefs.jawPivot;

    const rudderYaw = THREE.MathUtils.clamp(-st.yawVel * 0.14, -0.35, 0.35);
    dragonRefs.tailSegments.forEach((seg, idx) => {
        const waveAmp = Player.isFlying ? 0.06 : (0.10 + moveMag * 0.10);
        const waveFreq = Player.isFlying ? 3.2 : (2.6 + moveMag * 3.0);
        const seqWhip = act.tailWhipYaw * Math.sin((1.0 - idx * 0.08) * Math.PI * 0.5);
        const targetY = Math.sin(t * waveFreq - idx * 0.68) * waveAmp + rudderYaw * (0.25 + idx * 0.12) + seqWhip;
        const gallopSagittal = Player.isFlying
            ? (Math.sin(st.flapPhase - idx * 0.5) * 0.05)
            : (Math.sin(st.walkPhase - idx * 0.55) * 0.12 * st.gaitBlend * moveMag);
        seg.rotation.y = THREE.MathUtils.lerp(seg.rotation.y, targetY, dt * 14);
        seg.rotation.x = THREE.MathUtils.lerp(seg.rotation.x, (idx === 0 ? 0.06 : -0.02) + gallopSagittal + crouchFactor * 0.05, dt * 10);
    });

    const lookYaw = THREE.MathUtils.clamp(st.yawVel * 0.18, -0.45, 0.45);
    const idleScanYaw = (moveMag < 0.08 && !Player.isFlying) ? Math.sin(t * 0.85) * 0.14 : 0;
    const gallopCant = (!Player.isFlying && moveMag > 0.08) ? Math.sin(st.walkPhase - 0.5) * 0.10 * st.gaitBlend * moveMag : 0;

    const targetNeck1X = (crouchFactor * 0.25) + gallopCant + act.biteNeckX + act.breathNeckX + act.roarNeckX - breath * 0.025;
    const targetNeck2X = (-crouchFactor * 0.18) - gallopCant * 0.6 + act.biteNeck2X + act.roarNeckX * 0.4 + breath * 0.02;
    const targetHeadX = -(targetNeck1X + targetNeck2X) * 0.55 + act.biteHeadX - act.roarNeckX * 0.35;

    neck1.rotation.x = THREE.MathUtils.lerp(neck1.rotation.x, targetNeck1X, dt * 12);
    neck1.rotation.y = THREE.MathUtils.lerp(neck1.rotation.y, (lookYaw + idleScanYaw) * 0.55, dt * 8);
    neck2.rotation.x = THREE.MathUtils.lerp(neck2.rotation.x, targetNeck2X, dt * 12);
    neck2.rotation.y = THREE.MathUtils.lerp(neck2.rotation.y, (lookYaw + idleScanYaw) * 0.45, dt * 8);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, targetHeadX, dt * 12);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, lookYaw * 0.35 + idleScanYaw * 0.4, dt * 10);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, -Player.roll * 0.65, dt * 10);

    const targetJaw = Math.max(0.03 + Math.max(0, breath) * 0.025, act.biteJaw, act.breathJaw, act.roarJaw);
    jaw.rotation.x = THREE.MathUtils.lerp(jaw.rotation.x, targetJaw, dt * 18);

    if (dragonRefs.brows && dragonRefs.brows.length === 2) {
        const snarl = (Player.animAttackTimer > 0 || Player.animBreathTimer > 0 || (Player.animRoarTimer || 0) > 0) ? 0.28 : 0;
        dragonRefs.brows[0].rotation.z = THREE.MathUtils.lerp(dragonRefs.brows[0].rotation.z, 0.18 + snarl, dt * 12);
        dragonRefs.brows[1].rotation.z = THREE.MathUtils.lerp(dragonRefs.brows[1].rotation.z, -0.18 - snarl, dt * 12);
    }

    const hooks = dragonRefs.morphHooks;
    if (hooks) {
        if (hooks.extraTail && hooks.extraTail.length > 0) {
            const baseIdx = dragonRefs.tailSegments.length;
            hooks.extraTail.forEach((seg, ei) => {
                const idx = baseIdx + ei;
                const waveAmp = Player.isFlying ? 0.07 : (0.13 + moveMag * 0.13);
                const waveFreq = Player.isFlying ? 3.2 : (2.8 + moveMag * 3.2);
                const targetY = Math.sin(t * waveFreq - idx * 0.68) * waveAmp + rudderYaw * 0.22;
                seg.rotation.y = THREE.MathUtils.lerp(seg.rotation.y, targetY, dt * 14);
                seg.rotation.x = THREE.MathUtils.lerp(seg.rotation.x, Math.sin(t * 2.2 - idx * 0.5) * 0.03, dt * 10);
            });
        }
        if (hooks.hydraNecks && hooks.hydraNecks.length > 0) {
            hooks.hydraNecks.forEach((hn, hi) => {
                const ph = (hi + 1) * 1.35;
                hn.neck1.rotation.x = THREE.MathUtils.lerp(hn.neck1.rotation.x, targetNeck1X + Math.sin(t * 1.9 + ph) * 0.08, dt * 10);
                hn.neck1.rotation.y = THREE.MathUtils.lerp(hn.neck1.rotation.y, hn.baseYaw + Math.sin(t * 1.1 + ph) * 0.12, dt * 8);
                hn.neck2.rotation.x = THREE.MathUtils.lerp(hn.neck2.rotation.x, targetNeck2X + Math.cos(t * 2.1 + ph) * 0.06, dt * 10);
                hn.head.rotation.x = THREE.MathUtils.lerp(hn.head.rotation.x, targetHeadX * 0.8, dt * 10);
                hn.jaw.rotation.x = THREE.MathUtils.lerp(hn.jaw.rotation.x, Math.max(0.04 + Math.max(0, Math.sin(t * 2.4 + ph)) * 0.08, targetJaw * 0.85), dt * 16);
            });
        }
        if (hooks.soulCore) {
            hooks.soulCore.rotation.y += dt * 1.8;
            hooks.soulCore.scale.setScalar(1.0 + Math.sin(t * 4.5) * 0.14);
        }
    }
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
            isWingAttacking: (Player.animWingAttackTimer || 0) > 0,
            isRoaring: (Player.animRoarTimer || 0) > 0 || (Player.animJumpTimer || 0) > 0,
            isBlocking: !!Player.isBlocking,
            isTailSweeping: (Player.animTailTimer || 0) > 0,
            isResting: Player.isResting,
            isComa: Player.isComa,
            isSprinting: sprinting,
            isCrouching: Player.isCrouching,
            vy: Player.vy,
            roll: Player.roll,
            growth: Player.growth
        }, dt, 0);
    }

    const st = dragonRefs.animState || (dragonRefs.animState = { walkPhase: 0, flapPhase: 0, breathPhase: 0, prevYaw: Player.yaw, yawVel: 0, gaitBlend: 0 });
    const massScale = 0.72 + Player.growth * 0.75;
    const freqScale = 1 / Math.sqrt(massScale);

    let dYaw = Player.yaw - st.prevYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    st.prevYaw = Player.yaw;
    st.yawVel = THREE.MathUtils.lerp(st.yawVel, THREE.MathUtils.clamp(dYaw / Math.max(0.001, dt), -4, 4), dt * 8);

    const targetGait = (sprinting && moveMag > 0.35 && !Player.isCrouching) ? 1.0 : 0.0;
    st.gaitBlend = THREE.MathUtils.lerp(st.gaitBlend, targetGait, dt * 6);

    const strideFreq = (Player.isCrouching ? 5.2 : (6.8 + st.gaitBlend * 4.4)) * freqScale;
    if (!Player.isFlying && moveMag > 0.08 && !Player.isResting && !Player.isComa) {
        st.walkPhase = (st.walkPhase + dt * strideFreq * (0.45 + 0.55 * moveMag)) % (Math.PI * 2);
    }
    const flapFreq = ((sprinting ? 8.2 : 5.8) + Math.max(0, Player.vy) * 0.25) * freqScale;
    if (Player.isFlying) st.flapPhase = (st.flapPhase + dt * flapFreq) % (Math.PI * 2);

    const breathFreq = (Player.isResting ? 1.35 : (sprinting || Player.isFlying ? 3.2 : 1.9)) * freqScale;
    st.breathPhase = (st.breathPhase + dt * breathFreq) % (Math.PI * 2);
    const breath = Math.sin(st.breathPhase);

    if (_animateDragonComaOrRest(dt, t, breath)) return;

    const act = _computeDragonActionEnvelopes(t);
    const br = dragonRefs.bodyRoot;
    const pelvis = dragonRefs.pelvisPivot;
    const thorax = dragonRefs.thoraxPivot;
    const bodyPlan = (Player.evolution && Player.evolution.bodyPlan) || 'PROTO';
    const isLegless = ['GUIVRE', 'AMPHIPTERE'].includes(bodyPlan);
    const crouchFactor = (Player.isCrouching && !Player.isFlying) ? 1.0 : 0.0;
    const basePelvisY = isLegless ? 0.58 : (1.04 - crouchFactor * 0.28 - act.jumpCrouch * 0.22 + act.jumpExtend * 0.14);

    let pelvisPitch = 0, pelvisRoll = 0, pelvisBob = 0;
    let thoraxPitch = 0, thoraxRoll = 0, thoraxYaw = 0;

    if (Player.isFlying) {
        pelvisBob = -Math.sin(st.flapPhase - 0.55) * 0.22;
        pelvisPitch = THREE.MathUtils.clamp(-Player.vy * 0.042, -0.36, 0.38) + Math.cos(st.flapPhase) * 0.04;
        thoraxPitch = -Math.cos(st.flapPhase - 0.4) * 0.06 + act.roarPitch * 0.5;
    } else if (moveMag > 0.08) {
        pelvisBob = Math.abs(Math.sin(st.walkPhase * 2)) * 0.055 * (1 - st.gaitBlend) * moveMag + Math.sin(st.walkPhase) * 0.11 * st.gaitBlend * moveMag;
        pelvisPitch = Math.sin(st.walkPhase) * 0.16 * st.gaitBlend * moveMag;
        thoraxPitch = -Math.sin(st.walkPhase - 0.4) * 0.18 * st.gaitBlend * moveMag + act.roarPitch;
        pelvisRoll = Math.sin(st.walkPhase) * 0.045 * (1 - st.gaitBlend) * moveMag;
        thoraxRoll = -pelvisRoll * 0.85;
        thoraxYaw = Math.cos(st.walkPhase) * 0.05 * (1 - st.gaitBlend) * moveMag + act.tailBodyYaw;
    } else {
        pelvisBob = breath * 0.018;
        thoraxPitch = breath * 0.028 + act.roarPitch;
        thoraxYaw = act.tailBodyYaw;
    }

    br.rotation.z = Player.roll;
    br.rotation.x = THREE.MathUtils.lerp(br.rotation.x, 0, dt * 8);
    br.position.y = THREE.MathUtils.lerp(br.position.y, 0, dt * 8);
    pelvis.position.y = THREE.MathUtils.lerp(pelvis.position.y, basePelvisY + pelvisBob, dt * 12);
    pelvis.rotation.set(
        THREE.MathUtils.lerp(pelvis.rotation.x, pelvisPitch + crouchFactor * 0.08, dt * 10),
        THREE.MathUtils.lerp(pelvis.rotation.y, act.tailBodyYaw * 0.5, dt * 12),
        THREE.MathUtils.lerp(pelvis.rotation.z, pelvisRoll, dt * 10)
    );
    thorax.rotation.set(
        THREE.MathUtils.lerp(thorax.rotation.x, thoraxPitch + crouchFactor * 0.10, dt * 10),
        THREE.MathUtils.lerp(thorax.rotation.y, thoraxYaw, dt * 12),
        THREE.MathUtils.lerp(thorax.rotation.z, thoraxRoll, dt * 10)
    );

    _animateDragonWingsAndLegs(dt, t, moveMag, breath, st, act, crouchFactor);
    _animateDragonHeadAndTail(dt, t, moveMag, breath, st, act, crouchFactor);
}


