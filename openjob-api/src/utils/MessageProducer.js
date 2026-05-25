const amqp = require('amqplib');

const QUEUE_NAME = 'application_notification';

let connection = null;
let channel = null;

const getRabbitMQUrl = () => {
  const host = process.env.RABBITMQ_HOST || 'localhost';
  const port = process.env.RABBITMQ_PORT || '5672';
  const user = process.env.RABBITMQ_USER || 'guest';
  const password = process.env.RABBITMQ_PASSWORD || 'guest';
  return `amqp://${user}:${password}@${host}:${port}`;
};

async function getChannel() {
  if (channel) return channel;

  connection = await amqp.connect(getRabbitMQUrl());
  
  // Handle connection errors to prevent server crash
  connection.on('error', (err) => {
    console.error('RabbitMQ Connection error:', err.message);
    connection = null;
    channel = null;
  });

  connection.on('close', () => {
    connection = null;
    channel = null;
  });

  channel = await connection.createChannel();
  await channel.assertQueue(QUEUE_NAME, { durable: true });

  return channel;
}

const MessageProducer = {
  async publishApplication(applicationId) {
    try {
      const ch = await getChannel();
      const message = JSON.stringify({ application_id: applicationId });
      ch.sendToQueue(QUEUE_NAME, Buffer.from(message), { persistent: true });
    } catch (err) {
      console.error('Failed to publish message to RabbitMQ:', err.message);
    }
  },
};

module.exports = MessageProducer;
