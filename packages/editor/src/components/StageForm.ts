import { Region, SubStage, Wave, EnemyComposition, Enemy } from '@idle-rpg/core';
import { AssetLoader } from '../utils/assetLoader';
import { BackgroundSelector, BackgroundChangeEvent } from './BackgroundSelector';

export interface StageChangeEvent {
    region: Region;
    isModified: boolean;
}

export class StageForm {
    private container: HTMLElement;
    private currentRegion: Region | null = null;
    private originalRegion: Region | null = null;
    private selectedSubStage: SubStage | null = null;
    private selectedWave: Wave | null = null;
    private availableEnemies: Enemy[] = [];
    private onChangeCallback?: (event: StageChangeEvent) => void;
    private assetLoader: AssetLoader;
    private backgroundSelector?: BackgroundSelector;

    constructor(container: HTMLElement) {
        this.container = container;
        this.assetLoader = new AssetLoader();
        this.loadEnemies();
    }

    async setRegion(region: Region): Promise<void> {
        this.currentRegion = JSON.parse(JSON.stringify(region));
        this.originalRegion = JSON.parse(JSON.stringify(region));
        this.selectedSubStage = null;
        this.selectedWave = null;
        
        await this.render();
    }

    getCurrentRegion(): Region | null {
        return this.currentRegion ? JSON.parse(JSON.stringify(this.currentRegion)) : null;
    }

    isModified(): boolean {
        if (!this.currentRegion || !this.originalRegion) {
            return false;
        }
        return JSON.stringify(this.currentRegion) !== JSON.stringify(this.originalRegion);
    }

    onChange(callback: (event: StageChangeEvent) => void): void {
        this.onChangeCallback = callback;
    }

    private async loadEnemies(): Promise<void> {
        const result = await this.assetLoader.loadEnemies();
        if (result.success && result.data) {
            this.availableEnemies = result.data;
        } else {
            console.warn('Failed to load enemies for stage editor');
            this.availableEnemies = [];
        }
    }

