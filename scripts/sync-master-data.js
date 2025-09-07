#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const EDITOR_SHARED_DATA_PATH = path.resolve(__dirname, '../packages/editor/public/shared-data');
const GAME_SHARED_DATA_PATH = path.resolve(__dirname, '../packages/game/public/shared-data');

/**
 * Copy directory recursively
 */
function copyDirectoryRecursive(src, dest) {
    let copiedCount = 0;
    let totalCount = 0;
    
    function copyDir(srcDir, destDir) {
        if (!fs.existsSync(srcDir)) {
            return;
        }
        
        if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true });
        }
        
        const items = fs.readdirSync(srcDir);
        
        for (const item of items) {
            const srcPath = path.join(srcDir, item);
            const destPath = path.join(destDir, item);
            const stat = fs.statSync(srcPath);
            
            if (stat.isDirectory()) {
                copyDir(srcPath, destPath);
            } else {
                totalCount++;
                try {
                    fs.copyFileSync(srcPath, destPath);
                    console.log(`✅ Copied ${path.relative(src, srcPath)}`);
                    copiedCount++;
                } catch (error) {
                    console.error(`❌ Failed to copy ${path.relative(src, srcPath)}:`, error.message);
                }
            }
        }
    }
    
    copyDir(src, dest);
    return { copiedCount, totalCount };
}

/**
 * Copy shared data from editor to game directory
 */
function syncMasterData() {
    console.log('🔄 Syncing shared data from editor to game...');
    
    // Ensure editor directory exists
    if (!fs.existsSync(EDITOR_SHARED_DATA_PATH)) {
        console.error('❌ Editor shared-data directory not found:', EDITOR_SHARED_DATA_PATH);
        process.exit(1);
    }

    // Create game directory if it doesn't exist
    if (!fs.existsSync(GAME_SHARED_DATA_PATH)) {
        fs.mkdirSync(GAME_SHARED_DATA_PATH, { recursive: true });
    }

    // Get all items in editor shared-data directory
    const items = fs.readdirSync(EDITOR_SHARED_DATA_PATH);
    
    if (items.length === 0) {
        console.log('⚠️  No items found in editor shared-data directory');
        return;
    }

    let totalCopied = 0;
    let totalFiles = 0;

    // Copy each directory and file
    for (const item of items) {
        const srcPath = path.join(EDITOR_SHARED_DATA_PATH, item);
        const destPath = path.join(GAME_SHARED_DATA_PATH, item);
        const stat = fs.statSync(srcPath);
        
        if (stat.isDirectory()) {
            console.log(`📁 Syncing directory: ${item}/`);
            const result = copyDirectoryRecursive(srcPath, destPath);
            totalCopied += result.copiedCount;
            totalFiles += result.totalCount;
        } else {
            // Copy individual files (like README.md)
            totalFiles++;
            try {
                fs.copyFileSync(srcPath, destPath);
                console.log(`✅ Copied ${item}`);
                totalCopied++;
            } catch (error) {
                console.error(`❌ Failed to copy ${item}:`, error.message);
            }
        }
    }

    console.log(`🎉 Successfully synced ${totalCopied}/${totalFiles} files`);
}

if (require.main === module) {
    syncMasterData();
}

module.exports = { syncMasterData };