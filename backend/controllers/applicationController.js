'use strict';
const db = require('../config/db');

const applyToJob = async (req, res, next) => {
  try {
    const { job_id } = req.body;
    if (!job_id) return res.status(400).json({ error: 'job_id is required' });

    const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [req.user.user_id]);
    if (!f) return res.status(403).json({ error: 'Not a freelancer account' });

    const [[job]] = await db.query('SELECT * FROM jobs WHERE job_id=? AND status="open"', [job_id]);
    if (!job) return res.status(404).json({ error: 'Job not found or not open' });

    const [[existing]] = await db.query(
      'SELECT application_id FROM applications WHERE freelancer_id=? AND job_id=?',
      [f.freelancer_id, job_id]
    );
    if (existing) return res.status(409).json({ error: 'Already applied to this job' });

    const [result] = await db.query(
      'INSERT INTO applications (client_id,freelancer_id,job_id,status) VALUES (?,?,?,"pending")',
      [job.client_id, f.freelancer_id, job_id]
    );
    res.status(201).json({ message: 'Application submitted', application_id: result.insertId });
  } catch (err) { next(err); }
};

// FIX #4: Verify the job belongs to the requesting client before returning applications
const getJobApplications = async (req, res, next) => {
  try {
    const jobId = parseInt(req.params.job_id);
    if (!jobId) return res.status(400).json({ error: 'Invalid job_id' });

    // Admins can see all; clients can only see their own jobs
    if (req.user.role !== 'admin') {
      const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
      if (!client) return res.status(403).json({ error: 'Not a client account' });

      const [[job]] = await db.query('SELECT client_id FROM jobs WHERE job_id=?', [jobId]);
      if (!job) return res.status(404).json({ error: 'Job not found' });
      if (job.client_id !== client.client_id)
        return res.status(403).json({ error: 'Access denied: not your job' });
    }

    const [rows] = await db.query(
      `SELECT a.*, u.first_name, u.last_name, u.username, u.nationality,
       f.experience, COALESCE(AVG(r.stars),0) AS avg_rating,
       GROUP_CONCAT(DISTINCT fs.skill SEPARATOR ',') AS skills
       FROM applications a
       JOIN freelancers f ON a.freelancer_id=f.freelancer_id
       JOIN users u ON f.user_id=u.user_id
       LEFT JOIN ratings r ON f.freelancer_id=r.freelancer_id
       LEFT JOIN freelancer_skills fs ON f.freelancer_id=fs.freelancer_id
       WHERE a.job_id=?
       GROUP BY a.application_id ORDER BY a.created_at DESC`,
      [jobId]
    );
    rows.forEach(r => r.skills = r.skills ? r.skills.split(',') : []);
    res.json(rows);
  } catch (err) { next(err); }
};

const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['accepted','rejected'].includes(status))
      return res.status(400).json({ error: 'Status must be accepted or rejected' });

    const [[app]] = await db.query('SELECT * FROM applications WHERE application_id=?', [req.params.id]);
    if (!app) return res.status(404).json({ error: 'Application not found' });

    // FIX: Guard against re-accepting an already-accepted application
    if (app.status === 'accepted' && status === 'accepted')
      return res.status(409).json({ error: 'Application already accepted' });

    if (req.user.role !== 'admin') {
      const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
      if (!client || app.client_id !== client.client_id)
        return res.status(403).json({ error: 'Access denied' });
    }

    await db.query('UPDATE applications SET status=? WHERE application_id=?', [status, req.params.id]);

    if (status === 'accepted') {
      await db.query('UPDATE jobs SET status="in_progress" WHERE job_id=?', [app.job_id]);
      // Reject all other pending applications for the same job
      await db.query(
        'UPDATE applications SET status="rejected" WHERE job_id=? AND application_id!=? AND status="pending"',
        [app.job_id, req.params.id]
      );
    }
    res.json({ message: `Application ${status}` });
  } catch (err) { next(err); }
};

const getMyApplications = async (req, res, next) => {
  try {
    const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [req.user.user_id]);
    if (!f) return res.status(403).json({ error: 'Not a freelancer account' });

    const [rows] = await db.query(
      `SELECT a.*, j.job_title, j.budget, j.status AS job_status, j.deadline,
       u.first_name AS client_first, u.last_name AS client_last
       FROM applications a
       JOIN jobs j ON a.job_id=j.job_id
       JOIN clients c ON a.client_id=c.client_id
       JOIN users u ON c.user_id=u.user_id
       WHERE a.freelancer_id=? ORDER BY a.created_at DESC`,
      [f.freelancer_id]
    );
    res.json(rows);
  } catch (err) { next(err); }
};

module.exports = { applyToJob, getJobApplications, updateApplicationStatus, getMyApplications };
