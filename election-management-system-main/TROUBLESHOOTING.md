# Election Management System - Troubleshooting Guide

## ✅ Quick Fix - Frontend Only

If you're having issues with npm dependencies, you can run the frontend-only version:

```cmd
node simple-server.js
```

Or double-click: `quick-start.bat`

This will start the server on http://localhost:3000 and show you the complete user interface.

## 🔧 Common Issues & Solutions

### Issue 1: "This site can't be reached"
**Cause**: Server is not running
**Solution**: 
```cmd
# Start the simple server
node simple-server.js

# Or for full functionality (after installing dependencies)
node src/sindex.js
```

### Issue 2: npm install fails
**Cause**: npm dependency resolution issues
**Solutions**:
1. **Try simple server first**: `node simple-server.js`
2. **Clear npm cache**: `npm cache clean --force`
3. **Use different Node version**: Install Node.js LTS
4. **Manual installation**:
   ```cmd
   npm install express --save
   npm install mongoose --save
   npm install dotenv --save
   npm install bcrypt --save
   npm install jsonwebtoken --save
   npm install multer --save
   ```

### Issue 3: MongoDB connection error
**Cause**: MongoDB not running
**Solution**:
1. Install MongoDB Community Server
2. Start MongoDB service:
   ```cmd
   net start MongoDB
   # Or manually: mongod
   ```

### Issue 4: Port 3000 already in use
**Cause**: Another application using port 3000
**Solution**:
1. Stop other servers
2. Or change port in code:
   ```javascript
   const PORT = 3001; // Change to different port
   ```

## 🚀 Step-by-Step Startup

### Option 1: Simple Frontend (Recommended for testing)
```cmd
1. Open terminal in project folder
2. Run: node simple-server.js
3. Open: http://localhost:3000
```

### Option 2: Full System with Database
```cmd
1. Install MongoDB
2. Start MongoDB service
3. Install dependencies: npm install
4. Run: node src/sindex.js
5. Open: http://localhost:3000
```

## 📁 File Structure Check

Make sure these files exist:
- ✅ `simple-server.js` (for frontend testing)
- ✅ `src/sindex.js` (main server)
- ✅ `public/index.html` (main website)
- ✅ `public/vote.html` (voter portal)
- ✅ `public/admin.html` (admin panel)
- ✅ `public/styles/` (CSS files)
- ✅ `public/scripts/` (JavaScript files)

## 🌐 Access Points

Once server is running:
- **Main Website**: http://localhost:3000
- **Voter Portal**: http://localhost:3000/VOTE
- **Admin Panel**: http://localhost:3000/admin

## 🔍 Testing the System

### Frontend Testing (Simple Server)
1. Start: `node simple-server.js`
2. Test navigation between pages
3. Check responsive design
4. Verify UI components

### Full System Testing (With Database)
1. Start MongoDB
2. Start: `node src/sindex.js`
3. Register new user
4. Test OTP verification
5. Test voting functionality
6. Test admin panel

## 📞 Still Having Issues?

1. **Check Node.js version**: `node --version` (should be v16+)
2. **Check npm version**: `npm --version`
3. **Check if files exist**: Look for all files in project structure
4. **Check console errors**: Look for error messages in terminal
5. **Check browser console**: F12 → Console tab for JavaScript errors

## 💡 Pro Tips

- Use `simple-server.js` for quick frontend testing
- Install MongoDB Compass for database management
- Use browser developer tools (F12) to debug
- Check terminal output for error messages
- Ensure no antivirus blocking Node.js

---

**Remember**: The simple server shows the complete UI but won't have backend functionality like user registration, voting, etc. For full features, you need the complete setup with MongoDB and all dependencies.
