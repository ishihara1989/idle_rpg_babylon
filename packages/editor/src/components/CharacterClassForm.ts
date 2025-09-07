import { CharacterClass } from '@idle-rpg/core';
import { StatusCalculations } from '@idle-rpg/core';
import { ImageLoader, ImageInfo } from '../utils/imageLoader';

export interface CharacterClassChangeEvent {
    characterClass: CharacterClass;
    isModified: boolean;
}

export class CharacterClassForm {
    private container: HTMLElement;
    private currentCharacterClass: CharacterClass | null = null;
    private originalCharacterClass: CharacterClass | null = null;
    private onChangeCallback?: (event: CharacterClassChangeEvent) => void;
    private availableImages: ImageInfo[] = [];

    constructor(container: HTMLElement) {
        this.container = container;
    }

    async setCharacterClass(characterClass: CharacterClass): Promise<void> {
        this.currentCharacterClass = JSON.parse(JSON.stringify(characterClass));
        this.originalCharacterClass = JSON.parse(JSON.stringify(characterClass));
        await this.loadImages();
        this.render();
    }

    getCurrentCharacterClass(): CharacterClass | null {
        return this.currentCharacterClass ? JSON.parse(JSON.stringify(this.currentCharacterClass)) : null;
    }

    isModified(): boolean {
        if (!this.currentCharacterClass || !this.originalCharacterClass) {
            return false;
        }
        return JSON.stringify(this.currentCharacterClass) !== JSON.stringify(this.originalCharacterClass);
    }

    onChange(callback: (event: CharacterClassChangeEvent) => void): void {
        this.onChangeCallback = callback;
    }

    private render(): void {
        if (!this.currentCharacterClass) {
            this.container.innerHTML = '<p style="margin: 16px; color: #888;">Select a character class to edit.</p>';
            return;
        }

        const formHtml = `
            <div class="character-form">
                <div class="form-section">
                    <h4>Basic Information</h4>
                    <div class="form-group">
                        <label>ID:</label>
                        <input type="text" id="char-id" value="${this.currentCharacterClass.id}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Name:</label>
                        <input type="text" id="char-name" value="${this.currentCharacterClass.name}">
                    </div>
                    <div class="form-group">
                        <label>Japanese Name:</label>
                        <input type="text" id="char-nameJp" value="${this.currentCharacterClass.nameJp}">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="char-description" rows="3">${this.currentCharacterClass.description}</textarea>
                    </div>
                    <div class="form-group">
                        <label>Character Image:</label>
                        <select id="char-image" class="image-select">
                            <option value="">No image selected</option>
                            ${this.availableImages.map(img => `
                                <option value="${img.filename}" ${this.currentCharacterClass?.imagePath === img.filename ? 'selected' : ''}>
                                    ${img.displayName}
                                </option>
                            `).join('')}
                        </select>
                        <div id="image-preview" class="image-preview">
                            ${this.currentCharacterClass?.imagePath ? `
                                <img src="${ImageLoader.getImagePath(this.currentCharacterClass.imagePath)}" alt="Character preview" />
                            ` : ''}
                        </div>
                    </div>
                </div>

                <div class="form-section">
                    <h4>Initial Stats</h4>
                    <div class="stats-grid">
                        <div class="form-group">
                            <label>Strength:</label>
                            <input type="number" id="initial-strength" value="${this.currentCharacterClass.initialStats.strength}" min="0">
                        </div>
                        <div class="form-group">
                            <label>Intelligence:</label>
                            <input type="number" id="initial-intelligence" value="${this.currentCharacterClass.initialStats.intelligence}" min="0">
                        </div>
                        <div class="form-group">
                            <label>Stamina:</label>
                            <input type="number" id="initial-stamina" value="${this.currentCharacterClass.initialStats.stamina}" min="0">
                        </div>
                        <div class="form-group">
                            <label>Spirit:</label>
                            <input type="number" id="initial-spirit" value="${this.currentCharacterClass.initialStats.spirit}" min="0">
                        </div>
                    </div>
                </div>

                <div class="form-section">
                    <h4>Level Growth</h4>
                    <div class="stats-grid">
                        <div class="form-group">
                            <label>Strength Growth:</label>
                            <input type="number" id="growth-strength" value="${this.currentCharacterClass.levelGrowth.strength}" min="0" step="0.1">
                        </div>
                        <div class="form-group">
                            <label>Intelligence Growth:</label>
                            <input type="number" id="growth-intelligence" value="${this.currentCharacterClass.levelGrowth.intelligence}" min="0" step="0.1">
                        </div>
                        <div class="form-group">
                            <label>Stamina Growth:</label>
                            <input type="number" id="growth-stamina" value="${this.currentCharacterClass.levelGrowth.stamina}" min="0" step="0.1">
                        </div>
                        <div class="form-group">
                            <label>Spirit Growth:</label>
                            <input type="number" id="growth-spirit" value="${this.currentCharacterClass.levelGrowth.spirit}" min="0" step="0.1">
                        </div>
                    </div>
                </div>

                <div class="form-section">
                    <h4>Calculated Stats Preview</h4>
                    <div id="calculated-stats" class="calculated-stats">
                        <!-- Will be populated by updateCalculatedStats -->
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
                .character-form {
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
                
                .calculated-stats {
                    background: #1e1e1e;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                    padding: 12px;
                    font-size: 12px;
                }
                
                .calculated-stats .level-preview {
                    margin-bottom: 12px;
                }
                
                .calculated-stats .stat-row {
                    display: flex;
                    justify-content: space-between;
                    margin: 4px 0;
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
        this.updateCalculatedStats();
    }

    private attachEventListeners(): void {
        if (!this.currentCharacterClass) return;

        // Basic info listeners
        this.addInputListener('char-name', (value) => {
            this.currentCharacterClass!.name = value;
        });

        this.addInputListener('char-nameJp', (value) => {
            this.currentCharacterClass!.nameJp = value;
        });

        this.addInputListener('char-description', (value) => {
            this.currentCharacterClass!.description = value;
        });

        this.addImageSelectListener('char-image', (value) => {
            this.currentCharacterClass!.imagePath = value || undefined;
            this.updateImagePreview(value);
        });

        // Initial stats listeners
        this.addNumberInputListener('initial-strength', (value) => {
            this.currentCharacterClass!.initialStats.strength = value;
        });

        this.addNumberInputListener('initial-intelligence', (value) => {
            this.currentCharacterClass!.initialStats.intelligence = value;
        });

        this.addNumberInputListener('initial-stamina', (value) => {
            this.currentCharacterClass!.initialStats.stamina = value;
        });

        this.addNumberInputListener('initial-spirit', (value) => {
            this.currentCharacterClass!.initialStats.spirit = value;
        });

        // Growth stats listeners
        this.addNumberInputListener('growth-strength', (value) => {
            this.currentCharacterClass!.levelGrowth.strength = value;
        });

        this.addNumberInputListener('growth-intelligence', (value) => {
            this.currentCharacterClass!.levelGrowth.intelligence = value;
        });

        this.addNumberInputListener('growth-stamina', (value) => {
            this.currentCharacterClass!.levelGrowth.stamina = value;
        });

        this.addNumberInputListener('growth-spirit', (value) => {
            this.currentCharacterClass!.levelGrowth.spirit = value;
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
            this.updateCalculatedStats();
            this.notifyChange();
        });
    }

    private addNumberInputListener(id: string, callback: (value: number) => void): void {
        const element = this.container.querySelector(`#${id}`) as HTMLInputElement;
        element?.addEventListener('input', (e) => {
            const value = parseFloat((e.target as HTMLInputElement).value) || 0;
            callback(value);
            this.updateCalculatedStats();
            this.notifyChange();
        });
    }

