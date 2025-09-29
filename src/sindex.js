import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import voterRoutes from './routes/voter.js';
import adminRoutes from './routes/admin.js';
import voteRoutes from './routes/vote.js';
import { createAdminUser } from './utils/initAdmin.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/election_management', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(async () => {
    console.log('✅ Connected to MongoDB');
    // Initialize admin user
    await createAdminUser();
})
.catch((err) => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/voter', voterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vote', voteRoutes);

// Serve main website
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Serve voter portal
app.get('/VOTE', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/vote.html'));
});

// Serve admin panel
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

app.listen(PORT, () => {
    console.log(`Election Management System running on port ${PORT}`);
    console.log(`Main website: http://localhost:${PORT}`);
    console.log(`Voter portal: http://localhost:${PORT}/VOTE`);
    console.log(`Admin panel: http://localhost:${PORT}/admin`);
});
