/* ============================================================================
 * SCALES OF RUIN: MAIN LOOP, PHYSICS, CAMERA & INPUT BINDINGS
 * ============================================================================ */

function initThreeScene() {
    const container = document.getElementById('game-canvas-container');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x131926);
    scene.fog = new THREE.FogExp2(0x161e2e, 0.0014);

    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 24000);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.id = 'three-canvas';
    container.appendChild(renderer.domElement);

    clock = new THREE.Clock();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x292524, 0.65);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfef08a, 1.15);
    sunLight.position.set(-140, 220, -110);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 650;
    const d = 280;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    buildTerrainAndLandmarks();
    buildDragonModel();
    spawnInitialEcosystem();
    if (typeof AssetForge !== 'undefined') {
        AssetForge.init().then(() => {
            Object.keys(AssetForge.cache).forEach(sid => AssetForge.hotSwapLiveModels(sid));
        });
    }

    window.addEventListener('resize', onWindowResize);
    setupInputHandlers();
}

function updatePlayer(dt) {
    if (!gameStarted || Player.isDead) return;

    if (Player.isHatching) {
        Player.eggShakeTimer = Math.max(0, Player.eggShakeTimer - dt);
        Player.y = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
        animateDragonRig(dt, 0, false);
        return;
    }

    Player.cdBite = Math.max(0, Player.cdBite - dt);
    Player.cdBreath = Math.max(0, Player.cdBreath - dt);
    Player.cdTail = Math.max(0, Player.cdTail - dt);
    Player.cdRoar = Math.max(0, Player.cdRoar - dt);
    Player.cdWing = Math.max(0, (Player.cdWing || 0) - dt);
    Player.scentTimer = Math.max(0, Player.scentTimer - dt);
    Player.animAttackTimer = Math.max(0, Player.animAttackTimer - dt);
    Player.animBreathTimer = Math.max(0, Player.animBreathTimer - dt);
    Player.animTailTimer = Math.max(0, (Player.animTailTimer || 0) - dt);
    Player.animRoarTimer = Math.max(0, (Player.animRoarTimer || 0) - dt);
    Player.animJumpTimer = Math.max(0, (Player.animJumpTimer || 0) - dt);
    Player.animWingAttackTimer = Math.max(0, (Player.animWingAttackTimer || 0) - dt);
    if (Player.isFlying && Player.isBlocking) Player.isBlocking = false;

    // Diet gradual decay
    Player.diet.protein = Math.max(0, Player.diet.protein - dt * 0.16);
    Player.diet.vitality = Math.max(0, Player.diet.vitality - dt * 0.16);
    Player.diet.essence = Math.max(0, Player.diet.essence - dt * 0.14);

    // Deity Manifestation Essence Upkeep
    if (Player.isManifested) {
        Player.mana = Math.max(0, Player.mana - 1.2 * dt);
        if (Player.mana <= 0) {
            Player.isManifested = false;
            applyDragonAppearance();
            logEvent('⚠️ Essence depleted! Reverted to Feral Form.', 'text-purple-300');
        }
    }

    // Geothermal Hoard & Mobile Belly Comfort
    Player.thermalComfort = calculateThermalComfort();
    const wellWarmed = Player.thermalComfort >= 0.80;
    const coldStiffened = Player.isResting && Math.hypot(Player.x + 175, Player.z + 175) < 36 && Player.thermalComfort < 0.35;
    const hungerDrainMult = (Player.isResting && wellWarmed) ? 0.25 : 1.0;

    const onOcean = typeof getTerrainType === 'function' && getTerrainType(Player.x, Player.z) === 'OCEAN';
    Player.hunger = Math.max(0, Player.hunger - dt * 0.30 * hungerDrainMult);
    Player.thirst = Math.max(0, Player.thirst - dt * 0.38 * hungerDrainMult * (onOcean ? 1.35 : 1.0));
    if (Player.hunger <= 0 || Player.thirst <= 0) {
        Player.parts.core -= dt * 1.1;
        if (Player.parts.core <= -40) triggerPlayerDeath('Succumbed to starvation and dehydration.');
    }

    if (Player.bleedRate > 0) {
        Player.parts.core -= Player.bleedRate * dt;
        Player.bleedRate = Math.max(0, Player.bleedRate - dt * 0.12);
    }

    if (Player.isComa) {
        Player.comaTimer -= dt;
        const fatalThreshold = -(35 + Player.skills.toughness * 2.2);
        if (Player.parts.core <= fatalThreshold) {
            triggerPlayerDeath('Bled out while unconscious in a Recovery Coma.');
            return;
        }
        if (Player.comaTimer <= 0) {
            Player.isComa = false;
            Player.parts.core = Math.max(12, Player.parts.core);
            Player.parts.head = Math.max(12, Player.parts.head);
            document.getElementById('damage-vignette').style.opacity = '0';
            logEvent('🔥 You claw back to consciousness, scarred and tougher!', 'text-amber-300');
        }
        const gy = Math.max(WATER_LEVEL, getTerrainHeight(Player.x, Player.z));
        Player.y = THREE.MathUtils.lerp(Player.y, gy, dt * 6);
        animateDragonRig(dt, 0, false);
        return;
    }

    if (Player.isResting) {
        const dNest = Math.hypot(Player.x + 175, Player.z + 175);
        let shrineHealMult = 1.0;
        ['oakhaven', 'millford'].forEach(sid => {
            const lm = LANDMARKS.find(l => l.id === sid);
            const s = WorldState.settlements[sid];
            if (lm && Math.hypot(Player.x - lm.x, Player.z - lm.z) < 45) {
                if (s.state === 'SANCTUARY' || s.state === 'CURSED') shrineHealMult = Math.max(shrineHealMult, 3.0);
                if (s.custodians > 0) shrineHealMult *= 2.0;
            }
        });
        const nearAncestral = WorldState.ancestralSites.some(site => Math.hypot(Player.x - site.x, Player.z - site.z) < 38);
        const feralHealBonus = !Player.isManifested ? 1.25 : 1.0;
        const dietHealMult = getDietStatus().healMult;
        // Biological Lock at Stage IV+: elder dragon scales no longer regenerate biologically! Must Patch with Gold/Metals.
        if (Player.stageIdx < 3) {
            const healMult = (nearAncestral ? 3.5 : (shrineHealMult > 1.0 ? shrineHealMult : (dNest < 34 ? 2.5 : 1.0))) * feralHealBonus * dietHealMult * hoardBonus;
            const healAmt = (4.5 + Player.growth * 10) * healMult * dt;
            for (const k in Player.parts) {
                Player.parts[k] = Math.min(Player.maxPartHp, Player.parts[k] + healAmt);
            }
        }
        const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { manaRegenMult: 1.0 };
        const stamRegenMult = wellWarmed ? 1.25 : (coldStiffened ? 0.85 : 1.0);
        Player.stamina = Math.min(Player.maxStamina, Player.stamina + 28 * stamRegenMult * dt);
        Player.mana = Math.min(Player.maxMana, Player.mana + 22 * hoardBonus * stamRegenMult * mods.manaRegenMult * dt);
    } else {
        if (Player.stageIdx < 3 && Player.hunger > 25 && Player.thirst > 25) {
            const passiveMult = getDietStatus().healMult * (!Player.isManifested ? 1.2 : 1.0);
            for (const k in Player.parts) {
                Player.parts[k] = Math.min(Player.maxPartHp, Player.parts[k] + 0.65 * passiveMult * dt);
            }
        }
        if (!Player.isManifested) {
            const mods = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { manaRegenMult: 1.0 };
            const warmManaMult = wellWarmed ? 1.25 : 1.0;
            Player.mana = Math.min(Player.maxMana, Player.mana + 8.5 * warmManaMult * mods.manaRegenMult * dt);
        }
    }

    let moveFwd = 0, moveSide = 0;
    if (Keys['KeyW'] || Keys['ArrowUp']) moveFwd += 1;
    if (Keys['KeyS'] || Keys['ArrowDown']) moveFwd -= 1;
    if (Keys['KeyA'] || Keys['ArrowLeft']) moveSide -= 1;
    if (Keys['KeyD'] || Keys['ArrowRight']) moveSide += 1;

    if (TouchInput.active) {
        moveSide += TouchInput.joyX;
        moveFwd -= TouchInput.joyY;
    }

    const inputMag = Math.min(1, Math.hypot(moveFwd, moveSide));
    if (inputMag > 0.08 && Player.isResting) Player.isResting = false;

    const modsMove = typeof getDragonBodyModifiers === 'function' ? getDragonBodyModifiers() : { flightMult: 1.0, groundMult: 1.0 };
    const sprinting = (Keys['ShiftLeft'] || Keys['ShiftRight'] || TouchInput.sprint) && Player.stamina > 3;
    const wingSkillBonus = 1 + (Player.skills.wings - 1) * 0.025;
    const zephyrBonus = Player.equippedHide === 'skymembrane' ? 1.30 : 1.0;
    const clawPenalty = Player.parts.claws < Player.maxPartHp * 0.25 && !Player.isFlying ? 0.6 : 1.0;

    let baseSpeed = Player.isFlying ? (16.5 * zephyrBonus * modsMove.flightMult) : ((Player.isCrouching ? 5.6 : 9.5) * modsMove.groundMult);
    if (Player.isBlocking && !Player.isFlying) baseSpeed *= 0.45;
    baseSpeed *= wingSkillBonus * clawPenalty * getActiveShadeAuraBonuses().speedMult * (1 - getArmorWeightPenalty());
    if (sprinting && inputMag > 0.1) {
        baseSpeed *= 1.48;
        const drain = Player.isFlying && Player.equippedHide === 'skymembrane' ? 8 : 12;
        Player.stamina = Math.max(0, Player.stamina - drain * dt);
        Player.skills.wings = Math.min(50, Player.skills.wings + 0.09 * dt);
    } else if (!Player.isFlying) {
        Player.stamina = Math.min(Player.maxStamina, Player.stamina + 14 * dt);
    }

    Player.oceanWarningTimer = Math.max(0, (Player.oceanWarningTimer || 0) - dt);
    if (Player.isWorldTitan) baseSpeed *= 0.62; // Heavy continental Titan stride

    if (inputMag > 0.08) {
        const camFwdX = -Math.sin(CamState.yaw);
        const camFwdZ = -Math.cos(CamState.yaw);
        const camRightX = Math.cos(CamState.yaw);
        const camRightZ = -Math.sin(CamState.yaw);

        const dirX = camFwdX * moveFwd + camRightX * moveSide;
        const dirZ = camFwdZ * moveFwd + camRightZ * moveSide;
        const targetYaw = Math.atan2(dirX, dirZ);

        let diff = targetYaw - Player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        Player.yaw += diff * Math.min(1, dt * (Player.isWorldTitan ? 2.2 : (Player.isFlying ? 5.5 : 8.5)));
        Player.roll = THREE.MathUtils.lerp(Player.roll, -diff * (Player.isFlying ? 0.45 : 0.1), dt * 6);

        const nextX = Player.x + Math.sin(Player.yaw) * baseSpeed * inputMag * dt;
        const nextZ = Player.z + Math.cos(Player.yaw) * baseSpeed * inputMag * dt;

        // Ocean Traversal Gate: Dragons below Stage IV (Adult) cannot traverse the Open Ocean
        if (Player.stageIdx < 3 && typeof getTerrainType === 'function' && getTerrainType(nextX, nextZ) === 'OCEAN') {
            if (Player.isFlying) Player.vy = Math.min(Player.vy, -1.5);
            if (Player.oceanWarningTimer <= 0) {
                logEvent('⚠️ You are not yet large enough to traverse the open ocean! (Requires Stage IV: Adult)', 'text-amber-300 font-bold');
                if (typeof spawnFloatingText === 'function') spawnFloatingText(Player.x, Player.y + 3, Player.z, 'Too Small for Ocean!', '#fbbf24');
                Player.oceanWarningTimer = 4.5;
            }
        } else {
            Player.x = nextX;
            Player.z = nextZ;
        }
    } else {
        Player.roll = THREE.MathUtils.lerp(Player.roll, 0, dt * 6);
    }

    if (typeof TitanHostSystem !== 'undefined') {
        TitanHostSystem.update(dt, inputMag);
    }

    if (typeof getTerrainType === 'function') {
        const curTerr = getTerrainType(Player.x, Player.z);
        if (curTerr === 'CONTINENT_EMBERCROWN' || curTerr === 'CONTINENT_FROSTVEIL') {
            const cid = curTerr.replace('CONTINENT_', '');
            if (Player.discoveredContinents && !Player.discoveredContinents.includes(cid)) {
                Player.discoveredContinents.push(cid);
                Player.evoPoints += 1;
                Player.growth = Math.min(Player.growthCap, Player.growth + 0.08);
                SoundFX.playMilestone();
                const cName = cid === 'EMBERCROWN' ? 'Embercrown Caldera' : 'Frostveil Highlands';
                logEvent(`🗺️ NEW CONTINENT DISCOVERED: ${cName}! (+1 Evo Pt, +8% Growth, +45% Frontier Prey)`, 'text-amber-300 font-bold');
                if (typeof spawnFloatingText === 'function') spawnFloatingText(Player.x, Player.y + 4, Player.z, `DISCOVERED ${cName.toUpperCase()}!`, '#fbbf24');
                const q = Player.quests[Player.questIndex];
                if (q && q.id === 'migrate') completeQuest();
                applyDragonAppearance();
            }
        }
    }

    Player.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, Player.x));
    Player.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, Player.z));

    const onWorldOcean = Player.isWorldTitan && typeof getTerrainType === 'function' && getTerrainType(Player.x, Player.z) === 'OCEAN';
    if (!onWorldOcean && Player.isSubmerged) Player.isSubmerged = false;
    const rawGround = getTerrainHeight(Player.x, Player.z);
    const groundY = onWorldOcean
        ? (WATER_LEVEL - (Player.isSubmerged ? 14.0 : 2.2))
        : Math.max(WATER_LEVEL, rawGround);
    if (onWorldOcean && !Player.isFlying && inputMag > 0.1 && Math.random() < 0.35) {
        spawnParticleBurst(Player.x, WATER_LEVEL + 0.4, Player.z, 0xbae6fd, 2, 4.5);
    }
    if (Player.isFlying) {
        const oceanDraft = (typeof getTerrainType === 'function' && getTerrainType(Player.x, Player.z) === 'OCEAN') ? 0.65 : 1.0;
        const drainMult = (Player.equippedHide === 'skymembrane' ? 0.7 : 1.0) * oceanDraft;
        Player.stamina = Math.max(0, Player.stamina - 2.8 * drainMult * dt);
        Player.skills.wings = Math.min(50, Player.skills.wings + 0.07 * dt);

        if (Keys['Space']) {
            Player.vy = THREE.MathUtils.lerp(Player.vy, 13.5, dt * 5);
        } else if (Keys['KeyC'] || Keys['ControlLeft'] || TouchInput.descend) {
            Player.vy = THREE.MathUtils.lerp(Player.vy, -13.0, dt * 5);
        } else {
            Player.vy = THREE.MathUtils.lerp(Player.vy, -0.8, dt * 3);
        }

        const effectiveMaxAlt = Math.max(groundY + 60, MAX_ALTITUDE - Player.tetherCount * 38);
        if (Player.tetherCount > 0) {
            Player.vy -= Player.tetherCount * 5.5 * dt;
        }
        Player.y = Math.min(effectiveMaxAlt, Player.y + Player.vy * dt);
        if (Player.stamina <= 0) {
            Player.isFlying = false;
        } else if (Player.y <= groundY + 0.25 && Player.vy <= 0) {
            Player.y = groundY;
            Player.vy = 0;
            Player.isFlying = false;
        }
    } else {
        Player.vy -= 20 * dt;
        Player.y += Player.vy * dt;
        if (Player.y <= groundY) {
            Player.y = groundY;
            Player.vy = 0;
        }
    }

    animateDragonRig(dt, inputMag, sprinting);
}

