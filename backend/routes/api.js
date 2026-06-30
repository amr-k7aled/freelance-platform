// ============================================================
// API ROUTES — all protected routes
// ============================================================
'use strict';

const router   = require('express').Router();
const appCtrl  = require('../controllers/applicationController');
const payCtrl  = require('../controllers/paymentController');
const ratCtrl  = require('../controllers/ratingController');
const admCtrl  = require('../controllers/adminController');
const aiCtrl   = require('../controllers/aiController');
const { auth, roleGuard } = require('../middleware/auth');

// ── Applications ─────────────────────────────────────────────
router.post('/applications',                     auth, roleGuard('freelancer'),        appCtrl.applyToJob);
router.get('/applications/my',                   auth, roleGuard('freelancer'),        appCtrl.getMyApplications);
router.get('/applications/job/:job_id',          auth, roleGuard('client','admin'),    appCtrl.getJobApplications);
router.put('/applications/:id/status',           auth, roleGuard('client','admin'),    appCtrl.updateApplicationStatus);

// ── Payments ─────────────────────────────────────────────────
router.post('/payments',                         auth, roleGuard('client','admin'),    payCtrl.createPayment);
router.get('/payments/my',                       auth, roleGuard('client'),            payCtrl.getClientPayments);
router.get('/payments/:id',                      auth,                                 payCtrl.getPayment);
router.put('/payments/:id/status',               auth, roleGuard('admin'),             payCtrl.updatePaymentStatus);

// ── Ratings ──────────────────────────────────────────────────
router.post('/ratings',                          auth, roleGuard('client'),            ratCtrl.createRating);
router.get('/ratings/freelancer/:freelancer_id', auth,                                 ratCtrl.getFreelancerRatings);

// ── Admin ─────────────────────────────────────────────────────
router.get('/admin/users',                       auth, roleGuard('admin'),             admCtrl.getAllUsers);
router.delete('/admin/users/:id',                auth, roleGuard('admin'),             admCtrl.deleteUser);
router.get('/admin/jobs',                        auth, roleGuard('admin'),             admCtrl.getAllJobsAdmin);
router.get('/admin/payments',                    auth, roleGuard('admin'),             admCtrl.getAllPayments);
router.get('/analytics',                         auth, roleGuard('admin'),             admCtrl.getAnalytics);

// ── AI — Admin Only (Qwen2.5:7b via Ollama LOCAL) ────────────
router.post('/chat',                             auth, roleGuard('admin'),             aiCtrl.chat);
router.get('/ai/analyze',                        auth, roleGuard('admin'),             aiCtrl.analyzeData);
router.get('/ai/status',                         auth, roleGuard('admin'),             aiCtrl.statusCheck);

module.exports = router;
