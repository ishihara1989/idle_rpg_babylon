import { AdvancedDynamicTexture, Rectangle, TextBlock, StackPanel, Image } from '@babylonjs/gui';
import { CharacterRuntimeStatus, CharacterClass, CharacterStats } from '@idle-rpg/core';
import { StatusCalculations, getMasterData } from '@idle-rpg/core';

export interface CharacterStatusCardConfig {
    width: number;
    height: number;
    backgroundColor?: string;
    borderColor?: string;
    margin?: number;
}

export class CharacterStatusCard {
    private container: Rectangle;
    private character: CharacterRuntimeStatus;
    private characterClass: CharacterClass;

    constructor(
        advancedTexture: AdvancedDynamicTexture,
        character: CharacterRuntimeStatus,
        config: CharacterStatusCardConfig,
        position: { top: string; left: string }
    ) {
        this.character = character;
        
        const masterData = getMasterData();
        if (!masterData) {
            throw new Error('Master data not loaded');
        }
        
        const characterClass = masterData.characterClasses.find(c => c.id === character.id);
        if (!characterClass) {
            throw new Error(`Character class ${character.id} not found in master data`);
        }
        this.characterClass = characterClass;

        this.container = this.createContainer(config, position);
        this.createContent();
        advancedTexture.addControl(this.container);
    }

    private createContainer(config: CharacterStatusCardConfig, position: { top: string; left: string }): Rectangle {
        const container = new Rectangle(`characterCard_${this.character.id}`);
        container.widthInPixels = config.width;
        container.heightInPixels = config.height;
        container.top = position.top;
        container.left = position.left;
        container.background = config.backgroundColor || '#f5f5f5';
        container.color = config.borderColor || '#cccccc';
        container.thickness = 2;
        container.cornerRadius = 10;

        return container;
    }

    private createContent(): void {
        const mainContainer = new Rectangle('mainContainer');
        mainContainer.thickness = 0;
        
        const imageContainer = new Rectangle('imageContainer');
        imageContainer.widthInPixels = 120;
        imageContainer.height = '100%';
        imageContainer.left = '-35%';
        imageContainer.thickness = 0;
        imageContainer.clipChildren = false; // Allow image to maintain its aspect ratio without clipping
        
        const characterImage = new Image(`characterImage_${this.character.id}`);
        const imagePath = `/shared-data/images/character/${this.character.id}.png`;
        characterImage.source = imagePath;
        // Remove fixed pixel dimensions to allow proper aspect ratio handling
        characterImage.width = '90%'; // Use percentage-based sizing
        characterImage.height = '90%';
        characterImage.top = '-25%';
        characterImage.stretch = Image.STRETCH_UNIFORM; // This will now work properly
        imageContainer.addControl(characterImage);
        
        const stackPanel = new StackPanel('stackPanel');
        stackPanel.isVertical = true;
        stackPanel.spacing = 5;
        stackPanel.paddingTop = '10px';
        stackPanel.paddingLeft = '10px';
        stackPanel.paddingRight = '10px';
        stackPanel.left = '15%';
        stackPanel.width = '70%';

        const nameText = new TextBlock('nameText');
        nameText.text = this.characterClass.nameJp;
        nameText.color = '#333333';
        nameText.fontSize = 20;
        nameText.fontWeight = 'bold';
        nameText.height = '30px';
        stackPanel.addControl(nameText);

        const levelText = new TextBlock('levelText');
        levelText.text = `レベル ${this.character.level}`;
        levelText.color = '#666666';
        levelText.fontSize = 16;
        levelText.height = '25px';
        stackPanel.addControl(levelText);

        if (this.character.level < 100) {
            const expText = new TextBlock('expText');
            const expInfo = StatusCalculations.getLevelProgress(this.character.experience);
            expText.text = `経験値: ${this.character.experience} (次のレベルまで: ${this.character.experienceToNextLevel})`;
            expText.color = '#666666';
            expText.fontSize = 14;
            expText.height = '20px';
            stackPanel.addControl(expText);

            const expProgressText = new TextBlock('expProgressText');
            expProgressText.text = `進行度: ${expInfo.progressPercent.toFixed(1)}%`;
            expProgressText.color = '#4a90e2';
            expProgressText.fontSize = 14;
            expProgressText.height = '20px';
            stackPanel.addControl(expProgressText);
        }

        const stats = this.calculateCurrentStats();
        const calculatedStats = StatusCalculations.calculateStats(stats);

        const separator = new TextBlock('separator');
        separator.text = '--- ステータス ---';
        separator.color = '#888888';
        separator.fontSize = 14;
        separator.height = '25px';
        stackPanel.addControl(separator);

        this.addStatLine(stackPanel, 'HP', calculatedStats.hp.toString());
        this.addStatLine(stackPanel, 'MP', calculatedStats.mp.toString());
        this.addStatLine(stackPanel, '物理攻撃力', calculatedStats.physicalAttack.toString());
        this.addStatLine(stackPanel, '魔法攻撃力', calculatedStats.magicAttack.toString());

        const detailSeparator = new TextBlock('detailSeparator');
        detailSeparator.text = '--- 基本能力 ---';
        detailSeparator.color = '#888888';
        detailSeparator.fontSize = 14;
        detailSeparator.height = '25px';
        stackPanel.addControl(detailSeparator);

        this.addStatLine(stackPanel, '力', stats.strength.toString());
        this.addStatLine(stackPanel, '知能', stats.intelligence.toString());
        this.addStatLine(stackPanel, '体力', stats.stamina.toString());
        this.addStatLine(stackPanel, '精神力', stats.spirit.toString());

        mainContainer.addControl(imageContainer);
        mainContainer.addControl(stackPanel);
        this.container.addControl(mainContainer);
    }

    private calculateCurrentStats(): CharacterStats {
        return StatusCalculations.calculateStatsWithLevel(
            this.characterClass.initialStats,
            this.characterClass.levelGrowth,
            this.character.level
        );
    }

    private addStatLine(stackPanel: StackPanel, label: string, value: string): void {
        const statContainer = new Rectangle(`statContainer_${label}`);
        statContainer.height = '20px';
        statContainer.thickness = 0;
        
        const labelText = new TextBlock(`label_${label}`);
        labelText.text = label + ':';
        labelText.color = '#666666';
        labelText.fontSize = 14;
        labelText.left = '-40%';
        labelText.textHorizontalAlignment = 0; // Left align
        
        const valueText = new TextBlock(`value_${label}`);
        valueText.text = value;
        valueText.color = '#333333';
        valueText.fontSize = 14;
        valueText.left = '40%';
        valueText.textHorizontalAlignment = 2; // Right align
        valueText.fontWeight = 'bold';
        
        statContainer.addControl(labelText);
        statContainer.addControl(valueText);
        stackPanel.addControl(statContainer);
    }

    public updateCharacter(character: CharacterRuntimeStatus): void {
        this.character = character;
        this.container.clearControls();
        this.createContent();
    }

    public dispose(): void {
        if (this.container.parent) {
            this.container.parent.removeControl(this.container);
        }
        this.container.dispose();
    }

    public getContainer(): Rectangle {
        return this.container;
    }
}