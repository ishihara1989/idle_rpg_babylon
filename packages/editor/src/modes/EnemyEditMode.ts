import { BaseEditorMode } from './EditorMode';
import { AssetLoader, AssetLoadResult } from '../utils/assetLoader';
import { EnemyForm, EnemyChangeEvent } from '../components/EnemyForm';
import { Enemy } from '@idle-rpg/core';

export class EnemyEditMode extends BaseEditorMode {
    private assetLoader: AssetLoader;
    private enemies: Enemy[] = [];
    private selectedEnemy: Enemy | null = null;
    private enemyForm: EnemyForm | null = null;
    private sidebarElement: HTMLElement | null = null;
    private hasUnsavedChanges = false;

    constructor() {
        super(
            'enemy-edit',
            'Enemies',
            'Edit enemy battle stats and properties'
        );
        
        this.assetLoader = new AssetLoader();
    }

    async onActivate(): Promise<void> {
        console.log('EnemyEditMode activated');
        await this.loadEnemies();
    }

    onDeactivate(): void {
        console.log('EnemyEditMode deactivated');
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Are you sure you want to leave?');
            if (!proceed) {
                return;
            }
        }
    }

    renderSidebar(sidebarElement: HTMLElement): void {
        this.renderSidebarAsync(sidebarElement);
    }

    private async renderSidebarAsync(sidebarElement: HTMLElement): Promise<void> {
        this.sidebarElement = sidebarElement;
        sidebarElement.innerHTML = '';
        
        if (this.enemies.length === 0) {
            sidebarElement.innerHTML = `
                <div style="padding: 16px;">
                    <h4>Enemies</h4>
                    <p style="color: #888;">Loading enemies...</p>
                </div>
            `;
            return;
        }

        const container = document.createElement('div');
        container.innerHTML = `
            <div class="enemy-editor">
                <div class="enemy-selector">
                    <h4>Enemies</h4>
                    <div class="enemy-list" id="enemy-list">
                        ${this.renderEnemyList()}
                    </div>
                </div>
                
                <div class="enemy-form-container" id="form-container">
                    <!-- Enemy form will be rendered here -->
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
                .enemy-editor {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                }
                
                .enemy-selector {
                    padding: 16px;
                    border-bottom: 1px solid #3c3c3c;
                }
                
                .enemy-selector h4 {
                    margin: 0 0 12px 0;
                    color: white;
                }
                
                .enemy-list {
                    max-height: 150px;
                    overflow-y: auto;
                }
                
                .enemy-item {
                    padding: 8px 12px;
                    margin: 2px 0;
                    background: #2d2d2d;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                    cursor: pointer;
                    color: white;
                    font-size: 13px;
                    transition: background-color 0.2s;
                }
                
                .enemy-item:hover {
                    background: #3c3c3c;
                }
                
                .enemy-item.selected {
                    background: #0e639c;
                    border-color: #007acc;
                }
                
                .enemy-item .enemy-name {
                    font-weight: bold;
                }
                
                .enemy-item .enemy-jp {
                    font-size: 11px;
                    color: #ccc;
                    margin-left: 8px;
                }
                
                .enemy-item .enemy-stats {
                    font-size: 10px;
                    color: #888;
                    margin-top: 2px;
                }
                
                .enemy-form-container {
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
        this.enemyForm = new EnemyForm(formContainer);
        this.enemyForm.onChange((event: EnemyChangeEvent) => {
            this.onEnemyFormChange(event);
        });

        this.attachEventListeners(container);
        
        // Select first enemy by default
        if (this.enemies.length > 0 && !this.selectedEnemy) {
            await this.selectEnemy(this.enemies[0].id);
        }
    }

    private renderEnemyList(): string {
        return this.enemies.map(enemy => `
            <div class="enemy-item" data-enemy-id="${enemy.id}">
                <div class="enemy-name">${enemy.name}</div>
                <div class="enemy-jp">${enemy.nameJp}</div>
                <div class="enemy-stats">HP: ${enemy.stats.hp} | ATK: ${enemy.stats.attack}</div>
            </div>
        `).join('');
    }

    private attachEventListeners(container: HTMLElement): void {
        // Enemy selection
        const enemyItems = container.querySelectorAll('.enemy-item');
        enemyItems.forEach(item => {
            item.addEventListener('click', async () => {
                const enemyId = item.getAttribute('data-enemy-id');
                if (enemyId) {
                    await this.selectEnemy(enemyId);
                }
            });
        });

        // Action buttons
        const saveSharedBtn = container.querySelector('#save-shared-btn') as HTMLButtonElement;
        saveSharedBtn?.addEventListener('click', () => this.saveToShared());

        const saveBtn = container.querySelector('#save-all-btn') as HTMLButtonElement;
        saveBtn?.addEventListener('click', () => this.saveAllChanges());

        const reloadBtn = container.querySelector('#reload-btn') as HTMLButtonElement;
        reloadBtn?.addEventListener('click', () => this.reloadData());
    }

    private async selectEnemy(enemyId: string): Promise<void> {
        const enemy = this.enemies.find(e => e.id === enemyId);
        if (!enemy) return;

        // Update UI selection
        const enemyItems = this.sidebarElement?.querySelectorAll('.enemy-item');
        enemyItems?.forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-enemy-id') === enemyId);
        });

        this.selectedEnemy = enemy;
        if (this.enemyForm) {
            await this.enemyForm.setEnemy(enemy);
        }
    }

    private async loadEnemies(): Promise<void> {
        const result: AssetLoadResult<Enemy[]> = await this.assetLoader.loadEnemies();
        
        if (result.success && result.data) {
            this.enemies = result.data;
            this.hasUnsavedChanges = false;
            
            if (this.sidebarElement) {
                this.renderSidebarAsync(this.sidebarElement);
            }
        } else {
            console.error('Failed to load enemies:', result.error);
            
            // Create default enemies if none exist
            this.enemies = this.createDefaultEnemies();
            this.hasUnsavedChanges = true;
            
            if (this.sidebarElement) {
                this.renderSidebarAsync(this.sidebarElement);
            }
        }
    }

    private createDefaultEnemies(): Enemy[] {
        return [
            {
                id: 'slime',
                name: 'Slime',
                nameJp: 'スライム',
                description: 'A weak gelatinous creature that bounces around.',
                stats: {
                    hp: 30,
                    attack: 8
                }
            },
            {
                id: 'goblin',
                name: 'Goblin',
                nameJp: 'ゴブリン',
                description: 'A small, mischievous green creature with basic weapons.',
                stats: {
                    hp: 50,
                    attack: 12
                }
            },
            {
                id: 'orc',
                name: 'Orc',
                nameJp: 'オーク',
                description: 'A brutal warrior with immense physical strength.',
                stats: {
                    hp: 120,
                    attack: 25
                }
            }
        ];
    }

    private onEnemyFormChange(event: EnemyChangeEvent): void {
        if (!this.selectedEnemy) return;

        // Update the enemy in our array
        const index = this.enemies.findIndex(e => e.id === this.selectedEnemy!.id);
        if (index !== -1) {
            this.enemies[index] = event.enemy;
            this.selectedEnemy = event.enemy;
        }

        // Update the list display
        const enemyItems = this.sidebarElement?.querySelectorAll('.enemy-item');
        enemyItems?.forEach(item => {
            if (item.getAttribute('data-enemy-id') === event.enemy.id) {
                const statsElement = item.querySelector('.enemy-stats');
                if (statsElement) {
                    statsElement.textContent = `HP: ${event.enemy.stats.hp} | ATK: ${event.enemy.stats.attack}`;
                }
            }
        });

        // Update save button state
        const hasAnyChanges = this.enemyForm?.isModified() || this.hasUnsavedChanges;
        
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
            const result = await this.assetLoader.saveEnemiesToShared(this.enemies);
            
            if (result.success) {
                this.hasUnsavedChanges = false;
                this.updateSaveButtonState();
                console.log('Enemies saved to MasterData directory successfully');
            } else {
                console.error('Failed to save to MasterData directory:', result.error);
                alert('Failed to save to MasterData directory. Please try again.');
            }
        } catch (error) {
            console.error('Failed to save enemies:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async saveAllChanges(): Promise<void> {
        try {
            // Download the JSON
            this.assetLoader.downloadAsJSON(
                { enemies: this.enemies },
                'enemies.json'
            );
            
            console.log('Enemies exported successfully');
        } catch (error) {
            console.error('Failed to save enemies:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async reloadData(): Promise<void> {
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Reloading will lose these changes. Continue?');
            if (!proceed) return;
        }

        this.assetLoader.clearCache();
        await this.loadEnemies();
    }

    dispose(): void {
        this.enemyForm = null;
        this.sidebarElement = null;
        this.enemies = [];
        this.selectedEnemy = null;
        this.hasUnsavedChanges = false;
    }
}