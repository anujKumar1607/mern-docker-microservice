// const mongoose = require('mongoose');
// const { MongoMemoryServer } = require('mongodb-memory-server');

// let mongoServer;

// // Increase global timeout
// jest.setTimeout(30000);

// // Connect before all tests
// beforeAll(async () => {
//   try {
//     // Create in-memory MongoDB server
//     mongoServer = await MongoMemoryServer.create();
//     const mongoUri = mongoServer.getUri();
    
//     console.log('🔄 Connecting to test database...');
    
//     // Connect with explicit options
//     await mongoose.connect(mongoUri, {
//       useNewUrlParser: true,
//       useUnifiedTopology: true,
//       serverSelectionTimeoutMS: 5000,
//     });
    
//     // Wait for connection to be fully established
//     await new Promise((resolve) => {
//       if (mongoose.connection.readyState === 1) {
//         console.log('✅ Database already connected');
//         resolve();
//       } else {
//         mongoose.connection.once('connected', () => {
//           console.log('✅ Database connected');
//           resolve();
//         });
//       }
//     });
    
//     console.log('✅ Test database ready');
//   } catch (error) {
//     console.error('❌ Test database connection error:', error);
//     throw error;
//   }
// }, 20000);

// // Disconnect after all tests
// afterAll(async () => {
//   try {
//     await mongoose.disconnect();
//     if (mongoServer) {
//       await mongoServer.stop();
//     }
//     console.log('✅ Test database disconnected');
//   } catch (error) {
//     console.error('❌ Test database disconnection error:', error);
//   }
// }, 10000);

// // Clear database between tests
// afterEach(async () => {
//   try {
//     const collections = mongoose.connection.collections;
//     for (const key in collections) {
//       const collection = collections[key];
//       if (collection && typeof collection.deleteMany === 'function') {
//         await collection.deleteMany({});
//       }
//     }
//   } catch (error) {
//     console.error('❌ Error clearing collections:', error);
//   }
// }, 15000);

// // Export mongoose for use in tests
// module.exports = { mongoose };