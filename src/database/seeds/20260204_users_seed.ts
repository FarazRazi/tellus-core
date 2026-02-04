import { Knex } from 'knex';
import bcrypt from 'bcryptjs';

export async function seed(knex: Knex): Promise<void> {
  // Clear existing users (careful in production)
  await knex('users').del();

  const adminPassword = 'AdminPass123!';
  const userPassword = 'UserPass123!';

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(userPassword, 10);

  await knex('users').insert([
    {
      email: 'admin@example.com',
      password_hash: adminHash,
      role: 'admin',
    },
    {
      email: 'user@example.com',
      password_hash: userHash,
      role: 'user',
    },
  ]);
}
