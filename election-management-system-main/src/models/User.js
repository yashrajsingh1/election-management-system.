import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema({
    // Basic Information
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    mobile: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    
    // Demographic Details
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    address: {
        street: String,
        city: String,
        state: String,
        pincode: String,
        constituency: String
    },
    
    // Documents
    documents: {
        aadharNumber: String,
        voterIdNumber: String,
        documentUploads: [{
            type: String,
            filename: String,
            uploadDate: { type: Date, default: Date.now }
        }]
    },
    
    // Party Membership
    partyMembership: {
        isActive: { type: Boolean, default: false },
        membershipDate: Date,
        membershipId: String
    },
    
    // Voting Status
    votingStatus: {
        hasVoted: { type: Boolean, default: false },
        votedAt: Date,
        constituency: String
    },
    
    // Account Status
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    role: { type: String, enum: ['voter', 'admin'], default: 'voter' },
    
    // OTP for verification
    otp: {
        code: String,
        expiresAt: Date,
        isUsed: { type: Boolean, default: false }
    }
}, {
    timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Generate membership ID
userSchema.methods.generateMembershipId = function() {
    const prefix = 'BLP';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${prefix}${year}${random}`;
};

export default mongoose.model('User', userSchema);
