import { CharacterClass, Enemy, StageData } from '@idle-rpg/core';
import { DataSyncManager } from './fileSystemManager';

export interface AssetLoadResult<T> {
    success: boolean;
    data?: T;
    error?: string;
}

export interface AssetSaveResult {
    success: boolean;
    error?: string;
}

export class AssetLoader {
    private cache = new Map<string, any>();
    private dataSyncManager: DataSyncManager;

    constructor() {
        this.dataSyncManager = new DataSyncManager();
    }
    
    async loadCharacterClasses(basePath: string = './shared-data/MasterData'): Promise<AssetLoadResult<CharacterClass[]>> {
        const cacheKey = `characterClasses_${basePath}`;
        
        if (this.cache.has(cacheKey)) {
            return {
                success: true,
                data: this.cache.get(cacheKey)
            };
        }

        try {
            const response = await fetch(`${basePath}/characterClasses.json`);
            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to load character classes: ${response.status} ${response.statusText}`
                };
            }

            const jsonData = await response.json();
            
            if (!jsonData.characterClasses || !Array.isArray(jsonData.characterClasses)) {
                return {
                    success: false,
                    error: 'Invalid character classes format: missing or invalid characterClasses array'
                };
            }

            const characterClasses = jsonData.characterClasses as CharacterClass[];
            this.cache.set(cacheKey, characterClasses);

            return {
                success: true,
                data: characterClasses
            };
        } catch (error) {
            return {
                success: false,
                error: `Error loading character classes: ${error}`
            };
        }
    }

    async saveCharacterClasses(
        characterClasses: CharacterClass[], 
        basePath: string = './shared-data/MasterData'
    ): Promise<AssetSaveResult> {
        try {
            const jsonData = {
                characterClasses: characterClasses
            };

            // For now, we'll use a mock API endpoint
            // In a real editor, this would save to the actual file system
            const response = await fetch(`${basePath}/characterClasses.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(jsonData, null, 2)
            });

            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to save character classes: ${response.status} ${response.statusText}`
                };
            }

            // Update cache
            const cacheKey = `characterClasses_${basePath}`;
            this.cache.set(cacheKey, characterClasses);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `Error saving character classes: ${error}`
            };
        }
    }

    async saveCharacterClassesToShared(characterClasses: CharacterClass[]): Promise<AssetSaveResult> {
        const data = { characterClasses };
        const success = await this.dataSyncManager.saveData(data, 'characterClasses.json', {
            useSharedDirectory: true,
            downloadFallback: true
        });

        return { success };
    }

    downloadAsJSON(data: any, filename: string): void {
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
    }

    async loadEnemies(basePath: string = './shared-data/MasterData'): Promise<AssetLoadResult<Enemy[]>> {
        const cacheKey = `enemies_${basePath}`;
        
        if (this.cache.has(cacheKey)) {
            return {
                success: true,
                data: this.cache.get(cacheKey)
            };
        }

        try {
            const response = await fetch(`${basePath}/enemies.json`);
            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to load enemies: ${response.status} ${response.statusText}`
                };
            }

            const jsonData = await response.json();
            
            if (!jsonData.enemies || !Array.isArray(jsonData.enemies)) {
                return {
                    success: false,
                    error: 'Invalid enemies format: missing or invalid enemies array'
                };
            }

            const enemies = jsonData.enemies as Enemy[];
            this.cache.set(cacheKey, enemies);

            return {
                success: true,
                data: enemies
            };
        } catch (error) {
            return {
                success: false,
                error: `Error loading enemies: ${error}`
            };
        }
    }

    async saveEnemies(
        enemies: Enemy[], 
        basePath: string = './shared-data/MasterData'
    ): Promise<AssetSaveResult> {
        try {
            const jsonData = {
                enemies: enemies
            };

            const response = await fetch(`${basePath}/enemies.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(jsonData, null, 2)
            });

            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to save enemies: ${response.status} ${response.statusText}`
                };
            }

            const cacheKey = `enemies_${basePath}`;
            this.cache.set(cacheKey, enemies);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `Error saving enemies: ${error}`
            };
        }
    }

    async saveEnemiesToShared(enemies: Enemy[]): Promise<AssetSaveResult> {
        const data = { enemies };
        const success = await this.dataSyncManager.saveData(data, 'enemies.json', {
            useSharedDirectory: true,
            downloadFallback: true
        });

        return { success };
    }

    async loadStages(basePath: string = './shared-data/MasterData'): Promise<AssetLoadResult<StageData>> {
        const cacheKey = `stages_${basePath}`;
        
        if (this.cache.has(cacheKey)) {
            return {
                success: true,
                data: this.cache.get(cacheKey)
            };
        }

        try {
            const response = await fetch(`${basePath}/stages.json`);
            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to load stages: ${response.status} ${response.statusText}`
                };
            }

            const jsonData = await response.json();
            
            if (!jsonData.stages) {
                return {
                    success: false,
                    error: 'Invalid stages format: missing stages object'
                };
            }

            const stages = jsonData.stages as StageData;
            this.cache.set(cacheKey, stages);

            return {
                success: true,
                data: stages
            };
        } catch (error) {
            return {
                success: false,
                error: `Error loading stages: ${error}`
            };
        }
    }

    async saveStages(
        stages: StageData, 
        basePath: string = './shared-data/MasterData'
    ): Promise<AssetSaveResult> {
        try {
            const jsonData = {
                stages: stages
            };

            const response = await fetch(`${basePath}/stages.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(jsonData, null, 2)
            });

            if (!response.ok) {
                return {
                    success: false,
                    error: `Failed to save stages: ${response.status} ${response.statusText}`
                };
            }

            const cacheKey = `stages_${basePath}`;
            this.cache.set(cacheKey, stages);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `Error saving stages: ${error}`
            };
        }
    }

    async saveStagesToShared(stages: StageData): Promise<AssetSaveResult> {
        const data = { stages };
        const success = await this.dataSyncManager.saveData(data, 'stages.json', {
            useSharedDirectory: true,
            downloadFallback: true
        });

        return { success };
    }

    clearCache(): void {
        this.cache.clear();
    }

    invalidateCache(key: string): void {
        this.cache.delete(key);
    }
}