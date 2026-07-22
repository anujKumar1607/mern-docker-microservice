FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Skip Husky installation in Docker
ENV HUSKY=0
ENV HUSKY_SKIP_INSTALL=1
ENV npm_config_ignore_scripts=true

# Install only production dependencies
RUN npm ci --omit=dev

# Install dependencies
#RUN npm ci --only=production

# Copy source code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

# Expose port
EXPOSE 5003

# Start the application
CMD ["node", "index.js"]