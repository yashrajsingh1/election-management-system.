# Election Management System - Deployment Guide

## Prerequisites

1. **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
2. **MongoDB** - [Download](https://www.mongodb.com/try/download/community)
3. **Git** (optional) - [Download](https://git-scm.com/)

## Installation Steps

### Method 1: Using Batch Files (Windows)

1. **Install Dependencies**:
   ```cmd
   double-click install.bat
   ```

2. **Start MongoDB** (if not running as service):
   ```cmd
   mongod
   ```

3. **Start the Application**:
   ```cmd
   double-click start.bat
   ```

### Method 2: Manual Installation

1. **Install Dependencies**:
   ```bash
   npm cache clean --force
   npm install express mongoose dotenv bcrypt jsonwebtoken multer
   npm install --save-dev nodemon
   ```

2. **Setup Environment**:
   ```bash
   copy .env.sample .env
   # Edit .env file with your settings
   ```

3. **Start MongoDB**:
   ```bash
   # Windows
   net start MongoDB
   
   # Or manually
   mongod
   ```

4. **Start Application**:
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   
   # Or directly
   node src/sindex.js
   ```

## Access Points

Once the server is running, access these URLs:

- **Main Website**: http://localhost:3000
- **Voter Portal**: http://localhost:3000/VOTE
- **Admin Panel**: http://localhost:3000/admin

## Default Admin Credentials

- **Email**: admin@blparty.in
- **Password**: admin123

## System Features

### ✅ Completed Features

1. **User Registration & Authentication**
   - Mobile/Email registration
   - OTP verification system
   - JWT-based authentication
   - Password hashing with bcrypt

2. **Voter Management**
   - Profile management
   - Document upload capability
   - Party membership application
   - Constituency-based organization

3. **Voting System**
   - Secure vote casting
   - Constituency-based elections
   - Real-time vote counting
   - Vote history tracking
   - Results display

4. **Admin Panel**
   - User management dashboard
   - Election creation and management
   - Real-time analytics
   - Broadcast messaging system
   - Constituency statistics

5. **Security Features**
   - OTP verification
   - JWT token authentication
   - Password encryption
   - Vote integrity checks
   - Role-based access control

## Database Schema

The system uses MongoDB with these collections:

- **users**: User accounts and profiles
- **elections**: Election information and candidates
- **votes**: Vote records (anonymized)
- **messages**: System communications

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-otp` - OTP verification

### Voting
- `GET /api/vote/elections` - Get active elections
- `POST /api/vote/cast` - Cast vote
- `GET /api/vote/history` - Voting history

### Admin
- `GET /api/admin/dashboard` - Admin dashboard
- `POST /api/admin/elections` - Create election
- `GET /api/admin/users` - User management

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**:
   - Ensure MongoDB is running
   - Check MONGODB_URI in .env file
   - Default: `mongodb://localhost:27017/election_management`

2. **Port Already in Use**:
   - Change PORT in .env file
   - Default: 3000

3. **Module Not Found**:
   - Run `npm install` again
   - Check Node.js version (v16+)

4. **OTP Not Working**:
   - OTP is logged to console in development
   - For production, integrate SMS service (Twilio)

### Development Tips

1. **Adding New Features**:
   - Models: `src/models/`
   - Routes: `src/routes/`
   - Frontend: `public/`

2. **Database Management**:
   - Use MongoDB Compass for GUI
   - Connection: `mongodb://localhost:27017`

3. **Environment Variables**:
   - Copy `.env.sample` to `.env`
   - Update with your settings

## Production Deployment

1. **Environment Setup**:
   ```bash
   NODE_ENV=production
   MONGODB_URI=your_production_mongodb_uri
   JWT_SECRET=your_secure_jwt_secret
   ```

2. **Security Considerations**:
   - Change default admin password
   - Use HTTPS
   - Set secure JWT secret
   - Configure CORS properly
   - Use environment variables

3. **Process Management**:
   ```bash
   npm install -g pm2
   pm2 start src/sindex.js --name "election-system"
   ```

## Support

For issues or questions:
1. Check this deployment guide
2. Review error logs in console
3. Verify MongoDB connection
4. Ensure all dependencies are installed

---

**Election Management System v1.0**  
Built for Bharatiya Liberal Party
