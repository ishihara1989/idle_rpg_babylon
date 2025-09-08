import {
    BattleConfig,
    CharacterClass,
    Enemy,
    Wave
} from '../types/common';

export interface AllyConfig {
    characterClassId: string;
    level: number;
}

export interface BattleConfigManagerOptions {
    maxAllies?: number;
    defaultLevel?: number;
}

export class BattleConfigManager {
    private allyConfigs: AllyConfig[] = [];
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];
    private options: Required<BattleConfigManagerOptions>;

    constructor(options: BattleConfigManagerOptions = {}) {
        this.options = {
            maxAllies: 6,
            defaultLevel: 1,
            ...options
        };
    }

    // Data Management
    public setMasterData(characterClasses: CharacterClass[], enemies: Enemy[]): void {
        this.characterClasses = characterClasses;
        this.enemies = enemies;
        this.setupDefaultConfigs();
    }

    public getCharacterClasses(): CharacterClass[] {
        return this.characterClasses;
    }

    public getEnemies(): Enemy[] {
        return this.enemies;
    }

    // Ally Configuration Management
    public getAllyConfigs(): AllyConfig[] {
        return [...this.allyConfigs];
    }

    public addAlly(characterClassId?: string, level?: number): void {
        if (this.allyConfigs.length >= this.options.maxAllies) {
            throw new Error(`Maximum ${this.options.maxAllies} allies allowed`);
        }

        if (this.characterClasses.length === 0) {
            throw new Error('No character classes available');
        }

        const config: AllyConfig = {
            characterClassId: characterClassId || this.characterClasses[0].id,
            level: level || this.options.defaultLevel
        };

        this.allyConfigs.push(config);
    }

    public removeAlly(index: number): void {
        if (index < 0 || index >= this.allyConfigs.length) {
            throw new Error('Invalid ally index');
        }
        this.allyConfigs.splice(index, 1);
    }

    public updateAllyConfig(index: number, updates: Partial<AllyConfig>): void {
        if (index < 0 || index >= this.allyConfigs.length) {
            throw new Error('Invalid ally index');
        }

        const config = this.allyConfigs[index];
        if (updates.characterClassId) {
            config.characterClassId = updates.characterClassId;
        }
        if (updates.level !== undefined) {
            config.level = Math.max(1, Math.min(100, updates.level));
        }
    }

    public clearAllies(): void {
        this.allyConfigs = [];
    }

    // Battle Configuration Building
    public buildBattleConfig(enemyConfigs: Array<{ enemyId: string }>): BattleConfig {
        this.validateBattleConfig(enemyConfigs);

        return {
            allies: this.allyConfigs,
            enemies: enemyConfigs
        };
    }

    public buildBattleConfigFromWave(wave: Wave): BattleConfig {
        const enemyConfigs: Array<{ enemyId: string }> = [];
        for (const enemyComp of wave.enemies) {
            for (let i = 0; i < enemyComp.count; i++) {
                enemyConfigs.push({ enemyId: enemyComp.enemyId });
            }
        }

        return this.buildBattleConfig(enemyConfigs);
    }

    // Validation
    private validateBattleConfig(enemyConfigs: Array<{ enemyId: string }>): void {
        if (this.allyConfigs.length === 0) {
            throw new Error('At least one ally must be configured');
        }

        if (enemyConfigs.length === 0) {
            throw new Error('At least one enemy must be configured');
        }

        // Validate ally configurations
        for (const allyConfig of this.allyConfigs) {
            const characterClass = this.characterClasses.find(cc => cc.id === allyConfig.characterClassId);
            if (!characterClass) {
                throw new Error(`Character class not found: ${allyConfig.characterClassId}`);
            }
        }

        // Validate enemy configurations
        for (const enemyConfig of enemyConfigs) {
            const enemy = this.enemies.find(e => e.id === enemyConfig.enemyId);
            if (!enemy) {
                throw new Error(`Enemy not found: ${enemyConfig.enemyId}`);
            }
        }
    }

    public canStartBattle(enemyConfigs: Array<{ enemyId: string }>): boolean {
        try {
            this.validateBattleConfig(enemyConfigs);
            return true;
        } catch {
            return false;
        }
    }

    public canStartBattleFromWave(wave: Wave): boolean {
        const enemyConfigs: Array<{ enemyId: string }> = [];
        for (const enemyComp of wave.enemies) {
            for (let i = 0; i < enemyComp.count; i++) {
                enemyConfigs.push({ enemyId: enemyComp.enemyId });
            }
        }
        return this.canStartBattle(enemyConfigs);
    }

    // Utility
    private setupDefaultConfigs(): void {
        if (this.characterClasses.length > 0 && this.allyConfigs.length === 0) {
            this.addAlly(this.characterClasses[0].id, this.options.defaultLevel);
            console.log(`BattleConfigManager: Added default ally config: ${this.characterClasses[0].nameJp} (Level ${this.options.defaultLevel})`);
        }
    }

    public getMaxAllies(): number {
        return this.options.maxAllies;
    }

    public canAddAlly(): boolean {
        return this.allyConfigs.length < this.options.maxAllies && this.characterClasses.length > 0;
    }

    public hasValidData(): boolean {
        return this.characterClasses.length > 0 && this.enemies.length > 0;
    }

    public dispose(): void {
        this.clearAllies();
        this.characterClasses = [];
        this.enemies = [];
    }
}