# Project: Idle RPG Babylon.js

## Project Overview

This is a monorepo project for an idle RPG game built with Babylon.js. The project is written in TypeScript and uses pnpm for package management and Vite for building. The project is divided into three packages:

*   **`core`**: A core library that provides the main game engine logic, scene management, UI components, and utilities.
*   **`game`**: The main game application, which includes game-specific logic, scenes, and data.
*   **`editor`**: A level and content editor for the game.

The `game` and `editor` packages depend on the `core` package, but the `core` package is independent.

## Building and Running

### Installation

To install the dependencies for all packages, run the following command from the root directory:

```bash
npm install
```

### Running the Game

To run the game in development mode, run the following command:

```bash
cd packages/game
npm run dev
```

### Running the Editor

To run the editor in development mode, run the following command:

```bash
cd packages/editor
npm run dev
```

### Building the Project

To build all packages, run the following command from the root directory:

```bash
npm run build
```

To build a specific package, run the `build` command from the package's directory. For example, to build the `core` package, run:

```bash
cd packages/core
npm run build
```

## Development Conventions

### TypeScript

The project uses TypeScript with a strict configuration. Each package has its own `tsconfig.json` file, which extends the root `tsconfig.json` file. The root `tsconfig.json` file sets up path aliases for each package, so you can import modules from other packages using the `@idle-rpg` scope. For example, to import a module from the `core` package, you can use the following syntax:

```typescript
import { Engine } from '@idle-rpg/core';
```

### Testing

The `core` package uses `vitest` for testing. To run the tests, run the following command from the `packages/core` directory:

```bash
npm test
```
