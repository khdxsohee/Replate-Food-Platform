CREATE DATABASE IF NOT EXISTS replate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE replate;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role ENUM('donor','ngo','admin') NOT NULL DEFAULT 'donor',
  org_name VARCHAR(140),
  approved TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  category ENUM('cooked','packaged','produce','bakery','dairy','other') NOT NULL DEFAULT 'other',
  quantity DECIMAL(8,2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'kg',
  serves_approx INT,
  pickup_address VARCHAR(255) NOT NULL,
  city VARCHAR(80) NOT NULL,
  contact_phone VARCHAR(20),
  expires_at DATETIME NOT NULL,
  status ENUM('open','claimed','completed','cancelled') NOT NULL DEFAULT 'open',
  claimed_by INT NULL,
  claimed_at DATETIME NULL,
  completed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_donor FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_claimer FOREIGN KEY (claimed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_donations_status ON donations(status);
CREATE INDEX idx_donations_expires ON donations(expires_at);