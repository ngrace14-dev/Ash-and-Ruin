/* ============================================================================
 * SCALES OF RUIN: PLAYER, WORLD WAR & SCENE STATE
 * ============================================================================ */

let gameStarted = false;

const Player = {
    x: -168,
    y: 15,
    z: -168,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI * 0.25,
    pitch: 0,
    roll: 0,

    growth: 0.05,
    growthCap: 1.00,
    generation: 1,
    successorWins: 0,
    harpoonResist: 0,
    stageIdx: 0,
    hoard: 0,
    evoPoints: 1,
    tetherCount: 0,
    swornFlock: [],
    divineBlessings: [],
    swornRetinue: [],

    // Dual-Axis Mythos & 7-Faction Standing (-100 to +100)
    mythos: {
        reverence: 0,
        dread: 0
    },
    standings: {
        SILVERLANCE: -5,
        VAELGARD:    -5,
        FREEFOLK:     0,
        MAGES:        0,
        BANDITS:    -15,
        SILVER_BOLT: -10,
        WYVERNS:    -40
    },

    // Survival Vitals & Isle-Inspired Diet/Stealth
    stamina: 100,
    maxStamina: 100,
    mana: 100,
    maxMana: 100,
    hunger: 82,
    thirst: 88,
    diet: {
        protein: 45,
        vitality: 45,
        essence: 40
    },
    isManifested: false,
    isCrouching: false,
    scentTimer: 0,
    lairGarrison: false,
    lineageSeed: null,

    // Kenshi Locational Anatomy
    maxPartHp: 75,
    parts: {
        head:  75,
        core:  75,
        lwing: 75,
        rwing: 75,
        claws: 75,
        tail:  75
    },
    bleedRate: 0,
    metals: {
        steel: 0,
        arcane: 0,
        obsidian: 0
    },
    thermalComfort: 1.0,
    armor: {
        head:  { mat: null, buffer: 0, maxBuffer: 0 },
        core:  { mat: null, buffer: 0, maxBuffer: 0 },
        lwing: { mat: null, buffer: 0, maxBuffer: 0 },
        rwing: { mat: null, buffer: 0, maxBuffer: 0 },
        claws: { mat: null, buffer: 0, maxBuffer: 0 },
        tail:  { mat: null, buffer: 0, maxBuffer: 0 }
    },

    // Kenshi Skill-By-Doing Progression
    skills: {
        toughness: 1.0,
        savagery:  1.0,
        arcana:    1.0,
        wings:     1.0
    },

    // States
    isFlying: false,
    isResting: false,
    isBlocking: false,
    isComa: false,
    isWorldTitan: false,
    isSubmerged: false,
    isMountainDormant: false,
    pendingAwakeningChoice: false,
    crowsEyeActive: false,
    oceanWarningTimer: 0,
    comaTimer: 0,
    isDead: false,
    isHatching: false,
    hatchProgress: 0,
    eggShakeTimer: 0,
    cultSubjugated: false,
    shadeCommand: 'FOLLOW', // FOLLOW | ATTACK | DEFEND
    maxShades: 5,
    sovereign: {
        bonded: false,
        entityId: null,
        name: '',
        stage: 1,
        xp: 0,
        slayerPoints: 0,
        loathing: 0,
        independent: false,
        gearTier: 0,
        idleTimer: 0,
        pawnIds: [],
        trophies: [],
        counterTraits: []
    },
    herald: {
        active: false, entityId: null, name: '', path: 'RIDER',
        rank: 1, xp: 0, gearTier: 0, isMounted: false,
        slayerPoints: 0, loyalty: 85, duelActive: false, boltCd: 0
    },

    // Cooldowns
    cdBite: 0,
    cdBreath: 0,
    cdTail: 0,
    cdRoar: 0,
    cdWing: 0,
    animAttackTimer: 0,
    animBreathTimer: 0,
    animTailTimer: 0,
    animRoarTimer: 0,
    animJumpTimer: 0,
    animWingAttackTimer: 0,

    // Equipped Evolution Mutations & Future Crucible Schema
    lineage: 'infernal',
    unlockedHides: [],
    equippedHide: null,
    unlockedWeapons: [],
    equippedWeapon: null,
    discoveredContinents: ['HEARTLAND'],
    crucibles: { meteorOrAlphaEaten: false, bossOrDeity: false, titanOrCrusadeSurvived: false },
    evolution: {
        bodyPlan: 'PROTO',
        bloodline: 'UNTAMED',
        ascension: null,
        activeBreathSlot: 0,
        hydraHeads: 3
    },

    // Dynamic Instinct Quests
    questIndex: 0,
    quests: [
        { id: 'feast',   text: 'Instinct: Hunt prey or scavenge a carcass & Feast [E]', rewardGrowth: 0.08, rewardEvo: 1 },
        { id: 'drink',   text: 'Instinct: Drink fresh water from Mirror Lake [E]',      rewardGrowth: 0.07, rewardEvo: 1 },
        { id: 'drake',   text: 'Instinct: Reach 20% Maturity (Stage II: Drake)',        rewardGrowth: 0.06, rewardEvo: 1 },
        { id: 'fly',     text: 'Instinct: Take True Flight into the skies [Space]',     rewardGrowth: 0.07, rewardEvo: 1 },
        { id: 'plunder', text: 'Instinct: Intervene in a War Skirmish or Raid [V/E]',   rewardGrowth: 0.10, rewardEvo: 1 },
        { id: 'migrate', text: 'Instinct: Reach Adult (72%) & Migrate Across Ocean!',   rewardGrowth: 0.14, rewardEvo: 1 },
        { id: 'apex',    text: 'Apex Goal: Conquer a Fortress Boss or Become Guardian!',rewardGrowth: 0.18, rewardEvo: 2 }
    ]
};

