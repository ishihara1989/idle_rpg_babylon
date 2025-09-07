import { Enemy } from '@idle-rpg/core';
import { ImageLoader, ImageInfo } from '../utils/imageLoader';

export interface EnemyChangeEvent {
    enemy: Enemy;
    isModified: boolean;
}

export class EnemyForm {
    private container: HTMLElement;
    private currentEnemy: Enemy | null = null;
    private originalEnemy: Enemy | null = null;
    private onChangeCallback?: (event: EnemyChangeEvent) => void;
    private availableImages: ImageInfo[] = [];

    constructor(container: HTMLElement) {
        this.container = container;
    }

    async setEnemy(enemy: Enemy): Promise<void> {
        this.currentEnemy = JSON.parse(JSON.stringify(enemy));
        this.originalEnemy = JSON.parse(JSON.stringify(enemy));
        await this.loadImages();
        this.render();
    }

    getCurrentEnemy(): Enemy | null {
        return this.currentEnemy ? JSON.parse(JSON.stringify(this.currentEnemy)) : null;
    }

    isModified(): boolean {
        if (!this.currentEnemy || !this.originalEnemy) {
            return false;
        }
        return JSON.stringify(this.currentEnemy) !== JSON.stringify(this.originalEnemy);
    }

    onChange(callback: (event: EnemyChangeEvent) => void): void {
        this.onChangeCallback = callback;
    }

    private render(): void {
        if (!this.currentEnemy) {
            this.container.innerHTML = '<p style="margin: 16px; color: #888;">Select an enemy to edit.</p>';
            return;
        }

        const formHtml = `
            <div class="enemy-form">
                <div class="form-section">
                    <h4>Basic Information</h4>
                    <div class="form-group">
                        <label>ID:</label>
                        <input type="text" id="enemy-id" value="${this.currentEnemy.id}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Name:</label>
                        <input type="text" id="enemy-name" value="${this.currentEnemy.name}">
                    </div>
                    <div class="form-group">
                        <label>Japanese Name:</label>
                        <input type="text" id="enemy-nameJp" value="${this.currentEnemy.nameJp}">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="enemy-description" rows="3">${this.currentEnemy.description}</textarea>
                    </div>
                    <div class="form-group">
                        <label>Enemy Image:</label>
                        <select id="enemy-image" class="image-select">
                            <option value="">No image selected</option>
                            ${this.availableImages.map(img => `
                                <option value="${img.filename}" ${this.currentEnemy?.imagePath === img.filename ? 'selected' : ''}>
                                    ${img.displayName}
                                </option>
                            `).join('')}
                        </select>
                        <div id="image-preview" class="image-preview">
                            ${this.currentEnemy?.imagePath ? `
                                <img src="${ImageLoader.getEnemyImagePath(this.currentEnemy.imagePath)}" alt="Enemy preview" />
                            ` : ''}
                        </div>
                    </div>
                </div>

                <div class="form-section">
                    <h4>Battle Stats</h4>
                    <div class="stats-grid">
                        <div class="form-group">
                            <label>HP:</label>
                            <input type="number" id="enemy-hp" value="${this.currentEnemy.stats.hp}" min="1">
                        </div>
                        <div class="form-group">
                            <label>Attack:</label>
                            <input type="number" id="enemy-attack" value="${this.currentEnemy.stats.attack}" min="1">
                        </div>
                    </div>
                </div>

                <div class="form-section">
                    <div class="form-actions">
                        <button id="reset-btn" type="button">Reset Changes</button>
                        <button id="export-btn" type="button">Export JSON</button>
                    </div>
                </div>
            </div>

            <style>
                .enemy-form {
                    padding: 16px;
                    color: white;
                }
                
                .form-section {
                    margin-bottom: 24px;
                    border-bottom: 1px solid #3c3c3c;
                    padding-bottom: 16px;
                }
                
                .form-section:last-child {
                    border-bottom: none;
                }
                
                .form-section h4 {
                    margin: 0 0 12px 0;
                    color: #fff;
                }
                
                .form-group {
                    margin-bottom: 12px;
                }
                
                .form-group label {
                    display: block;
                    margin-bottom: 4px;
                    font-size: 12px;
                    color: #ccc;
                }
                
                .form-group input,
                .form-group textarea {
                    width: 100%;
                    padding: 6px 8px;
                    background: #1e1e1e;
                    border: 1px solid #3c3c3c;
                    color: white;
                    border-radius: 4px;
                    font-size: 13px;
                    box-sizing: border-box;
                }
                
                .form-group input:focus,
                .form-group textarea:focus {
                    outline: none;
                    border-color: #007acc;
                }
                
                .form-group input[readonly] {
                    background: #2d2d2d;
                    color: #888;
                }
                
                .stats-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 8px;
                }
                
                .form-actions {
                    display: flex;
                    gap: 8px;
                }
                
                .form-actions button {
                    padding: 8px 16px;
                    background: #0e639c;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                }
                
                .form-actions button:hover {
                    background: #1177bb;
                }
                
                .form-actions button:disabled {
                    background: #666;
                    cursor: not-allowed;
                }
                
                .image-select {
                    width: 100%;
                    padding: 6px 8px;
                    background: #1e1e1e;
                    border: 1px solid #3c3c3c;
                    color: white;
                    border-radius: 4px;
                    font-size: 13px;
                    box-sizing: border-box;
                }
                
                .image-select:focus {
                    outline: none;
                    border-color: #007acc;
                }
                
                .image-preview {
                    margin-top: 8px;
                    text-align: center;
                }
                
                .image-preview img {
                    max-width: 200px;
                    max-height: 200px;
                    border-radius: 4px;
                    border: 1px solid #3c3c3c;
                    object-fit: contain;
                }
            </style>
        `;

        this.container.innerHTML = formHtml;
        this.attachEventListeners();
    }

