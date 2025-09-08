import type { CharacterClass, CharacterStats, LevelGrowthStats, Enemy, EnemyStats, Region, SubStage, Wave, EnemyComposition } from '../types/common';

export interface ValidationError {
    field: string;
    value: any;
    message: string;
    itemIndex?: number;
    itemId?: string;
}

export class ValidationException extends Error {
    public errors: ValidationError[];

    constructor(errors: ValidationError[]) {
        const message = `Validation failed:\n${errors.map(e => 
            `  ${e.field}: ${e.message}${e.itemId ? ` (item: ${e.itemId})` : ''}${e.itemIndex !== undefined ? ` (index: ${e.itemIndex})` : ''}`
        ).join('\n')}`;
        super(message);
        this.name = 'ValidationException';
        this.errors = errors;
    }
}

export function validateRequired<T>(
    value: any, 
    field: string, 
    type: 'string' | 'number' | 'boolean' | 'object' | 'array',
    itemIndex?: number,
    itemId?: string
): T {
    const error: Partial<ValidationError> = { field, value, itemIndex, itemId };
    
    if (value === null || value === undefined) {
        throw new ValidationException([{ ...error, message: 'is required' } as ValidationError]);
    }

    if (type === 'string' && (typeof value !== 'string' || value.trim() === '')) {
        throw new ValidationException([{ ...error, message: 'must be a non-empty string' } as ValidationError]);
    }

    if (type === 'number' && (typeof value !== 'number' || isNaN(value))) {
        throw new ValidationException([{ ...error, message: 'must be a valid number' } as ValidationError]);
    }

    if (type === 'boolean' && typeof value !== 'boolean') {
        throw new ValidationException([{ ...error, message: 'must be a boolean' } as ValidationError]);
    }

    if (type === 'object' && (typeof value !== 'object' || Array.isArray(value))) {
        throw new ValidationException([{ ...error, message: 'must be an object' } as ValidationError]);
    }

    if (type === 'array' && !Array.isArray(value)) {
        throw new ValidationException([{ ...error, message: 'must be an array' } as ValidationError]);
    }

    return value as T;
}

export function validatePositiveNumber(
    value: any, 
    field: string,
    itemIndex?: number,
    itemId?: string
): number {
    const num = validateRequired<number>(value, field, 'number', itemIndex, itemId);
    if (num <= 0) {
        throw new ValidationException([{ 
            field, 
            value, 
            message: 'must be greater than 0',
            itemIndex,
            itemId
        }]);
    }
    return num;
}

export function validateNonNegativeNumber(
    value: any, 
    field: string,
    itemIndex?: number,
    itemId?: string
): number {
    const num = validateRequired<number>(value, field, 'number', itemIndex, itemId);
    if (num < 0) {
        throw new ValidationException([{ 
            field, 
            value, 
            message: 'must be greater than or equal to 0',
            itemIndex,
            itemId
        }]);
    }
    return num;
}

export function validateWithCopy<T extends Record<string, any>>(
    source: any,
    validator: (data: any, index?: number) => Partial<T>,
    itemIndex?: number
): T {
    if (!source || typeof source !== 'object') {
        throw new ValidationException([{ 
            field: 'root', 
            value: source, 
            message: 'must be an object',
            itemIndex
        }]);
    }

    const validated = validator(source, itemIndex);
    
    return {
        ...source,
        ...validated
    } as T;
}

export function validateCharacterStats(stats: any, classId?: string): CharacterStats {
    return {
        strength: validateNonNegativeNumber(stats?.strength, 'strength', undefined, classId),
        intelligence: validateNonNegativeNumber(stats?.intelligence, 'intelligence', undefined, classId),
        stamina: validateNonNegativeNumber(stats?.stamina, 'stamina', undefined, classId),
        spirit: validateNonNegativeNumber(stats?.spirit, 'spirit', undefined, classId)
    };
}

