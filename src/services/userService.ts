import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { getDatabase } from '../config/database';
import logger from '../middleware/logger';

export interface CreateUserInput {
  email: string;
  password: string;
}

export interface UpdateUserInput {
  email?: string;
  password?: string;
}

export class UserService {
  /**
   * Create a new user with email and password
   */
  async createUser(input: CreateUserInput): Promise<User> {
    try {
      const db = getDatabase();

      // Check if user already exists
      const existingUser = await db('users').where('email', input.email).first();
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(input.password, 10);

      // Create user
      const [user] = await db('users')
        .insert({
          email: input.email,
          passwordHash: passwordHash,
        })
        .returning('*');

      logger.info(`User created: ${input.email}`);
      return user;
    } catch (error) {
      logger.error('Failed to create user:', error);
      throw error;
    }
  }

  /**
   * Get user by ID with extensions
   */
  async getUserById(userId: string): Promise<User | undefined> {
    try {
      const user = await User.query().findById(userId).withGraphFetched('extensions');
      return user;
    } catch (error) {
      logger.error('Failed to get user:', error);
      throw error;
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const user = await User.query().where('email', email).first();
      return user;
    } catch (error) {
      logger.error('Failed to get user by email:', error);
      throw error;
    }
  }

  /**
   * Get all users
   */
  async getAllUsers(limit: number = 100, offset: number = 0): Promise<{ users: User[]; total: number }> {
    try {
      const users = await User.query().limit(limit).offset(offset);
      const totalResult = await User.query().count('* as total').first();
      const total = (totalResult as any)?.total || 0;

      return { users, total };
    } catch (error) {
      logger.error('Failed to get all users:', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(userId: string, input: UpdateUserInput): Promise<User | undefined> {
    try {
      const db = getDatabase();

      const updateData: Record<string, string> = {};

      if (input.email) {
        // Check if email is already taken
        const existingUser = await db('users')
          .where('email', input.email)
          .whereNot('id', userId)
          .first();
        if (existingUser) {
          throw new Error('Email is already taken');
        }
        updateData.email = input.email;
      }

      if (input.password) {
        updateData.passwordHash = await bcrypt.hash(input.password, 10);
      }

      if (Object.keys(updateData).length === 0) {
        return await this.getUserById(userId);
      }

      const [user] = await db('users').where('id', userId).update(updateData).returning('*');

      logger.info(`User updated: ${userId}`);
      return user;
    } catch (error) {
      logger.error('Failed to update user:', error);
      throw error;
    }
  }

  /**
   * Delete user and associated extensions
   */
  async deleteUser(userId: string): Promise<void> {
    try {
      const db = getDatabase();

      // Delete user (CASCADE will delete extensions and calls)
      await db('users').where('id', userId).delete();

      logger.info(`User deleted: ${userId}`);
    } catch (error) {
      logger.error('Failed to delete user:', error);
      throw error;
    }
  }

  /**
   * Verify password
   */
  async verifyPassword(userId: string, password: string): Promise<boolean> {
    try {
      const user = await this.getUserById(userId);
      if (!user) {
        return false;
      }

      return await bcrypt.compare(password, user.passwordHash);
    } catch (error) {
      logger.error('Failed to verify password:', error);
      return false;
    }
  }
}

export const userService = new UserService();
