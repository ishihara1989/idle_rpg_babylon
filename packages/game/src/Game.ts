import { Engine, SceneManager, MasterDataLoader } from '@idle-rpg/core';
import { TitleScene } from './scenes/TitleScene';

export class Game {
    private engine: Engine;
    private sceneManager: SceneManager;

    constructor() {
        const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
        this.engine = new Engine(canvas, true);
        this.sceneManager = new SceneManager();
        
        this.init().catch(error => {
            console.error('Failed to initialize game:', error);
        });
    }

    private async init(): Promise<void> {
        await this.loadMasterData();
        this.setupScenes();
        this.startGame();
    }

    private async loadMasterData(): Promise<void> {
        try {
            const loader = MasterDataLoader.getInstance();
            await loader.loadMasterData('./assets/data');
            console.log('Master data loaded successfully');
        } catch (error) {
            console.error('Failed to initialize master data:', error);
            throw error;
        }
    }

    private setupScenes(): void {
        // Create and add the title scene
        const titleScene = new TitleScene(this.engine);
        titleScene.init();
        this.sceneManager.addScene('title', titleScene);
    }

    private startGame(): void {
        // Switch to title scene
        this.sceneManager.switchToScene('title');
        
        // Start the render loop
        this.engine.startRenderLoop();
    }
}