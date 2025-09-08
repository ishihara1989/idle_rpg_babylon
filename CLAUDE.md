# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Architecture

This is a monorepo for an Idle RPG built with Babylon.js, structured as three packages:

### Core Library (`packages/core/`)
The foundational library that wraps Babylon.js functionality:
- **Engine**: Custom wrapper around Babylon.js Engine with automatic resize handling
- **BaseScene**: Abstract scene class that all game scenes inherit from
- **SceneManager**: Manages scene transitions and lifecycle
- **UIManager**: Babylon.js GUI management utilities
- **Components**: Reusable UI components like buttons
- **Types & Utils**: Shared type definitions and utility functions
- **Battle System**: BattleEngine for combat calculations and simulation
- **Data Management**: MasterDataLoader, DataSyncManager for game data handling

### Game Package (`packages/game/`)
The main game implementation:
- **Game class**: Entry point that initializes engine, scene manager, and starts render loop
- **TitleScene**: Inherits from BaseScene, demonstrates the scene architecture
- Imports core functionality via `@idle-rpg/core` path alias

### Editor Package (`packages/editor/`)
Development tools for content creation:
- Separate Vite application on port 3002+ (auto-increments if port in use)
- Uses same core library as game
- **Editor Modes**:
  - **Character Class Editor**: Edit character stats, level growth, and properties
  - **Enemy Editor**: Configure enemy stats, descriptions, and battle parameters
  - **Stage Editor**: Create and manage game stages with hierarchical structure (Regions → Sub-Stages → Waves → Enemy Compositions)
  - **Battle Simulator**: Test combat scenarios with configurable parties
- **Data Management**: Save/export functionality with shared directory integration and fallback downloads

## Development Commands

### Essential Commands
```bash
# Install all dependencies
npm install

# Run game in development mode
cd packages/game && npm run dev 

# Run editor in development mode  
cd packages/editor && npm run dev 

# Build core library (required before building other packages)
cd packages/core && npm run build

# Build specific package
cd packages/[package] && npm run build

# Type check specific package
cd packages/[package] && npm run type-check
```

Note: While package.json contains pnpm commands, this project currently uses npm due to workspace dependency resolution issues.

## Architecture Patterns

### Scene Architecture
All scenes inherit from `BaseScene` and follow this pattern:
1. Constructor calls `super(engine, sceneName)`
2. Implement `init()` for scene setup
3. Implement `update(deltaTime)` for game loop logic
4. Use `activate()` to make scene active

### Engine Integration
- Core `Engine` class wraps Babylon.js Engine
- Handles canvas setup, resize events, and render loop
- Scenes register with engine via `setScene()`

### Module Resolution
- Uses TypeScript path mapping for `@idle-rpg/core` imports
- Vite alias configuration matches TypeScript paths
- Each package has independent tsconfig.json

### UI Components
- Core library provides UI utilities and component factories
- `UIManager` wraps Babylon.js AdvancedDynamicTexture
- Button factory function with configuration objects

## Key Implementation Details

### TypeScript Configuration
- Root tsconfig.json defines project references and path mappings
- Core package uses composite builds with declaration files
- Game/editor packages reference core via path aliases, not workspace dependencies

### Build System
- Core: TypeScript compilation to dist/
- Game/Editor: Vite bundling with TypeScript compilation
- Each package builds independently

### Scene Lifecycle
Scenes follow this lifecycle:
1. Construction (engine reference, scene creation)
2. `init()` - setup cameras, lights, geometry, UI
3. `activate()` - register with engine
4. `update()` - called during game loop
5. `dispose()` - cleanup when switching scenes

When adding new scenes, follow the TitleScene pattern and register them in Game class's `setupScenes()` method.

## Development Notes

### Port Management
- Game: Default port 3000, auto-increments if in use
- Editor: Default port 3002, auto-increments if in use
- Use timeouts during startup testing to prevent process accumulation
- Kill old processes if ports become unavailable: `taskkill /F /IM node.exe` (Windows)

