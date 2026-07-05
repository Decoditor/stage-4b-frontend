function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// --- Padding functions for AES-KW ---
function padToMultipleOf8(buffer) {
  const bytes = new Uint8Array(buffer);
  const remainder = bytes.length % 8;
  if (remainder === 0) return buffer;
  const paddedLength = bytes.length + (8 - remainder);
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  const paddingValue = 8 - remainder;
  for (let i = bytes.length; i < paddedLength; i++) {
    padded[i] = paddingValue;
  }
  return padded.buffer;
}

function unpadData(buffer) {
  const bytes = new Uint8Array(buffer);
  const paddingValue = bytes[bytes.length - 1];
  if (paddingValue > 0 && paddingValue <= 8) {
    return bytes.slice(0, bytes.length - paddingValue).buffer;
  }
  return buffer;
}
// --------------------------------

export async function generateRSAKeyPair() {
  try {
    return await window.crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["encrypt", "decrypt"],
    );
  } catch (error) {
    console.error("Key generation failed:", error);
    throw new Error("Failed to generate encryption keys");
  }
}

export async function exportPublicKey(publicKey) {
  try {
    const exported = await window.crypto.subtle.exportKey("spki", publicKey);
    return arrayBufferToBase64(exported);
  } catch (error) {
    console.error("Export public key failed:", error);
    throw new Error("Failed to export public key");
  }
}

export async function importPublicKey(base64Key) {
  try {
    const keyData = base64ToArrayBuffer(base64Key);
    return await window.crypto.subtle.importKey(
      "spki",
      keyData,
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      true,
      ["encrypt"],
    );
  } catch (error) {
    console.error("Import public key failed:", error);
    throw new Error("Failed to import public key");
  }
}

async function exportPrivateKeyToPKCS8(privateKey) {
  const exported = await window.crypto.subtle.exportKey("pkcs8", privateKey);
  return arrayBufferToBase64(exported);
}

async function importPrivateKeyFromPKCS8(base64Key) {
  const keyData = base64ToArrayBuffer(base64Key);
  return await window.crypto.subtle.importKey(
    "pkcs8",
    keyData,
    {
      name: "RSA-OAEP",
      hash: "SHA-256",
    },
    true,
    ["decrypt"],
  );
}

async function deriveWrappingKey(password, salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    {
      name: "AES-KW",
      length: 256,
    },
    true,
    ["wrapKey", "unwrapKey"],
  );
}

export async function encryptPrivateKeyWithPassword(privateKey, password) {
  try {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const saltBase64 = arrayBufferToBase64(salt);
    const wrappingKey = await deriveWrappingKey(password, salt);
    const privateKeyBase64 = await exportPrivateKeyToPKCS8(privateKey);
    const privateKeyData = base64ToArrayBuffer(privateKeyBase64);
    // Pad the key data before wrapping
    const paddedKeyData = padToMultipleOf8(privateKeyData);
    const wrappedKey = await window.crypto.subtle.wrapKey(
      "raw",
      await window.crypto.subtle.importKey(
        "raw",
        paddedKeyData,
        { name: "AES-KW" },
        true,
        ["wrapKey"],
      ),
      wrappingKey,
      "AES-KW",
    );
    return {
      salt: saltBase64,
      wrappedKey: arrayBufferToBase64(wrappedKey),
    };
  } catch (error) {
    console.error("Encrypt private key failed:", error);
    throw new Error("Failed to encrypt private key: " + error.message);
  }
}

export async function decryptPrivateKeyWithPassword(
  encryptedPackage,
  password,
) {
  try {
    const { salt, wrappedKey } = encryptedPackage;
    const wrappingKey = await deriveWrappingKey(
      password,
      base64ToArrayBuffer(salt),
    );
    const unwrappedPaddedKey = await window.crypto.subtle.unwrapKey(
      "raw",
      base64ToArrayBuffer(wrappedKey),
      wrappingKey,
      "AES-KW",
      { name: "AES-KW" },
      true,
      ["unwrapKey"],
    );
    const paddedKeyData = await window.crypto.subtle.exportKey(
      "raw",
      unwrappedPaddedKey,
    );
    // Remove the padding after unwrapping
    const privateKeyData = unpadData(paddedKeyData);
    const privateKeyBase64 = arrayBufferToBase64(privateKeyData);
    return await importPrivateKeyFromPKCS8(privateKeyBase64);
  } catch (error) {
    console.error("Decrypt private key failed:", error);
    throw new Error("Failed to decrypt private key: " + error.message);
  }
}

// --- Message encryption functions remain the same ---
export async function encryptMessage(
  messageText,
  recipientPublicKey,
  ownPublicKey,
) {
  try {
    const aesKey = await window.crypto.subtle.generateKey(
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["encrypt", "decrypt"],
    );
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const ciphertext = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      aesKey,
      encoder.encode(messageText),
    );
    const rawAesKey = await window.crypto.subtle.exportKey("raw", aesKey);
    const encryptedKey = await window.crypto.subtle.encrypt(
      { name: "RSA-OAEP" },
      recipientPublicKey,
      rawAesKey,
    );
    const encryptedKeyForSelf = await window.crypto.subtle.encrypt(
      { name: "RSA-OAEP" },
      ownPublicKey,
      rawAesKey,
    );
    return {
      ciphertext: arrayBufferToBase64(ciphertext),
      iv: arrayBufferToBase64(iv),
      encryptedKey: arrayBufferToBase64(encryptedKey),
      encryptedKeyForSelf: arrayBufferToBase64(encryptedKeyForSelf),
    };
  } catch (error) {
    console.error("Message encryption failed:", error);
    throw new Error("Failed to encrypt message");
  }
}

export async function decryptMessage(payload, privateKey) {
  try {
    const { ciphertext, iv, encryptedKey, encryptedKeyForSelf } = payload;
    const keyToUse = encryptedKeyForSelf || encryptedKey;
    const encryptedKeyBuffer = base64ToArrayBuffer(keyToUse);
    const aesKeyBuffer = await window.crypto.subtle.decrypt(
      { name: "RSA-OAEP" },
      privateKey,
      encryptedKeyBuffer,
    );
    const aesKey = await window.crypto.subtle.importKey(
      "raw",
      aesKeyBuffer,
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["decrypt"],
    );
    const ivBuffer = base64ToArrayBuffer(iv);
    const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBuffer },
      aesKey,
      ciphertextBuffer,
    );
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error("Message decryption failed:", error);
    throw new Error("Failed to decrypt message");
  }
}

export function storeEncryptedPrivateKey(userId, encryptedPackage) {
  localStorage.setItem(
    `whisperbox_${userId}_private_key`,
    JSON.stringify(encryptedPackage),
  );
}

export function getEncryptedPrivateKey(userId) {
  const data = localStorage.getItem(`whisperbox_${userId}_private_key`);
  return data ? JSON.parse(data) : null;
}
