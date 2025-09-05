import { FreeCamera, Vector3, HemisphericLight, Color4 } from '@babylonjs/core';
import { TextBlock, Rectangle } from '@babylonjs/gui';
import { BaseScene, Engine, UIManager } from '@idle-rpg/core';
import { SideMenuComponent, MenuItemConfig } from '../components/SideMenuComponent';
import { ConfirmDialog } from '../components/ConfirmDialog';

export class MainMenuScene extends BaseScene {
    private uiManager: UIManager;
    private sideMenu!: SideMenuComponent;
    private contentArea!: Rectangle;
    private onSceneChange?: (sceneName: string) => void;

    constructor(engine: Engine) {
        super(engine, 'MainMenuScene');
        this.uiManager = new UIManager();
    }

    public init(): void {
        this.createCamera();
        this.createLighting();
        this.createBackground();
        this.createUI();
    }

    public update(_deltaTime: number): void {
    }

    public setSceneChangeCallback(callback: (sceneName: string) => void): void {
        this.onSceneChange = callback;
    }

    private createCamera(): void {
        const camera = new FreeCamera('mainMenuCamera', new Vector3(0, 5, -10), this.scene);
        camera.setTarget(Vector3.Zero());
    }

    private createLighting(): void {
        const light = new HemisphericLight('mainMenuLight', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
    }

    private createBackground(): void {
        this.scene.clearColor = new Color4(0.1, 0.1, 0.2, 1);
    }

    private createUI(): void {
        this.createSideMenu();
        this.createContentArea();
        this.showDefaultContent();
    }

    private createSideMenu(): void {
        const advancedTexture = this.uiManager.getAdvancedTexture();
        
        this.sideMenu = new SideMenuComponent(advancedTexture, {
            width: 200,
            backgroundColor: '#2a2a2a',
            borderColor: '#444444'
        });

        const menuItems: MenuItemConfig[] = [
            {
                id: 'status',
                text: 'ステータス',
                callback: () => this.navigateToStatus()
            },
            {
                id: 'return_title',
                text: 'タイトルに戻る',
                callback: () => this.showReturnToTitleConfirm()
            }
        ];

        this.sideMenu.addMenuItems(menuItems);
        this.sideMenu.setActiveMenu('status');
    }

    private createContentArea(): void {
        this.contentArea = new Rectangle('contentArea');
        this.contentArea.width = `${window.innerWidth - 200}px`;
        this.contentArea.height = '100%';
        this.contentArea.left = `${200 / 2}px`;
        this.contentArea.top = '0px';
        this.contentArea.background = '#f8f9fa';
        this.contentArea.thickness = 0;
        
        const advancedTexture = this.uiManager.getAdvancedTexture();
        advancedTexture.addControl(this.contentArea);
    }

    private showDefaultContent(): void {
        this.contentArea.clearControls();

        const welcomeTitle = new TextBlock('welcomeTitle');
        welcomeTitle.text = 'メインメニュー';
        welcomeTitle.color = '#333333';
        welcomeTitle.fontSize = 32;
        welcomeTitle.fontWeight = 'bold';
        welcomeTitle.top = '-200px';
        this.contentArea.addControl(welcomeTitle);

        const welcomeMessage = new TextBlock('welcomeMessage');
        welcomeMessage.text = 'ゲームへようこそ！\n左のメニューからステータスを確認できます。';
        welcomeMessage.color = '#666666';
        welcomeMessage.fontSize = 18;
        welcomeMessage.top = '-100px';
        welcomeMessage.textWrapping = true;
        this.contentArea.addControl(welcomeMessage);

        const instructionText = new TextBlock('instructionText');
        instructionText.text = '左のメニューから「ステータス」を選択して\nキャラクターの詳細情報を確認してください。';
        instructionText.color = '#888888';
        instructionText.fontSize = 16;
        instructionText.top = '0px';
        instructionText.textWrapping = true;
        this.contentArea.addControl(instructionText);
    }

    private navigateToStatus(): void {
        if (this.onSceneChange) {
            this.onSceneChange('status');
        }
    }

    private showReturnToTitleConfirm(): void {
        const advancedTexture = this.uiManager.getAdvancedTexture();
        
        ConfirmDialog.show(advancedTexture, {
            title: '確認',
            message: 'タイトル画面に戻りますか？\n現在の進行状況は自動的に保存されます。',
            confirmText: 'タイトルに戻る',
            cancelText: 'キャンセル',
            onConfirm: () => {
                if (this.onSceneChange) {
                    this.onSceneChange('title');
                }
            },
            onCancel: () => {
            }
        });
    }

    public showStatusContent(): void {
        this.sideMenu.setActiveMenu('status');
        
        this.contentArea.clearControls();

        const statusTitle = new TextBlock('statusTitle');
        statusTitle.text = 'ステータス画面';
        statusTitle.color = '#333333';
        statusTitle.fontSize = 28;
        statusTitle.fontWeight = 'bold';
        statusTitle.top = '-200px';
        this.contentArea.addControl(statusTitle);

        const statusMessage = new TextBlock('statusMessage');
        statusMessage.text = 'キャラクターの詳細なステータス情報を表示する専用画面に移動します。';
        statusMessage.color = '#666666';
        statusMessage.fontSize = 16;
        statusMessage.top = '-120px';
        statusMessage.textWrapping = true;
        this.contentArea.addControl(statusMessage);
    }

    public getContentArea(): Rectangle {
        return this.contentArea;
    }

    public getSideMenu(): SideMenuComponent {
        return this.sideMenu;
    }

    public dispose(): void {
        // Close any open dialogs
        ConfirmDialog.closeAllDialogs();
        
        if (this.sideMenu) {
            this.sideMenu.dispose();
        }
        this.uiManager.dispose();
        super.dispose();
    }
}