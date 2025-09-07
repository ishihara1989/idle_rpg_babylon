import { MasterData, CharacterClass, CharacterStats, LevelGrowthStats, SaveData, CharacterSaveData, Enemy, StageData } from '../types/common';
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

        const stagesPaths = [
            `./shared-data/MasterData/stages.json`,
            `${basePath}/stages.json`
        ];

        let characterClasses: CharacterClass[] = [];
        let enemies: Enemy[] = [];
        let stages: StageData = { regions: [] };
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

        // Load stages
        for (const path of stagesPaths) {
            try {
                const stagesData = await this.loadJson(path);
                stages = this.validateStages(stagesData.stages);
                console.log(`Stages loaded from ${path.includes('shared-data') ? 'shared' : 'local'} source: ${path}`);
                break;
            } catch (error) {
                console.debug(`Failed to load stages from ${path}:`, error);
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

        if (stages.regions.length === 0) {
            console.warn('No stages loaded - using default stage data');
            stages = this.createDefaultStages();
        }

        const masterData: MasterData = {
            characterClasses,
            enemies,
            stages,
            initialSave: this.createInitialSave(characterClasses)
        };

        setMasterData(masterData);
        this.loaded = true;
        
        console.log(`Master data loaded successfully - ${characterClasses.length} character classes, ${enemies.length} enemies, ${stages.regions.length} regions`);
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

    private validateStages(stages: any): StageData {
        if (!stages || typeof stages !== 'object') {
            throw new Error('Stages must be an object');
        }

        if (!Array.isArray(stages.regions)) {
            throw new Error('Stages must have a regions array');
        }

        const validatedRegions = stages.regions.map((region: any, regionIndex: number) => {
            if (!region.id || typeof region.id !== 'string') {
                throw new Error(`Region at index ${regionIndex} missing valid id`);
            }
            
            if (!region.name || typeof region.name !== 'string') {
                throw new Error(`Region ${region.id} missing valid name`);
            }

            if (!region.nameJp || typeof region.nameJp !== 'string') {
                throw new Error(`Region ${region.id} missing valid nameJp`);
            }
            
            if (!region.description || typeof region.description !== 'string') {
                throw new Error(`Region ${region.id} missing valid description`);
            }

            if (!Array.isArray(region.subStages)) {
                throw new Error(`Region ${region.id} must have subStages array`);
            }

            const validatedSubStages = region.subStages.map((subStage: any, subIndex: number) => {
                if (!subStage.id || typeof subStage.id !== 'string') {
                    throw new Error(`Sub-stage at index ${subIndex} in region ${region.id} missing valid id`);
                }
                
                if (!subStage.name || typeof subStage.name !== 'string') {
                    throw new Error(`Sub-stage ${subStage.id} missing valid name`);
                }

                if (!subStage.nameJp || typeof subStage.nameJp !== 'string') {
                    throw new Error(`Sub-stage ${subStage.id} missing valid nameJp`);
                }

                if (!Array.isArray(subStage.waves)) {
                    throw new Error(`Sub-stage ${subStage.id} must have waves array`);
                }

                const validatedWaves = subStage.waves.map((wave: any, waveIndex: number) => {
                    if (!wave.id || typeof wave.id !== 'string') {
                        throw new Error(`Wave at index ${waveIndex} in sub-stage ${subStage.id} missing valid id`);
                    }
                    
                    if (!wave.name || typeof wave.name !== 'string') {
                        throw new Error(`Wave ${wave.id} missing valid name`);
                    }

                    if (!wave.nameJp || typeof wave.nameJp !== 'string') {
                        throw new Error(`Wave ${wave.id} missing valid nameJp`);
                    }

                    if (!Array.isArray(wave.enemies)) {
                        throw new Error(`Wave ${wave.id} must have enemies array`);
                    }

                    const validatedEnemies = wave.enemies.map((enemy: any, enemyIndex: number) => {
                        if (!enemy.enemyId || typeof enemy.enemyId !== 'string') {
                            throw new Error(`Enemy at index ${enemyIndex} in wave ${wave.id} missing valid enemyId`);
                        }

                        if (typeof enemy.count !== 'number' || enemy.count <= 0) {
                            throw new Error(`Enemy at index ${enemyIndex} in wave ${wave.id} must have valid count > 0`);
                        }

                        return {
                            enemyId: enemy.enemyId,
                            count: enemy.count
                        };
                    });

                    return {
                        id: wave.id,
                        name: wave.name,
                        nameJp: wave.nameJp,
                        enemies: validatedEnemies
                    };
                });

                return {
                    id: subStage.id,
                    name: subStage.name,
                    nameJp: subStage.nameJp,
                    waves: validatedWaves
                };
            });

            return {
                id: region.id,
                name: region.name,
                nameJp: region.nameJp,
                description: region.description,
                subStages: validatedSubStages
            };
        });

        return {
            regions: validatedRegions
        };
    }

    private createDefaultStages(): StageData {
        return {
            regions: [
                {
                    id: 'default-region',
                    name: 'Default Region',
                    nameJp: 'デフォルト地域',
                    description: 'Default region for testing',
                    subStages: [
                        {
                            id: 'default-substage-1',
                            name: 'Default Sub-Stage 1',
                            nameJp: 'デフォルトサブステージ1',
                            waves: [
                                {
                                    id: 'default-wave-1',
                                    name: 'Default Wave 1',
                                    nameJp: 'デフォルトウェーブ1',
                                    enemies: [
                                        { enemyId: 'default_slime', count: 1 }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        };
    }
}