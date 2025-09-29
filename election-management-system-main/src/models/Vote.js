import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema({
    voter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    election: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Election',
        required: true
    },
    candidate: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    candidateName: String,
    constituency: String,
    
    // Security and verification
    voteHash: String, // For vote verification
    ipAddress: String,
    userAgent: String,
    
    // Timestamps
    votedAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

// Ensure one vote per user per election
voteSchema.index({ voter: 1, election: 1 }, { unique: true });

export default mongoose.model('Vote', voteSchema);
