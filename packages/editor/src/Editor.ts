import { ModeManager } from './managers/ModeManager';
import { EditorMode } from './modes/EditorMode';

export class Editor {
    private modeManager: ModeManager;
    private running = false;

    constructor() {
        
        const sidebarElement = document.querySelector('.sidebar') as HTMLElement;
        if (!sidebarElement) {
            throw new Error('Sidebar element not found');
        }
        
        this.modeManager = new ModeManager(sidebarElement);
        this.setupModeChangeHandler();
    }


    private setupModeChangeHandler(): void {
        this.modeManager.onModeChange((mode: EditorMode) => {
            this.updateToolbarTitle(mode);
        });
    }

    private updateToolbarTitle(mode: EditorMode): void {
        const titleElement = document.querySelector('.toolbar h3');
        if (titleElement) {
            titleElement.textContent = `Idle RPG Editor - ${mode.name}`;
        }
    }

    registerMode(mode: EditorMode): void {
        this.modeManager.registerMode(mode);
    }

    setActiveMode(modeId: string | null): void {
        this.modeManager.setActiveMode(modeId);
    }

    getCurrentMode(): EditorMode | null {
        return this.modeManager.getCurrentMode();
    }

    getAllModes(): EditorMode[] {
        return this.modeManager.getAllModes();
    }

    start(): void {
        if (this.running) return;
        
        this.running = true;
        console.log('Idle RPG Editor starting...');
        
        const animate = () => {
            const deltaTime = 16; // Approximate 60 FPS
            this.modeManager.update(deltaTime);
            
            if (this.running) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    stop(): void {
        if (!this.running) return;
        
        this.running = false;
    }

    dispose(): void {
        this.stop();
        this.modeManager.dispose();
    }

}