    private async render(): Promise<void> {
        if (!this.currentRegion) {
            this.container.innerHTML = '<p style="margin: 16px; color: #888;">Select a region to edit.</p>';
            return;
        }

        const formHtml = `
            <div class="stage-form">
                <div class="region-info">
                    <h4>Region Information</h4>
                    <div class="form-group">
                        <label>ID:</label>
                        <input type="text" id="region-id" value="${this.currentRegion.id}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Name:</label>
                        <input type="text" id="region-name" value="${this.currentRegion.name}">
                    </div>
                    <div class="form-group">
                        <label>Japanese Name:</label>
                        <input type="text" id="region-nameJp" value="${this.currentRegion.nameJp}">
                    </div>
                    <div class="form-group">
                        <label>Description:</label>
                        <textarea id="region-description" rows="3">${this.currentRegion.description}</textarea>
                    </div>
                    <div id="background-selector-container"></div>
                </div>

                <div class="substages-section">
                    <div class="section-header">
                        <h4>Sub-Stages</h4>
                        <button id="add-substage-btn" type="button">Add Sub-Stage</button>
                    </div>
                    <div class="substages-list">
                        ${this.renderSubStages()}
                    </div>
                </div>

                <div class="waves-section" style="display: ${this.selectedSubStage ? 'block' : 'none'}">
                    <div class="section-header">
                        <h4>Waves - ${this.selectedSubStage?.nameJp || ''}</h4>
                        <button id="add-wave-btn" type="button">Add Wave</button>
                    </div>
                    <div class="waves-list">
                        ${this.renderWaves()}
                    </div>
                </div>

                <div class="wave-editor" style="display: ${this.selectedWave ? 'block' : 'none'}">
                    <h4>Wave Editor - ${this.selectedWave?.nameJp || ''}</h4>
                    ${this.renderWaveEditor()}
                </div>
            </div>

            <style>
                .stage-form {
                    padding: 16px;
                    color: white;
                }

                .region-info,
                .substages-section,
                .waves-section,
                .wave-editor {
                    margin-bottom: 24px;
                    border-bottom: 1px solid #3c3c3c;
                    padding-bottom: 16px;
                }

                .region-info:last-child,
                .substages-section:last-child,
                .waves-section:last-child,
                .wave-editor:last-child {
                    border-bottom: none;
                }

                .region-info h4,
                .substages-section h4,
                .waves-section h4,
                .wave-editor h4 {
                    margin: 0 0 12px 0;
                    color: #fff;
                }

                .section-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 12px;
                }

                .section-header h4 {
                    margin: 0;
                }

                .section-header button {
                    padding: 4px 12px;
                    background: #107c10;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                }

                .section-header button:hover {
                    background: #0e7d0e;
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
                .form-group textarea,
                .form-group select {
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
                .form-group textarea:focus,
                .form-group select:focus {
                    outline: none;
                    border-color: #007acc;
                }

                .form-group input[readonly] {
                    background: #2d2d2d;
                    color: #888;
                }

                .substage-item,
                .wave-item {
                    padding: 8px 12px;
                    margin: 4px 0;
                    background: #2d2d2d;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 13px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .substage-item:hover,
                .wave-item:hover {
                    background: #3c3c3c;
                }

                .substage-item.selected,
                .wave-item.selected {
                    background: #0e639c;
                    border-color: #007acc;
                }

                .enemy-composition {
                    margin-bottom: 12px;
                    padding: 8px;
                    background: #1e1e1e;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                }

                .enemy-composition-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 8px;
                }

                .enemy-composition-controls {
                    display: flex;
                    gap: 8px;
                    align-items: center;
                }

                .delete-btn {
                    padding: 2px 8px;
                    background: #d83b01;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                }

                .delete-btn:hover {
                    background: #f04124;
                }

                .add-enemy-btn {
                    padding: 8px 16px;
                    background: #107c10;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                    margin-top: 12px;
                }

                .add-enemy-btn:hover {
                    background: #0e7d0e;
                }

                .count-input {
                    width: 60px;
                }
            </style>
        `;

        this.container.innerHTML = formHtml;
        
        // Mount background selector
        const backgroundContainer = this.container.querySelector('#background-selector-container');
        if (backgroundContainer && this.currentRegion) {
            // Clear and append background selector
            const tempDiv = document.createElement('div');
            this.backgroundSelector = new BackgroundSelector(tempDiv);
            this.backgroundSelector.setCurrentSelection(this.currentRegion.backgroundImage || '');
            this.backgroundSelector.onChange((event: BackgroundChangeEvent) => {
                if (this.currentRegion) {
                    this.currentRegion.backgroundImage = event.backgroundImage;
                    this.notifyChange();
                }
            });
            
            backgroundContainer.appendChild(tempDiv);
        }
        
        this.attachEventListeners();
    }

    private renderSubStages(): string {
        if (!this.currentRegion) return '';

        return this.currentRegion.subStages.map((subStage, index) => `
            <div class="substage-item ${this.selectedSubStage?.id === subStage.id ? 'selected' : ''}" 
                 data-substage-index="${index}">
                <div>
                    <strong>${subStage.name}</strong> (${subStage.nameJp})
                    <div style="font-size: 11px; color: #888;">${subStage.waves.length} wave(s)</div>
                </div>
                <button class="delete-btn" data-action="delete-substage" data-index="${index}">Delete</button>
            </div>
        `).join('');
    }

    private renderWaves(): string {
        if (!this.selectedSubStage) return '';

        return this.selectedSubStage.waves.map((wave, index) => `
            <div class="wave-item ${this.selectedWave?.id === wave.id ? 'selected' : ''}" 
                 data-wave-index="${index}">
                <div>
                    <strong>${wave.name}</strong> (${wave.nameJp})
                    <div style="font-size: 11px; color: #888;">${wave.enemies.length} enemy type(s)</div>
                </div>
                <button class="delete-btn" data-action="delete-wave" data-index="${index}">Delete</button>
            </div>
        `).join('');
    }

