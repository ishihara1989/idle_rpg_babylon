import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, URL } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  server: {
    port: 3002,
    open: true,
    middlewareMode: false
  },
  plugins: [
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use('/api/get-character-images', async (req, res, next) => {
          if (req.method !== 'GET') {
            res.statusCode = 405;
            res.end('Method not allowed');
            return;
          }

          try {
            const imagesDir = resolve(__dirname, './public/shared-data/images/character');
            const files = await fs.readdir(imagesDir);
            const imageFiles = files.filter(file => /\.(png|jpg|jpeg|gif|webp)$/i.test(file));
            
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, images: imageFiles }));
          } catch (error) {
            console.error('Error reading character images:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ 
              success: false, 
              error: error instanceof Error ? error.message : 'Unknown error' 
            }));
          }
        });

        server.middlewares.use('/api/get-enemy-images', async (req, res, next) => {
          if (req.method !== 'GET') {
            res.statusCode = 405;
            res.end('Method not allowed');
            return;
          }

          try {
            const imagesDir = resolve(__dirname, './public/shared-data/images/mob');
            const files = await fs.readdir(imagesDir);
            const imageFiles = files.filter(file => /\.(png|jpg|jpeg|gif|webp)$/i.test(file));
            
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, images: imageFiles }));
          } catch (error) {
            console.error('Error reading enemy images:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ 
              success: false, 
              error: error instanceof Error ? error.message : 'Unknown error' 
            }));
          }
        });

        server.middlewares.use('/api/save-shared-data', async (req, res, next) => {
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
            console.log('Received save request body:', body);
            const { filename, data } = JSON.parse(body);
            console.log('Parsed filename:', filename);
            console.log('Data keys:', Object.keys(data));
            
            // Save to editor's public directory
            let filePath: string;
            if (filename === 'characterClasses.json') {
              filePath = resolve(__dirname, './public/shared-data/MasterData/characterClasses.json');
            } else if (filename === 'enemies.json') {
              filePath = resolve(__dirname, './public/shared-data/MasterData/enemies.json');
            } else if (filename === 'stages.json') {
              filePath = resolve(__dirname, './public/shared-data/MasterData/stages.json');
            } else {
              // Default to MasterData directory for any other files
              filePath = resolve(__dirname, './public/shared-data/MasterData', filename);
            }

            console.log('Target file path:', filePath);

            // Ensure directory exists
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            
            // Write file
            await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
            console.log('File written successfully:', filePath);
            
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
    }
  ],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 6000
  },
  publicDir: 'public',
  resolve: {
    alias: {
      '@idle-rpg/core': resolve(__dirname, '../core/src'),
    }
  }
});