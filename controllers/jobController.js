// [Ticket: Laila + Sarah - Jobs] - Jobs CRUD, zero-shot classification, embeddings recommendations
const JobPost = require('../models/JobPost');
const User = require('../models/User');
const hf = require('../services/hfService');

// ── Helpers ──────────────────────────────────────────────────────────────────

const cosineSimilarity = (a, b) => {
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const magA = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  const magB = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
  return magA && magB ? dot / (magA * magB) : 0;
};

// Classify job description via zero-shot; falls back to 'Other'
const classifyJob = async (description) => {
  try {
    const result = await hf.zeroShotClassification({
      model: 'facebook/bart-large-mnli',
      inputs: [description],
      parameters: {
        candidate_labels: ['Frontend', 'Backend', 'AI/ML', 'DevOps', 'Data Engineering', 'Other'],
      },
    });
    return result[0].labels[0];
  } catch (err) {
    console.error('HF zero-shot error (graceful fallback to Other):', err.message);
    return 'Other';
  }
};

// ── Laila's endpoints ─────────────────────────────────────────────────────────

// GET /api/v1/jobs  — public, paginated, filterable
exports.getJobs = async (req, res, next) => {
  try {
    const { keyword, location, type, status, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (keyword) filter.$or = [
      { title: { $regex: keyword, $options: 'i' } },
      { description: { $regex: keyword, $options: 'i' } },
    ];
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (type) filter.type = type;
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [jobs, total] = await Promise.all([
      JobPost.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
      JobPost.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, total, page: Number(page), jobs });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/jobs  — approved recruiters only; auto-classifies category
exports.createJob = async (req, res, next) => {
  try {
    // Business Rule: pending recruiter cannot post
    if (req.user.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending approval. Wait for admin approval before posting jobs.',
      });
    }

    const { title, company, description, requirements, location, type, salary, totalSlots } = req.body;
    const category = await classifyJob(description);

    const job = await JobPost.create({
      title, company, description, requirements, location, type,
      salary, totalSlots, category, createdBy: req.user._id,
    });

    res.status(201).json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/jobs/:id  — public
exports.getJobById = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.id).populate('createdBy', 'name email');
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.status(200).json({ success: true, job });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/jobs/:id  — recruiter owner only; re-classifies if description changes
exports.updateJob = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    if (job.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorised to edit this job' });
    }

    const updates = { ...req.body };

    // Re-classify if description is being updated
    if (req.body.description) {
      updates.category = await classifyJob(req.body.description);
    }

    const updatedJob = await JobPost.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true,
    });
    res.status(200).json({ success: true, job: updatedJob });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/jobs/:id  — recruiter owner OR admin
exports.deleteJob = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const isOwner = job.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorised to delete this job' });
    }

    await job.deleteOne();
    res.status(200).json({ success: true, message: 'Job deleted' });
  } catch (err) {
    next(err);
  }
};

// ── Sarah's endpoints ─────────────────────────────────────────────────────────

// GET /api/v1/jobs/recommended  — job seeker; cosine similarity via embeddings
exports.getRecommendedJobs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const openJobs = await JobPost.find({ status: 'open' });

    if (!openJobs.length) return res.status(200).json({ success: true, jobs: [] });

    const studentText = (user.skills || []).join(', ') || 'general';
    const jobTexts = openJobs.map((j) => `${j.title} ${j.requirements.join(' ')}`);

    try {
      const embeddings = await hf.featureExtraction({
        model: 'sentence-transformers/all-MiniLM-L6-v2',
        inputs: [studentText, ...jobTexts],
      });

      const studentVec = embeddings[0];
      const scored = openJobs.map((job, i) => ({
        ...job.toObject(),
        score: parseFloat(cosineSimilarity(studentVec, embeddings[i + 1]).toFixed(4)),
      }));

      scored.sort((a, b) => b.score - a.score);
      return res.status(200).json({ success: true, jobs: scored });
    } catch (hfErr) {
      console.error('HF embeddings error (graceful fallback):', hfErr.message);
      // Fallback: return all open jobs without scores
      return res.status(200).json({ success: true, jobs: openJobs });
    }
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/jobs/my-jobs  — recruiter's own listings
exports.getMyJobs = async (req, res, next) => {
  try {
    const jobs = await JobPost.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, jobs });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/jobs/saved  — job seeker's bookmarks
exports.getSavedJobs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('savedJobs');
    res.status(200).json({ success: true, jobs: user.savedJobs });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/jobs/:id/save  — toggle bookmark; only open jobs
exports.toggleSaveJob = async (req, res, next) => {
  try {
    const job = await JobPost.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    // Business Rule: can only save open jobs
    if (job.status !== 'open') {
      return res.status(400).json({ success: false, message: 'Cannot save a closed job' });
    }

    const user = await User.findById(req.user._id);
    const idx = user.savedJobs.findIndex((id) => id.toString() === job._id.toString());

    if (idx === -1) {
      user.savedJobs.push(job._id);
      await user.save();
      return res.status(200).json({ success: true, message: 'Job saved', saved: true });
    } else {
      user.savedJobs.splice(idx, 1);
      await user.save();
      return res.status(200).json({ success: true, message: 'Job removed from saved', saved: false });
    }
  } catch (err) {
    next(err);
  }
};