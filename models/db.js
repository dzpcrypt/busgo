import 'dotenv/config';
import knex from 'knex';
import knexConfig from '../knexfile.js';

// Một đối tượng db dùng chung cho tất cả các model
const db = knex(knexConfig.development);

export default db;
