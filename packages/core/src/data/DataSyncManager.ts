import { MasterData } from '../types/common';

export interface DataWatchOptions {
    pollInterval?: number;
    watchSharedData?: boolean;
}

export interface DataChangeEvent {
    type: 'masterData';
    data: MasterData;
    source: 'shared' | 'local';
}

export class DataSyncManager {
    private listeners: Set<(event: DataChangeEvent) => void> = new Set();
    private watchInterval: number | null = null;
    private lastModified: Map<string, number> = new Map();
    private isWatching = false;

    constructor() {}

    async startWatching(options: DataWatchOptions = {}): Promise<void> {
        if (this.isWatching) {
            console.warn('DataSyncManager is already watching');
            return;
        }

        const { pollInterval = 2000, watchSharedData = true } = options;
        this.isWatching = true;

        if (watchSharedData) {
            this.watchInterval = window.setInterval(() => {
                this.checkForDataChanges();
            }, pollInterval);

            console.log('DataSyncManager started watching for changes');
        }
    }

    stopWatching(): void {
        if (this.watchInterval) {
            clearInterval(this.watchInterval);
            this.watchInterval = null;
        }
        this.isWatching = false;
        this.lastModified.clear();
        console.log('DataSyncManager stopped watching');
    }

    onDataChanged(callback: (event: DataChangeEvent) => void): void {
        this.listeners.add(callback);
    }

    offDataChanged(callback: (event: DataChangeEvent) => void): void {
        this.listeners.delete(callback);
    }

    private async checkForDataChanges(): Promise<void> {
        try {
            await this.checkFileChanges('./shared-data/characterClasses.json', 'masterData');
        } catch (error) {
            console.debug('Data sync check failed (likely no shared data):', error);
        }
    }

    private async checkFileChanges(filePath: string, dataType: string): Promise<void> {
        try {
            const response = await fetch(filePath, { 
                method: 'HEAD',
                cache: 'no-cache'
            });
            
            if (response.ok) {
                const lastModifiedHeader = response.headers.get('Last-Modified');
                const etag = response.headers.get('ETag');
                
                const currentTimestamp = lastModifiedHeader 
                    ? new Date(lastModifiedHeader).getTime() 
                    : etag ? etag.hashCode() : Date.now();

                const lastKnownTimestamp = this.lastModified.get(filePath);
                
                // Initialize timestamp if this is the first check
                if (lastKnownTimestamp === undefined) {
                    this.lastModified.set(filePath, currentTimestamp);
                    return;
                }
                
                if (lastKnownTimestamp !== currentTimestamp) {
                    console.log(`Detected change in ${filePath}, reloading...`);
                    await this.reloadDataFromFile(filePath, dataType);
                    this.lastModified.set(filePath, currentTimestamp);
                }
            }
        } catch (error) {
            // Handle specific error types
            if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
                // Network error or file not found - don't log unless debugging
                console.debug(`File not accessible: ${filePath}`);
            } else {
                console.debug(`Error checking file changes for ${filePath}:`, error);
            }
        }
    }

    private async reloadDataFromFile(filePath: string, dataType: string): Promise<void> {
        try {
            const response = await fetch(filePath, { cache: 'no-cache' });
            if (!response.ok) {
                throw new Error(`Failed to fetch ${filePath}: ${response.statusText}`);
            }

            const jsonData = await response.json();
            
            if (dataType === 'masterData' && jsonData.characterClasses) {
                const event: DataChangeEvent = {
                    type: 'masterData',
                    data: {
                        characterClasses: jsonData.characterClasses,
                        enemies: jsonData.enemies || [],
                        stages: jsonData.stages || { regions: [] },
                        initialSave: { characters: [] } // Will be regenerated
                    },
                    source: 'shared'
                };

                this.notifyListeners(event);
            }
        } catch (error) {
            console.error(`Failed to reload data from ${filePath}:`, error);
        }
    }

    private notifyListeners(event: DataChangeEvent): void {
        this.listeners.forEach(callback => {
            try {
                callback(event);
            } catch (error) {
                console.error('Error in data change listener:', error);
            }
        });
    }

    dispose(): void {
        this.stopWatching();
        this.listeners.clear();
    }
}

// Utility extension for String to generate hash codes
declare global {
    interface String {
        hashCode(): number;
    }
}

String.prototype.hashCode = function(): number {
    let hash = 0;
    if (this.length === 0) return hash;
    for (let i = 0; i < this.length; i++) {
        const char = this.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return hash;
};