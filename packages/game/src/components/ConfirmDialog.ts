import { AdvancedDynamicTexture, Rectangle, TextBlock } from '@babylonjs/gui';
import { createButton } from '@idle-rpg/core';

export interface ConfirmDialogConfig {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export class ConfirmDialog {
    private static activeDialogs: ConfirmDialog[] = [];
    
    private overlay: Rectangle;
    private dialog: Rectangle;
    private config: ConfirmDialogConfig;
    private advancedTexture: AdvancedDynamicTexture;

    constructor(advancedTexture: AdvancedDynamicTexture, config: ConfirmDialogConfig) {
        this.advancedTexture = advancedTexture;
        this.config = {
            ...config,
            confirmText: config.confirmText || 'はい',
            cancelText: config.cancelText || 'いいえ'
        };

        this.overlay = this.createOverlay();
        this.dialog = this.createDialog();
        
        this.advancedTexture.addControl(this.overlay);
        this.advancedTexture.addControl(this.dialog);
        
        this.createDialogContent();
        
        // Track this dialog instance
        ConfirmDialog.activeDialogs.push(this);
    }

    private createOverlay(): Rectangle {
        const overlay = new Rectangle('confirmDialogOverlay');
        overlay.width = '100%';
        overlay.height = '100%';
        overlay.background = 'rgba(0, 0, 0, 0.5)';
        overlay.thickness = 0;
        overlay.zIndex = 1000;
        
        return overlay;
    }

    private createDialog(): Rectangle {
        const dialog = new Rectangle('confirmDialog');
        dialog.widthInPixels = 400;
        dialog.heightInPixels = 250;
        dialog.background = '#ffffff';
        dialog.color = '#cccccc';
        dialog.thickness = 2;
        dialog.cornerRadius = 10;
        dialog.zIndex = 1001;
        
        return dialog;
    }

    private createDialogContent(): void {
        const titleText = new TextBlock('dialogTitle');
        titleText.text = this.config.title;
        titleText.color = '#333333';
        titleText.fontSize = 20;
        titleText.fontWeight = 'bold';
        titleText.top = '-60px';
        titleText.height = '30px';
        this.dialog.addControl(titleText);

        const messageText = new TextBlock('dialogMessage');
        messageText.text = this.config.message;
        messageText.color = '#666666';
        messageText.fontSize = 16;
        messageText.top = '-10px';
        messageText.height = '60px';
        messageText.textWrapping = true;
        this.dialog.addControl(messageText);

        const confirmButton = createButton('confirmButton', {
            text: this.config.confirmText!,
            width: 120,
            height: 40,
            color: 'white',
            backgroundColor: '#e74c3c',
            fontSize: 16,
            cornerRadius: 5,
            top: '60px',
            left: '-70px'
        });

        confirmButton.onPointerClickObservable.add(() => {
            this.close();
            this.config.onConfirm();
        });

        const cancelButton = createButton('cancelButton', {
            text: this.config.cancelText!,
            width: 120,
            height: 40,
            color: '#333333',
            backgroundColor: '#cccccc',
            fontSize: 16,
            cornerRadius: 5,
            top: '60px',
            left: '70px'
        });

        cancelButton.onPointerClickObservable.add(() => {
            this.close();
            this.config.onCancel();
        });

        this.dialog.addControl(confirmButton);
        this.dialog.addControl(cancelButton);

        confirmButton.onPointerEnterObservable.add(() => {
            confirmButton.background = '#c0392b';
        });

        confirmButton.onPointerOutObservable.add(() => {
            confirmButton.background = '#e74c3c';
        });

        cancelButton.onPointerEnterObservable.add(() => {
            cancelButton.background = '#bbb';
        });

        cancelButton.onPointerOutObservable.add(() => {
            cancelButton.background = '#cccccc';
        });
    }

    public close(): void {
        if (this.overlay.parent) {
            this.overlay.parent.removeControl(this.overlay);
        }
        if (this.dialog.parent) {
            this.dialog.parent.removeControl(this.dialog);
        }
        
        // Remove from active dialogs tracking
        const index = ConfirmDialog.activeDialogs.indexOf(this);
        if (index > -1) {
            ConfirmDialog.activeDialogs.splice(index, 1);
        }
        
        this.dispose();
    }

    public dispose(): void {
        this.overlay.dispose();
        this.dialog.dispose();
    }

    public static show(
        advancedTexture: AdvancedDynamicTexture,
        config: ConfirmDialogConfig
    ): ConfirmDialog {
        return new ConfirmDialog(advancedTexture, config);
    }

    public static closeAllDialogs(): void {
        // Create a copy of the array to avoid modification during iteration
        const dialogsCopy = [...ConfirmDialog.activeDialogs];
        dialogsCopy.forEach(dialog => dialog.close());
    }

    public static getActiveDialogCount(): number {
        return ConfirmDialog.activeDialogs.length;
    }
}