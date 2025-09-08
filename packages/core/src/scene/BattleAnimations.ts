import { Scene, Mesh, Vector3, Animation, IAnimationKey, AnimationGroup, Color3 } from '@babylonjs/core';

export interface BattleAnimationConfig {
    duration?: number;
    easing?: any;
    autoStart?: boolean;
}

export class BattleAnimations {
    private scene: Scene;
    private animationGroups: Map<string, AnimationGroup> = new Map();

    constructor(scene: Scene) {
        this.scene = scene;
    }

    createAttackAnimation(attacker: Mesh, target: Mesh, config: BattleAnimationConfig = {}): AnimationGroup {
        const duration = config.duration || 800;
        const animationGroup = new AnimationGroup('attack', this.scene);
        
        // Safety check for mesh validity
        if (!attacker || !target || !attacker.position || !target.position) {
            console.warn('[BattleAnimations] Invalid mesh provided for attack animation');
            return animationGroup; // Return empty animation group
        }
        
        // Store original position
        const originalPosition = attacker.position.clone();
        const targetPosition = target.position.clone();
        
        // Calculate attack position (move towards target)
        const direction = targetPosition.subtract(originalPosition).normalize();
        const attackPosition = originalPosition.add(direction.scale(2));

        // Create forward movement animation
        const forwardKeys: IAnimationKey[] = [];
        forwardKeys.push({ frame: 0, value: originalPosition });
        forwardKeys.push({ frame: Math.floor((duration * 0.3) / 16.67), value: attackPosition });

        const forwardAnimation = new Animation('attackForward', 'position', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        forwardAnimation.setKeys(forwardKeys);

        // Create return movement animation
        const returnKeys: IAnimationKey[] = [];
        returnKeys.push({ frame: 0, value: attackPosition });
        returnKeys.push({ frame: Math.floor((duration * 0.7) / 16.67), value: originalPosition });

        const returnAnimation = new Animation('attackReturn', 'position', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        returnAnimation.setKeys(returnKeys);

        // Scale animation for impact effect
        const scaleKeys: IAnimationKey[] = [];
        scaleKeys.push({ frame: 0, value: new Vector3(1, 1, 1) });
        scaleKeys.push({ frame: Math.floor((duration * 0.2) / 16.67), value: new Vector3(1.2, 1.2, 1.2) });
        scaleKeys.push({ frame: Math.floor((duration * 0.4) / 16.67), value: new Vector3(1, 1, 1) });

        const scaleAnimation = new Animation('attackScale', 'scaling', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        scaleAnimation.setKeys(scaleKeys);
        
        animationGroup.addTargetedAnimation(forwardAnimation, attacker);
        animationGroup.addTargetedAnimation(scaleAnimation, attacker);

        return animationGroup;
    }

    createDamageAnimation(target: Mesh, config: BattleAnimationConfig = {}): AnimationGroup {
        const duration = config.duration || 400;
        const animationGroup = new AnimationGroup('damage', this.scene);

        // Safety check for mesh validity
        if (!target || !target.position) {
            console.warn('[BattleAnimations] Invalid mesh provided for damage animation');
            return animationGroup; // Return empty animation group
        }

        // Shake animation
        const originalPosition = target.position.clone();
        const shakeIntensity = 0.1;
        
        const shakeKeys: IAnimationKey[] = [];
        const frames = Math.floor(duration / 16.67);
        
        for (let i = 0; i <= frames; i++) {
            const randomOffset = new Vector3(
                (Math.random() - 0.5) * shakeIntensity,
                (Math.random() - 0.5) * shakeIntensity,
                0
            );
            shakeKeys.push({ 
                frame: i, 
                value: i === frames ? originalPosition : originalPosition.add(randomOffset)
            });
        }

        const shakeAnimation = new Animation('damageShake', 'position', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        shakeAnimation.setKeys(shakeKeys);
        
        // Flash red effect (tint animation) - only if material exists
        if (target.material) {
            const colorKeys: IAnimationKey[] = [];
            colorKeys.push({ frame: 0, value: Color3.White() });
            colorKeys.push({ frame: frames * 0.3, value: Color3.Red() });
            colorKeys.push({ frame: frames, value: Color3.White() });

            const colorAnimation = new Animation('damageColor', 'material.diffuseColor', 60, Animation.ANIMATIONTYPE_COLOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
            colorAnimation.setKeys(colorKeys);
            animationGroup.addTargetedAnimation(colorAnimation, target);
        }

        animationGroup.addTargetedAnimation(shakeAnimation, target);

        return animationGroup;
    }

    createDefeatAnimation(target: Mesh, config: BattleAnimationConfig = {}): AnimationGroup {
        const duration = config.duration || 1200;
        const animationGroup = new AnimationGroup('defeat', this.scene);

        // Safety check for mesh validity
        if (!target) {
            console.warn('[BattleAnimations] Invalid mesh provided for defeat animation');
            return animationGroup; // Return empty animation group
        }

        // Fade out animation - only if material exists
        if (target.material) {
            const alphaKeys: IAnimationKey[] = [];
            alphaKeys.push({ frame: 0, value: 1 });
            alphaKeys.push({ frame: Math.floor(duration / 16.67), value: 0.3 });

            const alphaAnimation = new Animation('defeatFade', 'material.alpha', 60, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CONSTANT);
            alphaAnimation.setKeys(alphaKeys);
            animationGroup.addTargetedAnimation(alphaAnimation, target);
        }

        // Scale down animation
        const scaleKeys: IAnimationKey[] = [];
        scaleKeys.push({ frame: 0, value: new Vector3(1, 1, 1) });
        scaleKeys.push({ frame: Math.floor(duration / 16.67), value: new Vector3(0.8, 0.8, 0.8) });

        const scaleAnimation = new Animation('defeatScale', 'scaling', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        scaleAnimation.setKeys(scaleKeys);

        // Rotation animation (fall effect)
        const rotationKeys: IAnimationKey[] = [];
        rotationKeys.push({ frame: 0, value: new Vector3(0, 0, 0) });
        rotationKeys.push({ frame: Math.floor(duration / 16.67), value: new Vector3(0, 0, -0.3) });

        const rotationAnimation = new Animation('defeatRotation', 'rotation', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        rotationAnimation.setKeys(rotationKeys);

        animationGroup.addTargetedAnimation(scaleAnimation, target);
        animationGroup.addTargetedAnimation(rotationAnimation, target);

        return animationGroup;
    }

    createHPBarAnimation(hpBarMesh: Mesh, fromValue: number, toValue: number, maxValue: number, config: BattleAnimationConfig = {}): AnimationGroup {
        const duration = config.duration || 500;
        const animationGroup = new AnimationGroup('hpBar', this.scene);

        // Calculate scale values (HP bar width scaling)
        const fromScale = fromValue / maxValue;
        const toScale = toValue / maxValue;

        const scaleKeys: IAnimationKey[] = [];
        scaleKeys.push({ frame: 0, value: new Vector3(fromScale, 1, 1) });
        scaleKeys.push({ frame: Math.floor(duration / 16.67), value: new Vector3(toScale, 1, 1) });

        const scaleAnimation = new Animation('hpBarScale', 'scaling', 60, Animation.ANIMATIONTYPE_VECTOR3, Animation.ANIMATIONLOOPMODE_CONSTANT);
        scaleAnimation.setKeys(scaleKeys);

        animationGroup.addTargetedAnimation(scaleAnimation, hpBarMesh);

        return animationGroup;
    }

    createDamageNumberAnimation(_position: Vector3, _damage: number): void {
        // TODO: Implement actual damage number display using GUI or particles
        // This would require GUI text blocks or particle systems with numbers
    }

    playAnimationGroup(name: string, autoStart: boolean = true): AnimationGroup | null {
        const group = this.animationGroups.get(name);
        if (group && autoStart) {
            group.start();
        }
        return group || null;
    }

    stopAnimationGroup(name: string): void {
        const group = this.animationGroups.get(name);
        if (group) {
            group.stop();
        }
    }

    disposeAnimationGroup(name: string): void {
        const group = this.animationGroups.get(name);
        if (group) {
            group.dispose();
            this.animationGroups.delete(name);
        }
    }

    dispose(): void {
        this.animationGroups.forEach(group => group.dispose());
        this.animationGroups.clear();
    }
}