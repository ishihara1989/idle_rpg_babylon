import { FreeCamera, Vector3, HemisphericLight, MeshBuilder, Color4 } from '@babylonjs/core';
import { TextBlock } from '@babylonjs/gui';
import { BaseScene, Engine, UIManager, createButton } from '@idle-rpg/core';

export class TitleScene extends BaseScene {
    private uiManager: UIManager;

    constructor(engine: Engine) {
        super(engine, 'TitleScene');
        this.uiManager = new UIManager();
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
            console.log('ゲーム開始!');
            // TODO: ゲーム本編のシーンに遷移
        });

        advancedTexture.addControl(startButton);
    }

    public dispose(): void {
        this.uiManager.dispose();
        super.dispose();
    }
}