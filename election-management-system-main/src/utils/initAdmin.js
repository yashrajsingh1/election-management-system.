import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

export async function createAdminUser() {
    try {
        // Check if admin already exists
        const existingAdmin = await User.findOne({ 
            email: process.env.ADMIN_EMAIL || 'admin@blparty.in' 
        });

        if (existingAdmin) {
            console.log('Admin user already exists');
            return existingAdmin;
        }

        // Create admin user
        const adminUser = new User({
            firstName: 'Admin',
            lastName: 'BLP',
            email: process.env.ADMIN_EMAIL || 'admin@blparty.in',
            mobile: '+91-9999999999',
            password: process.env.ADMIN_PASSWORD || 'admin123',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'Male',
            address: {
                street: 'BLP Headquarters',
                city: 'New Delhi',
                state: 'Delhi',
                pincode: '110001',
                constituency: 'New Delhi'
            },
            role: 'admin',
            isVerified: true,
            isActive: true,
            partyMembership: {
                isActive: true,
                membershipDate: new Date(),
                membershipId: 'BLP2023ADMIN'
            }
        });

        await adminUser.save();
        console.log('✅ Admin user created successfully');
        console.log(`📧 Email: ${adminUser.email}`);
        console.log(`🔑 Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
        
        return adminUser;
    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
        throw error;
    }
}
