require('dotenv').config();

const amqp = require('amqplib');
const nodemailer = require('nodemailer');
const { Pool } = require('pg');

const QUEUE_NAME = 'application_notification';

// Database connection
const pool = new Pool({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT || '5432'),
});

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: parseInt(process.env.MAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
});

// RabbitMQ URL
const getRabbitMQUrl = () => {
  const host = process.env.RABBITMQ_HOST || 'localhost';
  const port = process.env.RABBITMQ_PORT || '5672';
  const user = process.env.RABBITMQ_USER || 'guest';
  const password = process.env.RABBITMQ_PASSWORD || 'guest';
  return `amqp://${user}:${password}@${host}:${port}`;
};

async function processApplication(applicationId) {
  // Get application details including applicant info
  const appResult = await pool.query(
    `SELECT a.id, a.user_id, a.job_id, a.created_at,
            u.name AS applicant_name, u.email AS applicant_email
     FROM applications a
     JOIN users u ON a.user_id = u.id
     WHERE a.id = $1`,
    [applicationId]
  );

  if (!appResult.rows.length) {
    console.log(`Application ${applicationId} not found, skipping.`);
    return;
  }

  const application = appResult.rows[0];

  // Get job details to find the owner
  const jobResult = await pool.query(
    `SELECT j.id, j.title, j.owner_id
     FROM jobs j
     WHERE j.id = $1`,
    [application.job_id]
  );

  if (!jobResult.rows.length) {
    console.log(`Job for application ${applicationId} not found, skipping.`);
    return;
  }

  const job = jobResult.rows[0];

  // If job has no owner, skip email
  if (!job.owner_id) {
    console.log(`Job ${job.id} has no owner, skipping email.`);
    return;
  }

  // Get job owner email from users table
  const ownerResult = await pool.query(
    'SELECT name, email FROM users WHERE id = $1',
    [job.owner_id]
  );

  if (!ownerResult.rows.length) {
    console.log(`Owner for job ${job.id} not found, skipping.`);
    return;
  }

  const owner = ownerResult.rows[0];

  // Format application date
  const appliedAt = new Date(application.created_at).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Send email notification to job owner
  const mailOptions = {
    from: `"OpenJob Notification" <${process.env.MAIL_USER}>`,
    to: owner.email,
    subject: `[OpenJob] Lamaran Baru untuk Posisi ${job.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #2563EB;">📋 Notifikasi Lamaran Baru</h2>
        <p>Halo <strong>${owner.name}</strong>,</p>
        <p>Ada kandidat baru yang melamar untuk posisi <strong>${job.title}</strong> yang Anda posting di OpenJob.</p>
        
        <div style="background: #F3F4F6; border-radius: 8px; padding: 16px; margin: 24px 0;">
          <h3 style="margin: 0 0 12px 0; color: #374151;">Detail Pelamar</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 6px 0; color: #6B7280; width: 40%;">Nama Pelamar:</td>
              <td style="padding: 6px 0; font-weight: bold;">${application.applicant_name}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #6B7280;">Email Pelamar:</td>
              <td style="padding: 6px 0; font-weight: bold;">${application.applicant_email}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #6B7280;">Tanggal Lamaran:</td>
              <td style="padding: 6px 0; font-weight: bold;">${appliedAt}</td>
            </tr>
          </table>
        </div>

        <p style="color: #6B7280; font-size: 14px;">
          Email ini dikirimkan secara otomatis oleh sistem OpenJob. Harap tidak membalas email ini.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ Email notification sent to ${owner.email} for application ${applicationId}`);
}

async function startConsumer() {
  console.log('🚀 Starting OpenJob Application Notification Consumer...');
  console.log(`Connecting to RabbitMQ at ${process.env.RABBITMQ_HOST || 'localhost'}...`);

  const connection = await amqp.connect(getRabbitMQUrl());
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUE_NAME, { durable: true });
  channel.prefetch(1); // Process one message at a time

  console.log(`✅ Connected. Waiting for messages in queue: "${QUEUE_NAME}"`);

  channel.consume(QUEUE_NAME, async (msg) => {
    if (!msg) return;

    const content = JSON.parse(msg.content.toString());
    const { application_id } = content;

    console.log(`📩 Received message: application_id = ${application_id}`);

    try {
      await processApplication(application_id);
      channel.ack(msg); // Acknowledge message after successful processing
    } catch (err) {
      console.error(`❌ Error processing application ${application_id}:`, err.message);
      channel.nack(msg, false, false); // Discard message on error (don't requeue forever)
    }
  });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down consumer...');
    await channel.close();
    await connection.close();
    await pool.end();
    process.exit(0);
  });
}

startConsumer().catch((err) => {
  console.error('❌ Consumer failed to start:', err.message);
  process.exit(1);
});
