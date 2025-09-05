import { AdvancedDynamicTexture, Rectangle, TextBlock } from '@babylonjs/gui';
import { createButton } from '@idle-rpg/core';

export interface SideMenuConfig {
    width: number;
    backgroundColor?: string;
    borderColor?: string;
}

export interface MenuItemConfig {
    id: string;
    text: string;
    callback: () => void;
}

export class SideMenuComponent {
    private container: Rectangle;
    private menuItems: MenuItemConfig[] = [];
    private activeMenuId: string | null = null;

    constructor(advancedTexture: AdvancedDynamicTexture, config: SideMenuConfig) {
        this.container = this.createContainer(config);
        this.createTitle();
        advancedTexture.addControl(this.container);
    }

    private createContainer(config: SideMenuConfig): Rectangle {
        const container = new Rectangle('sideMenu');
        container.widthInPixels = config.width;
        container.height = '100%';
        container.left = -(window.innerWidth / 2 - config.width / 2) + 'px';
        container.top = '0px';
        container.background = config.backgroundColor || '#2a2a2a';
        container.color = config.borderColor || '#444444';
        container.thickness = 2;
        container.cornerRadius = 0;
        
        return container;
    }

    private createTitle(): void {
        const title = new TextBlock('menuTitle');
        title.text = 'メニュー';
        title.color = 'white';
        title.fontSize = 24;
        title.fontWeight = 'bold';
        title.top = '-40%';
        title.height = '60px';
        this.container.addControl(title);
    }

    public addMenuItem(item: MenuItemConfig): void {
        this.menuItems.push(item);
        this.rebuildMenu();
    }

    public addMenuItems(items: MenuItemConfig[]): void {
        this.menuItems.push(...items);
        this.rebuildMenu();
    }

    public setActiveMenu(menuId: string): void {
        this.activeMenuId = menuId;
        this.updateMenuItemStyles();
    }

    private rebuildMenu(): void {
        this.container.children.forEach(child => {
            if (child.name && child.name.startsWith('menuItem_')) {
                this.container.removeControl(child);
            }
        });

        this.menuItems.forEach((item, index) => {
            this.createMenuItem(item, index);
        });
    }

    private createMenuItem(item: MenuItemConfig, index: number): void {
        const isActive = this.activeMenuId === item.id;
        
        const button = createButton(`menuItem_${item.id}`, {
            text: item.text,
            width: this.container.widthInPixels - 20,
            height: 50,
            color: isActive ? '#ffffff' : '#cccccc',
            backgroundColor: isActive ? '#4a90e2' : '#3a3a3a',
            fontSize: 16,
            cornerRadius: 5,
            top: (-20 + index * 60) + 'px'
        });

        button.onPointerClickObservable.add(() => {
            this.setActiveMenu(item.id);
            item.callback();
        });

        button.onPointerEnterObservable.add(() => {
            if (!isActive) {
                button.background = '#4a4a4a';
            }
        });

        button.onPointerOutObservable.add(() => {
            if (!isActive) {
                button.background = '#3a3a3a';
            }
        });

        this.container.addControl(button);
    }

    private updateMenuItemStyles(): void {
        this.container.children.forEach(child => {
            if (child.name && child.name.startsWith('menuItem_')) {
                const menuId = child.name.replace('menuItem_', '');
                const isActive = this.activeMenuId === menuId;
                
                if ('background' in child && 'color' in child) {
                    (child as any).background = isActive ? '#4a90e2' : '#3a3a3a';
                    (child as any).color = isActive ? '#ffffff' : '#cccccc';
                }
            }
        });
    }

    public getWidth(): number {
        return this.container.widthInPixels;
    }

    public dispose(): void {
        if (this.container.parent) {
            this.container.parent.removeControl(this.container);
        }
        this.container.dispose();
    }
}