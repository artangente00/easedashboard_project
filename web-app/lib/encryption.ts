/**
 * Encryption utilities for sensitive data (passwords, credentials)
 * Uses AES-256-GCM for authenticated encryption
 */

import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 16 // 16 bytes for AES
const SALT_LENGTH = 64 // 64 bytes for key derivation
const TAG_LENGTH = 16 // 16 bytes for GCM auth tag
const KEY_LENGTH = 32 // 32 bytes for AES-256

/**
 * Get encryption key from environment variable
 * Falls back to a default key in development (NOT SECURE FOR PRODUCTION)
 */
function getEncryptionKey(): Buffer {
  const key = process.env.CREDENTIALS_ENCRYPTION_KEY
  
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CREDENTIALS_ENCRYPTION_KEY environment variable is required in production')
    }
    // Development fallback - WARNING: Not secure, only for development
    console.warn('⚠️  WARNING: Using default encryption key. Set CREDENTIALS_ENCRYPTION_KEY in production!')
    return crypto.scryptSync('default-dev-key-change-in-production', 'salt', KEY_LENGTH)
  }
  
  // If key is provided as hex string, convert it
  if (key.length === 64) {
    return Buffer.from(key, 'hex')
  }
  
  // Otherwise, derive key from the string
  return crypto.scryptSync(key, 'credentials-salt', KEY_LENGTH)
}

/**
 * Encrypt a plaintext string
 * Returns: iv:salt:tag:encrypted (all hex encoded)
 */
export function encrypt(plaintext: string): string {
  if (!plaintext) return ''
  
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(IV_LENGTH)
  const salt = crypto.randomBytes(SALT_LENGTH)
  
  // Derive a key from the master key and salt
  const derivedKey = crypto.scryptSync(key, salt, KEY_LENGTH)
  
  const cipher = crypto.createCipheriv(ALGORITHM, derivedKey, iv)
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const tag = cipher.getAuthTag()
  
  // Return format: iv:salt:tag:encrypted (all hex)
  return `${iv.toString('hex')}:${salt.toString('hex')}:${tag.toString('hex')}:${encrypted}`
}

/**
 * Decrypt an encrypted string
 * Input format: iv:salt:tag:encrypted (all hex encoded)
 */
export function decrypt(encryptedData: string): string {
  if (!encryptedData) return ''
  
  try {
    const parts = encryptedData.split(':')
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted data format')
    }
    
    const [ivHex, saltHex, tagHex, encrypted] = parts as [string, string, string, string]
    const iv = Buffer.from(ivHex, 'hex')
    const salt = Buffer.from(saltHex, 'hex')
    const tag = Buffer.from(tagHex, 'hex')

    const key = getEncryptionKey()
    const derivedKey = crypto.scryptSync(key, salt, KEY_LENGTH)

    const decipher = crypto.createDecipheriv(ALGORITHM, derivedKey, iv)
    decipher.setAuthTag(tag)

    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    console.error('Decryption error:', error)
    throw new Error('Failed to decrypt data. The encryption key may have changed.')
  }
}

/**
 * Generate a secure random encryption key (for setting up CREDENTIALS_ENCRYPTION_KEY)
 * Run this once and save the output to your .env.local file
 */
export function generateEncryptionKey(): string {
  return crypto.randomBytes(KEY_LENGTH).toString('hex')
}





