import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
const ctx=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array});
vm.runInContext(readFileSync('js/backup-crypto.js','utf8'),ctx);
test('Encrypted backup round trip and rejection of incorrect passwords and tampering',async()=>{
 const data={tasks:['synthetic'],finance:{balance:123}};
 const password='synthetic-password-123';
 const encrypted=await ctx.encryptAdventureBackup(data,password);
 assert.equal(JSON.stringify(encrypted).includes('synthetic'),false);
 assert.equal(JSON.stringify(await ctx.decryptAdventureBackup(encrypted,password)),JSON.stringify(data));
 await assert.rejects(ctx.decryptAdventureBackup(encrypted,'incorrect-password'));
 encrypted.ciphertext[0]^=1;
 await assert.rejects(ctx.decryptAdventureBackup(encrypted,password));
});
test('Reject weak passwords and malformed envelopes',async()=>{
 await assert.rejects(ctx.encryptAdventureBackup({},'1234'));
 await assert.rejects(ctx.decryptAdventureBackup({format:'adventure-encrypted',version:1},'anything'));
});
