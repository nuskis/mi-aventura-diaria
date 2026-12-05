'use strict';
// Copias portátiles cifradas. La contraseña nunca se almacena.
const backupIterations = 600000;
const backupEncoder = new TextEncoder();
const backupDecoder = new TextDecoder();
async function deriveBackupKey(password, salt) {
  const material = await crypto.subtle.importKey('raw', backupEncoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:backupIterations, hash:'SHA-256'}, material, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
}
async function encryptAdventureBackup(data, password) {
  if (typeof password !== 'string' || password.length < 12) throw Error('Usa una contraseña de al menos 12 caracteres');
  const snapshot = backupEncoder.encode(JSON.stringify(data));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveBackupKey(password, salt);
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, snapshot);
  return {format:'adventure-encrypted',version:1,salt:Array.from(salt),iv:Array.from(iv),ciphertext:Array.from(new Uint8Array(ciphertext))};
}
async function decryptAdventureBackup(envelope,password) {
  const bytes = (value,length) => Array.isArray(value) && (length === undefined || value.length === length) && value.every(n => Number.isInteger(n) && n >= 0 && n <= 255);
  if (envelope?.format !== 'adventure-encrypted' || envelope.version !== 1 || !bytes(envelope.salt,16) || !bytes(envelope.iv,12) || !bytes(envelope.ciphertext) || envelope.ciphertext.length < 16) throw Error('Copia cifrada incompatible');
  const key = await deriveBackupKey(password,Uint8Array.from(envelope.salt));
  const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(envelope.iv)},key,Uint8Array.from(envelope.ciphertext));
  return JSON.parse(backupDecoder.decode(plaintext));
}
