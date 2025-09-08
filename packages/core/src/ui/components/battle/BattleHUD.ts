import { 
    AdvancedDynamicTexture, 
    StackPanel, 
    Rectangle, 
    TextBlock, 
    Control, 
    Button
} from '@babylonjs/gui';
import { Mesh } from '@babylonjs/core';
import { BattleUnit, BattleLog } from '../../../types/common';

export interface BattleHUDConfig {
    showActionButtons?: boolean;
    showBattleLog?: boolean;
    maxLogEntries?: number;
}

export class BattleHUD {
    private advancedTexture: AdvancedDynamicTexture;
    private config: BattleHUDConfig;
    private allies: BattleUnit[] = [];
    private enemies: BattleUnit[] = [];
    private logs: BattleLog[] = [];
    // Target mesh functionality removed - not currently used

    // UI Components
    private alliesPanel: StackPanel | null = null;
    private enemiesPanel: StackPanel | null = null;
    private logPanel: StackPanel | null = null;
    private actionButtonsPanel: StackPanel | null = null;

    // HP Bar components cache
    private hpBars: Map<string, { container: Rectangle; bar: Rectangle; text: TextBlock }> = new Map();

    constructor(advancedTextureOrMesh: AdvancedDynamicTexture | Mesh, config: BattleHUDConfig = {}) {
        this.config = {
            showActionButtons: config.showActionButtons ?? false,
            showBattleLog: config.showBattleLog ?? true,
            maxLogEntries: config.maxLogEntries ?? 20,
            ...config
        };

        // Handle both AdvancedDynamicTexture and Mesh inputs
        if (advancedTextureOrMesh instanceof AdvancedDynamicTexture) {
            this.advancedTexture = advancedTextureOrMesh;
        } else {
            // Create AdvancedDynamicTexture for the mesh with high resolution
            this.advancedTexture = AdvancedDynamicTexture.CreateForMesh(
                advancedTextureOrMesh, 
                1536, // Width matching base mesh coordinate system
                1024  // Height matching base mesh coordinate system
            );
        }

        this.createHUD();
        this.addDebugElement();
    }

    private addDebugElement(): void {
        // Add a visible test element to verify HUD is working
        const debugRect = new Rectangle();
        debugRect.name = 'DebugRect';
        debugRect.width = '200px';
        debugRect.height = '50px';
        debugRect.color = 'red';
        debugRect.background = 'yellow';
        debugRect.thickness = 3;
        debugRect.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        debugRect.verticalAlignment = Control.VERTICAL_ALIGNMENT_CENTER;
        
        const debugText = new TextBlock();
        debugText.text = 'HUD TEST';
        debugText.color = 'black';
        debugText.fontSize = 20;
        debugRect.addControl(debugText);
        
        this.advancedTexture.addControl(debugRect);
        console.log('[BattleHUD] Debug element added');
    }

    private createHUD(): void {
        this.createAlliesPanel();
        this.createEnemiesPanel();
        
        if (this.config.showBattleLog) {
            this.createLogPanel();
        }
        
        if (this.config.showActionButtons) {
            this.createActionButtonsPanel();
        }
    }

    private createAlliesPanel(): void {
        this.alliesPanel = new StackPanel();
        this.alliesPanel.name = 'AlliesPanel';
        this.alliesPanel.isVertical = true;
        this.alliesPanel.width = '400px';
        this.alliesPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        this.alliesPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.alliesPanel.top = '120px';  // Move down to leave space above
        this.alliesPanel.left = '20px';
        this.alliesPanel.spacing = 5;

        this.advancedTexture.addControl(this.alliesPanel);
    }

    private createEnemiesPanel(): void {
        this.enemiesPanel = new StackPanel();
        this.enemiesPanel.name = 'EnemiesPanel';
        this.enemiesPanel.isVertical = true;
        this.enemiesPanel.width = '400px';
        this.enemiesPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
        this.enemiesPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.enemiesPanel.top = '120px';  // Move down to leave space above
        this.enemiesPanel.left = '-20px';
        this.enemiesPanel.spacing = 5;

        this.advancedTexture.addControl(this.enemiesPanel);
    }

    private createLogPanel(): void {
        this.logPanel = new StackPanel();
        this.logPanel.name = 'LogPanel';
        this.logPanel.isVertical = true;
        this.logPanel.width = '600px';  // Wider to fit center of mesh
        this.logPanel.height = '180px'; // Smaller height to fit in top area
        this.logPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        this.logPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.logPanel.top = '20px';  // Move to top of mesh
        this.logPanel.left = '0px';
        this.logPanel.spacing = 2;

        // Create background for log panel
        const logBackground = new Rectangle();
        logBackground.name = 'LogBackground';
        logBackground.width = '600px';
        logBackground.height = '180px';
        logBackground.color = 'white';
        logBackground.background = 'rgba(0, 0, 0, 0.9)';
        logBackground.cornerRadius = 10;
        logBackground.thickness = 2;
        logBackground.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        logBackground.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        logBackground.top = '20px';
        logBackground.left = '0px';

        this.advancedTexture.addControl(logBackground);
        this.advancedTexture.addControl(this.logPanel);

        // Add title
        const logTitle = new TextBlock();
        logTitle.name = 'LogTitle';
        logTitle.text = 'Battle Log';
        logTitle.color = 'white';
        logTitle.fontSize = 16;
        logTitle.height = '25px';
        logTitle.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        
        this.logPanel.addControl(logTitle);
    }

