const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const documentService = require('../services/DocumentService');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

// Multer file filter: only allow PDF
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        status: 'failed',
        message: 'File size exceeds the 5 MB limit',
      });
    }
    return res.status(400).json({ status: 'failed', message: err.message });
  }
  if (err) {
    return res.status(400).json({ status: 'failed', message: err.message });
  }
  next();
};

// GET /documents - Get all documents (PUBLIC)
router.get('/', async (req, res, next) => {
  try {
    const documents = await documentService.getDocuments();

    return res.status(200).json({
      status: 'success',
      data: { documents },
    });
  } catch (error) {
    next(error);
  }
});

// GET /documents/:id - Serve/download the actual PDF file (PUBLIC)
router.get('/:id', async (req, res, next) => {
  try {
    const document = await documentService.getDocumentById(req.params.id);
    const filePath = document.file_path;

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        status: 'failed',
        message: 'File not found on server',
      });
    }

    return res.sendFile(path.resolve(filePath), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${document.file_name}"`
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /documents - Upload PDF document (PROTECTED, multipart/form-data)
router.post(
  '/',
  authMiddleware,
  (req, res, next) => {
    upload.single('document')(req, res, (err) => handleMulterError(err, req, res, next));
  },
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          status: 'failed',
          message: 'File is required',
        });
      }

      const id = await documentService.addDocument({
        userId: req.userId,
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
      });

      return res.status(201).json({
        status: 'success',
        data: {
          documentId: id,
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /documents/:id - Delete document (PROTECTED)
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    // Get document to find file path before deleting from DB
    const document = await documentService.getDocumentById(req.params.id);
    await documentService.deleteDocument(req.params.id);

    // Delete actual file from disk
    if (document.file_path && fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }

    return res.status(200).json({
      status: 'success',
      message: 'Document deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
