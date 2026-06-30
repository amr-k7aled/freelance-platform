const db = require('../config/db');

const getAllJobs = async (req, res, next) => {
  try {
    const { search, status, min_budget, max_budget } = req.query;
    let sql = `SELECT j.*, u.first_name, u.last_name,
      GROUP_CONCAT(jr.required_skill SEPARATOR ',') AS skills
      FROM jobs j
      JOIN clients c ON j.client_id = c.client_id
      JOIN users u ON c.user_id = u.user_id
      LEFT JOIN job_required_skills jr ON j.job_id = jr.job_id
      WHERE 1=1`;
    const params = [];
    if (search) { sql += ' AND (j.job_title LIKE ? OR j.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (status) { sql += ' AND j.status=?'; params.push(status); }
    if (min_budget) { sql += ' AND j.budget >= ?'; params.push(min_budget); }
    if (max_budget) { sql += ' AND j.budget <= ?'; params.push(max_budget); }
    sql += ' GROUP BY j.job_id ORDER BY j.created_at DESC';

    const [rows] = await db.query(sql, params);
    rows.forEach(r => r.skills = r.skills ? r.skills.split(',') : []);
    res.json(rows);
  } catch (err) { next(err); }
};

const getJob = async (req, res, next) => {
  try {
    const [[job]] = await db.query(
      `SELECT j.*, u.first_name, u.last_name
       FROM jobs j JOIN clients c ON j.client_id=c.client_id
       JOIN users u ON c.user_id=u.user_id
       WHERE j.job_id=?`, [req.params.id]
    );
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const [skills] = await db.query('SELECT required_skill FROM job_required_skills WHERE job_id=?', [req.params.id]);
    job.skills = skills.map(s => s.required_skill);
    res.json(job);
  } catch (err) { next(err); }
};

const createJob = async (req, res, next) => {
  try {
    const { job_title, description, status, deadline, budget, skills } = req.body;
    if (!job_title) return res.status(400).json({ error: 'Job title is required' });
    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    if (!client) return res.status(403).json({ error: 'Not a client account' });

    const [result] = await db.query(
      'INSERT INTO jobs (client_id,job_title,description,status,deadline,budget) VALUES (?,?,?,?,?,?)',
      [client.client_id, job_title, description || '', status || 'open', deadline || null, budget || null]
    );
    const jobId = result.insertId;
    if (skills?.length) {
      const vals = skills.map(s => [s, jobId]);
      await db.query('INSERT IGNORE INTO job_required_skills (required_skill,job_id) VALUES ?', [vals]);
    }
    res.status(201).json({ message: 'Job created', job_id: jobId });
  } catch (err) { next(err); }
};

const updateJob = async (req, res, next) => {
  try {
    const { job_title, description, status, deadline, budget, skills } = req.body;
    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    const [[job]]   = await db.query('SELECT * FROM jobs WHERE job_id=?', [req.params.id]);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (req.user.role !== 'admin' && job.client_id !== client?.client_id)
      return res.status(403).json({ error: 'Forbidden' });

    await db.query(
      'UPDATE jobs SET job_title=?,description=?,status=?,deadline=?,budget=? WHERE job_id=?',
      // FIX #16: use ?? not || so budget=0 and deadline='' work correctly
      [
        job_title   ?? job.job_title,
        description ?? job.description,
        status      ?? job.status,
        deadline    !== undefined ? (deadline || null) : job.deadline,
        budget      !== undefined ? (budget    || null) : job.budget,
        req.params.id,
      ]
    );
    if (skills) {
      await db.query('DELETE FROM job_required_skills WHERE job_id=?', [req.params.id]);
      if (skills.length) {
        const vals = skills.map(s => [s, req.params.id]);
        await db.query('INSERT IGNORE INTO job_required_skills (required_skill,job_id) VALUES ?', [vals]);
      }
    }
    res.json({ message: 'Job updated' });
  } catch (err) { next(err); }
};

const deleteJob = async (req, res, next) => {
  try {
    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    const [[job]]   = await db.query('SELECT * FROM jobs WHERE job_id=?', [req.params.id]);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (req.user.role !== 'admin' && job.client_id !== client?.client_id)
      return res.status(403).json({ error: 'Forbidden' });
    await db.query('DELETE FROM jobs WHERE job_id=?', [req.params.id]);
    res.json({ message: 'Job deleted' });
  } catch (err) { next(err); }
};

const getJobSkills = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT required_skill FROM job_required_skills WHERE job_id=?', [req.params.id]);
    res.json(rows.map(r => r.required_skill));
  } catch (err) { next(err); }
};

const getClientJobs = async (req, res, next) => {
  try {
    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    if (!client) return res.status(403).json({ error: 'Not a client' });
    const [rows] = await db.query(
      `SELECT j.*, GROUP_CONCAT(jr.required_skill SEPARATOR ',') AS skills
       FROM jobs j LEFT JOIN job_required_skills jr ON j.job_id=jr.job_id
       WHERE j.client_id=? GROUP BY j.job_id ORDER BY j.created_at DESC`,
      [client.client_id]
    );
    rows.forEach(r => r.skills = r.skills ? r.skills.split(',') : []);
    res.json(rows);
  } catch (err) { next(err); }
};

module.exports = { getAllJobs, getJob, createJob, updateJob, deleteJob, getJobSkills, getClientJobs };
