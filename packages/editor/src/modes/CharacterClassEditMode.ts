import { BaseEditorMode } from './EditorMode';
import { AssetLoader, AssetLoadResult } from '../utils/assetLoader';
import { CharacterClassForm, CharacterClassChangeEvent } from '../components/CharacterClassForm';
import { CharacterClass } from '@idle-rpg/core';

export class CharacterClassEditMode extends BaseEditorMode {
    private assetLoader: AssetLoader;
    private characterClasses: CharacterClass[] = [];
    private selectedCharacterClass: CharacterClass | null = null;
    private characterForm: CharacterClassForm | null = null;
    private sidebarElement: HTMLElement | null = null;
    private hasUnsavedChanges = false;

    constructor() {
        super(
            'character-class-edit',
            'Character Classes',
            'Edit character class stats and properties'
        );
        
        this.assetLoader = new AssetLoader();
    }

    async onActivate(): Promise<void> {
        console.log('CharacterClassEditMode activated');
        await this.loadCharacterClasses();
    }

    onDeactivate(): void {
        console.log('CharacterClassEditMode deactivated');
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Are you sure you want to leave?');
            if (!proceed) {
                // In a real implementation, you might prevent mode switching here
                return;
            }
        }
    }

    async renderSidebar(sidebarElement: HTMLElement): Promise<void> {
        this.sidebarElement = sidebarElement;
        sidebarElement.innerHTML = '';
        
        if (this.characterClasses.length === 0) {
            sidebarElement.innerHTML = `
                <div style="padding: 16px;">
                    <h4>Character Classes</h4>
                    <p style="color: #888;">Loading character classes...</p>
                </div>
            `;
            return;
        }

        const container = document.createElement('div');
        container.innerHTML = `
            <div class="character-class-editor">
                <div class="character-selector">
                    <h4>Character Classes</h4>
                    <div class="character-list" id="character-list">
                        ${this.renderCharacterList()}
                    </div>
                </div>
                
                <div class="character-form-container" id="form-container">
                    <!-- Character form will be rendered here -->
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
                .character-class-editor {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                }
                
                .character-selector {
                    padding: 16px;
                    border-bottom: 1px solid #3c3c3c;
                }
                
                .character-selector h4 {
                    margin: 0 0 12px 0;
                    color: white;
                }
                
                .character-list {
                    max-height: 150px;
                    overflow-y: auto;
                }
                
                .character-item {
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
                
                .character-item:hover {
                    background: #3c3c3c;
                }
                
                .character-item.selected {
                    background: #0e639c;
                    border-color: #007acc;
                }
                
                .character-item .character-name {
                    font-weight: bold;
                }
                
                .character-item .character-jp {
                    font-size: 11px;
                    color: #ccc;
                    margin-left: 8px;
                }
                
                .character-form-container {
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
        this.characterForm = new CharacterClassForm(formContainer);
        this.characterForm.onChange((event: CharacterClassChangeEvent) => {
            this.onCharacterFormChange(event);
        });

        this.attachEventListeners(container);
        
        // Select first character by default
        if (this.characterClasses.length > 0 && !this.selectedCharacterClass) {
            await this.selectCharacterClass(this.characterClasses[0].id);
        }
    }

    private renderCharacterList(): string {
        return this.characterClasses.map(char => `
            <div class="character-item" data-character-id="${char.id}">
                <div class="character-name">${char.name}</div>
                <div class="character-jp">${char.nameJp}</div>
            </div>
        `).join('');
    }

    private attachEventListeners(container: HTMLElement): void {
        // Character selection
        const characterItems = container.querySelectorAll('.character-item');
        characterItems.forEach(item => {
            item.addEventListener('click', async () => {
                const characterId = item.getAttribute('data-character-id');
                if (characterId) {
                    await this.selectCharacterClass(characterId);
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

    private async selectCharacterClass(characterId: string): Promise<void> {
        const character = this.characterClasses.find(c => c.id === characterId);
        if (!character) return;

        // Update UI selection
        const characterItems = this.sidebarElement?.querySelectorAll('.character-item');
        characterItems?.forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-character-id') === characterId);
        });

        this.selectedCharacterClass = character;
        if (this.characterForm) {
            await this.characterForm.setCharacterClass(character);
        }
    }

    private async loadCharacterClasses(): Promise<void> {
        const result: AssetLoadResult<CharacterClass[]> = await this.assetLoader.loadCharacterClasses();
        
        if (result.success && result.data) {
            this.characterClasses = result.data;
            this.hasUnsavedChanges = false;
            
            if (this.sidebarElement) {
                this.renderSidebar(this.sidebarElement);
            }
        } else {
            console.error('Failed to load character classes:', result.error);
            if (this.sidebarElement) {
                this.sidebarElement.innerHTML = `
                    <div style="padding: 16px;">
                        <h4>Error</h4>
                        <p style="color: #f48771;">Failed to load character classes: ${result.error}</p>
                        <button onclick="location.reload()">Reload Page</button>
                    </div>
                `;
            }
        }
    }

    private onCharacterFormChange(event: CharacterClassChangeEvent): void {
        if (!this.selectedCharacterClass) return;

        // Update the character in our array
        const index = this.characterClasses.findIndex(c => c.id === this.selectedCharacterClass!.id);
        if (index !== -1) {
            this.characterClasses[index] = event.characterClass;
            this.selectedCharacterClass = event.characterClass;
        }

        // Update save button state
        const hasAnyChanges = this.characterForm?.isModified() || this.hasUnsavedChanges;
        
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
            const result = await this.assetLoader.saveCharacterClassesToShared(this.characterClasses);
            
            if (result.success) {
                this.hasUnsavedChanges = false;
                this.updateSaveButtonState();
                console.log('Character classes saved to MasterData directory successfully');
            } else {
                console.error('Failed to save to MasterData directory:', result.error);
                alert('Failed to save to MasterData directory. Please try again.');
            }
        } catch (error) {
            console.error('Failed to save character classes:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async saveAllChanges(): Promise<void> {
        try {
            // Download the JSON
            this.assetLoader.downloadAsJSON(
                { characterClasses: this.characterClasses },
                'characterClasses.json'
            );
            
            console.log('Character classes exported successfully');
        } catch (error) {
            console.error('Failed to save character classes:', error);
            alert('Failed to save changes. Please try again.');
        }
    }

    private async reloadData(): Promise<void> {
        if (this.hasUnsavedChanges) {
            const proceed = confirm('You have unsaved changes. Reloading will lose these changes. Continue?');
            if (!proceed) return;
        }

        this.assetLoader.clearCache();
        await this.loadCharacterClasses();
    }

    dispose(): void {
        this.characterForm = null;
        this.sidebarElement = null;
        this.characterClasses = [];
        this.selectedCharacterClass = null;
        this.hasUnsavedChanges = false;
    }
}