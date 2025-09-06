import { MasterData, CharacterClass, CharacterStats, LevelGrowthStats, SaveData, CharacterSaveData, Enemy } from '../types/common';
import { setMasterData } from './masterData';

export class MasterDataLoader {
    private static instance: MasterDataLoader | null = null;
    private loaded = false;

    static getInstance(): MasterDataLoader {
        if (!MasterDataLoader.instance) {
            MasterDataLoader.instance = new MasterDataLoader();
        }
        return MasterDataLoader.instance;
    }

    async loadMasterData(basePath: string = './assets/data'): Promise<MasterData> {
        if (this.loaded) {
            throw new Error('Master data has already been loaded');
        }

        // Try to load from shared data first, then fallback to local assets
        const characterClassesPaths = [
            `./shared-data/MasterData/characterClasses.json`,
            `${basePath}/characterClasses.json`
        ];

        const enemiesPaths = [
            `./shared-data/MasterData/enemies.json`,
            `${basePath}/enemies.json`
        ];

        let characterClasses: CharacterClass[] = [];
        let enemies: Enemy[] = [];
        let loadSource = 'unknown';

        // Load character classes
        for (const path of characterClassesPaths) {
            try {
                const characterClassesData = await this.loadJson(path);
                characterClasses = this.validateCharacterClasses(characterClassesData.characterClasses);
                loadSource = path.includes('shared-data') ? 'shared' : 'local';
                console.log(`Character classes loaded from ${loadSource} source: ${path}`);
                break;
            } catch (error) {
                console.debug(`Failed to load character classes from ${path}:`, error);
                continue;
            }
        }

        // Load enemies
        for (const path of enemiesPaths) {
            try {
                const enemiesData = await this.loadJson(path);
                enemies = this.validateEnemies(enemiesData.enemies);
                console.log(`Enemies loaded from ${path.includes('shared-data') ? 'shared' : 'local'} source: ${path}`);
                break;
            } catch (error) {
                console.debug(`Failed to load enemies from ${path}:`, error);
                continue;
            }
        }

        if (characterClasses.length === 0) {
            throw new Error('Failed to load character classes from any source');
        }

        if (enemies.length === 0) {
            console.warn('No enemies loaded - battle simulator may not work properly');
            enemies = this.createDefaultEnemies();
        }

        const masterData: MasterData = {
            characterClasses,
            enemies,
            initialSave: this.createInitialSave(characterClasses)
        };

        setMasterData(masterData);
        this.loaded = true;
        
        console.log(`Master data loaded successfully - ${characterClasses.length} character classes, ${enemies.length} enemies`);
        return masterData;
    }

    async reloadMasterData(basePath: string = './assets/data'): Promise<MasterData> {
        this.loaded = false;
        return this.loadMasterData(basePath);
    }

    private async loadJson(path: string): Promise<any> {
        try {
            const response = await fetch(path);
            if (!response.ok) {
                throw new Error(`Failed to load ${path}: ${response.status} ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            throw new Error(`Error loading JSON from ${path}: ${error}`);
        }
    }

    private validateCharacterClasses(classes: any[]): CharacterClass[] {
        if (!Array.isArray(classes)) {
            throw new Error('Character classes must be an array');
        }

        return classes.map((cls, index) => {
            if (!cls.id || typeof cls.id !== 'string') {
                throw new Error(`Character class at index ${index} missing valid id`);
            }
            
            if (!cls.name || typeof cls.name !== 'string') {
                throw new Error(`Character class ${cls.id} missing valid name`);
            }

            if (!cls.nameJp || typeof cls.nameJp !== 'string') {
                throw new Error(`Character class ${cls.id} missing valid nameJp`);
            }
            
            if (!cls.description || typeof cls.description !== 'string') {
                throw new Error(`Character class ${cls.id} missing valid description`);
            }
            
            if (!cls.initialStats) {
                throw new Error(`Character class ${cls.id} missing initialStats`);
            }

            if (!cls.levelGrowth) {
                throw new Error(`Character class ${cls.id} missing levelGrowth`);
            }

            const stats = this.validateCharacterStats(cls.initialStats, cls.id);
            const levelGrowth = this.validateLevelGrowthStats(cls.levelGrowth, cls.id);
            
            return {
                id: cls.id,
                name: cls.name,
                nameJp: cls.nameJp,
                description: cls.description,
                initialStats: stats,
                levelGrowth: levelGrowth
            };
        });
    }

    private validateCharacterStats(stats: any, classId: string): CharacterStats {
        const requiredStats = ['strength', 'intelligence', 'stamina', 'spirit'];
        
        for (const stat of requiredStats) {
            if (typeof stats[stat] !== 'number' || stats[stat] < 0) {
                throw new Error(`Character class ${classId} has invalid ${stat} value`);
            }
        }
        
        return {
            strength: stats.strength,
            intelligence: stats.intelligence,
            stamina: stats.stamina,
            spirit: stats.spirit
        };
    }

    private validateLevelGrowthStats(levelGrowth: any, classId: string): LevelGrowthStats {
        const requiredStats = ['strength', 'intelligence', 'stamina', 'spirit'];
        
        for (const stat of requiredStats) {
            if (typeof levelGrowth[stat] !== 'number' || levelGrowth[stat] < 0) {
                throw new Error(`Character class ${classId} has invalid level growth ${stat} value`);
            }
        }
        
        return {
            strength: levelGrowth.strength,
            intelligence: levelGrowth.intelligence,
            stamina: levelGrowth.stamina,
            spirit: levelGrowth.spirit
        };
    }

    private createInitialSave(characterClasses: CharacterClass[]): SaveData {
        const characters: CharacterSaveData[] = characterClasses.map(cls => ({
            id: cls.id,
            isUnlocked: cls.id === 'warrior',
            experience: 0
        }));

        return {
            characters
        };
    }

    private validateEnemies(enemies: any[]): Enemy[] {
        if (!Array.isArray(enemies)) {
            throw new Error('Enemies must be an array');
        }

        return enemies.map((enemy, index) => {
            if (!enemy.id || typeof enemy.id !== 'string') {
                throw new Error(`Enemy at index ${index} missing valid id`);
            }
            
            if (!enemy.name || typeof enemy.name !== 'string') {
                throw new Error(`Enemy ${enemy.id} missing valid name`);
            }

            if (!enemy.nameJp || typeof enemy.nameJp !== 'string') {
                throw new Error(`Enemy ${enemy.id} missing valid nameJp`);
            }
            
            if (!enemy.description || typeof enemy.description !== 'string') {
                throw new Error(`Enemy ${enemy.id} missing valid description`);
            }
            
            if (!enemy.stats) {
                throw new Error(`Enemy ${enemy.id} missing stats`);
            }

            if (typeof enemy.stats.hp !== 'number' || enemy.stats.hp <= 0) {
                throw new Error(`Enemy ${enemy.id} has invalid HP value`);
            }

            if (typeof enemy.stats.attack !== 'number' || enemy.stats.attack <= 0) {
                throw new Error(`Enemy ${enemy.id} has invalid attack value`);
            }
            
            return {
                id: enemy.id,
                name: enemy.name,
                nameJp: enemy.nameJp,
                description: enemy.description,
                stats: {
                    hp: enemy.stats.hp,
                    attack: enemy.stats.attack
                }
            };
        });
    }

    private createDefaultEnemies(): Enemy[] {
        return [
            {
                id: 'default_slime',
                name: 'Default Slime',
                nameJp: 'デフォルトスライム',
                description: 'Default enemy for testing',
                stats: {
                    hp: 30,
                    attack: 8
                }
            }
        ];
    }
}