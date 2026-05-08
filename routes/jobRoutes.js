// [Ticket: Laila + Sarah - Job Routes]
const express = require('express');
const router = express.Router();
const {
  getJobs, createJob, getJobById, updateJob, deleteJob,
  getRecommendedJobs, getMyJobs, getSavedJobs, toggleSaveJob,
} = require('../controllers/jobController');
const { applyToJob, getApplicants } = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');

// NOTE: specific paths must come before :id to avoid route conflicts
router.get('/recommended', protect, authorize('jobSeeker'), getRecommendedJobs);
router.get('/my-jobs', protect, authorize('recruiter'), getMyJobs);
router.get('/saved', protect, authorize('jobSeeker'), getSavedJobs);

router.get('/', getJobs);
router.post('/', protect, authorize('recruiter'), createJob);

router.get('/:id', getJobById);
router.patch('/:id', protect, authorize('recruiter'), updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), deleteJob);
router.post('/:id/save', protect, authorize('jobSeeker'), toggleSaveJob);

// Application sub-routes
router.post('/:jobId/apply', protect, authorize('jobSeeker'), applyToJob);
router.get('/:jobId/applicants', protect, authorize('recruiter'), getApplicants);

module.exports = router;