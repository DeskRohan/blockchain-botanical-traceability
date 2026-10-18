/**
 * Cryptographic utilities for canonical SHA-256 hash generation and verification
 * Compatible with Ethereum Sepolia smart contract storage format (bytes32 / 0x...)
 */

export async function computeCanonicalSha256(data: Record<string, any>): Promise<{ hash: string; canonicalJson: string }> {
  // Sort keys alphabetically for deterministic canonical JSON
  const orderedObj: Record<string, any> = {};
  Object.keys(data).sort().forEach(key => {
    if (data[key] !== undefined && data[key] !== null) {
      orderedObj[key] = data[key];
    }
  });

  const canonicalJson = JSON.stringify(orderedObj);
  const msgBuffer = new TextEncoder().encode(canonicalJson);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return { hash: hashHex, canonicalJson };
}

export function generateRandomTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function generateRandomWallet(): string {
  const chars = '0123456789abcdef';
  let addr = '0x';
  for (let i = 0; i < 40; i++) {
    addr += chars[Math.floor(Math.random() * chars.length)];
  }
  return addr;
}