    private createActionButtonsPanel(): void {
        this.actionButtonsPanel = new StackPanel();
        this.actionButtonsPanel.name = 'ActionButtonsPanel';
        this.actionButtonsPanel.isVertical = false;
        this.actionButtonsPanel.width = '400px';
        this.actionButtonsPanel.height = '60px';
        this.actionButtonsPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        this.actionButtonsPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
        this.actionButtonsPanel.top = '-80px';
        this.actionButtonsPanel.spacing = 10;

        this.advancedTexture.addControl(this.actionButtonsPanel);
    }

    private createHPBar(battleUnit: BattleUnit, isEnemy: boolean = false): { container: Rectangle; bar: Rectangle; text: TextBlock } {
        // Main container - sized for 1536x1024 coordinate system
        const container = new Rectangle();
        container.name = `HPContainer_${battleUnit.id}`;
        container.width = '380px';  // Wider to fit better in base mesh
        container.height = '70px';  // Taller for better visibility
        container.color = 'white';
        container.background = 'rgba(0, 0, 0, 0.9)';
        container.cornerRadius = 8;
        container.thickness = 2;

        // Character name
        const nameText = new TextBlock();
        nameText.name = `Name_${battleUnit.id}`;
        nameText.text = battleUnit.nameJp;
        nameText.color = 'white';
        nameText.fontSize = 16; // Larger font for better visibility
        nameText.height = '22px';
        nameText.top = '-18px';
        nameText.textHorizontalAlignment = isEnemy ? Control.HORIZONTAL_ALIGNMENT_RIGHT : Control.HORIZONTAL_ALIGNMENT_LEFT;
        nameText.paddingLeft = nameText.paddingRight = '12px';
        container.addControl(nameText);

        // HP bar background
        const barBackground = new Rectangle();
        barBackground.name = `HPBarBG_${battleUnit.id}`;
        barBackground.width = '360px'; // Wider HP bar
        barBackground.height = '14px'; // Taller HP bar
        barBackground.top = '5px';
        barBackground.color = 'white';
        barBackground.background = '#333333';
        barBackground.cornerRadius = 7;
        barBackground.thickness = 0;
        container.addControl(barBackground);

        // HP bar fill
        const bar = new Rectangle();
        bar.name = `HPBar_${battleUnit.id}`;
        bar.width = '360px';
        bar.height = '14px';
        bar.top = '5px';
        bar.color = 'transparent';
        bar.background = this.getHPBarColor(battleUnit.currentHp, battleUnit.maxHp);
        bar.cornerRadius = 7;
        bar.thickness = 0;
        bar.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        container.addControl(bar);

        // HP text
        const text = new TextBlock();
        text.name = `HPText_${battleUnit.id}`;
        text.text = `${battleUnit.currentHp}/${battleUnit.maxHp}`;
        text.color = 'white';
        text.fontSize = 14; // Larger font
        text.height = '16px';
        text.top = '22px';
        text.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
        container.addControl(text);

        return { container, bar, text };
    }

    private getHPBarColor(currentHp: number, maxHp: number): string {
        const percentage = currentHp / maxHp;
        
        if (percentage > 0.6) {
            return '#4CAF50'; // Green
        } else if (percentage > 0.25) {
            return '#FF9800'; // Orange
        } else {
            return '#F44336'; // Red
        }
    }

    private updateHPBar(battleUnitId: string, currentHp: number, maxHp: number): void {
        const hpBarData = this.hpBars.get(battleUnitId);
        if (!hpBarData) return;

        const percentage = Math.max(0, currentHp / maxHp);
        
        // Update bar width and color - using new wider bars
        hpBarData.bar.width = `${360 * percentage}px`;
        hpBarData.bar.background = this.getHPBarColor(currentHp, maxHp);
        
        // Update text
        hpBarData.text.text = `${currentHp}/${maxHp}`;
        
        // Add visual effects for defeated units
        if (currentHp <= 0) {
            hpBarData.container.alpha = 0.5;
        } else {
            hpBarData.container.alpha = 1.0;
        }
    }

    public updateBattleUnits(allies: BattleUnit[], enemies: BattleUnit[]): void {
        this.allies = allies;
        this.enemies = enemies;

        this.hpBars.clear();

        this.updateAlliesDisplay();
        this.updateEnemiesDisplay();
    }

