/* ============================================================================
 * SCALES OF RUIN: VEGGIE-PEG HUMANOID ACTORS (Board-Game Pegs + Arm Handles)
 * ============================================================================ */

function createPegMesh(typeKey, arch, opts = {}) {
    const g = new THREE.Group();
    const isArmored = arch && (arch.faction === 'SILVERLANCE' || arch.faction === 'VAELGARD' || arch.faction === 'SILVER_BOLT');
    const tunicCol = (arch && arch.color) || 0x94a3b8;
    const bodyMat = new THREE.MeshStandardMaterial({
        color: tunicCol,
        roughness: isArmored ? 0.42 : 0.68,
        metalness: isArmored ? 0.52 : 0.12,
        flatShading: true
    });
    const skinMat = new THREE.MeshStandardMaterial({
        color: (arch && arch.isBoss) ? 0xfef08a : 0xfde68a,
        roughness: 0.55,
        flatShading: true
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, flatShading: true });

    // Classic turned wooden/board-game peg silhouette (tapered cylinder + spherical head)
    const pegRoot = new THREE.Group();
    g.add(pegRoot);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 10), trimMat);
    baseRim.position.y = 0.07;
    baseRim.castShadow = true;
    pegRoot.add(baseRim);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.92, 10), bodyMat);
    torso.position.y = 0.60;
    torso.castShadow = true;
    pegRoot.add(torso);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.10, 10), trimMat);
    collar.position.y = 1.06;
    pegRoot.add(collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), skinMat);
    head.position.y = 1.32;
    head.castShadow = true;
    pegRoot.add(head);

    // Simple peg eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.08, 0.08].forEach(ex => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.04), eyeMat);
        eye.position.set(ex, 1.34, 0.23);
        pegRoot.add(eye);
    });

    // Faction headgear (knight helm, mage hat, bandit hood, crown for bosses)
    if (arch && arch.isBoss) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 5), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25 }));
        crown.position.y = 1.62;
        pegRoot.add(crown);
    } else if (arch && arch.isMagic) {
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.48, 8), bodyMat);
        hat.position.y = 1.68;
        pegRoot.add(hat);
    } else if (isArmored) {
        const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.24, 8), bodyMat);
        helm.position.y = 1.44;
        pegRoot.add(helm);
    }

    // Floating VeggieTales-style arm handles (no arms, floating spherical/cube hands)
    const handleL = new THREE.Group();
    handleL.position.set(-0.40, 0.72, 0.14);
    const handOrbL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), skinMat);
    handleL.add(handOrbL);
    pegRoot.add(handleL);

    const handleR = new THREE.Group();
    handleR.position.set(0.40, 0.72, 0.14);
    const handOrbR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), skinMat);
    handleR.add(handOrbR);
    pegRoot.add(handleR);

    // Attach held weapon / shield / cargo directly to floating handles
    if (arch) {
        const wepMat = new THREE.MeshStandardMaterial({ color: arch.isMagic ? 0xc084fc : 0xe2e8f0, metalness: 0.7, roughness: 0.3 });
        if (arch.behavior === 'RANGED' && !arch.isMagic) {
            const bow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), trimMat);
            bow.position.set(0, 0, 0.18);
            handleR.add(bow);
        } else {
            const wep = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 0.10), wepMat);
            wep.position.set(0, 0.35, 0.18);
            wep.rotation.x = 0.42;
            handleR.add(wep);
        }

        if ((arch.faction === 'SILVERLANCE' || arch.faction === 'VAELGARD') && arch.behavior !== 'RANGED') {
            const shield = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.64, 0.48), bodyMat);
            shield.position.set(-0.08, 0.05, 0.14);
            handleL.add(shield);
        }

        if (arch.gold >= 30) {
            const goldSack = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.3 }));
            goldSack.position.set(0, -0.05, 0.16);
            handleL.add(goldSack);
        }

        if (arch.behavior === 'SCOUT') {
            const coneGeo = new THREE.CircleGeometry(28, 12, Math.PI * 0.5 - 0.55, 1.1);
            coneGeo.rotateX(-Math.PI / 2);
            const coneMat = new THREE.MeshBasicMaterial({
                color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false
            });
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.position.y = 0.18;
            g.add(cone);
        }
    }

    if (opts.scale) g.scale.setScalar(opts.scale);
    else if (arch && arch.scale) g.scale.setScalar(arch.scale);

    g.userData.pegRig = { pegRoot, handleL, handleR, isPeg: true };
    return g;
}

function animatePegActor(mesh, moveMag, isAttacking, seed = 0) {
    const rig = mesh && mesh.userData && mesh.userData.pegRig;
    if (!rig) return;
    const t = performance.now() * 0.001 + seed;
    const hop = moveMag > 0.08 ? Math.abs(Math.sin(t * 9.5)) * 0.16 * moveMag : Math.sin(t * 2.4) * 0.02;
    const tilt = moveMag > 0.08 ? Math.sin(t * 9.5) * 0.10 * moveMag : 0;
    rig.pegRoot.position.y = hop;
    rig.pegRoot.rotation.z = tilt;
    rig.handleL.position.y = 0.72 + Math.sin(t * 5.0) * 0.04;
    rig.handleR.position.y = 0.72 + Math.cos(t * 5.0) * 0.04;
    rig.handleR.rotation.x = isAttacking ? -1.15 : (moveMag > 0.08 ? Math.sin(t * 9.5) * 0.35 : 0);
}
