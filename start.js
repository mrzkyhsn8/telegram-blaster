const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 3889; // Custom port to avoid conflicts

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
    console.log(`[Request] ${req.method} ${req.url}`);
    
    // Normalize path and remove query strings
    let urlPath = req.url.split('?')[0];
    if (urlPath === '/') {
        urlPath = '/index.html';
    }
    
    const filePath = path.join(__dirname, urlPath);
    
    // Basic security check (prevent directory traversal)
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('403 Forbidden');
        return;
    }
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                console.log(`[404] File not found: ${filePath}`);
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found');
            } else {
                console.error(`[500] Server error:`, err);
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end(`500 Internal Server Error: ${err.code}`);
            }
            return;
        }
        
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        
        res.writeHead(200, { 
            'Content-Type': contentType,
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        });
        res.end(content, 'utf-8');
    });
});

server.listen(PORT, 'localhost', () => {
    const url = `http://localhost:${PORT}`;
    console.log('\n==================================================');
    console.log(`🚀 Telegram PIN Blast Dashboard is running!`);
    console.log(`👉 Access URL: ${url}`);
    console.log('==================================================');
    console.log('Press Ctrl+C to stop the server.\n');
    
    // Automatically open browser on Windows
    exec(`start ${url}`, (err) => {
        if (err) {
            console.log(`Please open your browser manually and visit: ${url}`);
        } else {
            console.log('Opened dashboard in your default browser.');
        }
    });
});
