/* ============================================================================
 * SCALES OF RUIN: SPIRIT-BINDER ENGINE (SOUL ECHOES & ALIGNMENT SHADES)
 * ============================================================================ */

function getShadeStyle() {
    const rev = Player.mythos.reverence;
    const dread = Player.mythos.dread;

    // Good: Gold & Black | Evil: Dark Purple & Black | Neutral: Black & Emerald
    if (rev >= 45 && rev >= dread + 15) {
        return {
            alignment: 'GOOD',
            title: 'Spectral Guardian',
            primaryColor: 0x0f1014,
            accentColor: 0xfbbf24,
            emissiveColor: 0xd97706,
            cssColor: '#fbbf24',
            badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
            auraDesc: 'Gold & Black • +10% Allied Morale & Gentle Healing Pulse'
        };
    }
    if (dread >= 45 && dread >= rev + 15) {
        return {
            alignment: 'EVIL',
            title: 'Shadow-Thrall',
            primaryColor: 0x09080d,
            accentColor: 0x7e22ce,
            emissiveColor: 0x6b21a8,
            cssColor: '#a855f7',
            badgeClass: 'bg-purple-600/25 text-purple-300 border-purple-500/50',
            auraDesc: 'Dark Purple & Black • +10% Dragon Damage & Death Soul-Burst'
        };
    }
    return {
        alignment: 'NEUTRAL',
        title: 'Wraith-Stalker',
        primaryColor: 0x0a0e0d,
        accentColor: 0x10b981,
        emissiveColor: 0x059669,
        cssColor: '#10b981',
        badgeClass: 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50',
        auraDesc: 'Black & Emerald • +10% Movement Speed & Swift Flanking'
    };
}

function getActiveShadeAuraBonuses() {
    if (shades.length === 0) return { dmgMult: 1.0, speedMult: 1.0, healPerSec: 0 };
    const st = getShadeStyle();
    return {
        dmgMult: st.alignment === 'EVIL' ? 1.10 : 1.0,
        speedMult: st.alignment === 'NEUTRAL' ? 1.10 : 1.0,
        healPerSec: st.alignment === 'GOOD' ? 0.85 : 0
    };
}

function createSoulEcho(ent) {
    if (!ent || !['WILDLIFE', 'WYVERNS'].includes(ent.faction)) return;
    const style = getShadeStyle();
    const y = Math.max(WATER_LEVEL + 0.8, getTerrainHeight(ent.x, ent.z) + 1.4);

    const group = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: style.accentColor, transparent: true, opacity: 0.9 })
    );
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.08, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(core, ring);
    group.position.set(ent.x, y, ent.z);
    scene.add(group);

    soulEchoes.push({
        typeKey: ent.typeKey,
        sourceName: ent.name,
        x: ent.x,
        y,
        z: ent.z,
        ttl: 22,
        mesh: group,
        coreMesh: core
    });
}

