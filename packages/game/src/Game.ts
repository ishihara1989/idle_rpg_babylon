import { Engine, SceneManager, MasterDataLoader } from '@idle-rpg/core';
import { TitleScene } from './scenes/TitleScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { StatusScene } from './scenes/StatusScene';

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
        // Create title scene
        const titleScene = new TitleScene(this.engine);
        titleScene.setSceneChangeCallback((sceneName) => this.switchToScene(sceneName));
        titleScene.init();
        this.sceneManager.addScene('title', titleScene);

        // Create main menu scene
        const mainMenuScene = new MainMenuScene(this.engine);
        mainMenuScene.setSceneChangeCallback((sceneName) => this.switchToScene(sceneName));
        mainMenuScene.init();
        this.sceneManager.addScene('mainMenu', mainMenuScene);

        // Create status scene
        const statusScene = new StatusScene(this.engine);
        statusScene.setSceneChangeCallback((sceneName) => this.switchToScene(sceneName));
        statusScene.init();
        this.sceneManager.addScene('status', statusScene);
    }

    private switchToScene(sceneName: string): void {
        console.log(`シーン遷移: ${sceneName}`);
        
        try {
            // Recreate scene if it doesn't exist or needs to be fresh
            this.ensureSceneExists(sceneName);
            this.sceneManager.switchToScene(sceneName);
        } catch (error) {
            console.error(`シーン遷移でエラーが発生しました: ${sceneName}`, error);
        }
    }

    private ensureSceneExists(sceneName: string): void {
        const existingScene = this.sceneManager.getScene(sceneName);
        if (!existingScene) {
            this.createScene(sceneName);
        }
    }

    private createScene(sceneName: string): void {
        switch (sceneName) {
            case 'title':
                const titleScene = new TitleScene(this.engine);
                titleScene.setSceneChangeCallback((name) => this.switchToScene(name));
                titleScene.init();
                this.sceneManager.addScene('title', titleScene);
                break;
            case 'mainMenu':
                const mainMenuScene = new MainMenuScene(this.engine);
                mainMenuScene.setSceneChangeCallback((name) => this.switchToScene(name));
                mainMenuScene.init();
                this.sceneManager.addScene('mainMenu', mainMenuScene);
                break;
            case 'status':
                const statusScene = new StatusScene(this.engine);
                statusScene.setSceneChangeCallback((name) => this.switchToScene(name));
                statusScene.init();
                this.sceneManager.addScene('status', statusScene);
                break;
        }
    }

    private startGame(): void {
        // Switch to title scene
        this.sceneManager.switchToScene('title');
        
        // Start the render loop
        this.engine.startRenderLoop();
    }
}