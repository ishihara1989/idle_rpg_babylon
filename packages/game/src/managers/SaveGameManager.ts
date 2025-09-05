import { SaveData, CharacterSaveData } from '@idle-rpg/core';
import { getMasterData } from '@idle-rpg/core';

export class SaveGameManager {
    private static instance: SaveGameManager | null = null;
    private readonly SAVE_KEY = 'idle_rpg_save_data';
    private currentSaveData: SaveData | null = null;

    static getInstance(): SaveGameManager {
        if (!SaveGameManager.instance) {
            SaveGameManager.instance = new SaveGameManager();
        }
        return SaveGameManager.instance;
    }

    public createInitialSave(): SaveData {
        const masterData = getMasterData();
        if (!masterData) {
            throw new Error('Master data not loaded. Cannot create initial save.');
        }

        const initialSave = structuredClone(masterData.initialSave);
        this.currentSaveData = initialSave;
        this.saveToStorage();
        
        console.log('Initial save data created:', initialSave);
        return initialSave;
    }

    public loadSaveData(): SaveData | null {
        try {
            const savedData = localStorage.getItem(this.SAVE_KEY);
            if (savedData) {
                const parsed = JSON.parse(savedData);
                this.currentSaveData = this.validateSaveData(parsed);
                console.log('Save data loaded from localStorage:', this.currentSaveData);
                return this.currentSaveData;
            }
        } catch (error) {
            console.error('Failed to load save data:', error);
        }
        return null;
    }

    public getCurrentSaveData(): SaveData | null {
        return this.currentSaveData;
    }

    public updateCharacterExperience(characterId: string, experience: number): boolean {
        if (!this.currentSaveData) {
            console.error('No save data loaded');
            return false;
        }

        const character = this.currentSaveData.characters.find(c => c.id === characterId);
        if (!character) {
            console.error(`Character ${characterId} not found`);
            return false;
        }

        character.experience = Math.max(0, experience);
        this.saveToStorage();
        return true;
    }

    public unlockCharacter(characterId: string): boolean {
        if (!this.currentSaveData) {
            console.error('No save data loaded');
            return false;
        }

        const character = this.currentSaveData.characters.find(c => c.id === characterId);
        if (!character) {
            console.error(`Character ${characterId} not found`);
            return false;
        }

        character.isUnlocked = true;
        this.saveToStorage();
        console.log(`Character ${characterId} unlocked`);
        return true;
    }

    public getUnlockedCharacters(): CharacterSaveData[] {
        if (!this.currentSaveData) {
            return [];
        }
        return this.currentSaveData.characters.filter(c => c.isUnlocked);
    }

    private saveToStorage(): void {
        if (!this.currentSaveData) {
            console.error('No save data to save');
            return;
        }

        try {
            localStorage.setItem(this.SAVE_KEY, JSON.stringify(this.currentSaveData));
            console.log('Save data saved to localStorage');
        } catch (error) {
            console.error('Failed to save data to localStorage:', error);
        }
    }

    private validateSaveData(data: any): SaveData {
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid save data format');
        }

        if (!Array.isArray(data.characters)) {
            throw new Error('Save data must contain characters array');
        }

        const validatedCharacters: CharacterSaveData[] = data.characters.map((char: any) => {
            if (!char.id || typeof char.id !== 'string') {
                throw new Error('Character must have valid id');
            }
            if (typeof char.isUnlocked !== 'boolean') {
                throw new Error('Character must have valid isUnlocked boolean');
            }
            if (typeof char.experience !== 'number' || char.experience < 0) {
                throw new Error('Character must have valid experience number');
            }

            return {
                id: char.id,
                isUnlocked: char.isUnlocked,
                experience: char.experience
            };
        });

        return {
            characters: validatedCharacters
        };
    }

    public clearSaveData(): void {
        try {
            localStorage.removeItem(this.SAVE_KEY);
            this.currentSaveData = null;
            console.log('Save data cleared');
        } catch (error) {
            console.error('Failed to clear save data:', error);
        }
    }
}