function updateCamera(dt) {
    const lookY = Player.y + 1.4 + Player.growth * 1.4;
    const isCrowsEye = Player.isWorldTitan && Player.crowsEyeActive;
    const targetDist = isCrowsEye ? Math.max(CamState.distance, 115) : CamState.distance;
    const targetPitch = isCrowsEye ? 1.15 : CamState.pitch;
    const horizDist = targetDist * Math.cos(targetPitch);
    let camX = Player.x + Math.sin(CamState.yaw) * horizDist;
    let camZ = Player.z + Math.cos(CamState.yaw) * horizDist;
    let camY = lookY + targetDist * Math.sin(targetPitch);

    if (CamState.shake > 0.01) {
        camX += (Math.random() - 0.5) * CamState.shake;
        camY += (Math.random() - 0.5) * CamState.shake;
        camZ += (Math.random() - 0.5) * CamState.shake;
        CamState.shake = Math.max(0, CamState.shake - dt * 1.5);
    }

    const floorY = Math.max(WATER_LEVEL + 0.5, getTerrainHeight(camX, camZ) + 0.9);
    if (camY < floorY) camY = floorY;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(Player.x, lookY, Player.z);
}

function setupInputHandlers() {
    window.addEventListener('keydown', (e) => {
        if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
        }
        Keys[e.code] = true;
        if (!gameStarted) return;
        if (e.code === 'Tab' && typeof TitanHostSystem !== 'undefined') {
            TitanHostSystem.toggleCrowsEye();
            return;
        }
        if (Player.isHatching) {
            if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'].includes(e.code)) {
                wiggleEgg();
            }
            return;
        }
        if (Player.pendingAwakeningChoice && typeof TitanHostSystem !== 'undefined') {
            if (e.code === 'Digit1') { TitanHostSystem.awakenFromMountain(true); return; }
            if (e.code === 'Digit2') { TitanHostSystem.awakenFromMountain(false); return; }
        }
        if (e.code === 'KeyC' && Player.isWorldTitan && !Player.isFlying && typeof TitanHostSystem !== 'undefined') {
            TitanHostSystem.toggleSubmerge();
            return;
        }
        if (e.code === 'Digit1') performBite();
        if (e.code === 'Digit2') performBreath();
        if (e.code === 'Digit3') performTailSweep();
        if (e.code === 'Digit5') performWingAttack();
        if (e.code === 'KeyT' && !e.repeat) toggleWingBlock(true);
        if (e.code === 'KeyN' && typeof HeraldDirector !== 'undefined') HeraldDirector.toggleMount();
        if (e.code === 'KeyV') performSovereignRoar();
        if (e.code === 'KeyB') performBind();
        if (e.code === 'KeyQ') toggleManifestation();
        if (e.code === 'KeyZ') performScentPulse();
        if (e.code === 'KeyX') toggleCrouch();
        if (e.code === 'KeyH') {
            if (Player.isWorldTitan && typeof getTitanArchetype === 'function' && ['DRAKE', 'WYRM'].includes(getTitanArchetype(Player.evolution && Player.evolution.bodyPlan)) && typeof TitanHostSystem !== 'undefined') {
                TitanHostSystem.drawLiquidMetal();
            } else {
                performDropBait();
            }
        }
        if (e.code === 'KeyE' || e.code === 'Digit4') performInteract();
        if (e.code === 'KeyR') toggleRest();
        if (e.code === 'Space' && !Player.isFlying) toggleFlightOrLeap();
        if (e.code === 'KeyM') toggleEvoModal();
        if (e.code === 'KeyF') toggleFactionsModal();
        if (e.code === 'KeyG') toggleAssetForgeModal();
    });
    window.addEventListener('keyup', (e) => {
        Keys[e.code] = false;
        if (e.code === 'KeyT') toggleWingBlock(false);
    });

    const canvas = renderer.domElement;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => {
        if (e.button === 2) {
            toggleWingBlock(true);
            return;
        }
        CamState.isDragging = true;
        CamState.lastX = e.clientX;
        CamState.lastY = e.clientY;
    });
    window.addEventListener('mouseup', (e) => {
        if (e.button === 2) toggleWingBlock(false);
        CamState.isDragging = false;
    });
    window.addEventListener('mousemove', (e) => {
        if (!CamState.isDragging) return;
        const dx = e.clientX - CamState.lastX;
        const dy = e.clientY - CamState.lastY;
        CamState.lastX = e.clientX;
        CamState.lastY = e.clientY;
        CamState.yaw -= dx * 0.0065;
        CamState.pitch = THREE.MathUtils.clamp(CamState.pitch + dy * 0.0055, 0.08, 1.25);
    });
    canvas.addEventListener('wheel', (e) => {
        const maxZoom = Player.isWorldTitan ? 260 : 110;
        CamState.distance = THREE.MathUtils.clamp(CamState.distance + e.deltaY * 0.015, 7, maxZoom);
    }, { passive: true });

    let camTouchId = null;
    canvas.addEventListener('touchstart', (e) => {
        for (const t of e.changedTouches) {
            if (camTouchId === null) {
                camTouchId = t.identifier;
                CamState.lastX = t.clientX;
                CamState.lastY = t.clientY;
            }
        }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        for (const t of e.changedTouches) {
            if (t.identifier === camTouchId) {
                const dx = t.clientX - CamState.lastX;
                const dy = t.clientY - CamState.lastY;
                CamState.lastX = t.clientX;
                CamState.lastY = t.clientY;
                CamState.yaw -= dx * 0.008;
                CamState.pitch = THREE.MathUtils.clamp(CamState.pitch + dy * 0.0065, 0.08, 1.25);
            }
        }
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
            if (t.identifier === camTouchId) camTouchId = null;
        }
    });

    const joyZone = document.getElementById('joystick-zone');
    const joyKnob = document.getElementById('joystick-knob');
    const updateJoystick = (clientX, clientY) => {
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.38;
        let dx = clientX - cx, dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
        }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        TouchInput.joyX = dx / maxR;
        TouchInput.joyY = dy / maxR;
    };
    joyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        TouchInput.active = true;
        TouchInput.id = t.identifier;
        updateJoystick(t.clientX, t.clientY);
    }, { passive: false });
    joyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
            if (t.identifier === TouchInput.id) updateJoystick(t.clientX, t.clientY);
        }
    }, { passive: false });
    const resetJoystick = () => {
        TouchInput.active = false;
        TouchInput.id = null;
        TouchInput.joyX = 0;
        TouchInput.joyY = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
    };
    joyZone.addEventListener('touchend', resetJoystick);
    joyZone.addEventListener('touchcancel', resetJoystick);

    const btnSprint = document.getElementById('btn-touch-sprint');
    btnSprint.addEventListener('touchstart', (e) => { e.preventDefault(); TouchInput.sprint = true; });
    btnSprint.addEventListener('touchend', () => { TouchInput.sprint = false; });

    const btnDown = document.getElementById('btn-touch-down');
    btnDown.addEventListener('touchstart', (e) => { e.preventDefault(); TouchInput.descend = true; });
    btnDown.addEventListener('touchend', () => { TouchInput.descend = false; });

    const bindAct = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.onclick = () => { el.blur(); fn(); };
    };
    bindAct('act-bite', performBite);
    bindAct('act-breath', performBreath);
    bindAct('act-tail', performTailSweep);
    bindAct('act-wing', performWingAttack);
    bindAct('act-block', () => toggleWingBlock());
    bindAct('act-roar', performSovereignRoar);
    bindAct('act-bind', performBind);
    bindAct('act-manifest', toggleManifestation);
    bindAct('act-scent', performScentPulse);
    bindAct('act-crouch', toggleCrouch);
    bindAct('act-bait', performDropBait);
    bindAct('act-bribe', dropGoldBribe);
    bindAct('act-fly', toggleFlightOrLeap);
    bindAct('act-interact', performInteract);
    bindAct('act-rest', toggleRest);

    document.getElementById('hatch-banner').onclick = () => wiggleEgg();

    document.getElementById('btn-start-game').onclick = async () => {
        gameStarted = true;
        await SoundFX.init();
        SoundFX.playMilestone();
        document.getElementById('start-modal').classList.add('hidden');
        document.getElementById('hud-root').classList.remove('hidden');
        startEggHatchSequence();
    };

    document.getElementById('btn-open-evo').onclick = (e) => { e.currentTarget.blur(); toggleEvoModal(); };
    document.getElementById('btn-close-evo').onclick = () => {
        document.getElementById('evo-modal').classList.add('hidden');
        document.getElementById('evo-modal').classList.remove('flex');
    };

    document.getElementById('btn-open-factions').onclick = (e) => { e.currentTarget.blur(); toggleFactionsModal(); };
    document.getElementById('btn-close-factions').onclick = () => {
        document.getElementById('factions-modal').classList.add('hidden');
        document.getElementById('factions-modal').classList.remove('flex');
    };

    document.getElementById('btn-open-assets').onclick = (e) => { e.currentTarget.blur(); toggleAssetForgeModal(); };
    document.getElementById('btn-start-assets').onclick = (e) => { e.currentTarget.blur(); toggleAssetForgeModal(); };
    document.getElementById('btn-export-manifest').onclick = () => { if (typeof AssetForge !== 'undefined') AssetForge.exportManifestFile(); };
    document.getElementById('btn-restore-manifest').onclick = async () => {
        if (typeof AssetForge !== 'undefined') {
            await AssetForge.restoreManifestSlots();
            renderAssetForgeModal();
        }
    };
    document.getElementById('btn-close-assets').onclick = () => {
        document.getElementById('asset-forge-modal').classList.add('hidden');
        document.getElementById('asset-forge-modal').classList.remove('flex');
    };

    document.getElementById('btn-open-help').onclick = (e) => {
        e.currentTarget.blur();
        document.getElementById('help-modal').classList.remove('hidden');
        document.getElementById('help-modal').classList.add('flex');
    };
    document.getElementById('btn-close-help').onclick = () => {
        document.getElementById('help-modal').classList.add('hidden');
        document.getElementById('help-modal').classList.remove('flex');
    };

    document.getElementById('btn-toggle-audio').onclick = (e) => {
        SoundFX.enabled = !SoundFX.enabled;
        e.currentTarget.textContent = SoundFX.enabled ? '🔊' : '🔇';
        e.currentTarget.blur();
    };

    document.getElementById('btn-rebirth-keep').onclick = () => respawnPlayer(true);
    document.getElementById('btn-rebirth-fresh').onclick = () => respawnPlayer(false);
    document.getElementById('btn-death-succession').onclick = () => startNextGenerationRebirth();
    document.getElementById('btn-devour-successor').onclick = () => devourSuccessor();
    document.getElementById('btn-cycle-successor').onclick = () => startNextGenerationRebirth();
}

