const { nanoid } = require('nanoid');
const pool = require('../config/database');
const { InvariantError, NotFoundError } = require('../utils/ClientError');

class ApplicationService {
  async addApplication({ user_id, job_id, status = 'pending' }) {
    // Check for duplicate application (same user + same job)
    const dupCheck = await pool.query(
      'SELECT id FROM applications WHERE user_id = $1 AND job_id = $2',
      [user_id, job_id]
    );
    if (dupCheck.rows.length > 0) {
      throw new InvariantError('You have already applied for this job');
    }

    const id = `application-${nanoid(16)}`;

    const query = {
      text: 'INSERT INTO applications(id, user_id, job_id, status) VALUES($1, $2, $3, $4) RETURNING id',
      values: [id, user_id, job_id, status],
    };

    const result = await pool.query(query);
    if (!result.rows[0].id) {
      throw new InvariantError('Failed to add application');
    }

    return result.rows[0].id;
  }

  async getApplications() {
    const result = await pool.query(`
      SELECT a.*, j.title, j.company_id, j.category_id, j.job_type, j.salary_max, j.status AS job_status, c.name AS company_name 
      FROM applications a 
      LEFT JOIN jobs j ON a.job_id = j.id
      LEFT JOIN companies c ON j.company_id = c.id
      ORDER BY a.created_at DESC
    `);
    const { formatApplication } = require('../utils/responseFormatter');
    return result.rows.map(formatApplication);
  }

  async getApplicationById(id) {
    const query = {
      text: `SELECT a.*, j.title, j.company_id, j.category_id, j.job_type, j.salary_max, j.status AS job_status, c.name AS company_name 
             FROM applications a 
             LEFT JOIN jobs j ON a.job_id = j.id
             LEFT JOIN companies c ON j.company_id = c.id
             WHERE a.id = $1`,
      values: [id],
    };

    const result = await pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Application not found');
    }

    const { formatApplication } = require('../utils/responseFormatter');
    return formatApplication(result.rows[0]);
  }

  async getApplicationsByUserId(userId) {
    const query = {
      text: `SELECT a.*, j.title, j.company_id, j.category_id, j.job_type, j.salary_max, j.status AS job_status, c.name AS company_name, j.description, j.location_type, j.location_city 
             FROM applications a 
             LEFT JOIN jobs j ON a.job_id = j.id
             LEFT JOIN companies c ON j.company_id = c.id
             WHERE a.user_id = $1 ORDER BY a.created_at DESC`,
      values: [userId],
    };

    const result = await pool.query(query);
    const { formatProfileApplication } = require('../utils/responseFormatter');
    return result.rows.map(formatProfileApplication);
  }

  async getApplicationsByJobId(jobId) {
    const query = {
      text: `SELECT a.*, j.title, j.company_id, j.category_id, j.job_type, j.salary_max, j.status AS job_status, c.name AS company_name 
             FROM applications a 
             LEFT JOIN jobs j ON a.job_id = j.id
             LEFT JOIN companies c ON j.company_id = c.id
             WHERE a.job_id = $1 ORDER BY a.created_at DESC`,
      values: [jobId],
    };

    const result = await pool.query(query);
    const { formatApplication } = require('../utils/responseFormatter');
    return result.rows.map(formatApplication);
  }

  async updateApplication(id, { status }) {
    const query = {
      text: 'UPDATE applications SET status = $1, updated_at = current_timestamp WHERE id = $2 RETURNING id',
      values: [status, id],
    };

    const result = await pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Application not found');
    }
  }

  async deleteApplication(id) {
    const query = {
      text: 'DELETE FROM applications WHERE id = $1 RETURNING id',
      values: [id],
    };

    const result = await pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Application not found');
    }
  }
}

module.exports = new ApplicationService();
