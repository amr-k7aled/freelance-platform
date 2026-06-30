-- ============================================================
-- FREELANCE MARKETPLACE — DATABASE SCHEMA
-- Fixed: DATE DEFAULT expression, added performance indexes
-- ============================================================
CREATE DATABASE IF NOT EXISTS freelance_marketplace
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE freelance_marketplace;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  user_id     INT          AUTO_INCREMENT PRIMARY KEY,
  first_name  VARCHAR(100) NOT NULL,
  last_name   VARCHAR(100) NOT NULL,
  email       VARCHAR(255) NOT NULL UNIQUE,
  nationality VARCHAR(100),
  password    VARCHAR(255) NOT NULL,
  username    VARCHAR(100) NOT NULL UNIQUE,
  role        ENUM('admin','client','freelancer') NOT NULL DEFAULT 'client',
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
);

-- ── Clients ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clients (
  client_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id   INT NOT NULL UNIQUE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ── Freelancers ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS freelancers (
  freelancer_id INT  AUTO_INCREMENT PRIMARY KEY,
  user_id       INT  NOT NULL UNIQUE,
  experience    TEXT,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ── Jobs ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
  job_id      INT           AUTO_INCREMENT PRIMARY KEY,
  client_id   INT           NOT NULL,
  job_title   VARCHAR(255)  NOT NULL,
  description TEXT,
  status      ENUM('open','in_progress','completed','cancelled') NOT NULL DEFAULT 'open',
  deadline    DATE,
  budget      DECIMAL(12,2),
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(client_id) ON DELETE CASCADE,
  INDEX idx_jobs_status    (status),
  INDEX idx_jobs_client_id (client_id),
  INDEX idx_jobs_created   (created_at)
);

-- ── Job Required Skills ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS job_required_skills (
  required_skill VARCHAR(100) NOT NULL,
  job_id         INT          NOT NULL,
  PRIMARY KEY (required_skill, job_id),
  FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
  INDEX idx_jrs_job_id (job_id)
);

-- ── Freelancer Skills ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS freelancer_skills (
  skill         VARCHAR(100) NOT NULL,
  freelancer_id INT          NOT NULL,
  PRIMARY KEY (skill, freelancer_id),
  FOREIGN KEY (freelancer_id) REFERENCES freelancers(freelancer_id) ON DELETE CASCADE,
  INDEX idx_fs_freelancer_id (freelancer_id)
);

-- ── Payments ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pay_maint (
  pay_id      INT          AUTO_INCREMENT PRIMARY KEY,
  p_time      DATETIME     DEFAULT CURRENT_TIMESTAMP,
  p_status    ENUM('pending','completed','failed') NOT NULL DEFAULT 'pending',
  pay_method  VARCHAR(50),
  amount      DECIMAL(12,2),
  comm_amount DECIMAL(12,2),
  INDEX idx_pay_status (p_status)
);

-- ── Applications ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS applications (
  application_id INT  AUTO_INCREMENT PRIMARY KEY,
  client_id      INT  NOT NULL,
  freelancer_id  INT  NOT NULL,
  job_id         INT  NOT NULL,
  pay_id         INT,
  status         ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id)     REFERENCES clients(client_id)      ON DELETE CASCADE,
  FOREIGN KEY (freelancer_id) REFERENCES freelancers(freelancer_id) ON DELETE CASCADE,
  FOREIGN KEY (job_id)        REFERENCES jobs(job_id)             ON DELETE CASCADE,
  FOREIGN KEY (pay_id)        REFERENCES pay_maint(pay_id)        ON DELETE SET NULL,
  INDEX idx_app_freelancer  (freelancer_id),
  INDEX idx_app_job         (job_id),
  INDEX idx_app_client      (client_id),
  INDEX idx_app_status      (status),
  -- FIX #7: prevent duplicate applications (one per freelancer per job)
  UNIQUE KEY uq_freelancer_job (freelancer_id, job_id)
);

-- ── Ratings ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ratings (
  rating_id     INT      AUTO_INCREMENT PRIMARY KEY,
  client_id     INT      NOT NULL,
  freelancer_id INT      NOT NULL,
  comment       TEXT,
  -- FIX #8: removed parentheses from DEFAULT — compatible with all MySQL 8.x
  rating_date   DATE     NOT NULL DEFAULT '2000-01-01',
  stars         TINYINT  NOT NULL CHECK (stars BETWEEN 1 AND 5),
  FOREIGN KEY (client_id)     REFERENCES clients(client_id)      ON DELETE CASCADE,
  FOREIGN KEY (freelancer_id) REFERENCES freelancers(freelancer_id) ON DELETE CASCADE,
  INDEX idx_rat_freelancer (freelancer_id),
  -- One rating per client-freelancer pair
  UNIQUE KEY uq_client_freelancer (client_id, freelancer_id)
);
