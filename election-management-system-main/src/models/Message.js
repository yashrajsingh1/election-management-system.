import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    
    // Message content
    subject: String,
    content: { type: String, required: true },
    type: { 
        type: String, 
        enum: ['announcement', 'notification', 'personal', 'system'], 
        default: 'personal' 
    },
    
    // Targeting
    targetConstituency: String,
    targetRole: String, // 'voter', 'admin', 'all'
    
    // Status
    isRead: { type: Boolean, default: false },
    readAt: Date,
    
    // Broadcast message
    isBroadcast: { type: Boolean, default: false }
}, {
    timestamps: true
});

export default mongoose.model('Message', messageSchema);
