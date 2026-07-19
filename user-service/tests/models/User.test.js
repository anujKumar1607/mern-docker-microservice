// tests/user.model.test.js
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const User = require("../../models/User");
const request = require('supertest');
const app = require('../../index');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.disconnect(); // close existing connection
  await mongoose.connect(mongoServer.getUri(), { dbName: "test" });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});


describe('User Model Test', () => {
    test('should create a new user', async () => {
        const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        phone: '+1 555-123-4567',
        role: 'staff',
        type: 'staff'
        };

        const user = new User(userData);
        await user.save();

        expect(user.email).toBe(userData.email);
        expect(user.name).toBe(userData.name);
        expect(user.password).not.toBe(userData.password); // Password should be hashed
    });

    test('should hash password before saving', async () => {
        const userData = {
        email: 'hash@example.com',
        password: 'password123',
        name: 'Hash Test',
        phone: '+1 555-123-4567',
        role: 'staff',
        type: 'staff'
        };

        const user = new User(userData);
        await user.save();

        expect(user.password).not.toBe('password123');
        expect(user.password).toHaveLength(60); // bcrypt hash length
    });
    test('should validate email uniqueness', async () => {
    const userData = {
      email: 'unique@example.com',
      password: 'password123',
      name: 'Test User',
      phone: '+1 555-123-4567',
      role: 'staff',
      type: 'staff'
    };

    const user1 = new User(userData);
    await user1.save();

    const user2 = new User(userData);
    await expect(user2.save()).rejects.toThrow();
  });

  test('should compare passwords correctly', async () => {
    const userData = {
      email: 'compare@example.com',
      password: 'password123',
      name: 'Compare Test',
      phone: '+1 555-123-4567',
      role: 'staff',
      type: 'staff'
    };

    const user = new User(userData);
    await user.save();

    const isMatch = await user.comparePassword('password123');
    expect(isMatch).toBe(true);

    const isNotMatch = await user.comparePassword('wrongpassword');
    expect(isNotMatch).toBe(false);
  });
});

describe('POST /api/auth/register', () => {
    test('should register a new user', async () => {
      const userData = {
        "email":"admin@gmail.com",
        "name" : "KFC",
        "password" : "Cool@0542",
        "phone" : "8423761299",
        "role" : "main_admin",
        "type" : "main_admin"
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.user.email).toBe(userData.email);
      expect(response.body.user.password).toBeUndefined();
    });

    test('should not register a user with existing email', async () => {
      const userData = {
        "email":"admin@gmail.com",
        "name" : "KFC",
        "password" : "Cool@0542",
        "phone" : "8423761299",
        "role" : "main_admin",
        "type" : "main_admin"
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already registered');
    });

    test('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    let testUser;

    beforeEach(async () => {
        await User.deleteMany({});
      testUser = {
        "email":"admin@gmail.com",
        "name" : "KFC",
        "password" : "Cool@0542",
        "phone" : "8423761299",
        "role" : "main_admin",
        "type" : "main_admin"
      };

      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser);

        console.log("Register response:", res.body);

    // Query DB directly
    const savedUser = await User.findOne({ email: testUser.email });
    console.log("Saved user in DB:", savedUser);
    });

    test('should login with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

    console.log('Login response:', response.body, testUser); // Log the response body for debugging

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.accessToken).toBeDefined();
      expect(response.body.user.email).toBe(testUser.email);
    });

    test('should not login with incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should not login with non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });