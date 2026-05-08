const express = require('express');
const router = express.Router();
const {
  applyToJob,        // Added this
  getApplicants,     // Added this
  getMyApplications,
  updateApplicationStatus,
  getAllApplications,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');

// Note: applyToJob and getApplicants usually sit under /jobs in the main app, 
// but based on your controller, let's make sure they are accessible here:
router.post('/:jobId/apply', protect, authorize('jobSeeker'), applyToJob);
router.get('/:jobId/applicants', protect, authorize('recruiter'), getApplicants);

router.get('/my', protect, authorize('jobSeeker'), getMyApplications);
router.patch('/:id/status', updateApplicationStatus);
router.get('/', protect, authorize('admin'), getAllApplications);

module.exports = router;