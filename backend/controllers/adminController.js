const db = require('../config/db');

const getAllUsers = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id,first_name,last_name,email,username,nationality,role,created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) { next(err); }
};

const deleteUser = async (req, res, next) => {
  try {
    const [[u]] = await db.query('SELECT * FROM users WHERE user_id=?', [req.params.id]);
    if (!u) return res.status(404).json({ error: 'User not found' });
    if (u.role === 'admin') return res.status(403).json({ error: 'Cannot delete admin' });
    await db.query('DELETE FROM users WHERE user_id=?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) { next(err); }
};

const getAllJobsAdmin = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT j.*, u.first_name, u.last_name,
       GROUP_CONCAT(jr.required_skill SEPARATOR ',') AS skills
       FROM jobs j
       JOIN clients c ON j.client_id=c.client_id
       JOIN users u ON c.user_id=u.user_id
       LEFT JOIN job_required_skills jr ON j.job_id=jr.job_id
       GROUP BY j.job_id ORDER BY j.created_at DESC`
    );
    rows.forEach(r => r.skills = r.skills ? r.skills.split(',') : []);
    res.json(rows);
  } catch (err) { next(err); }
};

const getAllPayments = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, j.job_title,
       uc.first_name AS client_first, uc.last_name AS client_last,
       uf.first_name AS f_first, uf.last_name AS f_last
       FROM pay_maint p
       LEFT JOIN applications a ON a.pay_id=p.pay_id
       LEFT JOIN jobs j ON a.job_id=j.job_id
       LEFT JOIN clients c ON a.client_id=c.client_id
       LEFT JOIN users uc ON c.user_id=uc.user_id
       LEFT JOIN freelancers f ON a.freelancer_id=f.freelancer_id
       LEFT JOIN users uf ON f.user_id=uf.user_id
       ORDER BY p.p_time DESC`
    );
    res.json(rows);
  } catch (err) { next(err); }
};

const getAnalytics = async (req, res, next) => {
  try {
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role='client') AS total_clients,
        (SELECT COUNT(*) FROM users WHERE role='freelancer') AS total_freelancers,
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM jobs) AS total_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status='open') AS open_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status='in_progress') AS inprogress_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status='completed') AS completed_jobs,
        (SELECT COUNT(*) FROM applications) AS total_applications,
        (SELECT COUNT(*) FROM applications WHERE status='pending') AS pending_applications,
        (SELECT COUNT(*) FROM applications WHERE status='accepted') AS accepted_applications,
        (SELECT COUNT(*) FROM applications WHERE status='rejected') AS rejected_applications,
        (SELECT COALESCE(SUM(amount),0) FROM pay_maint WHERE p_status='completed') AS total_revenue,
        (SELECT COALESCE(SUM(comm_amount),0) FROM pay_maint WHERE p_status='completed') AS total_commission,
        (SELECT COUNT(*) FROM ratings) AS total_ratings,
        (SELECT COALESCE(AVG(stars),0) FROM ratings) AS avg_rating
    `);

    const [topFreelancers] = await db.query(
      `SELECT u.first_name, u.last_name, u.username,
       AVG(r.stars) AS avg_stars, COUNT(r.rating_id) AS num_ratings
       FROM ratings r JOIN freelancers f ON r.freelancer_id=f.freelancer_id
       JOIN users u ON f.user_id=u.user_id
       GROUP BY f.freelancer_id ORDER BY avg_stars DESC LIMIT 5`
    );

    const [topSkills] = await db.query(
      `SELECT skill, COUNT(*) AS count FROM freelancer_skills GROUP BY skill ORDER BY count DESC LIMIT 10`
    );

    const [monthlyRevenue] = await db.query(
      `SELECT DATE_FORMAT(p_time,'%Y-%m') AS month, SUM(amount) AS revenue, SUM(comm_amount) AS commission
       FROM pay_maint WHERE p_status='completed' GROUP BY month ORDER BY month DESC LIMIT 12`
    );

    const [jobsByStatus] = await db.query(
      `SELECT status, COUNT(*) AS count FROM jobs GROUP BY status`
    );

    res.json({ counts, topFreelancers, topSkills, monthlyRevenue, jobsByStatus });
  } catch (err) { next(err); }
};

module.exports = { getAllUsers, deleteUser, getAllJobsAdmin, getAllPayments, getAnalytics };
