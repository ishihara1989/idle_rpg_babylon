import { EditorMode } from '../modes/EditorMode';

export class ModeManager {
    private modes = new Map<string, EditorMode>();
    private currentMode: EditorMode | null = null;
    private sidebarElement: HTMLElement;
    private onModeChangeCallback?: (mode: EditorMode) => void;

    constructor(sidebarElement: HTMLElement) {
        this.sidebarElement = sidebarElement;
    }

    registerMode(mode: EditorMode): void {
        this.modes.set(mode.id, mode);
    }

    unregisterMode(modeId: string): void {
        const mode = this.modes.get(modeId);
        if (mode) {
            if (this.currentMode === mode) {
                this.setActiveMode(null);
            }
            mode.dispose();
            this.modes.delete(modeId);
        }
    }

    setActiveMode(modeId: string | null): void {
        if (this.currentMode) {
            this.currentMode.onDeactivate();
            this.clearSidebar();
        }

        if (modeId === null) {
            this.currentMode = null;
            this.renderDefaultSidebar();
            return;
        }

        const mode = this.modes.get(modeId);
        if (!mode) {
            console.warn(`Mode ${modeId} not found`);
            return;
        }

        this.currentMode = mode;
        this.currentMode.onActivate();
        this.currentMode.renderSidebar(this.sidebarElement);
        
        if (this.onModeChangeCallback) {
            this.onModeChangeCallback(this.currentMode);
        }
    }

    getCurrentMode(): EditorMode | null {
        return this.currentMode;
    }

    getAllModes(): EditorMode[] {
        return Array.from(this.modes.values());
    }

    update(deltaTime: number): void {
        if (this.currentMode) {
            this.currentMode.onUpdate(deltaTime);
        }
    }

    onModeChange(callback: (mode: EditorMode) => void): void {
        this.onModeChangeCallback = callback;
    }

    private clearSidebar(): void {
        this.sidebarElement.innerHTML = '';
    }

    private renderDefaultSidebar(): void {
        this.clearSidebar();
        const content = document.createElement('div');
        content.innerHTML = `
            <h4 style="margin: 16px;">Tools</h4>
            <p style="margin: 16px; color: #888;">Select a mode from the toolbar to begin editing.</p>
        `;
        this.sidebarElement.appendChild(content);
    }

    dispose(): void {
        if (this.currentMode) {
            this.currentMode.onDeactivate();
            this.currentMode = null;
        }
        
        for (const mode of this.modes.values()) {
            mode.dispose();
        }
        
        this.modes.clear();
        this.clearSidebar();
    }
}