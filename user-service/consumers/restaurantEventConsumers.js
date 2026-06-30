const amqp = require('amqplib');
const User = require('../models/User');
const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672';
const EXCHANGE_NAME = 'restaurant_exchange';
const QUEUE_NAME = 'restaurant_events_queue';
const REPLY_EXCHANGE = 'restaurant_reply_exchange';

let channel; // Global channel for reuse

async function connectToRabbitMQ() {
    try {
        const connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();
        await channel.assertExchange(EXCHANGE_NAME, 'fanout', { durable: false });
        await channel.assertExchange(REPLY_EXCHANGE, 'direct', { durable: false });
        const q = await channel.assertQueue(QUEUE_NAME, { exclusive: false });
        console.log(`Waiting for messages in ${q.queue}. To exit press CTRL+C`);
        channel.bindQueue(q.queue, EXCHANGE_NAME, '');
        console.log('Connected to RabbitMQ and waiting for restaurant events...');
        return channel;
    } catch (error) {
        console.error('Failed to connect to RabbitMQ for User Service:', error.message);
        throw error;
    }
}

async function createUserFromRestaurantEvent(restaurantData, replyTo, correlationId) {
    try {
        console.log('Processing restaurant event:', restaurantData);

        // Check if user with the same email already exists
        const existingUser = await User.findOne({ email: restaurantData.email });
        if (existingUser) {
            console.log(`User with email ${restaurantData.email} already exists. Throwing error.`);
            throw new Error(`User with email ${restaurantData.email} already exists`);
        }

        const userData = {
            name: restaurantData.name.trim(),
            email: restaurantData.email.toLowerCase().trim(),
            password: restaurantData.pass,
            phone: restaurantData.phone ? restaurantData.phone.trim() : undefined,
            role: restaurantData.role,
            isRestaurant: true
        };

        const newUser = await User.create(userData);
        console.log(`New user created for restaurant "${restaurantData.name}" with email: ${restaurantData.email}`);

        // Send success response back to producer
        if (replyTo) {
            const response = {
                success: true,
                userId: newUser._id,
                message: 'User created successfully'
            };
            channel.sendToQueue(replyTo, Buffer.from(JSON.stringify(response)), {
                correlationId: correlationId
            });
        }

        return { success: true, userId: newUser._id };
    } catch (error) {
        console.error('Error creating user from restaurant event:', error);

        // Send error response back to producer
        if (replyTo) {
            const errorResponse = {
                success: false,
                error: error.message || 'Failed to create user',
                details: error
            };
            channel.sendToQueue(replyTo, Buffer.from(JSON.stringify(errorResponse)), {
                correlationId: correlationId
            });
        }

        throw error;
    }
}

async function deleteUserFromRestaurantEvent(restaurantData, replyTo, correlationId) {
    try {
        console.log('Processing restaurant delete event:', restaurantData);

        // Find user by email to delete
        const userToDelete = await User.findOne({ email: restaurantData.email });
        if (!userToDelete) {
            console.log(`User with email ${restaurantData.email} not found. Nothing to delete.`);
            throw new Error(`User with email ${restaurantData.email} not found`);
        }

        // Soft delete by setting isActive to false (or hard delete if specified)
        if (restaurantData.hardDelete !== true) {
            userToDelete.isActive = false;
            await userToDelete.save();
            console.log(`User with email ${restaurantData.email} soft deleted (marked as inactive)`);
        } else {
            await User.findByIdAndDelete(userToDelete._id);
            console.log(`User with email ${restaurantData.email} permanently deleted`);
        }

        // Send success response back to producer
        if (replyTo) {
            const response = {
                success: true,
                userId: userToDelete._id,
                message: restaurantData.hardDelete === true ? 'User permanently deleted' : 'User soft deleted'
            };
            channel.sendToQueue(replyTo, Buffer.from(JSON.stringify(response)), {
                correlationId: correlationId
            });
        }

        return { success: true, userId: userToDelete._id };
    } catch (error) {
        console.error('Error deleting user from restaurant event:', error);

        // Send error response back to producer
        if (replyTo) {
            const errorResponse = {
                success: false,
                error: error.message || 'Failed to delete user',
                details: error
            };
            channel.sendToQueue(replyTo, Buffer.from(JSON.stringify(errorResponse)), {
                correlationId: correlationId
            });
        }

        throw error;
    }
}
async function connectAndConsume() {
    try {
        await connectToRabbitMQ();

        channel.consume(QUEUE_NAME, async (msg) => {
            if (msg.content) {
                const restaurantData = JSON.parse(msg.content.toString());
                const replyTo = msg.properties.replyTo;
                const correlationId = msg.properties.correlationId;

                try {
                    // Check if this is a delete event or create event
                    if (restaurantData.action === 'delete') {
                        await deleteUserFromRestaurantEvent(restaurantData, replyTo, correlationId);
                    } else {
                        await createUserFromRestaurantEvent(restaurantData, replyTo, correlationId);
                    }
                    channel.ack(msg);
                } catch (error) {
                    // Error already handled in the respective functions
                    channel.ack(msg);
                }
            }
        }, { noAck: false });
    } catch (error) {
        console.error('Failed to setup consumer:', error.message);
        setTimeout(connectAndConsume, 5000); // Retry after 5 seconds
    }
}

module.exports = {
    connectAndConsume,
    connectToRabbitMQ,
    createUserFromRestaurantEvent,
    deleteUserFromRestaurantEvent
};