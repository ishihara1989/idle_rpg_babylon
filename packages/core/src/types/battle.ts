// Battle-specific type definitions
// Re-export common types that are used in battles
export type {
    CharacterClass,
    Enemy,
    EnemyStats,
    CharacterStats,
    CalculatedStats,
    LevelGrowthStats,
    Region,
    StageData,
    SubStage,
    Wave,
    EnemyComposition
} from './common';

// Core Battle Types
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

// Battle Configuration Types
export interface AllyConfigEntry {
    characterClassId: string;
    level: number;
}

export interface EnemyConfigEntry {
    enemyId: string;
}

// Battle Progression Types
export type ProgressionState = 'selecting' | 'battling' | 'wave-cleared' | 'stage-complete';
export type BattleResult = 'victory' | 'defeat' | 'draw' | 'ongoing';
export type BattleTeam = 'ally' | 'enemy';

// Battle Scene Configuration Types
export interface BattleSceneConfig {
    backgroundImage?: string;
    showActionButtons?: boolean;
    cameraDistance?: number;
    lightIntensity?: number;
    hudConfig?: BattleHUDConfig;
}

export interface BattleHUDConfig {
    showActionButtons?: boolean;
    showBattleLog?: boolean;
    maxLogEntries?: number;
}

// Battle Component Configuration Types
export interface BattleCameraConfig {
    distance?: number;
    targetAspectRatio?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export interface BattleEnvironmentConfig {
    backgroundImage?: string;
    lightIntensity?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export interface BattleRendererConfig {
    spriteSize?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export interface BattleSpriteConfig {
    size?: number;
    position?: { x: number; y: number; z: number };
    imagePath?: string;
    team: BattleTeam;
    showBorder?: boolean;
    borderColor?: { r: number; g: number; b: number };
    fixedSize?: boolean;
}

// Battle Manager Configuration Types
export interface BattleConfigManagerOptions {
    maxAllies?: number;
    defaultLevel?: number;
}

export interface StageProgressionManagerOptions {
    autoSelectFirstStage?: boolean;
}

export interface BattleCoordinatorConfig {
    backgroundImage?: string;
    showActionButtons?: boolean;
    cameraDistance?: number;
    lightIntensity?: number;
    hudConfig?: BattleHUDConfig;
}

// Battle State Information Types
export interface BattleStageInfo {
    regionName: string;
    subStageName: string;
    currentWave: number;
    totalWaves: number;
    waveDescription: string;
    enemyComposition: Array<{ enemyName: string; count: number }>;
}

// Battle Validation Types
export interface BattleValidationResult {
    isValid: boolean;
    errors: string[];
    warnings?: string[];
}

// Battle Statistics Types
export interface BattleStats {
    duration: number;
    totalDamageDealt: number;
    totalDamageTaken: number;
    unitsDefeated: number;
    experienceGained?: number;
}

// Event Handler Types
export type BattleStateChangeHandler = (state: BattleState) => void;
export type BattleEndHandler = (result: BattleResult, stats: BattleStats) => void;
export type WaveProgressionHandler = (waveIndex: number, totalWaves: number) => void;

// Utility Types
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type BattleUnitFilter = (unit: BattleUnit) => boolean;
export type BattleLogFilter = (log: BattleLog) => boolean;