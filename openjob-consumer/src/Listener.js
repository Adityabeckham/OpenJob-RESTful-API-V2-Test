const { Pool } = require('pg');
require('dotenv').config();

class Listener {
  constructor(mailSender) {
    this._mailSender = mailSender;
    this._pool = new Pool({
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      host: process.env.PGHOST,
      port: process.env.PGPORT,
    });

    this.listen = this.listen.bind(this);
  }

  async listen(message) {
    try {
      const { application_id } = JSON.parse(message.content.toString());

      // Get application and user details
      const query = {
        text: `SELECT a.id, u.email, u.name, j.title, c.name as company_name 
               FROM applications a
               JOIN users u ON a.user_id = u.id
               JOIN jobs j ON a.job_id = j.id
               JOIN companies c ON j.company_id = c.id
               WHERE a.id = $1`,
        values: [application_id],
      };

      const result = await this._pool.query(query);

      if (result.rows.length > 0) {
        const app = result.rows[0];
        const targetEmail = app.email;
        const content = `Halo ${app.name},\n\nLamaran Anda untuk posisi ${app.title} di perusahaan ${app.company_name} telah berhasil kami terima. Silakan menunggu kabar selanjutnya.\n\nSalam,\nOpenJob Team`;
        
        await this._mailSender.sendEmail(targetEmail, content);
        console.log(`Successfully sent email to ${targetEmail} for application ${application_id}`);
      } else {
        console.warn(`Application ${application_id} not found in database.`);
      }
    } catch (error) {
      console.error(error);
    }
  }
}

module.exports = Listener;
