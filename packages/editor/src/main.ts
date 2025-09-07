import { Editor } from './Editor';
import { CharacterClassEditMode } from './modes/CharacterClassEditMode';
import { EnemyEditMode } from './modes/EnemyEditMode';
import { StageEditMode } from './modes/StageEditMode';
import { BattleSimulatorMode } from './modes/BattleSimulatorMode';
import { MasterDataLoader } from '@idle-rpg/core';

class ToolbarManager {
    private modeTabsContainer: HTMLElement;
    private editor: Editor;
    private activeModeId: string | null = null;

    constructor(editor: Editor) {
        this.editor = editor;
        this.modeTabsContainer = document.getElementById('mode-tabs') as HTMLElement;
        
        if (!this.modeTabsContainer) {
            throw new Error('Mode tabs container not found');
        }
    }

    updateModeTabs(): void {
        this.modeTabsContainer.innerHTML = '';
        
        const modes = this.editor.getAllModes();
        
        modes.forEach(mode => {
            const tab = document.createElement('button');
            tab.className = 'mode-tab';
            tab.textContent = mode.name;
            tab.setAttribute('data-mode-id', mode.id);
            
            if (mode.id === this.activeModeId) {
                tab.classList.add('active');
            }
            
            tab.addEventListener('click', () => {
                this.selectMode(mode.id);
            });
            
            this.modeTabsContainer.appendChild(tab);
        });

        // Add a "None" tab to deselect all modes
        const noneTab = document.createElement('button');
        noneTab.className = 'mode-tab';
        noneTab.textContent = 'None';
        noneTab.setAttribute('data-mode-id', 'none');
        
        if (this.activeModeId === null) {
            noneTab.classList.add('active');
        }
        
        noneTab.addEventListener('click', () => {
            this.selectMode(null);
        });
        
        this.modeTabsContainer.appendChild(noneTab);
    }

    private selectMode(modeId: string | null): void {
        this.activeModeId = modeId;
        this.editor.setActiveMode(modeId);
        this.updateActiveTab();
    }

    private updateActiveTab(): void {
        const tabs = this.modeTabsContainer.querySelectorAll('.mode-tab');
        tabs.forEach(tab => {
            const tabModeId = tab.getAttribute('data-mode-id');
            const isActive = (this.activeModeId === null && tabModeId === 'none') || 
                            (this.activeModeId === tabModeId);
            tab.classList.toggle('active', isActive);
        });
    }
}

async function initializeEditor(): Promise<void> {
    try {
        console.log('Idle RPG Editor starting...');
        
        // Initialize master data first
        console.log('Loading master data...');
        const masterDataLoader = MasterDataLoader.getInstance();
        await masterDataLoader.loadMasterData();
        console.log('Master data loaded successfully');
        
        // Create editor instance
        const editor = new Editor();
        
        // Register available modes
        const characterClassEditMode = new CharacterClassEditMode();
        const enemyEditMode = new EnemyEditMode();
        const stageEditMode = new StageEditMode();
        const battleSimulatorMode = new BattleSimulatorMode(editor.getScene());
        editor.registerMode(characterClassEditMode);
        editor.registerMode(enemyEditMode);
        editor.registerMode(stageEditMode);
        editor.registerMode(battleSimulatorMode);
        
        // Setup toolbar management
        const toolbarManager = new ToolbarManager(editor);
        toolbarManager.updateModeTabs();
        
        // Listen for mode changes to update toolbar
        editor.getCurrentMode(); // This triggers initial setup
        
        // Start the editor
        editor.start();
        
        // Activate character class edit mode by default
        editor.setActiveMode('character-class-edit');
        toolbarManager.updateModeTabs();
        
        console.log('Idle RPG Editor initialized successfully');
        
        // Global error handling
        window.addEventListener('error', (event) => {
            console.error('Editor error:', event.error);
        });
        
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
        });
        
    } catch (error) {
        console.error('Failed to initialize editor:', error);
        
        // Show error to user
        const app = document.getElementById('app');
        if (app) {
            app.innerHTML = `
                <div style="padding: 32px; text-align: center;">
                    <h2 style="color: #f48771;">Editor Initialization Failed</h2>
                    <p style="color: #ccc;">An error occurred while starting the editor:</p>
                    <p style="color: #f48771; font-family: monospace;">${error}</p>
                    <button onclick="location.reload()" style="margin-top: 16px; padding: 8px 16px;">Reload</button>
                </div>
            `;
        }
    }
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeEditor);
} else {
    initializeEditor();
}