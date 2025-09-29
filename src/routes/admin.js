import express from 'express';
import User from '../models/User.js';
import Election from '../models/Election.js';
import Vote from '../models/Vote.js';
import Message from '../models/Message.js';
import { authenticateToken } from '../utils/jwt.js';

const router = express.Router();

// Middleware to check admin role
const requireAdmin = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId);
        if (!user || user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Admin access required'
            });
        }
        next();
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Authorization check failed'
        });
    }
};

// Get all users
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', constituency = '' } = req.query;
        
        const query = {};
        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { mobile: { $regex: search, $options: 'i' } }
            ];
        }
        if (constituency) {
            query['address.constituency'] = constituency;
        }

        const users = await User.find(query)
            .select('-password -otp')
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(query);

        res.json({
            success: true,
            users,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get users',
            error: error.message
        });
    }
});

// Update user status
router.put('/users/:userId/status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive, isVerified } = req.body;

        const user = await User.findByIdAndUpdate(
            userId,
            { isActive, isVerified },
            { new: true }
        ).select('-password -otp');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User status updated successfully',
            user
        });

    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user status',
            error: error.message
        });
    }
});

// Create new election
router.post('/elections', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            title,
            description,
            constituency,
            startDate,
            endDate,
            candidates
        } = req.body;

        const election = new Election({
            title,
            description,
            constituency,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            candidates
        });

        await election.save();

        res.status(201).json({
            success: true,
            message: 'Election created successfully',
            election
        });

    } catch (error) {
        console.error('Create election error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create election',
            error: error.message
        });
    }
});

// Get all elections
router.get('/elections', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const elections = await Election.find().sort({ createdAt: -1 });

        res.json({
            success: true,
            elections
        });

    } catch (error) {
        console.error('Get elections error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get elections',
            error: error.message
        });
    }
});

// Update election
router.put('/elections/:electionId', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { electionId } = req.params;
        const updates = req.body;

        const election = await Election.findByIdAndUpdate(
            electionId,
            updates,
            { new: true, runValidators: true }
        );

        if (!election) {
            return res.status(404).json({
                success: false,
                message: 'Election not found'
            });
        }

        res.json({
            success: true,
            message: 'Election updated successfully',
            election
        });

    } catch (error) {
        console.error('Update election error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update election',
            error: error.message
        });
    }
});

// Get election statistics
router.get('/elections/:electionId/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { electionId } = req.params;

        const election = await Election.findById(electionId);
        if (!election) {
            return res.status(404).json({
                success: false,
                message: 'Election not found'
            });
        }

        // Get voting statistics
        const totalVoters = await User.countDocuments({
            'address.constituency': election.constituency,
            isVerified: true,
            isActive: true
        });

        const votesCount = await Vote.countDocuments({ election: electionId });
        const turnoutPercentage = totalVoters > 0 ? (votesCount / totalVoters) * 100 : 0;

        // Get hourly voting data for the last 24 hours
        const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const hourlyVotes = await Vote.aggregate([
            {
                $match: {
                    election: election._id,
                    votedAt: { $gte: last24Hours }
                }
            },
            {
                $group: {
                    _id: {
                        hour: { $hour: '$votedAt' },
                        date: { $dateToString: { format: '%Y-%m-%d', date: '$votedAt' } }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.date': 1, '_id.hour': 1 } }
        ]);

        res.json({
            success: true,
            stats: {
                totalVoters,
                votesCount,
                turnoutPercentage: Math.round(turnoutPercentage * 100) / 100,
                results: election.results,
                hourlyVotes
            }
        });

    } catch (error) {
        console.error('Get election stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get election statistics',
            error: error.message
        });
    }
});

// Send broadcast message
router.post('/messages/broadcast', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            subject,
            content,
            targetConstituency,
            targetRole = 'all'
        } = req.body;

        const message = new Message({
            sender: req.userId,
            subject,
            content,
            type: 'announcement',
            targetConstituency,
            targetRole,
            isBroadcast: true
        });

        await message.save();

        res.json({
            success: true,
            message: 'Broadcast message sent successfully',
            messageId: message._id
        });

    } catch (error) {
        console.error('Send broadcast message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send broadcast message',
            error: error.message
        });
    }
});

// Get dashboard statistics
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Get overall statistics
        const totalUsers = await User.countDocuments();
        const verifiedUsers = await User.countDocuments({ isVerified: true });
        const activeMembers = await User.countDocuments({ 'partyMembership.isActive': true });
        const totalElections = await Election.countDocuments();
        const activeElections = await Election.countDocuments({ status: 'active' });
        const totalVotes = await Vote.countDocuments();

        // Get recent registrations (last 7 days)
        const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const recentRegistrations = await User.countDocuments({
            createdAt: { $gte: last7Days }
        });

        // Get constituency-wise statistics
        const constituencyStats = await User.aggregate([
            {
                $group: {
                    _id: '$address.constituency',
                    totalUsers: { $sum: 1 },
                    verifiedUsers: {
                        $sum: { $cond: [{ $eq: ['$isVerified', true] }, 1, 0] }
                    },
                    activeMembers: {
                        $sum: { $cond: [{ $eq: ['$partyMembership.isActive', true] }, 1, 0] }
                    }
                }
            },
            { $sort: { totalUsers: -1 } }
        ]);

        res.json({
            success: true,
            dashboard: {
                overview: {
                    totalUsers,
                    verifiedUsers,
                    activeMembers,
                    totalElections,
                    activeElections,
                    totalVotes,
                    recentRegistrations
                },
                constituencyStats
            }
        });

    } catch (error) {
        console.error('Get dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get dashboard data',
            error: error.message
        });
    }
});

export default router;
