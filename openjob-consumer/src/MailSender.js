const nodemailer = require('nodemailer');

class MailSender {
  constructor() {
    this._transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  sendEmail(targetEmail, content) {
    const message = {
      from: 'OpenJob API <no-reply@openjob.com>',
      to: targetEmail,
      subject: 'Pemberitahuan Lamaran Pekerjaan Baru',
      text: content,
      html: `<p>${content}</p>`,
    };

    return this._transporter.sendMail(message);
  }
}

module.exports = MailSender;
