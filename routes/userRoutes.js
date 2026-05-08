// [Ticket: Ahmed + Mariam + Sarah - User Routes]
const express = require('express');
const router = express.Router();
const {
  getUsers, getUserById, updateUserStatus, deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

// All routes: admin only
router.use(protect, authorize('admin'));

router.get('/', getUsers);
router.get('/:id', getUserById);
router.patch('/:id/status', updateUserStatus);
router.delete('/:id', deleteUser);

module.exports = router;