function createShadeMesh(typeKey, arch, style) {
    const blackMat = new THREE.MeshStandardMaterial({
        color: style.primaryColor,
        roughness: 0.4,
        metalness: 0.3,
        transparent: true,
        opacity: 0.86
    });
    const accentMat = new THREE.MeshStandardMaterial({
        color: style.accentColor,
        emissive: style.emissiveColor,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        transparent: true,
        opacity: 0.88
    });

    if (typeof AssetForge !== 'undefined') {
        const custom = AssetForge.instantiateSlot('spirit_shade_wisp', style.accentColor);
        if (custom) {
            const aura = new THREE.Mesh(
                new THREE.RingGeometry(0.75, 1.0, 16),
                new THREE.MeshBasicMaterial({ color: style.accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
            );
            aura.rotation.x = -Math.PI / 2;
            aura.position.y = 0.08;
            custom.add(aura);
            return { group: custom, blackMat, accentMat, auraMat: aura.material };
        }
    }

    const g = new THREE.Group();

    if (typeKey === 'WYVERN') {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.1), blackMat);
        torso.position.y = 1.4;
        g.add(torso);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.1), accentMat);
        wing.position.set(0, 1.65, 0.2);
        g.add(wing);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 5), accentMat);
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 1.6, 1.45);
        g.add(head);
    } else {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.72, 1.48), blackMat);
        torso.position.y = 0.78;
        g.add(torso);
        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.28, 1.2), accentMat);
        spine.position.y = 1.22;
        g.add(spine);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.6), accentMat);
        head.position.set(0, 1.18, 0.82);
        g.add(head);
    }

    // Spectral ground ring
    const aura = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1.0, 16),
        new THREE.MeshBasicMaterial({ color: style.accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.08;
    g.add(aura);

    g.scale.setScalar(arch.scale);
    return { group: g, blackMat, accentMat, auraMat: aura.material };
}

function performBind() {
    if (!gameStarted || Player.isDead || Player.isComa) return;
    if (!Player.isManifested) {
        logEvent('⚠️ Manifest into Deity Form [Q] to bind Soul Echoes into Shades!', 'text-purple-300');
        return;
    }

    if (shades.length >= Player.maxShades) {
        logEvent(`⚠️ Shade Host full (${Player.maxShades}/${Player.maxShades})! Release one in Realm [F].`, 'text-amber-300');
        return;
    }
    if (Player.mana < 10) {
        logEvent('⚠️ Not enough Essence (10 needed) to bind a Soul Echo!', 'text-purple-300');
        return;
    }

    let bestIdx = -1;
    let bestDist = 16 + Player.growth * 7;
    for (let i = 0; i < soulEchoes.length; i++) {
        const d = Math.hypot(soulEchoes[i].x - Player.x, soulEchoes[i].z - Player.z);
        if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
        }
    }

    if (bestIdx === -1) {
        logEvent('No Soul Echo nearby! Slay a beast or wyvern first, then press [B].', 'text-slate-400');
        return;
    }

    const echo = soulEchoes[bestIdx];
    const arch = NPC_ARCHETYPES[echo.typeKey];
    if (!arch) return;

    Player.mana -= 10;
    const style = getShadeStyle();
    const { group, blackMat, accentMat, auraMat } = createShadeMesh(echo.typeKey, arch, style);
    const y = Math.max(WATER_LEVEL + 0.2, getTerrainHeight(echo.x, echo.z));
    group.position.set(echo.x, y, echo.z);
    scene.add(group);

    const arcanaScale = 1 + (Player.skills.arcana - 1) * 0.035;
    const shadeMaxHp = Math.round(arch.hp * 0.65 * arcanaScale);
    const baseDmg = Math.max(10, Math.round(arch.dmg * 0.85 * arcanaScale));
    const dmgBonus = style.alignment === 'EVIL' ? 1.20 : 1.0;
    const spdBonus = style.alignment === 'NEUTRAL' ? 1.18 : 1.0;

    shades.push({
        typeKey: echo.typeKey,
        name: `${style.title} (${echo.sourceName})`,
        sourceName: echo.sourceName,
        faction: 'SHADE',
        hp: shadeMaxHp,
        maxHp: shadeMaxHp,
        speed: arch.speed * spdBonus,
        dmg: Math.round(baseDmg * dmgBonus),
        range: Math.max(2.6, arch.range),
        x: echo.x,
        y,
        z: echo.z,
        yaw: Player.yaw,
        anchorX: echo.x,
        anchorZ: echo.z,
        attackCd: 0,
        stateLabel: 'Following Dragon',
        mesh: group,
        blackMat,
        accentMat,
        auraMat
    });

    spawnParticleBurst(echo.x, y + 1.2, echo.z, style.accentColor, 14, 6);
    SoundFX.playMilestone();
    Player.skills.arcana = Math.min(50, Player.skills.arcana + 0.35);
    spawnFloatingText(echo.x, y + 2.4, echo.z, `Bound ${style.title}!`, style.cssColor);
    logEvent(`👻 Bound ${echo.sourceName} as a ${style.title}!`, 'text-purple-300 font-bold');

    scene.remove(echo.mesh);
    soulEchoes.splice(bestIdx, 1);
}

function setShadeCommand(cmd) {
    Player.shadeCommand = cmd;
    if (cmd === 'DEFEND') {
        shades.forEach(s => {
            s.anchorX = Player.x;
            s.anchorZ = Player.z;
        });
    }
    logEvent(`👻 Shade Host ordered: ${cmd}`, 'text-amber-200');
}

function releaseShade(idx) {
    const s = shades[idx];
    if (!s) return;
    spawnParticleBurst(s.x, s.y + 1, s.z, getShadeStyle().accentColor, 8, 4);
    scene.remove(s.mesh);
    shades.splice(idx, 1);
}

function syncShadeColors() {
    const style = getShadeStyle();
    shades.forEach(s => {
        s.blackMat.color.setHex(style.primaryColor);
        s.accentMat.color.setHex(style.accentColor);
        s.accentMat.emissive.setHex(style.emissiveColor);
        s.auraMat.color.setHex(style.accentColor);
        s.name = `${style.title} (${s.sourceName})`;
    });
    soulEchoes.forEach(e => {
        e.coreMesh.material.color.setHex(style.accentColor);
    });
}

