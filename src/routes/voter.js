import express from 'express';
import multer from 'multer';
import path from 'path';
import User from '../models/User.js';
import { authenticateToken } from '../utils/jwt.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/documents/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|pdf/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only JPEG, PNG, and PDF files are allowed'));
        }
    }
});

// Get voter profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password -otp');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get profile',
            error: error.message
        });
    }
});

// Update voter profile
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const updates = req.body;
        
        // Remove sensitive fields that shouldn't be updated via this route
        delete updates.password;
        delete updates.otp;
        delete updates.role;
        delete updates.isVerified;

        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('-password -otp');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update profile',
            error: error.message
        });
    }
});

// Upload documents
router.post('/upload-documents', authenticateToken, upload.array('documents', 5), async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Add uploaded files to user's documents
        const uploadedFiles = req.files.map(file => ({
            type: req.body.documentType || 'general',
            filename: file.filename,
            uploadDate: new Date()
        }));

        user.documents.documentUploads.push(...uploadedFiles);
        await user.save();

        res.json({
            success: true,
            message: 'Documents uploaded successfully',
            uploadedFiles: uploadedFiles.map(file => ({
                type: file.type,
                filename: file.filename,
                uploadDate: file.uploadDate
            }))
        });

    } catch (error) {
        console.error('Document upload error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload documents',
            error: error.message
        });
    }
});

// Apply for party membership
router.post('/apply-membership', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.partyMembership.isActive) {
            return res.status(400).json({
                success: false,
                message: 'You are already a party member'
            });
        }

        // Generate membership ID
        const membershipId = user.generateMembershipId();

        user.partyMembership = {
            isActive: true,
            membershipDate: new Date(),
            membershipId: membershipId
        };

        await user.save();

        res.json({
            success: true,
            message: 'Party membership application successful',
            membershipId: membershipId
        });

    } catch (error) {
        console.error('Membership application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to apply for membership',
            error: error.message
        });
    }
});

// Get membership status
router.get('/membership-status', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('partyMembership firstName lastName');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            membership: user.partyMembership,
            memberName: `${user.firstName} ${user.lastName}`
        });

    } catch (error) {
        console.error('Get membership status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get membership status',
            error: error.message
        });
    }
});

export default router;
