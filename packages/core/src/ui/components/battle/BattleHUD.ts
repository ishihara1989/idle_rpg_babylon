import { 
    AdvancedDynamicTexture, 
    StackPanel, 
    Rectangle, 
    TextBlock, 
    Control, 
    Button
} from '@babylonjs/gui';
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

    // UI Components
    private alliesPanel: StackPanel | null = null;
    private enemiesPanel: StackPanel | null = null;
    private logPanel: StackPanel | null = null;
    private actionButtonsPanel: StackPanel | null = null;

    // HP Bar components cache
    private hpBars: Map<string, { container: Rectangle; bar: Rectangle; text: TextBlock }> = new Map();

    constructor(advancedTexture: AdvancedDynamicTexture, config: BattleHUDConfig = {}) {
        this.advancedTexture = advancedTexture;
        this.config = {
            showActionButtons: config.showActionButtons ?? false,
            showBattleLog: config.showBattleLog ?? true,
            maxLogEntries: config.maxLogEntries ?? 20,
            ...config
        };

        this.createHUD();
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
        this.alliesPanel.width = '250px';
        this.alliesPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        this.alliesPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.alliesPanel.top = '20px';
        this.alliesPanel.left = '20px';
        this.alliesPanel.spacing = 5;

        this.advancedTexture.addControl(this.alliesPanel);
    }

    private createEnemiesPanel(): void {
        this.enemiesPanel = new StackPanel();
        this.enemiesPanel.name = 'EnemiesPanel';
        this.enemiesPanel.isVertical = true;
        this.enemiesPanel.width = '250px';
        this.enemiesPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
        this.enemiesPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.enemiesPanel.top = '20px';
        this.enemiesPanel.left = '-20px';
        this.enemiesPanel.spacing = 5;

        this.advancedTexture.addControl(this.enemiesPanel);
    }

    private createLogPanel(): void {
        this.logPanel = new StackPanel();
        this.logPanel.name = 'LogPanel';
        this.logPanel.isVertical = true;
        this.logPanel.width = '300px';
        this.logPanel.height = '200px';
        this.logPanel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
        this.logPanel.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
        this.logPanel.top = '-20px';
        this.logPanel.left = '-20px';
        this.logPanel.spacing = 2;

        // Create background for log panel
        const logBackground = new Rectangle();
        logBackground.name = 'LogBackground';
        logBackground.width = '300px';
        logBackground.height = '200px';
        logBackground.color = 'white';
        logBackground.background = 'rgba(0, 0, 0, 0.7)';
        logBackground.cornerRadius = 10;
        logBackground.thickness = 1;
        logBackground.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
        logBackground.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
        logBackground.top = '-20px';
        logBackground.left = '-20px';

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
        // Main container
        const container = new Rectangle();
        container.name = `HPContainer_${battleUnit.id}`;
        container.width = '240px';
        container.height = '60px';
        container.color = 'white';
        container.background = 'rgba(0, 0, 0, 0.8)';
        container.cornerRadius = 8;
        container.thickness = 1;

        // Character name
        const nameText = new TextBlock();
        nameText.name = `Name_${battleUnit.id}`;
        nameText.text = battleUnit.nameJp;
        nameText.color = 'white';
        nameText.fontSize = 14;
        nameText.height = '20px';
        nameText.top = '-15px';
        nameText.textHorizontalAlignment = isEnemy ? Control.HORIZONTAL_ALIGNMENT_RIGHT : Control.HORIZONTAL_ALIGNMENT_LEFT;
        nameText.paddingLeft = nameText.paddingRight = '10px';
        container.addControl(nameText);

        // HP bar background
        const barBackground = new Rectangle();
        barBackground.name = `HPBarBG_${battleUnit.id}`;
        barBackground.width = '220px';
        barBackground.height = '12px';
        barBackground.top = '5px';
        barBackground.color = 'white';
        barBackground.background = '#333333';
        barBackground.cornerRadius = 6;
        barBackground.thickness = 0;
        container.addControl(barBackground);

        // HP bar fill
        const bar = new Rectangle();
        bar.name = `HPBar_${battleUnit.id}`;
        bar.width = '220px';
        bar.height = '12px';
        bar.top = '5px';
        bar.color = 'transparent';
        bar.background = this.getHPBarColor(battleUnit.currentHp, battleUnit.maxHp);
        bar.cornerRadius = 6;
        bar.thickness = 0;
        bar.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        container.addControl(bar);

        // HP text
        const text = new TextBlock();
        text.name = `HPText_${battleUnit.id}`;
        text.text = `${battleUnit.currentHp}/${battleUnit.maxHp}`;
        text.color = 'white';
        text.fontSize = 12;
        text.height = '15px';
        text.top = '20px';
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
        
        // Update bar width and color
        hpBarData.bar.width = `${220 * percentage}px`;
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

        // Add recent log entries
        const recentLogs = this.logs.slice(-10); // Show last 10 entries
        recentLogs.forEach(log => {
            const logEntry = new TextBlock();
            logEntry.name = `LogEntry_${log.timestamp}`;
            logEntry.text = log.message;
            logEntry.color = this.getLogColor(log.type);
            logEntry.fontSize = 11;
            logEntry.height = '16px';
            logEntry.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
            logEntry.textWrapping = true;
            logEntry.paddingLeft = logEntry.paddingRight = '5px';
            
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