    private attachEventListeners(): void {
        if (!this.currentEnemy) return;

        // Basic info listeners
        this.addInputListener('enemy-name', (value) => {
            this.currentEnemy!.name = value;
        });

        this.addInputListener('enemy-nameJp', (value) => {
            this.currentEnemy!.nameJp = value;
        });

        this.addInputListener('enemy-description', (value) => {
            this.currentEnemy!.description = value;
        });

        this.addImageSelectListener('enemy-image', (value) => {
            this.currentEnemy!.imagePath = value || undefined;
            this.updateImagePreview(value);
        });

        // Stats listeners
        this.addNumberInputListener('enemy-hp', (value) => {
            this.currentEnemy!.stats.hp = Math.max(1, value);
        });

        this.addNumberInputListener('enemy-attack', (value) => {
            this.currentEnemy!.stats.attack = Math.max(1, value);
        });

        // Action buttons
        const resetBtn = this.container.querySelector('#reset-btn') as HTMLButtonElement;
        resetBtn?.addEventListener('click', () => this.resetChanges());

        const exportBtn = this.container.querySelector('#export-btn') as HTMLButtonElement;
        exportBtn?.addEventListener('click', () => this.exportJSON());
    }

    private addInputListener(id: string, callback: (value: string) => void): void {
        const element = this.container.querySelector(`#${id}`) as HTMLInputElement;
        element?.addEventListener('input', (e) => {
            callback((e.target as HTMLInputElement).value);
            this.notifyChange();
        });
    }

    private addNumberInputListener(id: string, callback: (value: number) => void): void {
        const element = this.container.querySelector(`#${id}`) as HTMLInputElement;
        element?.addEventListener('input', (e) => {
            const value = parseFloat((e.target as HTMLInputElement).value) || 1;
            callback(value);
            this.notifyChange();
        });
    }

    private async loadImages(): Promise<void> {
        this.availableImages = await ImageLoader.getEnemyImages();
    }

    private addImageSelectListener(id: string, callback: (value: string) => void): void {
        const element = this.container.querySelector(`#${id}`) as HTMLSelectElement;
        element?.addEventListener('change', (e) => {
            callback((e.target as HTMLSelectElement).value);
            this.notifyChange();
        });
    }

    private updateImagePreview(imagePath: string): void {
        const previewElement = this.container.querySelector('#image-preview');
        if (!previewElement) return;

        if (imagePath) {
            previewElement.innerHTML = `
                <img src="${ImageLoader.getEnemyImagePath(imagePath)}" alt="Enemy preview" />
            `;
        } else {
            previewElement.innerHTML = '';
        }
    }

    private resetChanges(): void {
        if (this.originalEnemy) {
            this.setEnemy(this.originalEnemy);
        }
    }

    private exportJSON(): void {
        if (this.currentEnemy) {
            const dataStr = JSON.stringify(this.currentEnemy, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `${this.currentEnemy.id}_enemy.json`;
            link.click();
            
            URL.revokeObjectURL(url);
        }
    }

    private notifyChange(): void {
        if (this.onChangeCallback && this.currentEnemy) {
            this.onChangeCallback({
                enemy: this.currentEnemy,
                isModified: this.isModified()
            });
        }
    }
}