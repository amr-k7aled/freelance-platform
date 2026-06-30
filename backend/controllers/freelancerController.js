const db = require('../config/db');

const getFreelancer = async (req, res, next) => {
  try {
    const [[row]] = await db.query(
      `SELECT f.freelancer_id, f.experience, u.user_id, u.first_name, u.last_name, u.email, u.nationality, u.username,
       COALESCE(AVG(r.stars),0) AS avg_rating, COUNT(r.rating_id) AS total_ratings
       FROM freelancers f JOIN users u ON f.user_id=u.user_id
       LEFT JOIN ratings r ON f.freelancer_id=r.freelancer_id
       WHERE f.freelancer_id=? GROUP BY f.freelancer_id`, [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Freelancer not found' });
    const [skills] = await db.query('SELECT skill FROM freelancer_skills WHERE freelancer_id=?', [req.params.id]);
    row.skills = skills.map(s => s.skill);
    res.json(row);
  } catch (err) { next(err); }
};

const getAllFreelancers = async (req, res, next) => {
  try {
    const { search, skill } = req.query;
    let sql = `SELECT f.freelancer_id, f.experience, u.user_id, u.first_name, u.last_name, u.username, u.nationality,
      COALESCE(AVG(r.stars),0) AS avg_rating, COUNT(DISTINCT r.rating_id) AS total_ratings,
      GROUP_CONCAT(DISTINCT fs.skill SEPARATOR ',') AS skills
      FROM freelancers f JOIN users u ON f.user_id=u.user_id
      LEFT JOIN ratings r ON f.freelancer_id=r.freelancer_id
      LEFT JOIN freelancer_skills fs ON f.freelancer_id=fs.freelancer_id
      WHERE 1=1`;
    const params = [];
    if (search) { sql += ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.username LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (skill)  { sql += ' AND f.freelancer_id IN (SELECT freelancer_id FROM freelancer_skills WHERE skill LIKE ?)'; params.push(`%${skill}%`); }
    sql += ' GROUP BY f.freelancer_id ORDER BY avg_rating DESC';
    const [rows] = await db.query(sql, params);
    rows.forEach(r => r.skills = r.skills ? r.skills.split(',') : []);
    res.json(rows);
  } catch (err) { next(err); }
};

const getFreelancerSkills = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT skill FROM freelancer_skills WHERE freelancer_id=?', [req.params.id]);
    res.json(rows.map(r => r.skill));
  } catch (err) { next(err); }
};

const updateFreelancerSkills = async (req, res, next) => {
  try {
    const { skills } = req.body;
    const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [req.user.user_id]);
    if (!f) return res.status(403).json({ error: 'Not a freelancer' });
    if (String(f.freelancer_id) !== String(req.params.id) && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    await db.query('DELETE FROM freelancer_skills WHERE freelancer_id=?', [req.params.id]);
    if (skills?.length) {
      const vals = skills.map(s => [s, req.params.id]);
      await db.query('INSERT IGNORE INTO freelancer_skills (skill,freelancer_id) VALUES ?', [vals]);
    }
    res.json({ message: 'Skills updated' });
  } catch (err) { next(err); }
};

const getFreelancerRatings = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, u.first_name, u.last_name FROM ratings r
       JOIN clients c ON r.client_id=c.client_id
       JOIN users u ON c.user_id=u.user_id
       WHERE r.freelancer_id=? ORDER BY r.rating_date DESC`, [req.params.id]
    );
    res.json(rows);
  } catch (err) { next(err); }
};

const getMyProfile = async (req, res, next) => {
  try {
    const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [req.user.user_id]);
    if (!f) return res.status(403).json({ error: 'Not a freelancer' });
    req.params.id = f.freelancer_id;
    return getFreelancer(req, res, next);
  } catch (err) { next(err); }
};

module.exports = { getFreelancer, getAllFreelancers, getFreelancerSkills, updateFreelancerSkills, getFreelancerRatings, getMyProfile };