    private renderWaveEditor(): string {
        if (!this.selectedWave) return '';

        const enemyCompositions = this.selectedWave.enemies.map((composition, index) => {
            const enemy = this.availableEnemies.find(e => e.id === composition.enemyId);
            const enemyName = enemy ? `${enemy.name} (${enemy.nameJp})` : `Unknown: ${composition.enemyId}`;
            
            return `
                <div class="enemy-composition">
                    <div class="enemy-composition-header">
                        <span>${enemyName}</span>
                        <button class="delete-btn" data-action="delete-enemy" data-index="${index}">Remove</button>
                    </div>
                    <div class="enemy-composition-controls">
                        <label>Enemy:</label>
                        <select data-action="change-enemy" data-index="${index}">
                            ${this.availableEnemies.map(enemy => `
                                <option value="${enemy.id}" ${composition.enemyId === enemy.id ? 'selected' : ''}>
                                    ${enemy.name} (${enemy.nameJp})
                                </option>
                            `).join('')}
                        </select>
                        <label>Count:</label>
                        <input type="number" min="1" value="${composition.count}" 
                               class="count-input" data-action="change-count" data-index="${index}">
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="wave-basic-info">
                <div class="form-group">
                    <label>Wave Name:</label>
                    <input type="text" id="wave-name" value="${this.selectedWave.name}">
                </div>
                <div class="form-group">
                    <label>Japanese Name:</label>
                    <input type="text" id="wave-nameJp" value="${this.selectedWave.nameJp}">
                </div>
            </div>
            <div class="enemy-compositions">
                <h5>Enemy Composition</h5>
                ${enemyCompositions}
                <button class="add-enemy-btn" data-action="add-enemy">Add Enemy</button>
            </div>
        `;
    }

    private attachEventListeners(): void {
        if (!this.currentRegion) return;

        // Region info listeners
        this.addInputListener('region-name', (value) => {
            this.currentRegion!.name = value;
        });

        this.addInputListener('region-nameJp', (value) => {
            this.currentRegion!.nameJp = value;
        });

        this.addInputListener('region-description', (value) => {
            this.currentRegion!.description = value;
        });

        // Wave basic info listeners
        if (this.selectedWave) {
            this.addInputListener('wave-name', (value) => {
                this.selectedWave!.name = value;
            });

            this.addInputListener('wave-nameJp', (value) => {
                this.selectedWave!.nameJp = value;
            });
        }

        // Button listeners
        this.attachButtonListeners();
        this.attachSubStageListeners();
        this.attachWaveListeners();
        this.attachEnemyCompositionListeners();
    }

    private attachButtonListeners(): void {
        const addSubStageBtn = this.container.querySelector('#add-substage-btn');
        addSubStageBtn?.addEventListener('click', () => this.addSubStage());

        const addWaveBtn = this.container.querySelector('#add-wave-btn');
        addWaveBtn?.addEventListener('click', () => this.addWave());
    }

    private attachSubStageListeners(): void {
        const subStageItems = this.container.querySelectorAll('.substage-item');
        subStageItems.forEach(item => {
            const index = parseInt(item.getAttribute('data-substage-index') || '0');
            
            item.addEventListener('click', (e) => {
                if ((e.target as HTMLElement).classList.contains('delete-btn')) return;
                this.selectSubStage(index);
            });

            const deleteBtn = item.querySelector('.delete-btn');
            deleteBtn?.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteSubStage(index);
            });
        });
    }

