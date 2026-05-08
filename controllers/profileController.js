// [Ticket: Mariam - Profile & AI Skills] - Profile CRUD + NER skill extraction
const User = require('../models/User');
const hf = require('../services/hfService');

// GET /api/v1/profile
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'bio', 'profilePicture'];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/profile/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    user.password = newPassword;
    await user.save();
    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/profile/extract-skills  (Job Seeker only)
// Model: dslim/bert-base-NER — filters B-MISC, I-MISC, B-ORG tags
exports.extractSkills = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.bio || user.bio.trim() === '') {
      return res.status(400).json({ success: false, message: 'Bio is empty. Update your profile first.' });
    }

    let cleanSkills = user.skills; // fallback to existing skills on HF failure

    try {
      const result = await hf.tokenClassification({
        model: 'dslim/bert-base-NER',
        inputs: user.bio,
      });

      // Filter relevant entity groups, deduplicate
      const relevant = ['B-MISC', 'I-MISC', 'B-ORG'];
      const extracted = result
        .filter((e) => relevant.includes(e.entity_group))
        .map((e) => e.word.replace(/^##/, '').trim())
        .filter(Boolean);

      cleanSkills = [...new Set(extracted)];
    } catch (hfErr) {
      console.error('HF NER error (graceful fallback):', hfErr.message);
    }

    user.skills = cleanSkills;
    await user.save();

    res.status(200).json({ success: true, skills: cleanSkills, extracted: cleanSkills });
  } catch (err) {
    next(err);
  }
};