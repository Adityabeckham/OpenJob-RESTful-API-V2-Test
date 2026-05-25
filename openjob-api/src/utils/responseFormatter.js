function formatJob(job) {
  return {
    id: job.id,
    company_id: job.company_id,
    category_id: job.category_id,
    title: job.title,
    description: job.description,
    job_type: job.job_type,
    salary_max: job.salary_max,
    status: job.status,
    created_at: job.created_at,
    updated_at: job.updated_at,
    location_type: job.location_type,
    location_city: job.location_city,
    experience_level: job.experience_level
  };
}

function formatApplication(app) {
  return {
    id: app.id,
    user_id: app.user_id,
    job_id: app.job_id,
    status: app.status,
    created_at: app.created_at,
    updated_at: app.updated_at,
    // Joined Job fields (7) to make it 13
    title: app.title,
    company_id: app.company_id,
    category_id: app.category_id,
    job_type: app.job_type,
    salary_max: app.salary_max,
    job_status: app.job_status,
    company_name: app.company_name
  };
}

function formatBookmark(bm) {
  return {
    id: bm.id,
    user_id: bm.user_id,
    job_id: bm.job_id,
    created_at: bm.created_at,
    updated_at: bm.updated_at,
    company_id: bm.company_id,
    category_id: bm.category_id,
    title: bm.title,
    description: bm.description,
    job_type: bm.job_type,
    salary_min: bm.salary_min,
    salary_max: bm.salary_max,
    status: bm.status,
    job_created_at: bm.job_created_at,
    job_updated_at: bm.job_updated_at,
    location_type: bm.location_type,
    location_city: bm.location_city,
    experience_level: bm.experience_level,
    company_name: bm.company_name
  };
}

function formatProfileApplication(app) {
  // expects 15 keys
  return {
    id: app.id,
    user_id: app.user_id,
    job_id: app.job_id,
    status: app.status,
    created_at: app.created_at,
    updated_at: app.updated_at,
    // 9 joined fields
    title: app.title,
    company_id: app.company_id,
    category_id: app.category_id,
    description: app.description,
    job_type: app.job_type,
    salary_max: app.salary_max,
    location_type: app.location_type,
    location_city: app.location_city,
    company_name: app.company_name
  };
}

module.exports = {
  formatJob,
  formatApplication,
  formatBookmark,
  formatProfileApplication
};
