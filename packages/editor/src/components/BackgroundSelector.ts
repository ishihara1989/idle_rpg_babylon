export interface BackgroundChangeEvent {
    backgroundImage: string;
}

export class BackgroundSelector {
    private container: HTMLElement;
    private currentSelection: string = '';
    private onChangeCallback?: (event: BackgroundChangeEvent) => void;
    private backgroundImages: string[] = [
        'cave.png',
        'cosmic.png', 
        'desert.png',
        'forest.png',
        'jewel.png',
        'mountain.png',
        'river.png',
        'seaside.png',
        'swamp.png',
        'title.png'
    ];

    constructor(container: HTMLElement) {
        this.container = container;
    }

    setCurrentSelection(backgroundImage: string = ''): void {
        this.currentSelection = backgroundImage;
        this.render();
    }

    onChange(callback: (event: BackgroundChangeEvent) => void): void {
        this.onChangeCallback = callback;
    }

    private render(): void {
        const selectorHtml = `
            <div class="background-selector">
                <div class="form-group">
                    <label>Background Image:</label>
                    <select id="background-select">
                        <option value="">None</option>
                        ${this.backgroundImages.map(image => `
                            <option value="${image}" ${this.currentSelection === image ? 'selected' : ''}>
                                ${this.getDisplayName(image)}
                            </option>
                        `).join('')}
                    </select>
                </div>
                <div class="background-preview" style="display: ${this.currentSelection ? 'block' : 'none'}">
                    <img id="background-preview-image" 
                         src="/shared-data/images/background/${this.currentSelection}" 
                         alt="Background Preview"
                         style="max-width: 100%; height: auto; border-radius: 4px;">
                </div>
            </div>

            <style>
                .background-selector {
                    margin-bottom: 16px;
                }

                .background-preview {
                    margin-top: 8px;
                    text-align: center;
                    padding: 8px;
                    background: #1e1e1e;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                }

                .background-preview img {
                    max-height: 200px;
                    border: 1px solid #555;
                }
            </style>
        `;

        this.container.innerHTML = selectorHtml;
        this.attachEventListeners();
    }

    private attachEventListeners(): void {
        const selectElement = this.container.querySelector('#background-select') as HTMLSelectElement;
        selectElement?.addEventListener('change', (e) => {
            const selectedValue = (e.target as HTMLSelectElement).value;
            this.currentSelection = selectedValue;
            this.updatePreview();
            this.notifyChange();
        });
    }

    private updatePreview(): void {
        const previewContainer = this.container.querySelector('.background-preview');
        const previewImage = this.container.querySelector('#background-preview-image') as HTMLImageElement;
        
        if (this.currentSelection) {
            previewContainer?.setAttribute('style', 'display: block; margin-top: 8px; text-align: center; padding: 8px; background: #1e1e1e; border: 1px solid #3c3c3c; border-radius: 4px;');
            if (previewImage) {
                previewImage.src = `/shared-data/images/background/${this.currentSelection}`;
            }
        } else {
            previewContainer?.setAttribute('style', 'display: none;');
        }
    }

    private getDisplayName(filename: string): string {
        const name = filename.replace('.png', '');
        return name.charAt(0).toUpperCase() + name.slice(1);
    }

    private notifyChange(): void {
        if (this.onChangeCallback) {
            this.onChangeCallback({
                backgroundImage: this.currentSelection
            });
        }
    }
}