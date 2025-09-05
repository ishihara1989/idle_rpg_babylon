import { FreeCamera, Vector3, HemisphericLight, Color4 } from '@babylonjs/core';
import { TextBlock, Rectangle, ScrollViewer, StackPanel } from '@babylonjs/gui';
import { BaseScene, Engine, UIManager, StatusCalculations } from '@idle-rpg/core';
import { SideMenuComponent, MenuItemConfig } from '../components/SideMenuComponent';
import { CharacterStatusCard } from '../components/CharacterStatusCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SaveGameManager } from '../managers/SaveGameManager';

export class StatusScene extends BaseScene {
    private uiManager: UIManager;
    private sideMenu!: SideMenuComponent;
    private contentArea!: Rectangle;
    private characterCards: CharacterStatusCard[] = [];
    private onSceneChange?: (sceneName: string) => void;

    constructor(engine: Engine) {
        super(engine, 'StatusScene');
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
        const camera = new FreeCamera('statusCamera', new Vector3(0, 5, -10), this.scene);
        camera.setTarget(Vector3.Zero());
    }

    private createLighting(): void {
        const light = new HemisphericLight('statusLight', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
    }

    private createBackground(): void {
        this.scene.clearColor = new Color4(0.1, 0.1, 0.2, 1);
    }

    private createUI(): void {
        this.createSideMenu();
        this.createContentArea();
        this.displayCharacterStatus();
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
                callback: () => this.refreshStatus()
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
        this.contentArea = new Rectangle('statusContentArea');
        this.contentArea.width = `${window.innerWidth - 200}px`;
        this.contentArea.height = '100%';
        this.contentArea.left = `${200 / 2}px`;
        this.contentArea.top = '0px';
        this.contentArea.background = '#f8f9fa';
        this.contentArea.thickness = 0;
        
        const advancedTexture = this.uiManager.getAdvancedTexture();
        advancedTexture.addControl(this.contentArea);
    }

    private displayCharacterStatus(): void {
        this.contentArea.clearControls();

        const titleText = new TextBlock('statusTitle');
        titleText.text = 'キャラクターステータス';
        titleText.color = '#333333';
        titleText.fontSize = 28;
        titleText.fontWeight = 'bold';
        titleText.top = '-45%';
        titleText.height = '40px';
        this.contentArea.addControl(titleText);

        const saveManager = SaveGameManager.getInstance();
        const saveData = saveManager.getCurrentSaveData();
        
        if (!saveData) {
            const errorText = new TextBlock('errorText');
            errorText.text = 'セーブデータが見つかりません。';
            errorText.color = '#e74c3c';
            errorText.fontSize = 18;
            errorText.top = '0px';
            this.contentArea.addControl(errorText);
            return;
        }

        const unlockedCharacters = saveManager.getUnlockedCharacters();
        
        if (unlockedCharacters.length === 0) {
            const noCharText = new TextBlock('noCharText');
            noCharText.text = 'アンロックされたキャラクターがいません。';
            noCharText.color = '#888888';
            noCharText.fontSize = 18;
            noCharText.top = '0px';
            this.contentArea.addControl(noCharText);
            return;
        }

        const scrollViewer = new ScrollViewer('characterScrollViewer');
        scrollViewer.width = '95%';
        scrollViewer.height = '80%';
        scrollViewer.top = '5%';
        scrollViewer.color = 'transparent';
        scrollViewer.thickness = 0;
        this.contentArea.addControl(scrollViewer);

        const stackPanel = new StackPanel('characterStackPanel');
        stackPanel.isVertical = true;
        stackPanel.spacing = 20;
        stackPanel.paddingTop = '20px';
        stackPanel.paddingBottom = '20px';
        scrollViewer.addControl(stackPanel);

        this.characterCards.forEach(card => card.dispose());
        this.characterCards = [];

        const characterRuntimeStatuses = StatusCalculations.calculateMultipleCharacterRuntimeStatus(unlockedCharacters);

        characterRuntimeStatuses.forEach((character) => {
            const cardContainer = new Rectangle(`cardContainer_${character.id}`);
            cardContainer.heightInPixels = 400;
            cardContainer.thickness = 0;
            stackPanel.addControl(cardContainer);

            try {
                const card = new CharacterStatusCard(
                    this.uiManager.getAdvancedTexture(),
                    character,
                    {
                        width: 350,
                        height: 380,
                        backgroundColor: '#ffffff',
                        borderColor: '#dddddd',
                        margin: 10
                    },
                    { top: '0px', left: '0px' }
                );

                this.characterCards.push(card);

                cardContainer.addControl(card.getContainer());
            } catch (error) {
                console.error(`Failed to create character card for ${character.id}:`, error);
                
                const errorCard = new TextBlock(`errorCard_${character.id}`);
                errorCard.text = `キャラクター ${character.id} の情報を読み込めませんでした。`;
                errorCard.color = '#e74c3c';
                errorCard.fontSize = 16;
                cardContainer.addControl(errorCard);
            }
        });

        const infoText = new TextBlock('infoText');
        infoText.text = `アンロック済みキャラクター: ${unlockedCharacters.length}体`;
        infoText.color = '#666666';
        infoText.fontSize = 14;
        infoText.top = '-40%';
        infoText.height = '20px';
        this.contentArea.addControl(infoText);
    }

    private refreshStatus(): void {
        this.displayCharacterStatus();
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

    public getSideMenu(): SideMenuComponent {
        return this.sideMenu;
    }

    public dispose(): void {
        this.characterCards.forEach(card => card.dispose());
        this.characterCards = [];
        
        if (this.sideMenu) {
            this.sideMenu.dispose();
        }
        this.uiManager.dispose();
        super.dispose();
    }
}