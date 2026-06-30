const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Log the connection URI (for debugging)
    console.log(`🔗 Attempting to connect to MongoDB...`);
    console.log(`   URI: ${process.env.MONGODB_URI ? '✓ Set' : '✗ Not set'}`);
    
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }
    
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
    //   useNewUrlParser: true,
    //   useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5s
      socketTimeoutMS: 45000, // Close sockets after 45s
    });
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.error(`   Please check your MONGODB_URI: ${process.env.MONGODB_URI}`);
    
    // Provide helpful suggestions
    if (error.message.includes('ECONNREFUSED')) {
      console.error('   ↳ Is MongoDB running?');
      console.error('   ↳ For Docker: Check if mongodb container is running');
      console.error('   ↳ For local: Run `brew services start mongodb-community` (Mac) or `sudo systemctl start mongod` (Linux)');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;