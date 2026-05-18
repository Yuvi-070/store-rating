const mysql = require('mysql2/promise');
require('dotenv').config();

const urlStr = process.env.DATABASE_URL;

let pool;
try {
  const url = new URL(urlStr);
  const config = {
    host: url.hostname || 'localhost',
    port: url.port ? parseInt(url.port) : 3306,
    user: url.username || 'root',
    password: url.password || '',
    database: url.pathname ? url.pathname.replace(/^\//, '') : 'store-rating',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };
  pool = mysql.createPool(config);
  console.log('MySQL Connection Pool created successfully.');
} catch (err) {
  console.error('Failed to parse DATABASE_URL. Falling back to default MySQL settings...', err);
  pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'store-rating',
    connectionLimit: 10
  });
}

async function initDatabase() {
  const connection = await pool.getConnection();
  try {
    console.log('Checking database table structures...');
    
    // Create User Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`User\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`email\` VARCHAR(255) UNIQUE NOT NULL,
        \`password\` VARCHAR(255) NOT NULL,
        \`address\` VARCHAR(400) NULL,
        \`role\` VARCHAR(50) DEFAULT 'NORMAL',
        \`createdAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB;
    `);

    // Create Store Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`Store\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`email\` VARCHAR(255) UNIQUE NOT NULL,
        \`address\` VARCHAR(400) NOT NULL,
        \`rating\` DOUBLE DEFAULT 0.0,
        \`ownerId\` INT UNIQUE NULL,
        \`createdAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        CONSTRAINT \`Store_ownerId_fkey\` FOREIGN KEY (\`ownerId\`) REFERENCES \`User\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Create Rating Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`Rating\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`score\` INT NOT NULL,
        \`userId\` INT NOT NULL,
        \`storeId\` INT NOT NULL,
        \`createdAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        CONSTRAINT \`Rating_userId_fkey\` FOREIGN KEY (\`userId\`) REFERENCES \`User\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`Rating_storeId_fkey\` FOREIGN KEY (\`storeId\`) REFERENCES \`Store\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        UNIQUE KEY \`unique_user_store\` (\`userId\`, \`storeId\`)
      ) ENGINE=InnoDB;
    `);

    console.log('MySQL Database verified & tables are active.');
  } catch (err) {
    console.error('Error verifying database tables:', err);
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  initDatabase
};
