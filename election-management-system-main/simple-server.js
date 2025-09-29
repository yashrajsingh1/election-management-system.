import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = 3000;

const server = createServer((req, res) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    
    let filePath = '';
    let contentType = 'text/html';
    
    try {
        if (req.url === '/' || req.url === '/index.html') {
            filePath = join(__dirname, 'public', 'index.html');
        } else if (req.url === '/VOTE' || req.url === '/vote.html') {
            filePath = join(__dirname, 'public', 'vote.html');
        } else if (req.url === '/admin' || req.url === '/admin.html') {
            filePath = join(__dirname, 'public', 'admin.html');
        } else if (req.url.startsWith('/styles/')) {
            filePath = join(__dirname, 'public', req.url);
            contentType = 'text/css';
        } else if (req.url.startsWith('/scripts/')) {
            filePath = join(__dirname, 'public', req.url);
            contentType = 'application/javascript';
        } else {
            // 404 Not Found
            res.writeHead(404, { 'Content-Type': 'text/html' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head><title>404 - Not Found</title></head>
                <body>
                    <h1>404 - Page Not Found</h1>
                    <p>The requested page could not be found.</p>
                    <a href="/">Go to Home</a>
                </body>
                </html>
            `);
            return;
        }
        
        const content = readFileSync(filePath, 'utf8');
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
        
    } catch (error) {
        console.error('Error serving file:', error.message);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end(`
            <!DOCTYPE html>
            <html>
            <head><title>500 - Server Error</title></head>
            <body>
                <h1>500 - Server Error</h1>
                <p>Error: ${error.message}</p>
                <p>File path: ${filePath}</p>
                <a href="/">Go to Home</a>
            </body>
            </html>
        `);
    }
});

server.listen(PORT, () => {
    console.log('🚀 Election Management System - Simple Server Started!');
    console.log(`📍 Server running on: http://localhost:${PORT}`);
    console.log(`🏠 Main website: http://localhost:${PORT}`);
    console.log(`🗳️  Voter portal: http://localhost:${PORT}/VOTE`);
    console.log(`⚙️  Admin panel: http://localhost:${PORT}/admin`);
    console.log('');
    console.log('Note: This is a simplified server for testing the frontend.');
    console.log('Backend API features will need the full server with dependencies.');
    console.log('');
    console.log('Press Ctrl+C to stop the server');
});

server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Please try a different port or stop the other server.`);
    } else {
        console.error('❌ Server error:', error.message);
    }
});
