import {Pool} from 'pg'
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST ,
  port: process.env.DB_PORT ,
  database: process.env.DB_NAME,
  user: process.env.DB_USER ,
  password: process.env.DB_PASSWORD ,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on("connect", () => {
    console.log("DB connected")
})

pool.on('error', (err) => {
    console.log(`DB connection failed: ${err}`)
    process.exit(-1)
})


export const query = (text, params) => pool.query(text, params);

export const connect = () => pool.connect();

export { pool };

export default {
  query,
  connect,
  pool,
};
