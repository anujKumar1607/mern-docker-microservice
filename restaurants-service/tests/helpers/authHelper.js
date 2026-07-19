// tests/helpers/authHelper.js
const request = require("supertest");
const userServiceUrl = process.env.USER_SERVICE_URL || "http://localhost:5001";

async function getTestToken() {
  // Register a test user
//   await request(userServiceUrl)
//     .post("/api/auth/register")
//     .send({
//       email: "testuser@example.com",
//       password: "password123",
//       name: "Test User"
//     });

  // Login to get token
  const loginRes = await request(userServiceUrl)
    .post("/api/auth/login")
    .send({ email: "admin@gmail.com", password: "Cool@0542" });
  return loginRes.body.accessToken;
}

const mockResData = [
    {
        name: 'Restaurant A',
        email: 'a@example.com',
        phone: '+1 555-111-1111',
        address: '123 A St',
        city: 'City A',
        state: 'CA',
        zipCode: '12345',
        status: 'active'
    },
    {
        name: 'Restaurant B',
        email: 'b@example.com',
        phone: '+1 555-222-2222',
        address: '456 B St',
        city: 'City B',
        state: 'NY',
        zipCode: '67890',
        status: 'active'
    },
    {
        name: 'Restaurant C',
        email: 'c@example.com',
        phone: '+1 555-333-3333',
        address: '789 C St',
        city: 'City C',
        state: 'TX',
        zipCode: '54321',
        status: 'inactive'
    }
];

module.exports = { getTestToken, mockResData };
