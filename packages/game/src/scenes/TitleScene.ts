import { FreeCamera, Vector3, HemisphericLight, MeshBuilder, Color4, Texture, MeshBuilder as MeshBuilderCore } from '@babylonjs/core';
import { TextBlock, Image } from '@babylonjs/gui';
import { BaseScene, Engine, UIManager, createButton } from '@idle-rpg/core';
import { SaveGameManager } from '../managers/SaveGameManager';

export class TitleScene extends BaseScene {
    private uiManager: UIManager;
    private onSceneChange?: (sceneName: string) => void;

    constructor(engine: Engine) {
        super(engine, 'TitleScene');
        this.uiManager = new UIManager();
    }

    public setSceneChangeCallback(callback: (sceneName: string) => void): void {
        this.onSceneChange = callback;
    }

    public init(): void {
        this.createCamera();
        this.createLighting();
        this.createBackground();
        this.createGeometry();
        this.createUI();
    }

    public update(_deltaTime: number): void {
        // Title scene update logic if needed
    }

    private createCamera(): void {
        const camera = new FreeCamera('camera1', new Vector3(0, 5, -10), this.scene);
        camera.setTarget(Vector3.Zero());
    }

    private createLighting(): void {
        const light = new HemisphericLight('light1', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
    }

    private createBackground(): void {
        this.scene.clearColor = new Color4(0.2, 0.2, 0.4, 1);
        
        // Add background image
        const advancedTexture = this.uiManager.getAdvancedTexture();
        const backgroundImage = new Image('titleBackground', '/shared-data/images/background/title.png');
        backgroundImage.width = '100%';
        backgroundImage.height = '100%';
        backgroundImage.left = '0px';
        backgroundImage.top = '0px';
        backgroundImage.zIndex = -1; // Behind other UI elements
        advancedTexture.addControl(backgroundImage);
    }

    private createGeometry(): void {
        const sphere = MeshBuilder.CreateSphere('sphere', {diameter: 2}, this.scene);
        sphere.position.y = 1;
    }

    private createUI(): void {
        const advancedTexture = this.uiManager.getAdvancedTexture();

        // Title text
        const title = new TextBlock();
        title.text = 'IDLE RPG';
        title.color = 'white';
        title.fontSize = 60;
        title.fontWeight = 'bold';
        title.top = '-150px';
        advancedTexture.addControl(title);

        // Start button
        const startButton = createButton('startButton', {
            text: 'ゲームを始める',
            width: 200,
            height: 60,
            color: 'white',
            backgroundColor: 'green',
            fontSize: 18,
            cornerRadius: 10,
            top: '50px'
        });

        startButton.onPointerClickObservable.add(() => {
            this.startGame();
        });

        advancedTexture.addControl(startButton);
    }

    private startGame(): void {
        try {
            const saveManager = SaveGameManager.getInstance();
            
            let saveData = saveManager.loadSaveData();
            if (!saveData) {
                console.log('新しいセーブデータを作成中...');
                saveData = saveManager.createInitialSave();
                console.log('初期セーブデータが作成されました:', saveData);
            } else {
                console.log('既存のセーブデータを読み込みました:', saveData);
            }

            if (this.onSceneChange) {
                console.log('メインメニューに遷移中...');
                this.onSceneChange('mainMenu');
            } else {
                console.error('シーン変更コールバックが設定されていません');
            }
        } catch (error) {
            console.error('ゲーム開始中にエラーが発生しました:', error);
            alert('ゲームの開始に失敗しました。ページをリロードしてください。');
        }
    }

    public dispose(): void {
        this.uiManager.dispose();
        super.dispose();
    }
}