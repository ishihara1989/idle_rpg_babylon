export interface ImageInfo {
    filename: string;
    displayName: string;
}

export class ImageLoader {
    private static cachedImages: ImageInfo[] | null = null;
    private static cachedEnemyImages: ImageInfo[] | null = null;

    static async getCharacterImages(): Promise<ImageInfo[]> {
        if (this.cachedImages !== null) {
            return this.cachedImages;
        }

        try {
            const response = await fetch('/api/get-character-images');
            const data = await response.json();
            
            if (data.success) {
                this.cachedImages = data.images.map((filename: string) => ({
                    filename,
                    displayName: this.formatDisplayName(filename)
                }));
                return this.cachedImages!;
            } else {
                console.error('Failed to load character images:', data.error);
                return [];
            }
        } catch (error) {
            console.error('Error fetching character images:', error);
            return [];
        }
    }

    private static formatDisplayName(filename: string): string {
        return filename
            .replace(/\.(png|jpg|jpeg|gif|webp)$/i, '')
            .replace(/[_-]/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
    }

    static async getEnemyImages(): Promise<ImageInfo[]> {
        if (this.cachedEnemyImages !== null) {
            return this.cachedEnemyImages;
        }

        try {
            const response = await fetch('/api/get-enemy-images');
            const data = await response.json();
            
            if (data.success) {
                this.cachedEnemyImages = data.images.map((filename: string) => ({
                    filename,
                    displayName: this.formatDisplayName(filename)
                }));
                return this.cachedEnemyImages!;
            } else {
                console.error('Failed to load enemy images:', data.error);
                return [];
            }
        } catch (error) {
            console.error('Error fetching enemy images:', error);
            return [];
        }
    }

    static getImagePath(filename: string): string {
        return `/shared-data/images/character/${filename}`;
    }

    static getEnemyImagePath(filename: string): string {
        return `/shared-data/images/mob/${filename}`;
    }

    static clearCache(): void {
        this.cachedImages = null;
        this.cachedEnemyImages = null;
    }
}