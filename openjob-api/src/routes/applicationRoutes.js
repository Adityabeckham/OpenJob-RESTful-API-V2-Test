const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validationMiddleware');
const { applicationSchema, updateApplicationSchema } = require('../validators/applicationValidator');
const applicationService = require('../services/ApplicationService');
const CacheManager = require('../utils/CacheManager');
const MessageProducer = require('../utils/MessageProducer');

// All application routes are PROTECTED
router.use(authMiddleware);

// POST /applications - Apply for job
router.post('/', validate(applicationSchema), async (req, res, next) => {
  try {
    const { user_id, job_id, status } = req.body;
    const id = await applicationService.addApplication({ user_id, job_id, status });

    // Fetch the full application data to return in response
    const application = await applicationService.getApplicationById(id);

    // Invalidate related caches
    await CacheManager.del(`applications:user:${user_id}`, `applications:job:${job_id}`);

    // Publish message to RabbitMQ (async, non-blocking)
    MessageProducer.publishApplication(id).catch((err) => {
      console.error('Failed to publish application message:', err.message);
    });

    return res.status(201).json({
      status: 'success',
      data: application,
    });
  } catch (error) {
    next(error);
  }
});

// GET /applications - List all applications
router.get('/', async (req, res, next) => {
  try {
    const applications = await applicationService.getApplications();

    return res.status(200).json({
      status: 'success',
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
});

// GET /applications/user/:userId - Applications by user — CACHED
router.get('/user/:userId', async (req, res, next) => {
  try {
    const cacheKey = `applications:user:${req.params.userId}`;
    const cached = await CacheManager.get(cacheKey);

    if (cached) {
      res.setHeader('X-Data-Source', 'cache');
      return res.status(200).json({
        status: 'success',
        data: { applications: cached },
      });
    }

    const applications = await applicationService.getApplicationsByUserId(req.params.userId);
    await CacheManager.set(cacheKey, applications);

    res.setHeader('X-Data-Source', 'database');
    return res.status(200).json({
      status: 'success',
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
});

// GET /applications/job/:jobId - Applications by job — CACHED
router.get('/job/:jobId', async (req, res, next) => {
  try {
    const cacheKey = `applications:job:${req.params.jobId}`;
    const cached = await CacheManager.get(cacheKey);

    if (cached) {
      res.setHeader('X-Data-Source', 'cache');
      return res.status(200).json({
        status: 'success',
        data: { applications: cached },
      });
    }

    const applications = await applicationService.getApplicationsByJobId(req.params.jobId);
    await CacheManager.set(cacheKey, applications);

    res.setHeader('X-Data-Source', 'database');
    return res.status(200).json({
      status: 'success',
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
});

// GET /applications/:id - Get application detail — CACHED
router.get('/:id', async (req, res, next) => {
  try {
    const cacheKey = `application:${req.params.id}`;
    const cached = await CacheManager.get(cacheKey);

    if (cached) {
      res.setHeader('X-Data-Source', 'cache');
      return res.status(200).json({
        status: 'success',
        data: cached,
      });
    }

    const application = await applicationService.getApplicationById(req.params.id);
    await CacheManager.set(cacheKey, application);

    res.setHeader('X-Data-Source', 'database');
    return res.status(200).json({
      status: 'success',
      data: application,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /applications/:id - Update application status — invalidate cache
router.put('/:id', async (req, res, next) => {
  try {
    const { status } = req.body;

    // Get application to find user_id and job_id for cache invalidation
    const application = await applicationService.getApplicationById(req.params.id);
    await applicationService.updateApplication(req.params.id, { status });

    // Invalidate all related caches
    await CacheManager.del(
      `application:${req.params.id}`,
      `applications:user:${application.user_id}`,
      `applications:job:${application.job_id}`
    );

    return res.status(200).json({
      status: 'success',
      message: 'Application updated successfully',
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /applications/:id - Delete application — invalidate cache
router.delete('/:id', async (req, res, next) => {
  try {
    // Get application to find user_id and job_id before deletion
    const application = await applicationService.getApplicationById(req.params.id);
    await applicationService.deleteApplication(req.params.id);

    // Invalidate all related caches
    await CacheManager.del(
      `application:${req.params.id}`,
      `applications:user:${application.user_id}`,
      `applications:job:${application.job_id}`
    );

    return res.status(200).json({
      status: 'success',
      message: 'Application deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
