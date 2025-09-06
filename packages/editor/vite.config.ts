import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs/promises';
import path from 'path';

export default defineConfig({
  server: {
    port: 3002,
    open: true,
    middlewareMode: false,
    configure: (app) => {
      // API endpoint for saving master data files
      app.use('/api/save-shared-data', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk.toString();
        });

        req.on('end', async () => {
          try {
            const { filename, data } = JSON.parse(body);
            
            // Save to editor's public directory
            let filePath: string;
            if (filename === 'characterClasses.json') {
              filePath = resolve(__dirname, './public/shared-data/MasterData/characterClasses.json');
            } else if (filename === 'enemies.json') {
              filePath = resolve(__dirname, './public/shared-data/MasterData/enemies.json');
            } else {
              // Default to MasterData directory for any other files
              filePath = resolve(__dirname, './public/shared-data/MasterData', filename);
            }

            // Ensure directory exists
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            
            // Write file
            await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
            
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, path: filePath }));
          } catch (error) {
            console.error('Error saving file:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ 
              success: false, 
              error: error instanceof Error ? error.message : 'Unknown error' 
            }));
          }
        });
      });
    }
  },
  build: {
    outDir: 'dist'
  },
  publicDir: 'public',
  resolve: {
    alias: {
      '@idle-rpg/core': resolve(__dirname, '../core/src'),
    }
  }
});