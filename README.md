# Idle RPG Babylon.js

Babylon.jsを使用したアイドルRPGゲームのモノレポプロジェクト

## プロジェクト構成

```
idle_rpg_babylon/
├── packages/
│   ├── core/           # コアライブラリ
│   ├── game/           # ゲーム本体
│   └── editor/         # レベル・コンテンツエディター
├── package.json        # ルートパッケージ
└── pnpm-workspace.yaml # ワークスペース設定
```

### パッケージの役割

#### 🎮 Core Library (`packages/core/`)
- Babylon.jsエンジンのラッパー
- シーン管理システム
- UI/GUIコンポーネント
- 共有ユーティリティ
- 型定義

#### 🕹️ Game (`packages/game/`)
- ゲーム固有のロジック
- タイトルシーン・ゲームシーン
- キャラクター・インベントリシステム
- ゲームデータ・コンテンツ

#### 🛠️ Editor (`packages/editor/`)
- シーンエディター
- アセットパイプライン
- レベル作成ツール
- 開発用ユーティリティ

## セットアップ

### 依存関係のインストール
```bash
npm install
```

### 各パッケージの依存関係のインストール
```bash
cd packages/core && npm install
cd packages/game && npm install
cd packages/editor && npm install
```

## 起動方法

### ゲームの実行
```bash
cd packages/game
npm run dev
```

### エディターの実行
```bash
cd packages/editor
npm run dev
```

### コアライブラリのビルド
```bash
cd packages/core
npm run build
```

## 開発用コマンド

### 全パッケージのビルド
```bash
# ルートディレクトリから
npm run build
```

### 型チェック
```bash
# ルートディレクトリから
npm run type-check

# 個別パッケージ
cd packages/game && npm run type-check
```

### クリーンビルド
```bash
# ルートディレクトリから
npm run clean

# 個別パッケージ
cd packages/game && npm run clean
```

## 技術スタック

- **エンジン**: Babylon.js 7.0
- **言語**: TypeScript
- **ビルドツール**: Vite
- **パッケージ管理**: npm (monorepo対応)

## 開発ガイド

### 新しい機能の追加
1. コアライブラリに共通機能を追加
2. ゲームパッケージでゲーム固有の実装
3. エディターで編集機能を追加

### パッケージ間の依存関係
- `game` → `core`
- `editor` → `core`
- `core` は独立

### TypeScript設定
- 各パッケージは独自のtsconfig.jsonを持つ
- パス解決で`@idle-rpg/core`としてコアライブラリを参照