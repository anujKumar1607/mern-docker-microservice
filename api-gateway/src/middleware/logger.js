const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Create write streams
const accessLogStream = fs.createWriteStream(
  path.join(logsDir, 'access.log'),
  { flags: 'a' }
);

const errorLogStream = fs.createWriteStream(
  path.join(logsDir, 'error.log'),
  { flags: 'a' }
);

// Custom token for response time
morgan.token('response-time-ms', (req, res) => {
  if (!req._startAt || !res._startAt) {
    return '';
  }
  const ms = (res._startAt[0] - req._startAt[0]) * 1000 +
    (res._startAt[1] - req._startAt[1]) / 1e6;
  return ms.toFixed(3);
});

// Custom token for user ID
morgan.token('user-id', (req) => {
  return req.user?._id || 'anonymous';
});

// Custom token for service
morgan.token('service', (req) => {
  return req.service || 'gateway';
});

// Development format
const devFormat = ':method :url :status :response-time-ms ms - :res[content-length]';

// Production format
const prodFormat = ':remote-addr - :user-id [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time-ms ms - Service: :service';

// Create logger middleware
const logger = morgan(
  process.env.NODE_ENV === 'production' ? prodFormat : devFormat,
  {
    stream: process.env.NODE_ENV === 'production' ? accessLogStream : process.stdout,
    skip: (req) => req.url === '/health'
  }
);

// Error logger
const errorLogger = (err, req, res, next) => {
  const logEntry = {
    timestamp: new Date().toISOString(),
    ip: req.ip,
    method: req.method,
    url: req.url,
    user: req.user?._id || 'anonymous',
    error: err.message,
    stack: err.stack,
    service: req.service || 'gateway'
  };

  errorLogStream.write(JSON.stringify(logEntry) + '\n');
  next(err);
};

// Request logger middleware
const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`⏱️ ${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`);
  });
  next();
};

module.exports = {
  logger,
  errorLogger,
  requestLogger
};