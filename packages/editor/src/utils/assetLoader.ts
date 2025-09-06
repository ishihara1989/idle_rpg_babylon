import { CharacterClass } from '@idle-rpg/core';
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
    
    async loadCharacterClasses(basePath: string = './assets/data'): Promise<AssetLoadResult<CharacterClass[]>> {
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
        basePath: string = './assets/data'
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

    clearCache(): void {
        this.cache.clear();
    }

    invalidateCache(key: string): void {
        this.cache.delete(key);
    }
}