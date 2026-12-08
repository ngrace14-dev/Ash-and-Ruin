/* ============================================================================
 * SCALES OF RUIN: CONSTANTS, WORLD MATH, FACTIONS & ARCHETYPES
 * ============================================================================ */

const WORLD_LIMIT = 340; // 720x720 valley
const WATER_LEVEL = -0.85;
const MAX_ALTITUDE = 135;
const MAX_ENTITIES = 82;
const WITNESS_RADIUS = 42;

const STAGES = [
    { name: 'Stage I: Wyrmling',       minGrowth: 0.00, scale: 0.55, maxHp: 75,  canTrueFly: false },
    { name: 'Stage II: Drake',         minGrowth: 0.20, scale: 0.92, maxHp: 125, canTrueFly: true  },
    { name: 'Stage III: Young Wyrm',   minGrowth: 0.45, scale: 1.38, maxHp: 195, canTrueFly: true  },
    { name: 'Stage IV: Elder Drake',   minGrowth: 0.72, scale: 1.90, maxHp: 285, canTrueFly: true  },
    { name: 'Stage V: Calamity',       minGrowth: 0.95, scale: 2.50, maxHp: 420, canTrueFly: true  },
    { name: 'Stage VI: Titan Wing',    minGrowth: 1.01, scale: 3.80, maxHp: 620, canTrueFly: true  },
    { name: 'Stage VII: Great Titan',  minGrowth: 1.65, scale: 6.50, maxHp: 920, canTrueFly: true  },
    { name: 'Stage VIII: Leviathan',   minGrowth: 2.35, scale: 11.0, maxHp: 1400,canTrueFly: true  }
];

const MUTATIONS = {
    lineages: [
        { id: 'infernal',  name: 'Infernal Flame',  icon: '🔥', color: 0xb91c1c, accent: 0xf59e0b, breathColor: 0xff5500, desc: 'Searing fire cone that ignites knights & melts armor over time.' },
        { id: 'tempest',   name: 'Tempest Storm',   icon: '⚡', color: 0x1d4ed8, accent: 0x38bdf8, breathColor: 0x38bdf8, desc: 'High-velocity lightning arc that jolts & briefly staggers foes.' },
        { id: 'voidfrost', name: 'Abyssal Frost',   icon: '❄️', color: 0x581c87, accent: 0xc084fc, breathColor: 0xa855f7, desc: 'Arcane frost breath that chills movement & pierces mage wards.' }
    ],
    hides: [
        { id: 'ironhide',    name: 'Obsidian Scales',     desc: '+30% Physical Armor against swords & crossbow bolts.' },
        { id: 'spellward',   name: 'Spellbreaker Plates', desc: '+45% Magic Resistance against Astral Battle-Mages.' },
        { id: 'skymembrane', name: 'Zephyr Membranes',    desc: '+30% Flight Speed & -30% Wing Stamina drain.' }
    ],
    weapons: [
        { id: 'bloodfang',   name: 'Serrated Fangs',      desc: 'Rend inflicts heavy bleeding & restores +15% extra meat when feeding.' },
        { id: 'cataclysm',   name: 'Cataclysmic Lung',    desc: '+40% Elemental Breath range & damage output.' },
        { id: 'tailmace',    name: 'Spiked Tail Mace',    desc: 'Sweep deals +65% blunt armor-crushing damage & strong knockback.' }
    ]
};

