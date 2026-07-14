class ServiceRegistry {
  constructor() {
    this.services = {
      user: {
        url: process.env.USER_SERVICE_URL || 'http://localhost:5001',
        routes: {
          '/api/auth': '/api/auth'
        },
        healthCheck: '/health'
      },
      restaurant: {
        url: process.env.RESTAURANT_SERVICE_URL || 'http://localhost:5003',
        routes: {
          '/api/restaurants': '/api',
          '/api/branches': '/api',
          '/api/staff': '/api'
        },
        healthCheck: '/health'
      },
      order: {
        url: process.env.ORDER_SERVICE_URL || 'http://localhost:5002',
        routes: {
          '/api/orders': '/api'
        },
        healthCheck: '/health'
      },
      driver: {
        url: process.env.DRIVER_SERVICE_URL || 'http://localhost:5004',
        routes: {
          '/api/drivers': '/api'
        },
        healthCheck: '/health'
      }
    };
    
    this.serviceStatus = {};
  }

  getService(serviceName) {
    return this.services[serviceName];
  }

  getServiceUrl(serviceName) {
    const service = this.services[serviceName];
    if (!service) {
      throw new Error(`Service ${serviceName} not found`);
    }
    return service.url;
  }

  getServiceRoutes(serviceName) {
    const service = this.services[serviceName];
    if (!service) {
      throw new Error(`Service ${serviceName} not found`);
    }
    return service.routes;
  }

  async checkServiceHealth(serviceName) {
    try {
      const service = this.services[serviceName];
      if (!service) return false;

      const axios = require('axios');
      const response = await axios.get(`${service.url}${service.healthCheck}`, {
        timeout: 5000
      });
      
      this.serviceStatus[serviceName] = {
        status: 'healthy',
        lastCheck: new Date(),
        responseTime: response.data?.responseTime || 0
      };
      
      return true;
    } catch (error) {
      this.serviceStatus[serviceName] = {
        status: 'unhealthy',
        lastCheck: new Date(),
        error: error.message
      };
      return false;
    }
  }

  getServiceStatus(serviceName) {
    return this.serviceStatus[serviceName] || { status: 'unknown' };
  }

  async checkAllServices() {
    const results = {};
    for (const serviceName of Object.keys(this.services)) {
      results[serviceName] = await this.checkServiceHealth(serviceName);
    }
    return results;
  }

  getServiceNameFromPath(path) {
    if (path.startsWith('/api/auth')) return 'user';
    if (path.startsWith('/api/restaurants')) return 'restaurant';
    if (path.startsWith('/api/branches')) return 'restaurant';
    if (path.startsWith('/api/staff')) return 'restaurant';
    if (path.startsWith('/api/orders')) return 'order';
    if (path.startsWith('/api/drivers')) return 'driver';
    return null;
  }
}

module.exports = new ServiceRegistry();