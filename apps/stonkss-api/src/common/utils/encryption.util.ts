import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

/**
 * Utility class for encrypting and decrypting sensitive data.
 * Uses AES-256-GCM encryption with a key derived from the environment variable.
 *
 * **SECURITY REQUIREMENTS**:
 * - Set ENCRYPTION_KEY environment variable (32+ character string)
 * - Keep encryption key secret and never commit to version control
 * - Rotate encryption keys periodically in production
 *
 * @example
 * ```typescript
 * const encrypted = await EncryptionUtil.encrypt('my-secret-api-key');
 * const decrypted = await EncryptionUtil.decrypt(encrypted);
 * ```
 */
export class EncryptionUtil {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 16;
  private static readonly SALT_LENGTH = 32;
  private static readonly TAG_LENGTH = 16;
  private static readonly KEY_LENGTH = 32;

  /**
   * Get encryption key from environment variable
   * @throws Error if ENCRYPTION_KEY is not set
   */
  private static getEncryptionKey(): string {
    const key = process.env.ENCRYPTION_KEY;
    if (!key) {
      throw new Error(
        'ENCRYPTION_KEY environment variable is not set. Please set it in your .env file.',
      );
    }
    if (key.length < 32) {
      throw new Error('ENCRYPTION_KEY must be at least 32 characters long.');
    }
    return key;
  }

  /**
   * Get old encryption key from environment variable (used during key rotation)
   * @returns Old key if set, null otherwise
   */
  private static getOldEncryptionKey(): string | null {
    const oldKey = process.env.ENCRYPTION_KEY_OLD;
    if (!oldKey) {
      return null;
    }
    if (oldKey.length < 32) {
      console.warn('ENCRYPTION_KEY_OLD exists but is too short (< 32 chars), ignoring');
      return null;
    }
    return oldKey;
  }

  /**
   * Derive a cryptographic key from the password using scrypt (synchronous)
   * @param password - Base password/key from environment
   * @param salt - Random salt for key derivation
   * @returns Derived key buffer
   */
  private static deriveKey(password: string, salt: Buffer): Buffer {
    return scryptSync(password, salt, this.KEY_LENGTH) as Buffer;
  }

  /**
   * Encrypt a plaintext string (synchronous for TypeORM compatibility)
   * @param plaintext - The string to encrypt
   * @returns Encrypted string in format: salt:iv:authTag:encryptedData (all hex-encoded)
   */
  static encrypt(plaintext: string): string {
    if (!plaintext) {
      throw new Error('Cannot encrypt empty string');
    }

    const password = this.getEncryptionKey();

    // Generate random salt and IV
    const salt = randomBytes(this.SALT_LENGTH);
    const iv = randomBytes(this.IV_LENGTH);

    // Derive key from password and salt
    const key = this.deriveKey(password, salt);

    // Create cipher and encrypt
    const cipher = createCipheriv(this.ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);

    // Get authentication tag
    const authTag = cipher.getAuthTag();

    // Combine salt:iv:authTag:encrypted (all as hex strings)
    return `${salt.toString('hex')}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Decrypt an encrypted string (synchronous for TypeORM compatibility)
   * Supports dual-key decryption: tries current key first, falls back to old key
   * This enables zero-downtime key rotation
   * 
   * @param encryptedData - Encrypted string in format: salt:iv:authTag:encryptedData
   * @returns Decrypted plaintext string
   */
  static decrypt(encryptedData: string): string {
    if (!encryptedData) {
      throw new Error('Cannot decrypt empty string');
    }

    // Split the encrypted data
    const parts = encryptedData.split(':');
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted data format');
    }

    const [saltHex, ivHex, authTagHex, encryptedHex] = parts;

    // Convert hex strings back to buffers
    const salt = Buffer.from(saltHex, 'hex');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');

    // Try current key first
    const currentKey = this.getEncryptionKey();
    try {
      return this.decryptWithKey(currentKey, salt, iv, authTag, encrypted);
    } catch (error) {
      // If decryption fails and we have an old key, try it
      const oldKey = this.getOldEncryptionKey();
      if (oldKey) {
        try {
          const result = this.decryptWithKey(oldKey, salt, iv, authTag, encrypted);
          console.log('⚠️  Decrypted with ENCRYPTION_KEY_OLD - data should be re-encrypted with new key');
          return result;
        } catch (oldKeyError) {
          // Both keys failed, throw original error
          throw error;
        }
      }
      // No old key or old key also failed
      throw error;
    }
  }

  /**
   * Decrypt with a specific key (internal helper)
   * @param password - Encryption password/key
   * @param salt - Salt buffer
   * @param iv - IV buffer  
   * @param authTag - Authentication tag buffer
   * @param encrypted - Encrypted data buffer
   * @returns Decrypted plaintext string
   */
  private static decryptWithKey(
    password: string,
    salt: Buffer,
    iv: Buffer,
    authTag: Buffer,
    encrypted: Buffer,
  ): string {
    // Derive the key
    const key = this.deriveKey(password, salt);

    // Create decipher and decrypt
    const decipher = createDecipheriv(this.ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

    return decrypted.toString('utf8');
  }

  /**
   * Check if a string appears to be encrypted (has the correct format)
   * @param data - String to check
   * @returns True if string matches encrypted format
   */
  static isEncrypted(data: string): boolean {
    if (!data) return false;
    const parts = data.split(':');
    return parts.length === 4 && parts.every((part) => /^[0-9a-f]+$/i.test(part));
  }
}
