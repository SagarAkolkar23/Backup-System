import argon2 from "argon2"
import { pool } from "../../../config/db.js";
import generateAccessToken from "../helpers/generateAccessToken.js";


export const register = async (req, res) => {
  const { name, email, password } = req.body;

  let client;

  try {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    client = await pool.connect();

    await client.query("BEGIN");

    // 1. Create user
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    );

    const user = userResult.rows[0];

    // 2. Create user's ROOT folder
    const rootResult = await client.query(
      `INSERT INTO items (
         user_id,
         created_by,
         parent_id,
         name,
         type
       )
       VALUES ($1, $1, NULL, 'ROOT', 'folder')
       RETURNING id, name, type, created_at`,
      [user.id],
    );

    const rootFolder = rootResult.rows[0];

    // 3. Generate access token
    const accessToken = generateAccessToken(user.id);

    // 4. Commit transaction
    await client.query("COMMIT");

    return res.status(201).json({
      message: "Account created successfully",
      user,
      rootFolder,
      accessToken,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Something went wrong during registration",
    });
  } finally {
    client?.release();
  }
};


export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      `SELECT id, name, email, password_hash, is_active
       FROM users
       WHERE LOWER(email) = $1`,
      [email],
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        message: "This account is inactive",
      });
    }

    const passwordMatches = await argon2.verify(user.password_hash, password);

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const accessToken = generateAccessToken(user.id);

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Something went wrong during login",
    });
  }
};

export const logout = async (req, res) => {
  return res.status(200).json({
    message: "Logged out successfully",
  });
};