const FACTIONS = {
    SILVERLANCE: { id: 'SILVERLANCE', name: 'Kingdom of Silverlance', color: '#e2e8f0', short: 'Silverlance' },
    VAELGARD:    { id: 'VAELGARD',    name: 'Ironcrown of Vaelgard',  color: '#f87171', short: 'Vaelgard' },
    FREEFOLK:    { id: 'FREEFOLK',    name: 'Heartland Freefolk',     color: '#a3e635', short: 'Freefolk' },
    MAGES:       { id: 'MAGES',       name: 'The Astral Spire',       color: '#c084fc', short: 'Astral Spire' },
    BANDITS:     { id: 'BANDITS',     name: 'Ironfang Raider Clans',  color: '#fb923c', short: 'Ironfang' },
    SILVER_BOLT: { id: 'SILVER_BOLT', name: 'Guild of the Silver Bolt', color: '#38bdf8', short: 'Silver Bolt' },
    WYVERNS:     { id: 'WYVERNS',     name: 'Feral Crag-Wyverns',     color: '#ef4444', short: 'Wyverns' },
    SOVEREIGN_HERO: { id: 'SOVEREIGN_HERO', name: 'Sovereign Vanguard', color: '#facc15', short: 'Sovereign' },
    DRAGON_ALLY:    { id: 'DRAGON_ALLY',    name: 'Sworn Dragon-Knights', color: '#38bdf8', short: 'Dragon-Knight' },
    WILDLIFE:    { id: 'WILDLIFE',    name: 'Wild Fauna',             color: '#4ade80', short: 'Fauna' }
};

const STANDING_TIERS = [
    { min: -100, max: -75, title: 'Realm Calamity',  badgeClass: 'bg-red-700/40 text-red-200 border-red-500/60' },
    { min: -74,  max: -30, title: 'Dreaded Monster', badgeClass: 'bg-orange-700/35 text-orange-200 border-orange-500/50' },
    { min: -29,  max: 14,  title: 'Wary / Untamed',  badgeClass: 'bg-slate-700/60 text-slate-200 border-slate-500/40' },
    { min: 15,   max: 49,  title: 'Tolerated Omen',  badgeClass: 'bg-sky-700/35 text-sky-200 border-sky-500/40' },
    { min: 50,   max: 79,  title: 'Honored Ally',    badgeClass: 'bg-emerald-700/35 text-emerald-200 border-emerald-500/50' },
    { min: 80,   max: 100, title: 'Guardian Deity',  badgeClass: 'bg-amber-600/35 text-amber-200 border-amber-400/70' }
];

const LANDMARKS = [
    { id: 'nest',       name: 'Ashcrag Nest',         x: -175, z: -175, radius: 34, color: '#fbbf24', type: 'NEST' },
    { id: 'lake',       name: 'Mirror Lake Ford',     x:    0, z:   12, radius: 44, color: '#38bdf8', type: 'LAKE' },
    { id: 'crossroads', name: 'Crossroads Watchtower',x:   18, z:  -12, radius: 22, color: '#94a3b8', type: 'NODE' },
    { id: 'oakhaven',   name: 'Oakhaven Village',     x: -148, z:   88, radius: 34, color: '#a3e635', type: 'VILLAGE' },
    { id: 'millford',   name: 'Millford Crossing',    x:  -52, z:   58, radius: 26, color: '#84cc16', type: 'VILLAGE' },
    { id: 'skullridge', name: 'Skullridge Camp',      x:   16, z:  188, radius: 30, color: '#fb923c', type: 'BANDITS' },
    { id: 'silverlance',name: 'Fort Silverlance',     x:  178, z: -158, radius: 40, color: '#e2e8f0', type: 'FORT' },
    { id: 'vaelgard',   name: 'Bastion Vaelgard',     x: -176, z:  185, radius: 40, color: '#f87171', type: 'FORT' },
    { id: 'spire',      name: 'The Astral Spire',     x:  168, z:  155, radius: 34, color: '#c084fc', type: 'SPIRE' }
];

