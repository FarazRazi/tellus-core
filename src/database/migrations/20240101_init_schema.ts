import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    // 1. Users (Tenants/Admins)
    .createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('email').unique().notNullable();
      table.string('password_hash').notNullable();
      table.timestamps(true, true);
    })

    // 2. Extensions (The phone lines)
    .createTable('extensions', (table) => {
      table.increments('id').primary();
      table.string('extension_number', 10).unique().notNullable();
      table.string('sip_password').notNullable();
      table.boolean('is_active').defaultTo(true);
      // Foreign Key -> Users
      table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
      table.timestamps(true, true);
    })

    // 3. Call Detail Records (CDRs) - History
    .createTable('cdrs', (table) => {
      table.increments('id').primary();
      table.string('call_id').unique().notNullable();
      table.string('source_number').nullable();
      table.string('destination_number').nullable();
      table.integer('duration_seconds').defaultTo(0);
      table.string('status').nullable();
      table.timestamp('start_time').defaultTo(knex.fn.now());
      table.timestamp('end_time').nullable();
      // Foreign Key -> Extensions (Who made/received the call?)
      table.integer('extension_id').references('id').inTable('extensions').onDelete('SET NULL');
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema
    .dropTableIfExists('cdrs')
    .dropTableIfExists('extensions')
    .dropTableIfExists('users');
}
