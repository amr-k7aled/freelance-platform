// ============================================================
// SEED SCRIPT — Fixed: bcrypt → bcryptjs
// Run: node scripts/seed.js
// ============================================================
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');   // FIX #1: was 'bcrypt'
const db     = require('../config/db');

async function seed() {
  console.log('🌱 Starting seed...');
  const pass = await bcrypt.hash('password', 10);

  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const t of ['ratings','applications','pay_maint','freelancer_skills','job_required_skills','jobs','freelancers','clients','users']) {
    await db.query(`DELETE FROM ${t}`);
    if (['users','clients','freelancers','jobs','pay_maint','applications','ratings'].includes(t))
      await db.query(`ALTER TABLE ${t} AUTO_INCREMENT=1`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  console.log('✅ Tables cleared');

  const users = [
    ['Admin','System','admin@freelancemarket.com','Egyptian',pass,'admin_system','admin'],
    ['Ahmed','Hassan','ahmed.hassan@client.com','Egyptian',pass,'ahmed_hassan','client'],
    ['Sara','Mohamed','sara.mohamed@client.com','Egyptian',pass,'sara_mohamed','client'],
    ['Omar','Ali','omar.ali@client.com','Saudi',pass,'omar_ali','client'],
    ['Fatima','Khalil','fatima.khalil@client.com','Emirati',pass,'fatima_khalil','client'],
    ['John','Smith','john.smith@client.com','American',pass,'john_smith','client'],
    ['Mohamed','Youssef','mohamed.youssef@free.com','Egyptian',pass,'mohamed_dev','freelancer'],
    ['Layla','Ibrahim','layla.ibrahim@free.com','Lebanese',pass,'layla_design','freelancer'],
    ['Karim','Mansour','karim.mansour@free.com','Egyptian',pass,'karim_dev','freelancer'],
    ['Nour','Saleh','nour.saleh@free.com','Jordanian',pass,'nour_ui','freelancer'],
    ['Alex','Johnson','alex.johnson@free.com','British',pass,'alex_js','freelancer'],
  ];
  for (const u of users)
    await db.query('INSERT INTO users (first_name,last_name,email,nationality,password,username,role) VALUES (?,?,?,?,?,?,?)', u);
  console.log('✅ Users inserted');

  for (let i = 2; i <= 6; i++) await db.query('INSERT INTO clients (user_id) VALUES (?)', [i]);
  console.log('✅ Clients inserted');

  const exps = [
    '5 years in Full Stack Web Development specializing in React and Node.js.',
    '4 years in UI/UX Design using Figma and Adobe Suite.',
    '3 years in Backend Development with Python and Django.',
    '6 years in Mobile App Development for iOS and Android.',
    '7 years in JavaScript, TypeScript, and modern frontend frameworks.',
  ];
  for (let i = 0; i < 5; i++)
    await db.query('INSERT INTO freelancers (user_id, experience) VALUES (?,?)', [7+i, exps[i]]);
  console.log('✅ Freelancers inserted');

  const jobs = [
    [1,'E-Commerce Website Development','Full-stack e-commerce platform with Stripe integration.','open','2026-06-30',5000],
    [2,'Mobile App UI Design','Modern UI for a food delivery app with Figma deliverables.','open','2026-06-15',2500],
    [3,'REST API Development','RESTful API with JWT auth and Swagger docs.','in_progress','2026-05-31',3500],
    [4,'React Analytics Dashboard','Interactive dashboard with ECharts and TypeScript.','completed','2026-04-30',4000],
    [5,'WordPress Plugin Development','Custom membership plugin with subscription billing.','open','2026-07-15',1800],
    [1,'Python Data Analysis Script','Process CSV data and generate visual reports.','open','2026-05-20',800],
  ];
  for (const j of jobs)
    await db.query('INSERT INTO jobs (client_id,job_title,description,status,deadline,budget) VALUES (?,?,?,?,?,?)', j);
  console.log('✅ Jobs inserted');

  const jobSkills = [
    [1,['React','Node.js','MySQL','Stripe API']],
    [2,['Figma','UI/UX Design','Prototyping']],
    [3,['Node.js','Express.js','API Design','MongoDB']],
    [4,['React','TypeScript','ECharts']],
    [5,['PHP','WordPress','MySQL']],
    [6,['Python','Data Analysis','Matplotlib']],
  ];
  for (const [jobId, skills] of jobSkills)
    for (const s of skills)
      await db.query('INSERT IGNORE INTO job_required_skills (required_skill,job_id) VALUES (?,?)', [s,jobId]);
  console.log('✅ Job skills inserted');

  const flSkills = [
    [1,['React','Node.js','MySQL','TypeScript','Express.js']],
    [2,['Figma','UI/UX Design','Prototyping','Adobe XD']],
    [3,['Python','Django','API Design','MongoDB','PostgreSQL']],
    [4,['React Native','iOS','Android','Flutter']],
    [5,['JavaScript','TypeScript','React','Vue.js','ECharts']],
  ];
  for (const [flId, skills] of flSkills)
    for (const s of skills)
      await db.query('INSERT IGNORE INTO freelancer_skills (skill,freelancer_id) VALUES (?,?)', [s,flId]);
  console.log('✅ Freelancer skills inserted');

  await db.query("INSERT INTO pay_maint (p_time,p_status,pay_method,amount,comm_amount) VALUES ('2026-04-15 10:30:00','completed','credit_card',4000,400)");
  await db.query("INSERT INTO pay_maint (p_time,p_status,pay_method,amount,comm_amount) VALUES ('2026-04-20 14:15:00','completed','paypal',3500,350)");
  console.log('✅ Payments inserted');

  const apps = [
    [4,5,4,1,'accepted'],
    [3,1,3,2,'accepted'],
    [1,1,1,null,'pending'],
    [1,3,1,null,'pending'],
    [2,2,2,null,'pending'],
    [5,1,5,null,'rejected'],
  ];
  for (const a of apps)
    await db.query('INSERT INTO applications (client_id,freelancer_id,job_id,pay_id,status) VALUES (?,?,?,?,?)', a);
  console.log('✅ Applications inserted');

  await db.query("INSERT INTO ratings (client_id,freelancer_id,comment,rating_date,stars) VALUES (4,5,'Excellent React dashboard! Delivered ahead of schedule.','2026-04-28',5)");
  await db.query("INSERT INTO ratings (client_id,freelancer_id,comment,rating_date,stars) VALUES (3,1,'Great API skills. Clean and well-documented code.','2026-04-25',4)");
  console.log('✅ Ratings inserted');

  console.log('\n🎉 Seed complete!');
  console.log('   Admin:      admin@freelancemarket.com / password');
  console.log('   Client:     ahmed.hassan@client.com / password');
  console.log('   Freelancer: mohamed.youssef@free.com / password');
  process.exit(0);
}

seed().catch(e => { console.error('❌ Seed failed:', e.message); process.exit(1); });
