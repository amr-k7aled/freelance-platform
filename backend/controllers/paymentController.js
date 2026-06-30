'use strict';
const db = require('../config/db');

const VALID_STATUSES = ['pending','completed','failed'];
const VALID_METHODS  = ['credit_card','paypal','bank_transfer'];

const createPayment = async (req, res, next) => {
  try {
    const { application_id, pay_method, amount } = req.body;
    if (!application_id || !pay_method || !amount)
      return res.status(400).json({ error: 'application_id, pay_method, and amount are required' });

    // FIX #5: validate pay_method
    if (!VALID_METHODS.includes(pay_method))
      return res.status(400).json({ error: `pay_method must be one of: ${VALID_METHODS.join(', ')}` });

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0)
      return res.status(400).json({ error: 'amount must be a positive number' });

    const [[app]] = await db.query(
      'SELECT * FROM applications WHERE application_id=? AND status="accepted"', [application_id]
    );
    if (!app) return res.status(404).json({ error: 'Accepted application not found' });

    // FIX #5: prevent double payment — check if already paid
    if (app.pay_id) return res.status(409).json({ error: 'This application has already been paid' });

    if (req.user.role !== 'admin') {
      const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
      if (!client || app.client_id !== client.client_id)
        return res.status(403).json({ error: 'Access denied' });
    }

    const comm = numAmount * 0.10;

    // Use a transaction to keep payment + application + job in sync
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [payResult] = await conn.query(
        'INSERT INTO pay_maint (p_time,p_status,pay_method,amount,comm_amount) VALUES (NOW(),"completed",?,?,?)',
        [pay_method, numAmount, comm]
      );
      const payId = payResult.insertId;

      await conn.query('UPDATE applications SET pay_id=? WHERE application_id=?', [payId, application_id]);
      await conn.query('UPDATE jobs SET status="completed" WHERE job_id=?', [app.job_id]);

      await conn.commit();
      res.status(201).json({ message: 'Payment processed', pay_id: payId });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) { next(err); }
};

const getPayment = async (req, res, next) => {
  try {
    const [[pay]] = await db.query('SELECT * FROM pay_maint WHERE pay_id=?', [req.params.id]);
    if (!pay) return res.status(404).json({ error: 'Payment not found' });
    res.json(pay);
  } catch (err) { next(err); }
};

// FIX #5: validate p_status before updating
const updatePaymentStatus = async (req, res, next) => {
  try {
    const { p_status } = req.body;
    if (!VALID_STATUSES.includes(p_status))
      return res.status(400).json({ error: `p_status must be one of: ${VALID_STATUSES.join(', ')}` });

    const [[pay]] = await db.query('SELECT pay_id FROM pay_maint WHERE pay_id=?', [req.params.id]);
    if (!pay) return res.status(404).json({ error: 'Payment not found' });

    await db.query('UPDATE pay_maint SET p_status=? WHERE pay_id=?', [p_status, req.params.id]);
    res.json({ message: 'Payment status updated' });
  } catch (err) { next(err); }
};

const getClientPayments = async (req, res, next) => {
  try {
    const [[client]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [req.user.user_id]);
    if (!client) return res.status(403).json({ error: 'Not a client account' });

    const [rows] = await db.query(
      `SELECT p.*, j.job_title, u.first_name AS f_first, u.last_name AS f_last
       FROM pay_maint p
       JOIN applications a ON a.pay_id=p.pay_id
       JOIN jobs j ON a.job_id=j.job_id
       JOIN freelancers f ON a.freelancer_id=f.freelancer_id
       JOIN users u ON f.user_id=u.user_id
       WHERE a.client_id=? ORDER BY p.p_time DESC`,
      [client.client_id]
    );
    res.json(rows);
  } catch (err) { next(err); }
};

module.exports = { createPayment, getPayment, updatePaymentStatus, getClientPayments };
