import { Engine, SceneManager } from '@idle-rpg/core';
import { TitleScene } from './scenes/TitleScene';

export class Game {
    private engine: Engine;
    private sceneManager: SceneManager;

    constructor() {
        const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
        this.engine = new Engine(canvas, true);
        this.sceneManager = new SceneManager();
        
        this.init();
    }

    private init(): void {
        this.setupScenes();
        this.startGame();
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