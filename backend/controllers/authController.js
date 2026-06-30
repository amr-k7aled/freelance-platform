const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');

const register = async (req, res, next) => {
  try {
    const { first_name, last_name, email, password, username, nationality, role } = req.body;
    if (!first_name || !last_name || !email || !password || !username || !role)
      return res.status(400).json({ error: 'All fields required' });
    if (!['client','freelancer'].includes(role))
      return res.status(400).json({ error: 'Role must be client or freelancer' });

    const [[existing]] = await db.query('SELECT user_id FROM users WHERE email=? OR username=?', [email, username]);
    if (existing) return res.status(409).json({ error: 'Email or username already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (first_name,last_name,email,nationality,password,username,role) VALUES (?,?,?,?,?,?,?)',
      [first_name, last_name, email, nationality || null, hashed, username, role]
    );
    const userId = result.insertId;

    if (role === 'client')
      await db.query('INSERT INTO clients (user_id) VALUES (?)', [userId]);
    else
      await db.query('INSERT INTO freelancers (user_id, experience) VALUES (?,?)', [userId, req.body.experience || '']);

    // FIX #2: return a full `user` object matching what login returns
    // so that frontend can call auth.login(res.token, res.user) correctly
    let roleId = null;
    if (role === 'client') {
      const [[c]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [userId]);
      roleId = c?.client_id;
    } else {
      const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [userId]);
      roleId = f?.freelancer_id;
    }
    const token = jwt.sign({ user_id: userId, role, username, role_id: roleId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.status(201).json({
      message: 'Account created',
      token,
      role,
      user: { user_id: userId, role, username, first_name, last_name, role_id: roleId },
    });
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const [[user]] = await db.query('SELECT * FROM users WHERE email=?', [email]);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    // Get role-specific ID
    let roleId = null;
    if (user.role === 'client') {
      const [[c]] = await db.query('SELECT client_id FROM clients WHERE user_id=?', [user.user_id]);
      roleId = c?.client_id;
    } else if (user.role === 'freelancer') {
      const [[f]] = await db.query('SELECT freelancer_id FROM freelancers WHERE user_id=?', [user.user_id]);
      roleId = f?.freelancer_id;
    }

    const token = jwt.sign({ user_id: user.user_id, role: user.role, username: user.username, role_id: roleId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({
      message: 'Login successful',
      token,
      user: { user_id: user.user_id, role: user.role, username: user.username, first_name: user.first_name, last_name: user.last_name, role_id: roleId }
    });
  } catch (err) { next(err); }
};

const getProfile = async (req, res, next) => {
  try {
    const [[user]] = await db.query(
      'SELECT user_id,first_name,last_name,email,nationality,username,role,created_at FROM users WHERE user_id=?',
      [req.params.id]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { first_name, last_name, nationality, experience } = req.body;
    const uid = req.params.id;
    if (String(req.user.user_id) !== String(uid) && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    await db.query('UPDATE users SET first_name=?,last_name=?,nationality=? WHERE user_id=?', [first_name, last_name, nationality, uid]);
    if (req.user.role === 'freelancer' && experience !== undefined) {
      await db.query('UPDATE freelancers SET experience=? WHERE user_id=?', [experience, uid]);
    }
    res.json({ message: 'Profile updated' });
  } catch (err) { next(err); }
};

module.exports = { register, login, getProfile, updateProfile };