const WorldState = {
    coalitionActive: false,
    kingdoms: {
        SILVERLANCE: { might: 65, supply: 70 },
        VAELGARD:    { might: 65, supply: 70 }
    },
    warPhase: 'MUSTER', // MUSTER -> MARCH -> BATTLE -> AFTERMATH
    warTimer: 22,
    warTargetNode: 'crossroads',
    nodes: {
        crossroads: { name: 'Crossroads Watchtower', owner: 'SILVERLANCE', x: 18,   z: -12 },
        lake:       { name: 'Mirror Lake Ford',      owner: 'NEUTRAL',     x: 0,    z: 12  },
        oakhaven:   { name: 'Oakhaven Village',      owner: 'FREEFOLK',    x: -148, z: 88  },
        millford:   { name: 'Millford Crossing',     owner: 'FREEFOLK',    x: -52,  z: 58  }
    },
    settlements: {
        oakhaven: { state: 'PROSPEROUS', hp: 100, maxHp: 100, raidActive: false, raidType: null, shrineLit: false, custodians: 0 },
        millford: { state: 'PROSPEROUS', hp: 100, maxHp: 100, raidActive: false, raidType: null, shrineLit: false, custodians: 0 }
    },
    activeRaid: null, // { settlementId, type, attackersFaction, timer, bellPulse }
    raidCooldown: 38,
    rumorCooldown: 0,
    ancestralSites: [], // { gen, x, z, scale, lineage, mythosType }
    usurper: null       // { name, hp, maxHp, dmg, color, x, z }
};

// Three.js Scene & Shared Simulation Collections
let scene, camera, renderer, clock;
let dragonGroup, dragonRefs = {};
let hoardVisualGroup;
let nextEntityId = 1;
const entities = [];
const carcasses = [];
const soulEchoes = [];
const shades = [];
const projectiles = [];
const particles = [];
const structures = []; // Destructible/Interactive settlement huts, shrines, caravan crates
const baits = [];      // Essence-laced Calamity Bait chunks
const goldDrops = [];  // Dropped Bribe Gold Chests
const oceanShips = []; // Active Naval Galleons, Merchants & Research Vessels
const mobileCities = []; // Rolling Fortresses, Sky-Capitals & Abyssal Sub Cities
const aiTitans = []; // Autonomous Rival World Titans
const desiccatedZones = []; // Dried-out water patches & lava/metal terraformed zones
const WorldWeather = { windX: 0.35, windZ: 0.15, stormIntensity: 0, hurricaneTimer: 0 };
const WorldTech = {
    level: 0,           // 0: Sail & Steel -> 1: Steam/Airships -> 2: Arcane Rail -> 3: Abyssal Sub Cities
    intel: 0,           // 0..100 per tier from escaped Research Ships
    globalLoathing: 0,  // 0..100 planetary mobilization against World Titan
    adaptations: [],    // e.g. 'HEAT_HULLS', 'ANTI_AIR_FLAK', 'ARCANE_RAIL'
    warshipsSpawned: 0
};
const TitanHostState = {
    slots: [],          // 4x4 Game-of-Life dorsal settlement & nest slots
    surfaceDormancy: 0, // Dust/mineral buildup on Titan back
    floraCount: 0,
    pegCount: 0,
    nestedDragons: 0,
    tickTimer: 0
};

const CamState = {
    yaw: -Math.PI * 0.75,
    pitch: 0.36,
    distance: 13,
    shake: 0,
    isDragging: false,
    lastX: 0,
    lastY: 0
};

const Keys = {};
const TouchInput = { joyX: 0, joyY: 0, active: false, id: null, sprint: false, descend: false };
