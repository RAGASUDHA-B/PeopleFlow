const app = require('./app');
const db = require('./config/database');

const port = Number(process.env.PORT || 4000);

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is required');
    process.exit(1);
  }
  await db.query('SELECT 1');
  app.listen(port, '0.0.0.0', () => console.log(`PeopleFlow API listening on port ${port}`));
}

start().catch(error => {
  console.error('Failed to start PeopleFlow API', error);
  process.exit(1);
});

