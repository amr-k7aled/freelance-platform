const router = require('express').Router();
const ctrl = require('../controllers/jobController');
const { auth, roleGuard } = require('../middleware/auth');

router.get('/',            auth, ctrl.getAllJobs);
router.get('/my',          auth, roleGuard('client'), ctrl.getClientJobs);
router.get('/:id',         auth, ctrl.getJob);
router.get('/:id/skills',  auth, ctrl.getJobSkills);
router.post('/',           auth, roleGuard('client','admin'), ctrl.createJob);
router.put('/:id',         auth, roleGuard('client','admin'), ctrl.updateJob);
router.delete('/:id',      auth, roleGuard('client','admin'), ctrl.deleteJob);

module.exports = router;