const NPC_ARCHETYPES = {
    STAG: {
        name: 'Woodland Stag', faction: 'WILDLIFE', hp: 45, speed: 7.4, dmg: 0, range: 2,
        meat: 34, gold: 0, growthXP: 0.045, behavior: 'PREY', color: 0xa16207, scale: 0.9
    },
    BOAR: {
        name: 'Razorback Boar', faction: 'WILDLIFE', hp: 75, speed: 6.4, dmg: 9, range: 2.4,
        meat: 45, gold: 0, growthXP: 0.055, behavior: 'DEFENSIVE', color: 0x57534e, scale: 0.85
    },
    PEASANT: {
        name: 'Oakhaven Militia', faction: 'FREEFOLK', hp: 65, speed: 5.5, dmg: 8, range: 2.5,
        meat: 28, gold: 8, growthXP: 0.05, behavior: 'MILITIA', color: 0x65a30d, scale: 0.95
    },
    CARAVAN: {
        name: 'Supply Caravan Guard', faction: 'FREEFOLK', hp: 110, speed: 4.8, dmg: 12, range: 2.8,
        meat: 36, gold: 55, growthXP: 0.06, behavior: 'CARAVAN', color: 0xca8a04, scale: 1.05
    },
    BANDIT: {
        name: 'Ironfang Raider', faction: 'BANDITS', hp: 95, speed: 6.4, dmg: 13, range: 2.6,
        meat: 32, gold: 18, growthXP: 0.065, behavior: 'AGGRESSIVE', color: 0xc2410c, scale: 1.0
    },
    WARCHIEF: {
        name: 'Warchief Skarr', faction: 'BANDITS', hp: 310, speed: 6.2, dmg: 26, range: 3.2,
        meat: 50, gold: 110, growthXP: 0.16, behavior: 'AGGRESSIVE', color: 0x9a3412, scale: 1.32, isBoss: true
    },
    CROSSBOW: {
        name: 'Silverlance Marksman', faction: 'SILVERLANCE', hp: 105, speed: 5.2, dmg: 15, range: 22,
        meat: 30, gold: 26, growthXP: 0.08, behavior: 'RANGED', color: 0x64748b, scale: 1.0, projColor: 0xe2e8f0
    },
    KNIGHT: {
        name: 'Silverlance Knight', faction: 'SILVERLANCE', hp: 165, speed: 5.5, dmg: 21, range: 2.9,
        meat: 35, gold: 38, growthXP: 0.095, behavior: 'AGGRESSIVE', color: 0xcbd5e1, scale: 1.12
    },
    PALADIN: {
        name: 'Lord Commander Vane', faction: 'SILVERLANCE', hp: 430, speed: 5.7, dmg: 34, range: 3.5,
        meat: 55, gold: 165, growthXP: 0.22, behavior: 'AGGRESSIVE', color: 0xfacc15, scale: 1.45, isBoss: true
    },
    PIKEMAN: {
        name: 'Vaelgard Iron-Pikeman', faction: 'VAELGARD', hp: 155, speed: 5.6, dmg: 20, range: 3.2,
        meat: 35, gold: 34, growthXP: 0.09, behavior: 'AGGRESSIVE', color: 0x3f3f46, scale: 1.1
    },
    ARBALEST: {
        name: 'Vaelgard Heavy Arbalest', faction: 'VAELGARD', hp: 115, speed: 5.0, dmg: 18, range: 24,
        meat: 30, gold: 28, growthXP: 0.085, behavior: 'RANGED', color: 0x7f1d1d, scale: 1.02, projColor: 0xfca5a5
    },
    WARMASTER: {
        name: 'Warmaster Kaelen', faction: 'VAELGARD', hp: 440, speed: 5.8, dmg: 36, range: 3.6,
        meat: 58, gold: 175, growthXP: 0.23, behavior: 'AGGRESSIVE', color: 0xdc2626, scale: 1.48, isBoss: true
    },
    MAGE: {
        name: 'Astral Battle-Mage', faction: 'MAGES', hp: 120, speed: 5.3, dmg: 23, range: 25,
        meat: 28, gold: 45, growthXP: 0.10, behavior: 'RANGED', isMagic: true, color: 0x9333ea, scale: 1.05, projColor: 0xd8b4fe
    },
    ARCHMAGE: {
        name: 'Archmage Aetherion', faction: 'MAGES', hp: 380, speed: 5.6, dmg: 36, range: 28,
        meat: 45, gold: 180, growthXP: 0.24, behavior: 'RANGED', isMagic: true, color: 0xe879f9, scale: 1.4, projColor: 0xf0abfc, isBoss: true
    },
    SLAYER: {
        name: 'Silver Bolt Slayer', faction: 'SILVER_BOLT', hp: 195, speed: 6.0, dmg: 25, range: 26,
        meat: 40, gold: 65, growthXP: 0.12, behavior: 'RANGED', color: 0x0284c7, scale: 1.15, projColor: 0x7dd3fc
    },
    WYVERN: {
        name: 'Feral Crag-Wyvern', faction: 'WYVERNS', hp: 210, speed: 8.4, dmg: 24, range: 3.4,
        meat: 70, gold: 15, growthXP: 0.13, behavior: 'AGGRESSIVE', color: 0x365314, scale: 1.3
    },
    SCOUT: {
        name: 'Kingdom Outrider Scout', faction: 'SILVERLANCE', hp: 90, speed: 6.8, dmg: 12, range: 18,
        meat: 28, gold: 20, growthXP: 0.06, behavior: 'SCOUT', color: 0x38bdf8, scale: 0.98, projColor: 0xe2e8f0
    }
};

