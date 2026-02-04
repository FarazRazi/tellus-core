import * as amqp from 'amqplib';

export interface AMQPConfig {
    host: string;
    port: number;
    user: string;
    password: string;
}

const getAMQPConfig = (): AMQPConfig => {
    return {
        host: process.env.RABBITMQ_HOST || 'localhost',
        port: parseInt(process.env.RABBITMQ_PORT || '5672', 10),
        user: process.env.RABBITMQ_USER || 'guest',
        password: process.env.RABBITMQ_PASS || 'guest',
    };
};

export const initializeAMQP = async (): Promise<{ connection: any; channel: any }> => {
    const config = getAMQPConfig();
    const url = `amqp://${config.user}:${config.password}@${config.host}:${config.port}`;

    try {
        const connection = await amqp.connect(url);
        const channel = await connection.createChannel();

        console.log('✓ RabbitMQ connected');

        return { connection, channel };
    } catch (error) {
        console.error('Failed to connect to RabbitMQ:', error);
        throw error;
    }
};

let amqpConnection: any = null;
let amqpChannel: any = null;

export const getAMQPChannel = (): any => {
    if (!amqpChannel) {
        throw new Error('AMQP Channel not initialized. Call initializeAMQP first.');
    }
    return amqpChannel;
};

export const setAMQPInstances = (connection: any, channel: any): void => {
    amqpConnection = connection;
    amqpChannel = channel;
};

export const closeAMQP = async (): Promise<void> => {
    try {
        if (amqpChannel) {
            await amqpChannel.close();
            amqpChannel = null;
        }
        if (amqpConnection) {
            await amqpConnection.close();
            amqpConnection = null;
        }
    } catch (error) {
        console.error('Error closing AMQP:', error);
    }
};
