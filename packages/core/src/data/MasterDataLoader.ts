import { MasterData, CharacterClass, CharacterStats, LevelGrowthStats, SaveData, CharacterSaveData } from '../types/common';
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

        // Try to load from shared data first, fallback to local assets
        const paths = [
            `./shared-data/characterClasses.json`,
            `${basePath}/characterClasses.json`
        ];

        let masterData: MasterData | null = null;
        let loadSource = 'unknown';

        for (const path of paths) {
            try {
                const characterClassesData = await this.loadJson(path);
                const validatedCharacterClasses = this.validateCharacterClasses(characterClassesData.characterClasses);
                
                masterData = {
                    characterClasses: validatedCharacterClasses,
                    enemies: [],
                    initialSave: this.createInitialSave(validatedCharacterClasses)
                };

                loadSource = path.includes('shared-data') ? 'shared' : 'local';
                console.log(`Master data loaded successfully from ${loadSource} source: ${path}`);
                break;
            } catch (error) {
                console.debug(`Failed to load from ${path}:`, error);
                continue;
            }
        }

        if (!masterData) {
            throw new Error('Failed to load master data from any source');
        }

        setMasterData(masterData);
        this.loaded = true;
        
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
}