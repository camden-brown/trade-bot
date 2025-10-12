import { ValueTransformer } from 'typeorm';
import { EncryptionUtil } from './encryption.util';

/**
 * TypeORM value transformer that automatically encrypts data before saving to database
 * and decrypts when reading from database.
 *
 * **USAGE**:
 * ```typescript
 * @Column({
 *   type: 'text',
 *   transformer: EncryptedColumnTransformer
 * })
 * apiKey: string;
 * ```
 *
 * **REQUIREMENTS**:
 * - ENCRYPTION_KEY environment variable must be set
 * - Encryption is performed synchronously (blocks event loop)
 * - Consider using queue/worker for bulk encryption operations
 */
export const EncryptedColumnTransformer: ValueTransformer = {
  /**
   * Encrypts the value before saving to database
   * @param value - Plaintext value from entity
   * @returns Encrypted string to store in database
   */
  to(value: string | null | undefined): string | null {
    if (!value) return null;

    try {
      return EncryptionUtil.encrypt(value);
    } catch (error) {
      throw new Error(
        `Failed to encrypt value: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  },

  /**
   * Decrypts the value when reading from database
   * @param value - Encrypted string from database
   * @returns Decrypted plaintext value
   */
  from(value: string | null | undefined): string | null {
    if (!value) return null;

    // If value doesn't look encrypted, return as-is (backward compatibility)
    if (!EncryptionUtil.isEncrypted(value)) {
      console.warn('Attempting to decrypt a value that does not appear to be encrypted');
      return value;
    }

    try {
      return EncryptionUtil.decrypt(value);
    } catch (error) {
      throw new Error(
        `Failed to decrypt value: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  },
};