    private attachWaveListeners(): void {
        const waveItems = this.container.querySelectorAll('.wave-item');
        waveItems.forEach(item => {
            const index = parseInt(item.getAttribute('data-wave-index') || '0');
            
            item.addEventListener('click', (e) => {
                if ((e.target as HTMLElement).classList.contains('delete-btn')) return;
                this.selectWave(index);
            });

            const deleteBtn = item.querySelector('.delete-btn');
            deleteBtn?.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteWave(index);
            });
        });
    }

    private attachEnemyCompositionListeners(): void {
        // Enemy composition controls
        const selects = this.container.querySelectorAll('select[data-action="change-enemy"]');
        selects.forEach(select => {
            const index = parseInt(select.getAttribute('data-index') || '0');
            select.addEventListener('change', (e) => {
                this.changeEnemyType(index, (e.target as HTMLSelectElement).value);
            });
        });

        const countInputs = this.container.querySelectorAll('input[data-action="change-count"]');
        countInputs.forEach(input => {
            const index = parseInt(input.getAttribute('data-index') || '0');
            input.addEventListener('input', (e) => {
                this.changeEnemyCount(index, parseInt((e.target as HTMLInputElement).value) || 1);
            });
        });

        const deleteEnemyBtns = this.container.querySelectorAll('button[data-action="delete-enemy"]');
        deleteEnemyBtns.forEach(btn => {
            const index = parseInt(btn.getAttribute('data-index') || '0');
            btn.addEventListener('click', () => this.deleteEnemy(index));
        });

        const addEnemyBtn = this.container.querySelector('button[data-action="add-enemy"]');
        addEnemyBtn?.addEventListener('click', () => this.addEnemy());
    }

    private addInputListener(id: string, callback: (value: string) => void): void {
        const element = this.container.querySelector(`#${id}`) as HTMLInputElement;
        element?.addEventListener('input', (e) => {
            callback((e.target as HTMLInputElement).value);
            this.notifyChange();
        });
    }

    private addSubStage(): void {
        if (!this.currentRegion) return;

        const newSubStage: SubStage = {
            id: `substage_${Date.now()}`,
            name: `Sub-Stage ${this.currentRegion.subStages.length + 1}`,
            nameJp: `サブステージ${this.currentRegion.subStages.length + 1}`,
            waves: []
        };

        this.currentRegion.subStages.push(newSubStage);
        this.render();
        this.notifyChange();
    }

    private deleteSubStage(index: number): void {
        if (!this.currentRegion) return;

        if (confirm('Are you sure you want to delete this sub-stage?')) {
            this.currentRegion.subStages.splice(index, 1);
            if (this.selectedSubStage && this.currentRegion.subStages.indexOf(this.selectedSubStage) === -1) {
                this.selectedSubStage = null;
                this.selectedWave = null;
            }
            this.render();
            this.notifyChange();
        }
    }

    private selectSubStage(index: number): void {
        if (!this.currentRegion) return;

        this.selectedSubStage = this.currentRegion.subStages[index];
        this.selectedWave = null;
        this.render();
    }

    private addWave(): void {
        if (!this.selectedSubStage) return;

        const newWave: Wave = {
            id: `wave_${Date.now()}`,
            name: `Wave ${this.selectedSubStage.waves.length + 1}`,
            nameJp: `ウェーブ${this.selectedSubStage.waves.length + 1}`,
            enemies: []
        };

        this.selectedSubStage.waves.push(newWave);
        this.render();
        this.notifyChange();
    }

    private deleteWave(index: number): void {
        if (!this.selectedSubStage) return;

        if (confirm('Are you sure you want to delete this wave?')) {
            this.selectedSubStage.waves.splice(index, 1);
            if (this.selectedWave && this.selectedSubStage.waves.indexOf(this.selectedWave) === -1) {
                this.selectedWave = null;
            }
            this.render();
            this.notifyChange();
        }
    }

    private selectWave(index: number): void {
        if (!this.selectedSubStage) return;

        this.selectedWave = this.selectedSubStage.waves[index];
        this.render();
    }

    private addEnemy(): void {
        if (!this.selectedWave || this.availableEnemies.length === 0) return;

        const newComposition: EnemyComposition = {
            enemyId: this.availableEnemies[0].id,
            count: 1
        };

        this.selectedWave.enemies.push(newComposition);
        this.render();
        this.notifyChange();
    }

    private deleteEnemy(index: number): void {
        if (!this.selectedWave) return;

        this.selectedWave.enemies.splice(index, 1);
        this.render();
        this.notifyChange();
    }

    private changeEnemyType(index: number, enemyId: string): void {
        if (!this.selectedWave) return;

        this.selectedWave.enemies[index].enemyId = enemyId;
        this.notifyChange();
    }

    private changeEnemyCount(index: number, count: number): void {
        if (!this.selectedWave) return;

        this.selectedWave.enemies[index].count = Math.max(1, count);
        this.notifyChange();
    }

    private notifyChange(): void {
        if (this.onChangeCallback && this.currentRegion) {
            this.onChangeCallback({
                region: this.currentRegion,
                isModified: this.isModified()
            });
        }
    }
}