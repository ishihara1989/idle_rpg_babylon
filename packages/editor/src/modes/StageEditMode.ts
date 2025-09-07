import { BaseEditorMode } from './EditorMode';
import { AssetLoader, AssetLoadResult } from '../utils/assetLoader';
import { StageForm, StageChangeEvent } from '../components/StageForm';
import { StageData, Region } from '@idle-rpg/core';

export class StageEditMode extends BaseEditorMode {
    private assetLoader: AssetLoader;
    private stageData: StageData = { regions: [] };
    private selectedRegion: Region | null = null;
    private stageForm: StageForm | null = null;
    private sidebarElement: HTMLElement | null = null;
    private hasUnsavedChanges = false;

    constructor() {
        super(
            'stage-edit',
            'Stages',
            'Edit game stages, regions, sub-stages, and waves'
        );
        
        this.assetLoader = new AssetLoader();
    }

    async onActivate(): Promise<void> {
        console.log('StageEditMode activated');
        await this.loadStages();
    }

    onDeactivate(): void {
        console.log('StageEditMode deactivated');
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Are you sure you want to leave?');
            if (!proceed) {
                return;
            }
        }
    }

    renderSidebar(sidebarElement: HTMLElement): void {
        this.sidebarElement = sidebarElement;
        sidebarElement.innerHTML = '';
        
        if (this.stageData.regions.length === 0) {
            sidebarElement.innerHTML = `
                <div style="padding: 16px;">
                    <h4>Stages</h4>
                    <p style="color: #888;">Loading stages...</p>
                </div>
            `;
            return;
        }

        const container = document.createElement('div');
        container.innerHTML = `
            <div class="stage-editor">
                <div class="region-selector">
                    <div class="section-header">
                        <h4>Regions</h4>
                        <button id="add-region-btn" type="button" class="add-btn">Add Region</button>
                    </div>
                    <div class="region-list" id="region-list">
                        ${this.renderRegionList()}
                    </div>
                </div>
                
                <div class="stage-form-container" id="form-container">
                    <!-- Stage form will be rendered here -->
                </div>
                
                <div class="editor-actions">
                    <button id="save-shared-btn" class="action-btn save-shared ${this.hasUnsavedChanges ? 'save-needed' : ''}">
                        ${this.hasUnsavedChanges ? 'Save Changes*' : 'Save'}
                    </button>
                    <button id="save-all-btn" class="action-btn ${this.hasUnsavedChanges ? 'save-needed' : ''}">
                        ${this.hasUnsavedChanges ? 'Export*' : 'Export JSON'}
                    </button>
                    <button id="reload-btn" class="action-btn">Reload Data</button>
                </div>
            </div>

            <style>
                .stage-editor {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                }
                
                .region-selector {
                    padding: 16px;
                    border-bottom: 1px solid #3c3c3c;
                    max-height: 200px;
                    overflow-y: auto;
                }
                
                .region-selector h4 {
                    margin: 0 0 12px 0;
                    color: white;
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

                .add-btn {
                    padding: 4px 12px;
                    background: #107c10;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                }

                .add-btn:hover {
                    background: #0e7d0e;
                }
                
                .region-list {
                    max-height: 150px;
                    overflow-y: auto;
                }
                
                .region-item {
                    padding: 8px 12px;
                    margin: 2px 0;
                    background: #2d2d2d;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                    cursor: pointer;
                    color: white;
                    font-size: 13px;
                    transition: background-color 0.2s;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .region-item:hover {
                    background: #3c3c3c;
                }
                
                .region-item.selected {
                    background: #0e639c;
                    border-color: #007acc;
                }
                
                .region-item .region-name {
                    font-weight: bold;
                }
                
                .region-item .region-jp {
                    font-size: 11px;
                    color: #ccc;
                    margin-left: 8px;
                }
                
                .region-item .region-stats {
                    font-size: 10px;
                    color: #888;
                    margin-top: 2px;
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
                
                .stage-form-container {
                    flex: 1;
                    overflow-y: auto;
                }
                
                .editor-actions {
                    padding: 16px;
                    border-top: 1px solid #3c3c3c;
                    display: flex;
                    gap: 8px;
                }
                
                .action-btn {
                    padding: 8px 16px;
                    background: #0e639c;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                    transition: background-color 0.2s;
                }
                
                .action-btn:hover {
                    background: #1177bb;
                }
                
                .action-btn:disabled {
                    background: #666;
                    cursor: not-allowed;
                }
                
                .action-btn.save-needed {
                    background: #d83b01;
                }
                
                .action-btn.save-needed:hover {
                    background: #f04124;
                }
                
                .action-btn.save-shared {
                    background: #107c10;
                }
                
                .action-btn.save-shared:hover {
                    background: #0e7d0e;
                }
                
                .action-btn.save-shared.save-needed {
                    background: #d83b01;
                }
                
                .action-btn.save-shared.save-needed:hover {
                    background: #f04124;
                }
            </style>
        `;

        sidebarElement.appendChild(container);
        
        // Setup form in the form container
        const formContainer = container.querySelector('#form-container') as HTMLElement;
        this.stageForm = new StageForm(formContainer);
        this.stageForm.onChange((event: StageChangeEvent) => {
            this.onStageFormChange(event);
        });

        this.attachEventListeners(container);
        
        // Select first region by default
        if (this.stageData.regions.length > 0 && !this.selectedRegion) {
            this.selectRegion(this.stageData.regions[0].id);
        }
    }

    private renderRegionList(): string {
        return this.stageData.regions.map(region => {
            const subStageCount = region.subStages.length;
            const waveCount = region.subStages.reduce((total, subStage) => total + subStage.waves.length, 0);
            
            return `
                <div class="region-item" data-region-id="${region.id}">
                    <div>
                        <div class="region-name">${region.name}</div>
                        <div class="region-jp">${region.nameJp}</div>
                        <div class="region-stats">${subStageCount} sub-stage(s), ${waveCount} wave(s)</div>
                    </div>
                    <button class="delete-btn" data-action="delete-region" data-region-id="${region.id}">Delete</button>
                </div>
            `;
        }).join('');
    }

    private attachEventListeners(container: HTMLElement): void {
        // Region selection
        const regionItems = container.querySelectorAll('.region-item');
        regionItems.forEach(item => {
            item.addEventListener('click', (e) => {
                if ((e.target as HTMLElement).classList.contains('delete-btn')) return;
                
                const regionId = item.getAttribute('data-region-id');
                if (regionId) {
                    this.selectRegion(regionId);
                }
            });

            const deleteBtn = item.querySelector('.delete-btn');
            deleteBtn?.addEventListener('click', (e) => {
                e.stopPropagation();
                const regionId = deleteBtn.getAttribute('data-region-id');
                if (regionId) {
                    this.deleteRegion(regionId);
                }
            });
        });

        // Add region button
        const addRegionBtn = container.querySelector('#add-region-btn');
        addRegionBtn?.addEventListener('click', () => this.addRegion());

        // Action buttons
        const saveSharedBtn = container.querySelector('#save-shared-btn') as HTMLButtonElement;
        saveSharedBtn?.addEventListener('click', () => this.saveToShared());

        const saveBtn = container.querySelector('#save-all-btn') as HTMLButtonElement;
        saveBtn?.addEventListener('click', () => this.saveAllChanges());

        const reloadBtn = container.querySelector('#reload-btn') as HTMLButtonElement;
        reloadBtn?.addEventListener('click', () => this.reloadData());
    }

    private selectRegion(regionId: string): void {
        const region = this.stageData.regions.find(r => r.id === regionId);
        if (!region) return;

        // Update UI selection
        const regionItems = this.sidebarElement?.querySelectorAll('.region-item');
        regionItems?.forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-region-id') === regionId);
        });

        this.selectedRegion = region;
        this.stageForm?.setRegion(region);
    }

    private addRegion(): void {
        const newRegion: Region = {
            id: `region_${Date.now()}`,
            name: `Region ${this.stageData.regions.length + 1}`,
            nameJp: `地域${this.stageData.regions.length + 1}`,
            description: 'A new region with mysterious challenges.',
            subStages: []
        };

        this.stageData.regions.push(newRegion);
        this.hasUnsavedChanges = true;
        
        if (this.sidebarElement) {
            this.renderSidebar(this.sidebarElement);
            this.selectRegion(newRegion.id);
        }
    }

    private deleteRegion(regionId: string): void {
        const region = this.stageData.regions.find(r => r.id === regionId);
        if (!region) return;

        if (confirm(`Are you sure you want to delete "${region.name}"? This will remove all sub-stages and waves.`)) {
            const index = this.stageData.regions.indexOf(region);
            this.stageData.regions.splice(index, 1);
            
            if (this.selectedRegion?.id === regionId) {
                this.selectedRegion = null;
                this.stageForm?.setRegion(this.stageData.regions[0] || null as any);
            }

            this.hasUnsavedChanges = true;
            if (this.sidebarElement) {
                this.renderSidebar(this.sidebarElement);
            }
        }
    }

    private async loadStages(): Promise<void> {
        const result: AssetLoadResult<StageData> = await this.assetLoader.loadStages();
        
        if (result.success && result.data) {
            this.stageData = result.data;
            this.hasUnsavedChanges = false;
            
            if (this.sidebarElement) {
                this.renderSidebar(this.sidebarElement);
            }
        } else {
            console.error('Failed to load stages:', result.error);
            
            // Create default stage data if none exist
            this.stageData = this.createDefaultStageData();
            this.hasUnsavedChanges = true;
            
            if (this.sidebarElement) {
                this.renderSidebar(this.sidebarElement);
            }
        }
    }

    private createDefaultStageData(): StageData {
        return {
            regions: [
                {
                    id: 'slime-forest',
                    name: 'Slime Forest',
                    nameJp: 'スライムの森',
                    description: 'A peaceful forest inhabited by friendly slimes.',
                    subStages: [
                        {
                            id: 'slime-forest-1',
                            name: 'Slime Forest #1',
                            nameJp: 'スライムの森#1',
                            waves: [
                                {
                                    id: 'slime-forest-1-wave-1',
                                    name: 'Wave 1',
                                    nameJp: 'ウェーブ1',
                                    enemies: [
                                        { enemyId: 'slime', count: 2 }
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'slime-forest-2',
                            name: 'Slime Forest #2',
                            nameJp: 'スライムの森#2',
                            waves: [
                                {
                                    id: 'slime-forest-2-wave-1',
                                    name: 'Wave 1',
                                    nameJp: 'ウェーブ1',
                                    enemies: [
                                        { enemyId: 'slime', count: 3 }
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'slime-forest-3',
                            name: 'Slime Forest #3',
                            nameJp: 'スライムの森#3',
                            waves: [
                                {
                                    id: 'slime-forest-3-wave-1',
                                    name: 'Wave 1',
                                    nameJp: 'ウェーブ1',
                                    enemies: [
                                        { enemyId: 'slime', count: 2 },
                                        { enemyId: 'goblin', count: 1 }
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'goblin-caves',
                    name: 'Goblin Caves',
                    nameJp: 'ゴブリンの洞窟',
                    description: 'Dark caves where goblins and other creatures lurk.',
                    subStages: [
                        {
                            id: 'goblin-caves-1',
                            name: 'Goblin Caves #1',
                            nameJp: 'ゴブリンの洞窟#1',
                            waves: [
                                {
                                    id: 'goblin-caves-1-wave-1',
                                    name: 'Wave 1',
                                    nameJp: 'ウェーブ1',
                                    enemies: [
                                        { enemyId: 'goblin', count: 2 }
                                    ]
                                },
                                {
                                    id: 'goblin-caves-1-wave-2',
                                    name: 'Wave 2',
                                    nameJp: 'ウェーブ2',
                                    enemies: [
                                        { enemyId: 'goblin', count: 1 },
                                        { enemyId: 'orc', count: 1 }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        };
    }

    private onStageFormChange(event: StageChangeEvent): void {
        if (!this.selectedRegion) return;

        // Update the region in our array
        const index = this.stageData.regions.findIndex(r => r.id === this.selectedRegion!.id);
        if (index !== -1) {
            this.stageData.regions[index] = event.region;
            this.selectedRegion = event.region;
        }

        // Update the list display
        const regionItems = this.sidebarElement?.querySelectorAll('.region-item');
        regionItems?.forEach(item => {
            if (item.getAttribute('data-region-id') === event.region.id) {
                const subStageCount = event.region.subStages.length;
                const waveCount = event.region.subStages.reduce((total, subStage) => total + subStage.waves.length, 0);
                
                const statsElement = item.querySelector('.region-stats');
                if (statsElement) {
                    statsElement.textContent = `${subStageCount} sub-stage(s), ${waveCount} wave(s)`;
                }
            }
        });

        // Update save button state
        const hasAnyChanges = this.stageForm?.isModified() || this.hasUnsavedChanges;
        
        this.hasUnsavedChanges = hasAnyChanges || event.isModified;
        this.updateSaveButtonState();
    }

    private updateSaveButtonState(): void {
        const saveSharedBtn = this.sidebarElement?.querySelector('#save-shared-btn') as HTMLButtonElement;
        if (saveSharedBtn) {
            saveSharedBtn.textContent = this.hasUnsavedChanges ? 'Save Changes*' : 'Save';
            saveSharedBtn.className = `action-btn save-shared ${this.hasUnsavedChanges ? 'save-needed' : ''}`;
        }

        const saveBtn = this.sidebarElement?.querySelector('#save-all-btn') as HTMLButtonElement;
        if (saveBtn) {
            saveBtn.textContent = this.hasUnsavedChanges ? 'Export*' : 'Export JSON';
            saveBtn.className = `action-btn ${this.hasUnsavedChanges ? 'save-needed' : ''}`;
        }
    }

    private async saveToShared(): Promise<void> {
        try {
            const result = await this.assetLoader.saveStagesToShared(this.stageData);
            
            if (result.success) {
                this.hasUnsavedChanges = false;
                this.updateSaveButtonState();
                console.log('Stages saved to MasterData directory successfully');
            } else {
                console.error('Failed to save to MasterData directory:', result.error);
                alert('Failed to save to MasterData directory. Please try again.');
            }
        } catch (error) {
            console.error('Failed to save stages:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async saveAllChanges(): Promise<void> {
        try {
            // Download the JSON
            this.assetLoader.downloadAsJSON(
                { stages: this.stageData },
                'stages.json'
            );
            
            console.log('Stages exported successfully');
        } catch (error) {
            console.error('Failed to save stages:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async reloadData(): Promise<void> {
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Reloading will lose these changes. Continue?');
            if (!proceed) return;
        }

        this.assetLoader.clearCache();
        await this.loadStages();
    }

    dispose(): void {
        this.stageForm = null;
        this.sidebarElement = null;
        this.stageData = { regions: [] };
        this.selectedRegion = null;
        this.hasUnsavedChanges = false;
    }
}