#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const EDITOR_DATA_PATH = path.resolve(__dirname, '../packages/editor/public/shared-data/MasterData');
const GAME_DATA_PATH = path.resolve(__dirname, '../packages/game/public/shared-data/MasterData');

/**
 * Copy master data from editor to game directory
 */
function syncMasterData() {
    console.log('🔄 Syncing master data from editor to game...');
    
    // Ensure directories exist
    if (!fs.existsSync(EDITOR_DATA_PATH)) {
        console.error('❌ Editor MasterData directory not found:', EDITOR_DATA_PATH);
        process.exit(1);
    }

    // Create game directory if it doesn't exist
    if (!fs.existsSync(path.dirname(GAME_DATA_PATH))) {
        fs.mkdirSync(path.dirname(GAME_DATA_PATH), { recursive: true });
    }
    if (!fs.existsSync(GAME_DATA_PATH)) {
        fs.mkdirSync(GAME_DATA_PATH, { recursive: true });
    }

    // Get all JSON files in editor MasterData directory
    const files = fs.readdirSync(EDITOR_DATA_PATH).filter(file => file.endsWith('.json'));
    
    if (files.length === 0) {
        console.log('⚠️  No JSON files found in editor MasterData directory');
        return;
    }

    // Copy each file
    let copiedCount = 0;
    for (const file of files) {
        const srcPath = path.join(EDITOR_DATA_PATH, file);
        const destPath = path.join(GAME_DATA_PATH, file);
        
        try {
            fs.copyFileSync(srcPath, destPath);
            console.log(`✅ Copied ${file}`);
            copiedCount++;
        } catch (error) {
            console.error(`❌ Failed to copy ${file}:`, error.message);
        }
    }

    console.log(`🎉 Successfully synced ${copiedCount}/${files.length} files`);
}

if (require.main === module) {
    syncMasterData();
}

module.exports = { syncMasterData };