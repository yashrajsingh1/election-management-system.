import express from 'express';
import User from '../models/User.js';
import Election from '../models/Election.js';
import Vote from '../models/Vote.js';
import { authenticateToken } from '../utils/jwt.js';
import crypto from 'crypto';

const router = express.Router();

// Get active elections for user's constituency
router.get('/elections', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const userConstituency = user.address?.constituency;
        if (!userConstituency) {
            return res.status(400).json({
                success: false,
                message: 'Please update your constituency in profile to view elections'
            });
        }

        // Get active elections for user's constituency
        const elections = await Election.find({
            constituency: userConstituency,
            status: 'active'
        });

        // Check if user has already voted in each election
        const electionsWithVoteStatus = await Promise.all(
            elections.map(async (election) => {
                const hasVoted = await Vote.findOne({
                    voter: req.userId,
                    election: election._id
                });

                return {
                    ...election.toObject(),
                    hasVoted: !!hasVoted
                };
            })
        );

        res.json({
            success: true,
            elections: electionsWithVoteStatus,
            constituency: userConstituency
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

// Cast vote
router.post('/cast', authenticateToken, async (req, res) => {
    try {
        const { electionId, candidateId } = req.body;

        // Validate input
        if (!electionId || !candidateId) {
            return res.status(400).json({
                success: false,
                message: 'Election ID and Candidate ID are required'
            });
        }

        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if user is verified
        if (!user.isVerified) {
            return res.status(403).json({
                success: false,
                message: 'Please verify your account to vote'
            });
        }

        // Get election
        const election = await Election.findById(electionId);
        if (!election) {
            return res.status(404).json({
                success: false,
                message: 'Election not found'
            });
        }

        // Check if election is active
        if (election.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Election is not currently active'
            });
        }

        // Check constituency match
        if (election.constituency !== user.address?.constituency) {
            return res.status(403).json({
                success: false,
                message: 'You can only vote in your constituency'
            });
        }

        // Check if user has already voted
        const existingVote = await Vote.findOne({
            voter: req.userId,
            election: electionId
        });

        if (existingVote) {
            return res.status(400).json({
                success: false,
                message: 'You have already voted in this election'
            });
        }

        // Validate candidate
        const candidate = election.candidates.id(candidateId);
        if (!candidate) {
            return res.status(400).json({
                success: false,
                message: 'Invalid candidate selection'
            });
        }

        // Create vote hash for security
        const voteData = `${req.userId}-${electionId}-${candidateId}-${Date.now()}`;
        const voteHash = crypto.createHash('sha256').update(voteData).digest('hex');

        // Create vote record
        const vote = new Vote({
            voter: req.userId,
            election: electionId,
            candidate: candidateId,
            candidateName: candidate.name,
            constituency: election.constituency,
            voteHash: voteHash,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        await vote.save();

        // Update user voting status
        user.votingStatus = {
            hasVoted: true,
            votedAt: new Date(),
            constituency: election.constituency
        };
        await user.save();

        // Update election results
        const candidateResult = election.results.find(r => r.candidateId.toString() === candidateId);
        if (candidateResult) {
            candidateResult.votes += 1;
        } else {
            election.results.push({
                candidateId: candidateId,
                candidateName: candidate.name,
                party: candidate.party,
                votes: 1,
                percentage: 0
            });
        }

        election.totalVotes += 1;

        // Recalculate percentages
        election.results.forEach(result => {
            result.percentage = (result.votes / election.totalVotes) * 100;
        });

        await election.save();

        res.json({
            success: true,
            message: 'Vote cast successfully',
            voteId: vote._id,
            candidate: candidate.name,
            party: candidate.party
        });

    } catch (error) {
        console.error('Cast vote error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cast vote',
            error: error.message
        });
    }
});

// Get voting history
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const votes = await Vote.find({ voter: req.userId })
            .populate('election', 'title constituency startDate endDate')
            .sort({ votedAt: -1 });

        res.json({
            success: true,
            votes: votes.map(vote => ({
                id: vote._id,
                election: vote.election,
                candidateName: vote.candidateName,
                constituency: vote.constituency,
                votedAt: vote.votedAt
            }))
        });

    } catch (error) {
        console.error('Get voting history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get voting history',
            error: error.message
        });
    }
});

// Get election results
router.get('/results/:electionId', async (req, res) => {
    try {
        const { electionId } = req.params;

        const election = await Election.findById(electionId);
        if (!election) {
            return res.status(404).json({
                success: false,
                message: 'Election not found'
            });
        }

        // Only show results if election is completed or if it's an admin request
        if (election.status !== 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Results are only available after election completion'
            });
        }

        res.json({
            success: true,
            election: {
                id: election._id,
                title: election.title,
                constituency: election.constituency,
                status: election.status,
                totalVotes: election.totalVotes,
                results: election.results.sort((a, b) => b.votes - a.votes)
            }
        });

    } catch (error) {
        console.error('Get results error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get results',
            error: error.message
        });
    }
});

export default router;