function respawnPlayer(keepProgress) {
    Player.x = -168;
    Player.z = -168;
    Player.y = Math.max(WATER_LEVEL, getTerrainHeight(-168, -168));
    Player.vy = 0;
    Player.isDead = false;
    Player.isComa = false;
    Player.isFlying = false;
    Player.isResting = false;
    Player.bleedRate = 0;
    Player.isManifested = false;
    Player.isCrouching = false;
    Player.scentTimer = 0;
    Player.hunger = 85;
    Player.thirst = 90;
    Player.stamina = 100;
    Player.mana = 100;

    if (keepProgress) {
        Player.growth = Math.max(0.05, Player.growth * 0.85);
    } else {
        Player.growth = 0.05;
        Player.growthCap = 1.00;
        Player.isWorldTitan = false;
        Player.isSubmerged = false;
        Player.isMountainDormant = false;
        Player.pendingAwakeningChoice = false;
        Player.crowsEyeActive = false;
        Player.discoveredContinents = ['HEARTLAND'];
        if (typeof ElderDirector !== 'undefined') ElderDirector.reset();
        if (typeof HeraldDirector !== 'undefined') HeraldDirector.reset();
        if (typeof TitanDirector !== 'undefined') TitanDirector.reset();
        Player.generation = 1;
        Player.successorWins = 0;
        Player.harpoonResist = 0;
        Player.stageIdx = 0;
        Player.hoard = 0;
        Player.evoPoints = 1;
        Player.questIndex = 0;
        Player.lineage = 'infernal';
        Player.cultSubjugated = false;
        Player.diet = { protein: 45, vitality: 45, essence: 40 };
        Player.lineageSeed = null;
        Player.sovereign = {
            bonded: false, entityId: null, name: '', stage: 1, xp: 0,
            slayerPoints: 0, loathing: 0, independent: false, gearTier: 0, idleTimer: 0, pawnIds: []
        };
        Player.divineBlessings = [];
        Player.swornRetinue = [];
        Player.mythos = { reverence: 0, dread: 0 };
        Player.standings = { SILVERLANCE: -5, VAELGARD: -5, FREEFOLK: 0, MAGES: 0, BANDITS: -15, SILVER_BOLT: -10, WYVERNS: -40 };
        Player.skills = { toughness: 1, savagery: 1, arcana: 1, wings: 1 };
        Player.unlockedHides = [];
        Player.equippedHide = null;
        Player.unlockedWeapons = [];
        Player.equippedWeapon = null;
        Player.metals = { steel: 0, arcane: 0, obsidian: 0 };
        for (const k in Player.armor) {
            Player.armor[k] = { mat: null, buffer: 0, maxBuffer: 0 };
        }
        Player.shadeCommand = 'FOLLOW';
        while (shades.length > 0) {
            scene.remove(shades.pop().mesh);
        }
        while (soulEchoes.length > 0) {
            scene.remove(soulEchoes.pop().mesh);
        }
        updateHoardVisuals();
    }

    applyDragonAppearance();
    for (const k in Player.parts) {
        Player.parts[k] = Player.maxPartHp;
    }
    document.getElementById('damage-vignette').style.opacity = '0';
    document.getElementById('death-modal').classList.add('hidden');
    document.getElementById('death-modal').classList.remove('flex');
    if (!keepProgress) {
        startEggHatchSequence();
    } else {
        logEvent('🔥 Reborn amid the warm embers of Ashcrag Nest!', 'text-amber-300');
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (dragonRefs.astralCrystal) {
        dragonRefs.astralCrystal.rotation.y += dt * 1.1;
        dragonRefs.astralRing.rotation.z -= dt * 0.7;
    }
    if (typeof activeMixers !== 'undefined') {
        for (const m of activeMixers) m.update(dt);
    }

    const atNestTitanSlumber = Player.isResting && Player.growth > 1.0 && Math.hypot(Player.x + 175, Player.z + 175) < 34 && !WorldState.activeRaid && WarDirector.sightingCooldown <= 0;
    const simDt = atNestTitanSlumber ? dt * 3.0 : dt;

    updatePlayer(dt);
    if (typeof WorldStreamer !== 'undefined') WorldStreamer.update(Player.x, Player.z);
    if (typeof GrassSystem !== 'undefined') GrassSystem.update(dt);
    if (typeof OceanSystem !== 'undefined') OceanSystem.update(simDt);
    updateEntitiesAndCombat(simDt);
    updateSoulEchoesAndShades(simDt);
    updateSovereignSystem(simDt);
    updateResonanceSystem(simDt);
    WarDirector.update(simDt);
    if (typeof ElderDirector !== 'undefined') ElderDirector.update(simDt);
    if (typeof HeraldDirector !== 'undefined') HeraldDirector.update(simDt);
    if (typeof TitanDirector !== 'undefined') TitanDirector.update(simDt);
    if (scene && scene.fog) scene.fog.density = Player.isWorldTitan ? 0.00022 : 0.0014;
    updateCamera(dt);
    updateHUD();

    renderer.render(scene, camera);
}

window.onload = function () {
    initThreeScene();
    animate();
};




