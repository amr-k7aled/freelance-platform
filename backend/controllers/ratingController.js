'use strict';
const db = require('../config/db');

const createRating = async (req, res, next) => {
  try {
    const { freelancer_id, stars, comment } = req.body;
    if (!freelancer_id || stars === undefined || stars === null)
      return res.status(400).json({ error: 'freelancer_id and stars are required' });

    // FIX #6: coerce stars to integer — JSON body may send string
    const starsInt = parseInt(stars, 10);
    if (isNaN(starsInt) || starsInt < 1 || starsInt > 5)
      return res.status(400).json({ error: 'stars must be an integer between 1 and 5' });

    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    if (!client) return res.status(403).json({ error: 'Not a client account' });

    // Verify client has a completed+paid job with this freelancer
    const [[app]] = await db.query(
      `SELECT a.application_id FROM applications a
       JOIN jobs j ON a.job_id=j.job_id
       WHERE a.client_id=? AND a.freelancer_id=? AND j.status="completed" AND a.status="accepted" AND a.pay_id IS NOT NULL`,
      [client.client_id, freelancer_id]
    );
    if (!app) return res.status(403).json({ error: 'No completed and paid job found with this freelancer' });

    const [[existing]] = await db.query(
      'SELECT rating_id FROM ratings WHERE client_id=? AND freelancer_id=?',
      [client.client_id, freelancer_id]
    );
    if (existing) return res.status(409).json({ error: 'You have already rated this freelancer' });

    const [result] = await db.query(
      'INSERT INTO ratings (client_id,freelancer_id,comment,rating_date,stars) VALUES (?,?,?,CURDATE(),?)',
      [client.client_id, freelancer_id, (comment || '').trim(), starsInt]
    );
    res.status(201).json({ message: 'Rating submitted', rating_id: result.insertId });
  } catch (err) { next(err); }
};

const getFreelancerRatings = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, u.first_name, u.last_name FROM ratings r
       JOIN clients c ON r.client_id=c.client_id
       JOIN users u ON c.user_id=u.user_id
       WHERE r.freelancer_id=? ORDER BY r.rating_date DESC`,
      [req.params.freelancer_id]
    );
    res.json(rows);
  } catch (err) { next(err); }
};

module.exports = { createRating, getFreelancerRatings };