### Data Architecture
The core library handles three distinct data types:
- **Master Data**: Game constants loaded at startup, includes:
  - Character Classes (stats, level growth, descriptions)
  - Enemies (battle stats, descriptions)
  - Stage Data (regions, sub-stages, waves, enemy compositions)
  - Initial save file template
- **Permanent Data**: Persistent save data (levels, experience, items, unlocked content)
- **Dynamic Data**: Runtime state (battle parameters, temporary effects, current scene state)

### Stage Data Structure
Stages follow a four-level hierarchy:
1. **Regions**: Top-level areas (e.g., "Slime Forest", "Goblin Caves")
2. **Sub-Stages**: Numbered stages within regions (e.g., "Slime Forest #3")
3. **Waves**: Combat phases within each sub-stage
4. **Enemy Compositions**: Specific enemy types and counts per wave

### Editor Architecture
All editor modes inherit from `BaseEditorMode` interface:
- `onActivate()` / `onDeactivate()` - mode lifecycle
- `renderSidebar()` - UI generation
- `onUpdate()` - real-time updates

Editor uses modular form components (`EnemyForm`, `StageForm`, etc.) with change event callbacks for real-time validation and save state management.

### Editor Data Flow
1. **AssetLoader**: Handles loading/saving of JSON data files via Vite API endpoints
2. **FileSystemManager**: Manages file operations with fallback from shared directory to downloads
3. **DataSyncManager**: Coordinates data persistence with change notifications
4. **Vite API Middleware**: Custom `/api/save-shared-data` endpoint for development file saving

### Current Editor Features
- **Real-time validation**: Form changes immediately update UI state
- **Unsaved changes tracking**: Visual indicators when data is modified
- **Dual save options**: Save to shared directory (for development) or export JSON files
- **Hierarchical editing**: Stage editor supports nested region/sub-stage/wave structure
- **Enemy composition**: Drag-and-drop style enemy configuration with quantity controls

Maintain strict separation between these data types and ensure UI remains decoupled from data logic.

## Image Handling and Aspect Ratio Guidelines

### Critical Rule: Texture-First Mesh Creation
**NEVER create fixed-size meshes before loading textures.** Always load textures first to determine proper dimensions.

### Common Aspect Ratio Bug Patterns (AVOID)
1. **Fixed Square Mesh Creation**: Creating 1:1 ratio meshes before knowing texture dimensions
2. **Fixed Pixel Dimensions**: Using `widthInPixels` and `heightInPixels` with identical values in Babylon.js GUI
3. **Scaling-Based Correction**: Creating wrong-sized meshes then correcting with scaling transforms

### Correct Implementation Patterns
1. **BattleSprite Pattern** (`packages/core/src/ui/components/battle/BattleSprite.ts`):
   ```typescript
   // ✅ CORRECT: Load texture → get dimensions → create mesh
   texture.onLoadObservable.add(() => {
       const baseSize = texture.getBaseSize();
       this.createSpriteWithProperDimensions(baseSize.width, baseSize.height);
   });
   ```

2. **CharacterStatusCard Pattern** (`packages/game/src/components/CharacterStatusCard.ts`):
   ```typescript
   // ✅ CORRECT: Use percentage-based sizing with STRETCH_UNIFORM
   characterImage.width = '90%';
   characterImage.height = '90%';
   characterImage.stretch = Image.STRETCH_UNIFORM;
   ```

3. **Image Container Setup**:
   ```typescript
   // ✅ CORRECT: Allow aspect ratio preservation
   imageContainer.clipChildren = false;
   ```

### Debugging Aspect Ratio Issues
1. Check if mesh creation happens before texture loading
2. Look for fixed pixel dimensions (`widthInPixels = heightInPixels = X`)
3. Verify `STRETCH_UNIFORM` is used with percentage-based sizing
4. Ensure containers don't clip or force square dimensions

### Testing Requirements
When adding new image display components:
1. Test with square images (1:1 ratio)
2. Test with wide images (16:9, 2:1 ratios)  
3. Test with tall images (9:16, 1:2 ratios)
4. Verify no distortion occurs in any case

This prevents character/enemy images from being incorrectly displayed as squares when they have different aspect ratios.