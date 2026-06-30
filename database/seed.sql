-- ============================================================
-- SEED DATA — FREELANCE MARKETPLACE
-- ============================================================
USE freelance_marketplace;

-- Admin user (password: Admin@123)
INSERT INTO users (first_name, last_name, email, nationality, password, username, role) VALUES
('Admin', 'System', 'admin@freelancemarket.com', 'Egyptian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin_system', 'admin'),
-- Clients (password: Pass@123 for all)
('Ahmed', 'Hassan', 'ahmed.hassan@client.com', 'Egyptian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ahmed_hassan', 'client'),
('Sara', 'Mohamed', 'sara.mohamed@client.com', 'Egyptian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'sara_mohamed', 'client'),
('Omar', 'Ali', 'omar.ali@client.com', 'Saudi', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'omar_ali', 'client'),
('Fatima', 'Khalil', 'fatima.khalil@client.com', 'Emirati', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'fatima_khalil', 'client'),
('John', 'Smith', 'john.smith@client.com', 'American', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'john_smith', 'client'),
-- Freelancers (password: Pass@123 for all)
('Mohamed', 'Youssef', 'mohamed.youssef@free.com', 'Egyptian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mohamed_dev', 'freelancer'),
('Layla', 'Ibrahim', 'layla.ibrahim@free.com', 'Lebanese', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'layla_design', 'freelancer'),
('Karim', 'Mansour', 'karim.mansour@free.com', 'Egyptian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'karim_dev', 'freelancer'),
('Nour', 'Saleh', 'nour.saleh@free.com', 'Jordanian', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'nour_ui', 'freelancer'),
('Alex', 'Johnson', 'alex.johnson@free.com', 'British', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'alex_js', 'freelancer');

-- NOTE: password hash above is for "password" (bcrypt). In production use proper hashes.
-- For seed demo: admin login = admin@freelancemarket.com / password
-- Client demo: ahmed.hassan@client.com / password
-- Freelancer demo: mohamed.youssef@free.com / password

INSERT INTO clients (user_id) VALUES (2),(3),(4),(5),(6);
INSERT INTO freelancers (user_id, experience) VALUES
(7, '5 years in Full Stack Web Development specializing in React and Node.js'),
(8, '4 years in UI/UX Design and Graphic Design using Figma and Adobe Suite'),
(9, '3 years in Backend Development with Python and Django'),
(10, '6 years in Mobile App Development (iOS and Android)'),
(11, '7 years in JavaScript, TypeScript, and modern frontend frameworks');

INSERT INTO jobs (client_id, job_title, description, status, deadline, budget) VALUES
(1, 'E-Commerce Website Development', 'We need a full-stack e-commerce platform with product management, cart, and payment integration using Stripe. Must be responsive and SEO-optimized.', 'open', '2026-06-30', 5000.00),
(2, 'Mobile App UI Design', 'Design a modern and clean UI for our food delivery mobile app. Need wireframes, prototypes, and final Figma files.', 'open', '2026-06-15', 2500.00),
(3, 'REST API Development', 'Build a RESTful API for our SaaS platform with authentication, rate limiting, and comprehensive documentation.', 'in_progress', '2026-05-31', 3500.00),
(4, 'React Dashboard', 'Create an analytics dashboard with charts, data tables, and export functionality using React and TypeScript.', 'completed', '2026-04-30', 4000.00),
(5, 'WordPress Plugin Development', 'Develop a custom WordPress plugin for membership management with subscription billing.', 'open', '2026-07-15', 1800.00),
(1, 'Python Data Analysis Script', 'Write a Python script that processes CSV data and generates visual reports with matplotlib.', 'open', '2026-05-20', 800.00);

INSERT INTO job_required_skills (required_skill, job_id) VALUES
('React', 1), ('Node.js', 1), ('MySQL', 1), ('Stripe API', 1),
('Figma', 2), ('UI/UX Design', 2), ('Prototyping', 2),
('Node.js', 3), ('Express.js', 3), ('API Design', 3), ('MongoDB', 3),
('React', 4), ('TypeScript', 4), ('ECharts', 4),
('PHP', 5), ('WordPress', 5), ('MySQL', 5),
('Python', 6), ('Data Analysis', 6), ('Matplotlib', 6);

INSERT INTO freelancer_skills (skill, freelancer_id) VALUES
('React', 1), ('Node.js', 1), ('MySQL', 1), ('TypeScript', 1), ('Express.js', 1),
('Figma', 2), ('UI/UX Design', 2), ('Prototyping', 2), ('Adobe XD', 2), ('Illustrator', 2),
('Python', 3), ('Django', 3), ('API Design', 3), ('MongoDB', 3), ('PostgreSQL', 3),
('React Native', 4), ('iOS', 4), ('Android', 4), ('Flutter', 4), ('Swift', 4),
('JavaScript', 5), ('TypeScript', 5), ('React', 5), ('Vue.js', 5), ('ECharts', 5);

INSERT INTO pay_maint (p_time, p_status, pay_method, amount, comm_amount) VALUES
('2026-04-15 10:30:00', 'completed', 'credit_card', 4000.00, 400.00),
('2026-04-20 14:15:00', 'completed', 'paypal', 3500.00, 350.00);

INSERT INTO applications (client_id, freelancer_id, job_id, pay_id, status) VALUES
(4, 5, 4, 1, 'accepted'),
(3, 1, 3, 2, 'accepted'),
(1, 1, 1, NULL, 'pending'),
(1, 3, 1, NULL, 'pending'),
(2, 2, 2, NULL, 'pending'),
(5, 1, 5, NULL, 'rejected');

INSERT INTO ratings (client_id, freelancer_id, comment, rating_date, stars) VALUES
(4, 5, 'Excellent work on the React dashboard! Delivered on time and exceeded expectations.', '2026-04-28', 5),
(3, 1, 'Great API development skills. Clean code and well-documented.', '2026-04-25', 4);