function getTerrainHeight(x, z) {
    // Rolling valley hills
    let h = Math.sin(x * 0.021) * Math.cos(z * 0.021) * 3.4 + Math.sin(x * 0.052 + z * 0.04) * 1.3;

    // Mirror Lake basin around (0, 12)
    const dLake = Math.hypot(x - 0, z - 12);
    if (dLake < 48) {
        const factor = Math.cos((dLake / 48) * (Math.PI / 2));
        h -= factor * 5.8;
    }

    // Ashcrag Nest volcanic peak around (-175, -175)
    const dNest = Math.hypot(x + 175, z + 175);
    if (dNest < 55) {
        const factor = Math.cos((dNest / 55) * (Math.PI / 2));
        h += factor * 14.5;
    }

    // Fort Silverlance highland plateau around (178, -158)
    const dFort = Math.hypot(x - 178, z + 158);
    if (dFort < 52) {
        const factor = Math.cos((dFort / 52) * (Math.PI / 2));
        h = h * (1 - factor) + 7.5 * factor;
    }

    // Bastion Vaelgard badlands plateau around (-176, 185)
    const dVael = Math.hypot(x + 176, z - 185);
    if (dVael < 52) {
        const factor = Math.cos((dVael / 52) * (Math.PI / 2));
        h = h * (1 - factor) + 6.5 * factor;
    }

    // Astral Spire mesa around (168, 155)
    const dSpire = Math.hypot(x - 168, z - 155);
    if (dSpire < 42) {
        const factor = Math.cos((dSpire / 42) * (Math.PI / 2));
        h = h * (1 - factor) + 8.0 * factor;
    }

    // Gentle flattening for Oakhaven (-148, 88) and Millford (-52, 58)
    const dOak = Math.hypot(x + 148, z - 88);
    if (dOak < 32) {
        const f = Math.cos((dOak / 32) * (Math.PI / 2));
        h = h * (1 - f) + 2.2 * f;
    }
    const dMill = Math.hypot(x + 52, z - 58);
    if (dMill < 26) {
        const f = Math.cos((dMill / 26) * (Math.PI / 2));
        h = h * (1 - f) + 1.5 * f;
    }

    return h;
}

const MATERIAL_PROPS = {
    GOLD:     { id: 'GOLD',     name: 'Gold Plate',    color: 0xfbbf24, metalness: 0.92, roughness: 0.12, weight: 0.04, heat: 1.00, bufferHp: 140, goldCost: 45, metalKey: null,       metalCost: 0, magicResist: 0.05 },
    STEEL:    { id: 'STEEL',    name: 'Steel Plate',   color: 0x94a3b8, metalness: 0.78, roughness: 0.36, weight: 0.07, heat: 0.40, bufferHp: 240, goldCost: 70, metalKey: 'steel',    metalCost: 2, magicResist: 0.05 },
    ARCANE:   { id: 'ARCANE',   name: 'Arcane Alloy',  color: 0xc084fc, metalness: 0.65, roughness: 0.18, weight: 0.02, heat: 0.65, bufferHp: 120, goldCost: 85, metalKey: 'arcane',   metalCost: 2, magicResist: 0.30 },
    OBSIDIAN: { id: 'OBSIDIAN', name: 'Obsidian Slab', color: 0x1e293b, metalness: 0.28, roughness: 0.72, weight: 0.09, heat: 0.80, bufferHp: 320, goldCost: 95, metalKey: 'obsidian', metalCost: 2, magicResist: 0.15 }
};


