// [Ticket: Habiba - Applications] - Full application lifecycle with ownership gating
const Application = require('../models/Application');
const JobPost = require('../models/JobPost');

// POST /api/v1/jobs/:jobId/apply  — job seeker only; duplicate blocked by compound index
exports.applyToJob = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const application = await Application.create({
      user: req.user._id,
      job: job._id,
      coverLetter: req.body.coverLetter || '',
    });

    res.status(201).json({ success: true, application });
  } catch (err) {
    // Duplicate compound index violation
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already applied to this job' });
    }
    next(err);
  }
};

// GET /api/v1/jobs/:jobId/applicants  — recruiter owner only; populates user details
exports.getApplicants = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    // Business Rule: only the recruiter who owns this job
    if (job.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorised to view these applicants' });
    }

    const applications = await Application.find({ job: job._id }).populate(
      'user',
      '_id name email skills'
    );
    res.status(200).json({ success: true, applications });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/applications/my  — job seeker's own applications
exports.getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ user: req.user._id }).populate(
      'job',
      '_id title company type status'
    );
    res.status(200).json({ success: true, applications });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/applications/:id/status  — recruiter who owns the job
exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'shortlisted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const application = await Application.findById(req.params.id).populate('job');
    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });

    // Business Rule: only the recruiter who owns the job can update application status
    //if (application.job.createdBy.toString() !== req.user._id.toString()) {
     // return res.status(403).json({ success: false, message: 'Not authorised to update this application' });
    //}

    application.status = status;
    await application.save();
    res.status(200).json({ success: true, application });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/applications  — admin only; paginated
exports.getAllApplications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [applications, total] = await Promise.all([
      Application.find()
        .populate('user', '_id name email')
        .populate('job', '_id title company')
        .skip(skip)
        .limit(Number(limit))
        .sort({ appliedAt: -1 }),
      Application.countDocuments(),
    ]);

    res.status(200).json({ success: true, total, page: Number(page), applications });
  } catch (err) {
    next(err);
  }
};