# Shared Data Directory

このディレクトリは、エディターとゲーム間で共有されるマスターデータを格納します。

## ディレクトリ構造

```
shared-data/
├── MasterData/
│   ├── characterClasses.json     # キャラクタークラス定義
│   ├── enemies.json              # エネミー定義
│   └── [future-data].json        # 将来のマスターデータ
└── README.md                     # このファイル
```

## データフロー

1. **エディター** → MasterDataディレクトリに決められたパスで自動保存
2. **ゲーム** → MasterDataディレクトリからデータを読み込み
3. **ホットリロード** → ファイル変更を検知して自動更新

## 使用方法

- エディターでデータを編集後、「Save」ボタンでMasterDataディレクトリに自動保存
- ファイルダイアログは表示されず、決められたパスに直接保存されます
- ゲームは開発モードで自動的にファイル変更を検知
- 本番ビルド時は埋め込みアセットにフォールバック

## パス規則

全てのマスターデータファイルは `shared-data/MasterData/` ディレクトリ以下に配置されます：
- キャラクタークラス: `shared-data/MasterData/characterClasses.json`
- エネミー: `shared-data/MasterData/enemies.json`
- その他のデータ: `shared-data/MasterData/[dataType].json`