import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath, URL } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  server: {
    port: 3001,
    open: true
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 6000
  },
  publicDir: 'public',
  resolve: {
    alias: {
      '@idle-rpg/core': resolve(__dirname, '../core/src'),
    }
  },
  plugins: [
    {
      name: 'copy-shared-data',
      buildStart() {
        // Copy shared data to public directory for development
        const sharedDataPath = resolve(__dirname, '../../shared-data');
        const publicSharedPath = resolve(__dirname, 'public/shared-data');
        
        if (existsSync(sharedDataPath)) {
          if (!existsSync(publicSharedPath)) {
            mkdirSync(publicSharedPath, { recursive: true });
          }
          
          try {
            const characterClassesSource = resolve(sharedDataPath, 'characterClasses/characterClasses.json');
            const characterClassesDest = resolve(publicSharedPath, 'characterClasses.json');
            
            if (existsSync(characterClassesSource)) {
              if (!existsSync(resolve(publicSharedPath))) {
                mkdirSync(resolve(publicSharedPath), { recursive: true });
              }
              copyFileSync(characterClassesSource, characterClassesDest);
              console.log('Copied shared data to public directory');
            }
          } catch (error) {
            console.warn('Could not copy shared data:', error);
          }
        }
      }
    }
  ]
});