export function validateLevelGrowthStats(levelGrowth: any, classId?: string): LevelGrowthStats {
    return {
        strength: validateNonNegativeNumber(levelGrowth?.strength, 'levelGrowth.strength', undefined, classId),
        intelligence: validateNonNegativeNumber(levelGrowth?.intelligence, 'levelGrowth.intelligence', undefined, classId),
        stamina: validateNonNegativeNumber(levelGrowth?.stamina, 'levelGrowth.stamina', undefined, classId),
        spirit: validateNonNegativeNumber(levelGrowth?.spirit, 'levelGrowth.spirit', undefined, classId)
    };
}

export function validateEnemyStats(stats: any, enemyId?: string): EnemyStats {
    return {
        hp: validatePositiveNumber(stats?.hp, 'stats.hp', undefined, enemyId),
        attack: validatePositiveNumber(stats?.attack, 'stats.attack', undefined, enemyId)
    };
}

export function validateCharacterClass(cls: any, index: number): CharacterClass {
    return validateWithCopy<CharacterClass>(cls, (data) => {
        const id = validateRequired<string>(data.id, 'id', 'string', index);
        
        return {
            id,
            name: validateRequired<string>(data.name, 'name', 'string', index, id),
            nameJp: validateRequired<string>(data.nameJp, 'nameJp', 'string', index, id),
            description: validateRequired<string>(data.description, 'description', 'string', index, id),
            initialStats: validateCharacterStats(data.initialStats, id),
            levelGrowth: validateLevelGrowthStats(data.levelGrowth, id)
        };
    }, index);
}

export function validateEnemy(enemy: any, index: number): Enemy {
    return validateWithCopy<Enemy>(enemy, (data) => {
        const id = validateRequired<string>(data.id, 'id', 'string', index);
        
        return {
            id,
            name: validateRequired<string>(data.name, 'name', 'string', index, id),
            nameJp: validateRequired<string>(data.nameJp, 'nameJp', 'string', index, id),
            description: validateRequired<string>(data.description, 'description', 'string', index, id),
            stats: validateEnemyStats(data.stats, id)
        };
    }, index);
}

export function validateEnemyComposition(composition: any, index: number, waveId?: string): EnemyComposition {
    return validateWithCopy<EnemyComposition>(composition, (data) => ({
        enemyId: validateRequired<string>(data.enemyId, 'enemyId', 'string', index, waveId),
        count: validatePositiveNumber(data.count, 'count', index, waveId)
    }), index);
}

export function validateWave(wave: any, index: number, subStageId?: string): Wave {
    return validateWithCopy<Wave>(wave, (data) => {
        const id = validateRequired<string>(data.id, 'id', 'string', index, subStageId);
        const enemies = validateRequired<any[]>(data.enemies, 'enemies', 'array', index, id);
        
        return {
            id,
            name: validateRequired<string>(data.name, 'name', 'string', index, id),
            nameJp: validateRequired<string>(data.nameJp, 'nameJp', 'string', index, id),
            enemies: enemies.map((enemy, enemyIndex) => validateEnemyComposition(enemy, enemyIndex, id))
        };
    }, index);
}

export function validateSubStage(subStage: any, index: number, regionId?: string): SubStage {
    return validateWithCopy<SubStage>(subStage, (data) => {
        const id = validateRequired<string>(data.id, 'id', 'string', index, regionId);
        const waves = validateRequired<any[]>(data.waves, 'waves', 'array', index, id);
        
        return {
            id,
            name: validateRequired<string>(data.name, 'name', 'string', index, id),
            nameJp: validateRequired<string>(data.nameJp, 'nameJp', 'string', index, id),
            waves: waves.map((wave, waveIndex) => validateWave(wave, waveIndex, id))
        };
    }, index);
}

export function validateRegion(region: any, index: number): Region {
    return validateWithCopy<Region>(region, (data) => {
        const id = validateRequired<string>(data.id, 'id', 'string', index);
        const subStages = validateRequired<any[]>(data.subStages, 'subStages', 'array', index, id);
        
        return {
            id,
            name: validateRequired<string>(data.name, 'name', 'string', index, id),
            nameJp: validateRequired<string>(data.nameJp, 'nameJp', 'string', index, id),
            description: validateRequired<string>(data.description, 'description', 'string', index, id),
            subStages: subStages.map((subStage, subStageIndex) => validateSubStage(subStage, subStageIndex, id))
        };
    }, index);
}