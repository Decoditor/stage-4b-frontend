// src/utils/crypto.js

// ========== HELPER FUNCTIONS ==========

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

// ========== KEY MANAGEMENT ==========

export async function generateRSAKeyPair() {
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength: 2048, // Using 2048 for better compatibility
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["encrypt", "decrypt"],
    );
    return keyPair;
  } catch (error) {
    console.error("Key generation failed:", error);
    throw new Error("Failed to generate encryption keys");
  }
}

export async function exportPublicKey(publicKey) {
  const exported = await window.crypto.subtle.exportKey("jwk", publicKey);
  return exported;
}

export async function importPublicKey(jwkPublicKey) {
  return await window.crypto.subtle.importKey(
    "jwk",
    jwkPublicKey,
    {
      name: "RSA-OAEP",
      hash: "SHA-256",
    },
    true,
    ["encrypt"],
  );
}

export async function importPrivateKey(jwkPrivateKey) {
  return await window.crypto.subtle.importKey(
    "jwk",
    jwkPrivateKey,
    {
      name: "RSA-OAEP",
      hash: "SHA-256",
    },
    true,
    ["decrypt"],
  );
}

export async function encryptPrivateKeyWithPassword(privateKeyJwk, password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));

  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  const derivedKey = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    true,
    ["encrypt", "decrypt"],
  );

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const privateKeyString = JSON.stringify(privateKeyJwk);
  const encrypted = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    derivedKey,
    new TextEncoder().encode(privateKeyString),
  );

  return {
    salt: arrayBufferToBase64(salt),
    iv: arrayBufferToBase64(iv),
    encryptedKey: arrayBufferToBase64(encrypted),
  };
}

export async function decryptPrivateKeyWithPassword(
  encryptedPackage,
  password,
) {
  const { salt, iv, encryptedKey } = encryptedPackage;

  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  const derivedKey = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: base64ToArrayBuffer(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    true,
    ["decrypt"],
  );

  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToArrayBuffer(iv),
    },
    derivedKey,
    base64ToArrayBuffer(encryptedKey),
  );

  const privateKeyJwk = JSON.parse(new TextDecoder().decode(decrypted));
  return await importPrivateKey(privateKeyJwk);
}

// ========== ENCRYPTION/DECRYPTION ==========

export async function encryptMessage(messageText, recipientPublicKeyJwk) {
  try {
    console.log("🔐 Starting encryption...");

    // Import recipient's public key
    const publicKey = await importPublicKey(recipientPublicKeyJwk);
    console.log("✅ Public key imported");

    // Generate a random AES key
    const aesKey = await window.crypto.subtle.generateKey(
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["encrypt", "decrypt"],
    );
    console.log("✅ AES key generated");

    // Encrypt the message with AES
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encodedMessage = new TextEncoder().encode(messageText);
    const encryptedMessage = await window.crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      aesKey,
      encodedMessage,
    );
    console.log("✅ Message encrypted with AES");

    // Export and encrypt the AES key with RSA
    const exportedAesKey = await window.crypto.subtle.exportKey("raw", aesKey);
    const encryptedAesKey = await window.crypto.subtle.encrypt(
      {
        name: "RSA-OAEP",
      },
      publicKey,
      exportedAesKey,
    );
    console.log("✅ AES key encrypted with RSA");

    const result = {
      iv: arrayBufferToBase64(iv),
      encryptedAesKey: arrayBufferToBase64(encryptedAesKey),
      encryptedMessage: arrayBufferToBase64(encryptedMessage),
    };

    console.log("✅ Encryption complete");
    return result;
  } catch (error) {
    console.error("Encryption failed:", error);
    throw new Error("Failed to encrypt message: " + error.message);
  }
}

export async function decryptMessage(encryptedPackage, privateKey) {
  try {
    console.log("🔓 Starting decryption...");

    const { iv, encryptedAesKey, encryptedMessage } = encryptedPackage;

    // Decrypt the AES key with RSA private key
    const encryptedAesKeyBuffer = base64ToArrayBuffer(encryptedAesKey);
    const decryptedAesKey = await window.crypto.subtle.decrypt(
      {
        name: "RSA-OAEP",
      },
      privateKey,
      encryptedAesKeyBuffer,
    );
    console.log("✅ AES key decrypted with RSA");

    // Import the AES key
    const aesKey = await window.crypto.subtle.importKey(
      "raw",
      decryptedAesKey,
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["decrypt"],
    );
    console.log("✅ AES key imported");

    // Decrypt the message with AES
    const ivBuffer = base64ToArrayBuffer(iv);
    const encryptedMessageBuffer = base64ToArrayBuffer(encryptedMessage);
    const decryptedMessage = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: ivBuffer,
      },
      aesKey,
      encryptedMessageBuffer,
    );
    console.log("✅ Message decrypted with AES");

    const result = new TextDecoder().decode(decryptedMessage);
    console.log("✅ Decryption complete");
    return result;
  } catch (error) {
    console.error("Decryption failed:", error);
    throw new Error("Failed to decrypt message: ");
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