    private updateAlliesDisplay(): void {
        if (!this.alliesPanel) return;

        // Clear existing HP bars for allies
        [...this.alliesPanel.children].forEach(child => {
            this.alliesPanel?.removeControl(child);
            child.dispose();
        });

        // Create HP bars for current allies
        this.allies.forEach(ally => {
            const hpBarData = this.createHPBar(ally, false);
            this.hpBars.set(ally.id, hpBarData);
            this.alliesPanel?.addControl(hpBarData.container);
            this.updateHPBar(ally.id, ally.currentHp, ally.maxHp);
        });
    }

    private updateEnemiesDisplay(): void {
        if (!this.enemiesPanel) return;

        // Clear existing HP bars for enemies
        [...this.enemiesPanel.children].forEach(child => {
            this.enemiesPanel?.removeControl(child);
            child.dispose();
        });

        // Create HP bars for current enemies
        this.enemies.forEach(enemy => {
            const hpBarData = this.createHPBar(enemy, true);
            this.hpBars.set(enemy.id, hpBarData);
            this.enemiesPanel?.addControl(hpBarData.container);
            this.updateHPBar(enemy.id, enemy.currentHp, enemy.maxHp);
        });
    }

    public updateHPBars(): void {
        // Update ally HP bars
        this.allies.forEach(ally => {
            this.updateHPBar(ally.id, ally.currentHp, ally.maxHp);
        });

        // Update enemy HP bars
        this.enemies.forEach(enemy => {
            this.updateHPBar(enemy.id, enemy.currentHp, enemy.maxHp);
        });
    }

    public addLogEntry(log: BattleLog): void {
        this.logs.push(log);
        
        // Keep only recent logs
        if (this.logs.length > (this.config.maxLogEntries || 20)) {
            this.logs = this.logs.slice(-(this.config.maxLogEntries || 20));
        }

        this.updateLogDisplay();
    }

    public addLogEntries(logs: BattleLog[]): void {
        this.logs.push(...logs);
        
        // Keep only recent logs
        if (this.logs.length > (this.config.maxLogEntries || 20)) {
            this.logs = this.logs.slice(-(this.config.maxLogEntries || 20));
        }

        this.updateLogDisplay();
    }

    private updateLogDisplay(): void {
        if (!this.logPanel) return;

        // Clear existing log entries (keep title)
        this.logPanel.children.slice(1).forEach(child => {
            this.logPanel?.removeControl(child);
            child.dispose();
        });

        // Add recent log entries - fewer entries for smaller top panel
        const recentLogs = this.logs.slice(-8); // Show last 8 entries in top panel
        recentLogs.forEach(log => {
            const logEntry = new TextBlock();
            logEntry.name = `LogEntry_${log.timestamp}`;
            logEntry.text = log.message;
            logEntry.color = this.getLogColor(log.type);
            logEntry.fontSize = 12; // Larger font for better readability
            logEntry.height = '18px'; // More height for larger font
            logEntry.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
            logEntry.textWrapping = true;
            logEntry.paddingLeft = logEntry.paddingRight = '8px'; // More padding
            
            this.logPanel?.addControl(logEntry);
        });
    }

    private getLogColor(type: string): string {
        switch (type) {
            case 'attack': return '#FF9800'; // Orange
            case 'defeat': return '#F44336'; // Red
            case 'victory': return '#4CAF50'; // Green
            case 'start': return '#2196F3'; // Blue
            default: return '#CCCCCC'; // Light gray
        }
    }

    public createActionButton(text: string, onClick: () => void): Button {
        const button = Button.CreateSimpleButton(`ActionButton_${text}`, text);
        button.width = '80px';
        button.height = '40px';
        button.color = 'white';
        button.background = '#0e639c';
        button.cornerRadius = 8;
        button.fontSize = 14;
        
        button.onPointerUpObservable.add(onClick);
        
        if (this.actionButtonsPanel) {
            this.actionButtonsPanel.addControl(button);
        }
        
        return button;
    }

    public clearAll(): void {
        this.logs = [];
        this.hpBars.clear();
        
        if (this.alliesPanel) {
            this.alliesPanel.children.forEach(child => child.dispose());
            this.alliesPanel.clearControls();
        }
        
        if (this.enemiesPanel) {
            this.enemiesPanel.children.forEach(child => child.dispose());
            this.enemiesPanel.clearControls();
        }
        
        if (this.logPanel) {
            this.logPanel.children.forEach(child => child.dispose());
            this.logPanel.clearControls();
        }
        
        if (this.actionButtonsPanel) {
            this.actionButtonsPanel.children.forEach(child => child.dispose());
            this.actionButtonsPanel.clearControls();
        }
    }

    public dispose(): void {
        this.clearAll();
        
        this.alliesPanel?.dispose();
        this.enemiesPanel?.dispose();
        this.logPanel?.dispose();
        this.actionButtonsPanel?.dispose();
        
        this.alliesPanel = null;
        this.enemiesPanel = null;
        this.logPanel = null;
        this.actionButtonsPanel = null;
    }
}