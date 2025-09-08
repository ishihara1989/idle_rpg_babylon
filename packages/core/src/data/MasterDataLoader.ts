import { MasterData, CharacterClass, SaveData, CharacterSaveData, Enemy, StageData } from '../types/common';
import { setMasterData } from './masterData';
import { 
    validateCharacterClass, 
    validateEnemy, 
    validateRegion,
    ValidationException
} from '../utils/validation';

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

        try {
            return classes.map((cls, index) => validateCharacterClass(cls, index));
        } catch (error) {
            if (error instanceof ValidationException) {
                throw new Error(`Character class validation failed: ${error.message}`);
            }
            throw error;
        }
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

        try {
            return enemies.map((enemy, index) => validateEnemy(enemy, index));
        } catch (error) {
            if (error instanceof ValidationException) {
                throw new Error(`Enemy validation failed: ${error.message}`);
            }
            throw error;
        }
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

        try {
            const validatedRegions = stages.regions.map((region: any, index: number) => 
                validateRegion(region, index)
            );

            return {
                regions: validatedRegions
            };
        } catch (error) {
            if (error instanceof ValidationException) {
                throw new Error(`Stage validation failed: ${error.message}`);
            }
            throw error;
        }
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