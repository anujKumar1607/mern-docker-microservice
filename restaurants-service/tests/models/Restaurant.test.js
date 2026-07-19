const Restaurant = require('../../models/Restaurant');
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Branch = require('../../models/Branch');
const request = require('supertest');
const app = require('../../index');
const { getTestToken } = require("../helpers/authHelper");
const { mockResData } = require("../helpers/authHelper");

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.disconnect(); // close existing connection
  await mongoose.connect(mongoServer.getUri(), { dbName: "test" });
});

describe('Restaurant Model Test', () => {
     test('should create a new restaurant', async () => {

        const restaurantData = {
            name: 'Test Restaurant',
            email: 'test@restaurant.com',
            phone: '+1 555-123-4567',
            address: '123 Test St',
            city: 'Test City',
            state: 'TS',
            zipCode: '12345',
            country: 'USA'
        };
        const restaurant = new Restaurant(restaurantData);
        await restaurant.save();
        expect(restaurant.name).toBe(restaurantData.name);
        expect(restaurant.email).toBe(restaurantData.email);
        expect(restaurant.status).toBe('active');
     });

     test('should not create a restaurant with duplicate email', async () => {
        const restaurantData = {
        name: 'Unique Restaurant',
        email: 'unique@restaurant.com',
        phone: '+1 555-123-4567',
        address: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'USA'
        };

        const restaurant1 = new Restaurant(restaurantData);
        await restaurant1.save();

        const restaurant2 = new Restaurant(restaurantData);
        console.log('Attempting to save duplicate restaurant...',restaurant2.body);
        await expect(restaurant2.save()).rejects.toThrow();
     });
});

describe('POST /api/restaurants with token', () => {
    beforeAll(() => {
        // Remove the global mock for this suite
        jest.unmock("../../middleware/auth");
    });
    test('should create a new restaurant with master branch by using token', async () => {
        const restaurantData = {
        name: 'Pizza Palace',
        email: 'info@pizzapalace.com',
        phone: '+1 (555) 123-4567',
        address: '123 Main St',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA',
        masterAdminData: {
            name: 'John Smith',
            email: 'john@pizzapalace.com',
            password: 'password123',
            phone: '+1 (555) 111-2222'
        }
        };
        const token = await getTestToken();
        const response = await request(app)
        .post('/api/restaurants')
        .set('Authorization', `Bearer ${token}`) // Mocked JWT token for testing
        .send(restaurantData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.restaurant.name).toBe(restaurantData.name);
        
        // Check if master branch was created
        const branchCount = await Branch.countDocuments({
        restaurantId: response.body.data.restaurant._id
        });
        expect(branchCount).toBe(1);
    });
});
describe('POST /api/restaurants with Mock', () => {
    test('should create a new restaurant with master branch by using Mock', async () => {
        const restaurantData = {
        name: 'Pizza Palace',
        email: 'info@pizzapalace1.com',
        phone: '+1 (555) 123-4560',
        address: '123 Main St',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA',
        masterAdminData: {
            name: 'John Smith',
            email: 'john@pizzapalace1.com',
            password: 'password123',
            phone: '+1 (555) 111-2220'
        }
        };
        const response = await request(app)
        .post('/api/restaurants')
        .send(restaurantData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.restaurant.name).toBe(restaurantData.name);
        
        // Check if master branch was created
        const branchCount = await Branch.countDocuments({
        restaurantId: response.body.data.restaurant._id
        });
        expect(branchCount).toBe(1);
    });
});

describe('GET /api/restaurants ', () => {

    beforeAll(async () => {
      // Create test restaurants
      await Restaurant.deleteMany({});
      await Restaurant.insertMany(mockResData);
    });
    test('should get all restaurants', async () => {
        const authToken = await getTestToken(); // Get a valid token for testing
        const response = await request(app)
        .get('/api/restaurants')
        .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.length).toBe(3);
    });
    test('should filter restaurants by status', async () => {
        const authToken = await getTestToken();
        const response = await request(app)
        .get('/api/restaurants?status=active')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data.every(r => r.status === 'active')).toBe(true);
    });

    test('should search restaurants by name', async () => {
        const authToken = await getTestToken();
      const response = await request(app)
        .get('/api/restaurants?search=Restaurant A')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].name).toBe('Restaurant A');
    });

    test('should search restaurants by email', async () => {
        const authToken = await getTestToken(); 
      const response = await request(app)
        .get('/api/restaurants?search=b@example.com')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].email).toBe('b@example.com');
    });
});

describe('GET /api/restaurants/:id', () => {
    let restaurantId;
    beforeAll(async () => {
      const restaurant = new Restaurant({
        name: 'Detail Test',
        email: 'detail@example.com',
        phone: '+1 555-444-4444',
        address: '123 Detail St',
        city: 'Detail City',
        state: 'DC',
        zipCode: '11111',
        status: 'active'
      });
      const saved = await restaurant.save();
      restaurantId = saved._id;
    });

    test('should get restaurant by id', async () => {
      const authToken = await getTestToken(); 
      const response = await request(app)
        .get(`/api/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${authToken}`);
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.restaurant._id).toBe(restaurantId.toString());
    });

    test('should return 404 for non-existent restaurant', async () => {
      const authToken = await getTestToken(); 
      const response = await request(app)
        .get('/api/restaurants/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${authToken}`);
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

});

describe('UPDATE /api/restaurants/:id', () => {
    let restaurantId;
    beforeAll(async () => {
      await Restaurant.deleteMany({});
      const restaurant = new Restaurant({
        name: 'Detail Test',
        email: 'detail@example.com',
        phone: '+1 555-444-4444',
        address: '123 Detail St',
        city: 'Detail City',
        state: 'DC',
        zipCode: '11111',
        status: 'active'
      });
      const saved = await restaurant.save();
      restaurantId = saved._id;
    });

    test('should Update restaurant by id', async () => {
      const authToken = await getTestToken(); 
      const response = await request(app)
        .put(`/api/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Updated Test Restaurant'
        });
      console.log('Update response:', response.body);
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Test Restaurant');
    });

    test('should validate email uniqueness on update', async () => {

      const authToken = await getTestToken(); 
      const response = await request(app)
        .put(`/api/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          email: 'detail@example.com'
        });
      console.log('Update response:', response.body);
      expect(response.status).toBe(200);
    });



});
