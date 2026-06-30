const router = require('express').Router();
const ctrl = require('../controllers/freelancerController');
const { auth } = require('../middleware/auth');

router.get('/me',               auth, ctrl.getMyProfile);
router.get('/',                 auth, ctrl.getAllFreelancers);
router.get('/:id',              auth, ctrl.getFreelancer);
router.get('/:id/skills',       auth, ctrl.getFreelancerSkills);
router.put('/:id/skills',       auth, ctrl.updateFreelancerSkills);
router.get('/:id/ratings',      auth, ctrl.getFreelancerRatings);

module.exports = router;
