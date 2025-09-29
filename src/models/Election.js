import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema({
    name: { type: String, required: true },
    party: { type: String, required: true },
    symbol: String,
    description: String,
    imageUrl: String
});

const electionSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    constituency: { type: String, required: true },
    
    // Election Timeline
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    
    // Candidates
    candidates: [candidateSchema],
    
    // Election Status
    status: { 
        type: String, 
        enum: ['upcoming', 'active', 'completed', 'cancelled'], 
        default: 'upcoming' 
    },
    
    // Results
    results: [{
        candidateId: mongoose.Schema.Types.ObjectId,
        candidateName: String,
        party: String,
        votes: { type: Number, default: 0 },
        percentage: { type: Number, default: 0 }
    }],
    
    totalVotes: { type: Number, default: 0 },
    
    // Settings
    allowMultipleVotes: { type: Boolean, default: false },
    requireVerification: { type: Boolean, default: true }
}, {
    timestamps: true
});

// Update election status based on dates
electionSchema.methods.updateStatus = function() {
    const now = new Date();
    if (now < this.startDate) {
        this.status = 'upcoming';
    } else if (now >= this.startDate && now <= this.endDate) {
        this.status = 'active';
    } else {
        this.status = 'completed';
    }
    return this.save();
};

export default mongoose.model('Election', electionSchema);
