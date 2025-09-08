// Common type definitions
export interface Vec2 {
    x: number;
    y: number;
}

export interface Vec3 {
    x: number;
    y: number;
    z: number;
}

export interface GameConfig {
    canvas: HTMLCanvasElement;
    antialias?: boolean;
    width?: number;
    height?: number;
}

export interface CharacterStats {
    strength: number;      // 力
    intelligence: number;  // 知能
    stamina: number;       // 体力
    spirit: number;        // 精神力
}

export interface CalculatedStats {
    hp: number;            // HP (体力 x 10)
    mp: number;            // MP (精神力 x 10)
    physicalAttack: number; // 物理攻撃 (力 x 3)
    magicAttack: number;   // 魔法攻撃 (知能 x 3)
}

export interface LevelGrowthStats {
    strength: number;      // 力の成長値
    intelligence: number;  // 知能の成長値
    stamina: number;       // 体力の成長値
    spirit: number;        // 精神力の成長値
}

export interface CharacterClass {
    id: string;
    name: string;
    nameJp: string;
    description: string;
    imagePath?: string;
    initialStats: CharacterStats;
    levelGrowth: LevelGrowthStats;
}

export interface CharacterSaveData {
    id: string;
    isUnlocked: boolean;
    experience: number;
}

export interface CharacterRuntimeStatus {
    id: string;
    level: number;
    experience: number;
    experienceToNextLevel: number;
    isUnlocked: boolean;
}

export interface SaveData {
    characters: CharacterSaveData[];
}

export interface EnemyStats {
    hp: number;        // HP
    attack: number;    // 攻撃力
}

export interface Enemy {
    id: string;
    name: string;
    nameJp: string;
    description: string;
    imagePath?: string;
    stats: EnemyStats;
}

export interface MasterData {
    characterClasses: CharacterClass[];
    enemies: Enemy[];
    stages: StageData;
    initialSave: SaveData;
}

export interface BattleUnit {
    id: string;
    name: string;
    nameJp: string;
    currentHp: number;
    maxHp: number;
    attack: number;
    isAlive: boolean;
    team: 'ally' | 'enemy';
    lastAttackTime?: number;
    attackInterval: number;
    imagePath?: string;
}

export interface BattleConfig {
    allies: Array<{
        characterClassId: string;
        level: number;
    }>;
    enemies: Array<{
        enemyId: string;
    }>;
}

export interface BattleState {
    allies: BattleUnit[];
    enemies: BattleUnit[];
    isActive: boolean;
    startTime: number;
    currentTime: number;
    logs: BattleLog[];
}

export interface BattleLog {
    timestamp: number;
    type: 'attack' | 'defeat' | 'victory' | 'start';
    attackerId?: string;
    targetId?: string;
    damage?: number;
    message: string;
}

export interface EnemyComposition {
    enemyId: string;
    count: number;
}

export interface Wave {
    id: string;
    name: string;
    nameJp: string;
    enemies: EnemyComposition[];
}

export interface SubStage {
    id: string;
    name: string;
    nameJp: string;
    waves: Wave[];
}

export interface Region {
    id: string;
    name: string;
    nameJp: string;
    description: string;
    backgroundImage?: string;
    difficulty?: number;
    subStages: SubStage[];
}

export interface StageData {
    regions: Region[];
}