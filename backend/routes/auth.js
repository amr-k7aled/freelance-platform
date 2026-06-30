const router = require('express').Router();
const { register, login, getProfile, updateProfile } = require('../controllers/authController');
const { auth } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/users/:id', auth, getProfile);
router.put('/users/:id', auth, updateProfile);

module.exports = router;
