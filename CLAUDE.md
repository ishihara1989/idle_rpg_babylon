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

### Game Package (`packages/game/`)
The main game implementation:
- **Game class**: Entry point that initializes engine, scene manager, and starts render loop
- **TitleScene**: Inherits from BaseScene, demonstrates the scene architecture
- Imports core functionality via `@idle-rpg/core` path alias

### Editor Package (`packages/editor/`)
Development tools for content creation:
- Separate Vite application on port 3002
- Uses same core library as game
- Designed for level/content editing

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
- Default port is 3000, increments by 1 if previous processes remain running
- Use timeouts during startup testing to prevent process accumulation

### Data Architecture
The core library handles three distinct data types:
- **Master Data**: Game constants, immutable after startup
- **Permanent Data**: Persistent save data (levels, experience, items)
- **Dynamic Data**: Runtime state (battle parameters, temporary effects)

Maintain strict separation between these data types and ensure UI remains decoupled from data logic.