function updateSoulEchoesAndShades(dt) {
    const t = performance.now() * 0.001;
    syncShadeColors();
    const style = getShadeStyle();

    for (let i = soulEchoes.length - 1; i >= 0; i--) {
        const echo = soulEchoes[i];
        echo.ttl -= dt;
        echo.mesh.rotation.y += dt * 1.8;
        echo.mesh.position.y = echo.y + Math.sin(t * 3 + i) * 0.3;
        if (echo.ttl <= 0) {
            scene.remove(echo.mesh);
            soulEchoes.splice(i, 1);
        }
    }

    const aura = getActiveShadeAuraBonuses();
    if (aura.healPerSec > 0 && !Player.isDead) {
        Player.parts.core = Math.min(Player.maxPartHp, Player.parts.core + aura.healPerSec * dt);
    }

    for (let i = shades.length - 1; i >= 0; i--) {
        const s = shades[i];
        s.attackCd = Math.max(0, s.attackCd - dt);

        if (style.alignment === 'GOOD') {
            s.hp = Math.min(s.maxHp, s.hp + 1.2 * dt);
        }

        let target = null;
        const searchRange = Player.shadeCommand === 'ATTACK' ? 75 : (Player.shadeCommand === 'DEFEND' ? 28 : 34);
        let bestDist = searchRange;

        for (let j = 0; j < entities.length; j++) {
            const e = entities[j];
            if (e.hp <= 0) continue;
            const isEnemy = Player.shadeCommand === 'ATTACK'
                ? (e.faction !== 'FREEFOLK' || Player.standings.FREEFOLK < -20)
                : (areFactionsHostile(e.faction, 'DRAGON') || e.faction === 'BANDITS' || e.faction === 'WYVERNS');
            if (!isEnemy) continue;

            const refX = Player.lairGarrison ? -175 : (Player.shadeCommand === 'DEFEND' ? s.anchorX : Player.x);
            const refZ = Player.lairGarrison ? -175 : (Player.shadeCommand === 'DEFEND' ? s.anchorZ : Player.z);
            const dFromRef = Math.hypot(e.x - refX, e.z - refZ);
            if (dFromRef < bestDist) {
                bestDist = dFromRef;
                target = e;
            }
        }

        if (target) {
            s.stateLabel = `Hunting ${target.name}`;
            s.yaw = Math.atan2(target.x - s.x, target.z - s.z);
            const dist = Math.hypot(target.x - s.x, target.z - s.z);
            if (dist > s.range) {
                s.x += Math.sin(s.yaw) * s.speed * 1.15 * dt;
                s.z += Math.cos(s.yaw) * s.speed * 1.15 * dt;
            } else if (s.attackCd <= 0) {
                s.attackCd = 1.15;
                target.hp -= s.dmg;
                spawnParticleBurst(target.x, target.y + 1, target.z, style.accentColor, 4, 3.5);
                spawnFloatingText(target.x, target.y + 2, target.z, `-${s.dmg}`, style.cssColor);

                if (target.hp <= 0) {
                    const idx = entities.indexOf(target);
                    if (idx !== -1) {
                        createCarcass(target);
                        createSoulEcho(target);
                        scene.remove(target.mesh);
                        entities.splice(idx, 1);
                        if (target.isSovereign) onSovereignDied(target);
                    }
                }
            }
        } else {
            const angle = (i / Math.max(1, shades.length)) * Math.PI * 2 + t * 0.35;
            const radius = Player.lairGarrison ? 10 : (5.5 + Player.growth * 3.5);
            const anchorX = Player.lairGarrison ? -175 : (Player.shadeCommand === 'DEFEND' ? s.anchorX : Player.x);
            const anchorZ = Player.lairGarrison ? -175 : (Player.shadeCommand === 'DEFEND' ? s.anchorZ : Player.z);
            const gx = anchorX + Math.cos(angle) * radius;
            const gz = anchorZ + Math.sin(angle) * radius;
            const distGoal = Math.hypot(gx - s.x, gz - s.z);

            s.stateLabel = Player.lairGarrison ? 'Guarding Ashcrag Nest' : (Player.shadeCommand === 'DEFEND' ? 'Guarding Position' : 'Following Dragon');
            if (distGoal > 1.5) {
                s.yaw = Math.atan2(gx - s.x, gz - s.z);
                const catchup = distGoal > 24 ? 1.8 : 1.0;
                s.x += Math.sin(s.yaw) * s.speed * catchup * dt;
                s.z += Math.cos(s.yaw) * s.speed * catchup * dt;
            }
        }

        s.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, s.x));
        s.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, s.z));
        const gy = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(s.x, s.z));
        s.y = s.typeKey === 'WYVERN' ? gy + 1.4 + Math.sin(t * 4 + i) * 0.5 : gy;
        s.mesh.position.set(s.x, s.y, s.z);
        s.mesh.rotation.y = s.yaw;
        if (typeof RigAnimator !== 'undefined' && s.mesh.userData && (s.mesh.userData.rig || s.mesh.userData.clipRoles)) {
            RigAnimator.update(s.mesh, {
                moveMag: target || distGoal > 1.5 ? 0.9 : 0,
                isFlying: s.typeKey === 'WYVERN',
                isAttacking: s.attackCd > 0.75,
                isResting: false,
                isComa: false,
                isSprinting: false
            }, dt, i * 2.1);
        }

        if (s.hp <= 0) {
            if (style.alignment === 'EVIL') {
                spawnParticleBurst(s.x, s.y + 1, s.z, 0x9333ea, 16, 7);
                entities.forEach(e => {
                    if (Math.hypot(e.x - s.x, e.z - s.z) < 10) e.hp -= 28;
                });
            }
            scene.remove(s.mesh);
            shades.splice(i, 1);
        }
    }
}