    private updateCalculatedStats(): void {
        if (!this.currentCharacterClass) return;

        const calculatedStatsElement = this.container.querySelector('#calculated-stats');
        if (!calculatedStatsElement) return;

        const level1Stats = StatusCalculations.calculateStats(this.currentCharacterClass.initialStats);
        const level10Stats = StatusCalculations.calculateStatsWithLevel(
            this.currentCharacterClass.initialStats,
            this.currentCharacterClass.levelGrowth,
            10
        );
        const level10Calculated = StatusCalculations.calculateStats(level10Stats);

        calculatedStatsElement.innerHTML = `
            <div class="level-preview">
                <strong>Level 1 Stats:</strong>
                <div class="stat-row"><span>HP:</span><span>${level1Stats.hp}</span></div>
                <div class="stat-row"><span>MP:</span><span>${level1Stats.mp}</span></div>
                <div class="stat-row"><span>Physical Attack:</span><span>${level1Stats.physicalAttack}</span></div>
                <div class="stat-row"><span>Magic Attack:</span><span>${level1Stats.magicAttack}</span></div>
            </div>
            
            <div class="level-preview">
                <strong>Level 10 Preview:</strong>
                <div class="stat-row"><span>Str: ${this.currentCharacterClass.initialStats.strength}</span><span>→ ${level10Stats.strength}</span></div>
                <div class="stat-row"><span>Int: ${this.currentCharacterClass.initialStats.intelligence}</span><span>→ ${level10Stats.intelligence}</span></div>
                <div class="stat-row"><span>Sta: ${this.currentCharacterClass.initialStats.stamina}</span><span>→ ${level10Stats.stamina}</span></div>
                <div class="stat-row"><span>Spr: ${this.currentCharacterClass.initialStats.spirit}</span><span>→ ${level10Stats.spirit}</span></div>
                <div class="stat-row"><span>HP:</span><span>${level10Calculated.hp}</span></div>
                <div class="stat-row"><span>MP:</span><span>${level10Calculated.mp}</span></div>
                <div class="stat-row"><span>Physical Attack:</span><span>${level10Calculated.physicalAttack}</span></div>
                <div class="stat-row"><span>Magic Attack:</span><span>${level10Calculated.magicAttack}</span></div>
            </div>
        `;
    }

    private resetChanges(): void {
        if (this.originalCharacterClass) {
            this.setCharacterClass(this.originalCharacterClass);
        }
    }

    private exportJSON(): void {
        if (this.currentCharacterClass) {
            const dataStr = JSON.stringify(this.currentCharacterClass, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `${this.currentCharacterClass.id}_class.json`;
            link.click();
            
            URL.revokeObjectURL(url);
        }
    }

    private async loadImages(): Promise<void> {
        this.availableImages = await ImageLoader.getCharacterImages();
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
                <img src="${ImageLoader.getImagePath(imagePath)}" alt="Character preview" />
            `;
        } else {
            previewElement.innerHTML = '';
        }
    }

    private notifyChange(): void {
        if (this.onChangeCallback && this.currentCharacterClass) {
            this.onChangeCallback({
                characterClass: this.currentCharacterClass,
                isModified: this.isModified()
            });
        }
    }
}