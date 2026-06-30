const amqp = require('amqplib');
const crypto = require('crypto');
const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672';
const EXCHANGE_NAME = 'restaurant_exchange';
const REPLY_QUEUE = 'restaurant_reply_queue';

let channel;
let replyQueue;
const pendingRequests = new Map(); // Store pending RPC requests

// Generate UUID without external dependency
function generateUUID() {
    return crypto.randomUUID();
}

async function connectToRabbitMQ() {
    console.log('Connecting to RabbitMQ from Restaurant Service...');
    try {
        console.log(`Using RabbitMQ URL: ${RABBITMQ_URL}`);
        const connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();
        await channel.assertExchange(EXCHANGE_NAME, 'fanout', { durable: false });
        
        // Setup reply queue for RPC responses
        const q = await channel.assertQueue(REPLY_QUEUE, { exclusive: false });
        replyQueue = q.queue;
        
        // Listen for responses
        channel.consume(replyQueue, (msg) => {
            if (msg.content) {
                const correlationId = msg.properties.correlationId;
                const response = JSON.parse(msg.content.toString());
                
                // Resolve the pending request
                if (pendingRequests.has(correlationId)) {
                    const resolve = pendingRequests.get(correlationId);
                    pendingRequests.delete(correlationId);
                    resolve(response);
                }
                
                channel.ack(msg);
            }
        }, { noAck: false });
        
        console.log('Connected to RabbitMQ from Restaurant Service');
    } catch (error) {
        console.error('Failed to connect to RabbitMQ from Restaurant Service:', error.message);
        setTimeout(connectToRabbitMQ, 5000); // Retry after 5 seconds
    }
}

async function publishRestaurantCreated(restaurantData) {
    return publishRestaurantEvent('create', restaurantData);
}

async function publishRestaurantDeleted(restaurantData) {
    return publishRestaurantEvent('delete', restaurantData);
}

function publishRestaurantEvent(action, restaurantData) {
    return new Promise((resolve, reject) => {
        if (!channel) {
            console.error('RabbitMQ channel is not established');
            return reject(new Error('RabbitMQ channel not established'));
        }

        try {
            const correlationId = generateUUID();
            const message = JSON.stringify({ action, ...restaurantData });

            pendingRequests.set(correlationId, resolve);

            const timeout = setTimeout(() => {
                pendingRequests.delete(correlationId);
                reject(new Error('RPC timeout: No response from user service'));
            }, 10000);

            const originalResolve = resolve;
            pendingRequests.set(correlationId, (response) => {
                clearTimeout(timeout);
                originalResolve(response);
            });

            channel.publish(EXCHANGE_NAME, '', Buffer.from(message), {
                replyTo: replyQueue,
                correlationId: correlationId
            });

            console.log(`Published restaurant ${action} event to RabbitMQ:`, message);
        }
        catch(error){
            console.error(`Failed to publish restaurant ${action} event to RabbitMQ:`, error.message);
            reject(error);
        }
    });
    }

module.exports = {
    connectToRabbitMQ,
    publishRestaurantCreated,
    publishRestaurantDeleted
};