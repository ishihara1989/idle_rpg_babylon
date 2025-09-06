export interface FileSystemAccess {
    saveToFileSystem(data: any, filename: string): Promise<boolean>;
    isSupported(): boolean;
}

export class FileSystemManager implements FileSystemAccess {
    private sharedDataPath: string;
    
    constructor(sharedDataPath: string = '../../shared-data') {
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
            // 開発環境での共有データディレクトリへの保存を試みる
            // 実際にはブラウザから直接ファイルシステムに書き込むことはできないため、
            // 開発サーバー経由での保存APIを実装する必要がある
            
            const response = await fetch('/api/save-shared-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    filename,
                    data,
                    path: this.sharedDataPath
                })
            });

            if (response.ok) {
                console.log('Data saved to shared directory:', filename);
                return true;
            } else {
                console.error('Failed to save to shared directory:', response.statusText);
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

        if (useSharedDirectory) {
            const success = await this.fileSystemManager.saveToSharedData(data, filename);
            if (success) {
                this.notifyDataChanged();
                return true;
            }
        }

        // File System Access API での保存を試行
        if (this.fileSystemManager.isSupported()) {
            const success = await this.fileSystemManager.saveToFileSystem(data, filename);
            if (success) {
                this.notifyDataChanged();
                return true;
            }
        }

        // フォールバック: ダウンロード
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