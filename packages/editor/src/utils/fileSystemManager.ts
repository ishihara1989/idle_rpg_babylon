export interface FileSystemAccess {
    saveToFileSystem(data: any, filename: string): Promise<boolean>;
    isSupported(): boolean;
}

export class FileSystemManager implements FileSystemAccess {
    private sharedDataPath: string;
    
    constructor(sharedDataPath: string = '../../shared-data/MasterData') {
        this.sharedDataPath = sharedDataPath;
    }

    isSupported(): boolean {
        return 'showSaveFilePicker' in window;
    }

    async saveToFileSystem(data: any, filename: string): Promise<boolean> {
        if (!this.isSupported()) {
            console.warn('File System Access API not supported');
            return false;
        }

        try {
            // File System Access API を使用してファイルを保存
            const fileHandle = await (window as any).showSaveFilePicker({
                suggestedName: filename,
                types: [
                    {
                        description: 'JSON files',
                        accept: {
                            'application/json': ['.json'],
                        },
                    },
                ],
            });

            const writable = await fileHandle.createWritable();
            const jsonString = JSON.stringify(data, null, 2);
            await writable.write(jsonString);
            await writable.close();

            console.log('File saved successfully:', filename);
            return true;
        } catch (error) {
            console.error('Failed to save file:', error);
            return false;
        }
    }

    async saveToSharedData(data: any, filename: string): Promise<boolean> {
        try {
            console.log('Attempting to save to shared directory:', filename);
            
            const requestBody = {
                filename,
                data,
                path: this.sharedDataPath
            };
            
            console.log('Request body:', requestBody);
            
            const response = await fetch('/api/save-shared-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            console.log('Response status:', response.status);
            console.log('Response statusText:', response.statusText);

            if (response.ok) {
                const responseData = await response.json();
                console.log('Data saved to shared directory:', filename, responseData);
                return true;
            } else {
                const errorText = await response.text();
                console.error('Failed to save to shared directory:', response.statusText, errorText);
                return false;
            }
        } catch (error) {
            console.error('Error saving to shared directory:', error);
            return false;
        }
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
}

export class DataSyncManager {
    private fileSystemManager: FileSystemManager;
    private listeners: Set<() => void> = new Set();

    constructor() {
        this.fileSystemManager = new FileSystemManager();
    }

    async saveData(data: any, filename: string, options?: {
        useSharedDirectory?: boolean;
        downloadFallback?: boolean;
    }): Promise<boolean> {
        const { useSharedDirectory = true, downloadFallback = true } = options || {};

        // Always prioritize shared directory saving for predetermined paths
        if (useSharedDirectory) {
            const success = await this.fileSystemManager.saveToSharedData(data, filename);
            if (success) {
                this.notifyDataChanged();
                return true;
            }
        }

        // フォールバック: ダウンロード (skip file system access dialog)
        if (downloadFallback) {
            this.fileSystemManager.downloadAsJSON(data, filename);
            return true;
        }

        return false;
    }

    onDataChanged(callback: () => void): void {
        this.listeners.add(callback);
    }

    offDataChanged(callback: () => void): void {
        this.listeners.delete(callback);
    }

    private notifyDataChanged(): void {
        this.listeners.forEach(callback => callback());
    }
}