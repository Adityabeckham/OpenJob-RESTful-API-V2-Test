require('dotenv').config();
const amqp = require('amqplib');
const MailSender = require('./MailSender');
const Listener = require('./Listener');

const init = async () => {
  try {
    const mailSender = new MailSender();
    const listener = new Listener(mailSender);

    const rabbitMqUrl = `amqp://${process.env.RABBITMQ_USER || 'guest'}:${process.env.RABBITMQ_PASSWORD || 'guest'}@${process.env.RABBITMQ_HOST || 'localhost'}:${process.env.RABBITMQ_PORT || '5672'}`;
    
    const connection = await amqp.connect(rabbitMqUrl);
    const channel = await connection.createChannel();

    const queueName = 'application_notification';
    await channel.assertQueue(queueName, {
      durable: true,
    });

    channel.consume(queueName, listener.listen, { noAck: true });

    console.log(`Consumer running on ${rabbitMqUrl}, listening to queue: ${queueName}`);
  } catch (error) {
    console.error('Failed to initialize consumer:', error);
  }
};

init();
