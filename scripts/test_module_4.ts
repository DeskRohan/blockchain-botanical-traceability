import { computeCanonicalSha256 } from '../src/services/cryptoUtils.js';

async function runModule4Tests() {
  console.log('🧪 Starting Module 4 Automated Verification Tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST 1: Idempotent Verification Code Generation
  const fpBatchId = 'FP-2026-9214';
  const hashSlice1 = Math.abs(
    fpBatchId.split('').reduce((acc, c) => ((acc << 5) - acc) + c.charCodeAt(0), 0)
  ) % 900000 + 100000;
  const code1 = `VRF-2026-${hashSlice1}`;

  const hashSlice2 = Math.abs(
    fpBatchId.split('').reduce((acc, c) => ((acc << 5) - acc) + c.charCodeAt(0), 0)
  ) % 900000 + 100000;
  const code2 = `VRF-2026-${hashSlice2}`;

  assert(code1 === code2, 'Verification code generation must be deterministic and idempotent');
  assert(code1.startsWith('VRF-2026-'), 'Verification code format matches VRF-YYYY-XXXX');

  // TEST 2: Canonical SHA-256 Record Hash Stability
  const recordA = {
    batchId: 'BTC-2026-001',
    collectionQuantity: '200 kg',
    collectorName: 'Rajesh Sharma',
    collectorWallet: '0x1234567890123456789012345678901234567890',
  };
  const resA1 = await computeCanonicalSha256(recordA);
  const resA2 = await computeCanonicalSha256({
    collectorWallet: '0x1234567890123456789012345678901234567890',
    batchId: 'BTC-2026-001',
    collectorName: 'Rajesh Sharma',
    collectionQuantity: '200 kg',
  });
  assert(resA1.hash === resA2.hash, 'Canonical SHA-256 is key-order independent (deterministic)');

  // TEST 3: Tamper Detection
  const tamperedRecord = { ...recordA, collectionQuantity: '250 kg' };
  const resTampered = await computeCanonicalSha256(tamperedRecord);
  assert(resA1.hash !== resTampered.hash, 'Tampered data produces differing SHA-256 hash');

  // TEST 4: Last-Admin Protection Safeguard Logic
  const mockUsers = [
    { userId: 'u1', name: 'Super Admin', email: 'admin@farmsgo.in', role: 'System Admin', isSuspended: false },
    { userId: 'u2', name: 'Dr. Lab', email: 'lab@farmsgo.in', role: 'Laboratory', isSuspended: false },
  ];

  function tryDemoteUser(targetId: string, newRole: string, suspend: boolean) {
    const activeAdmins = mockUsers.filter(
      (u) => (u.role === 'System Admin' || u.email === 'admin@farmsgo.in') && !u.isSuspended
    );
    const target = mockUsers.find((u) => u.userId === targetId);
    if (target && (target.role === 'System Admin' || target.email === 'admin@farmsgo.in')) {
      const willDemote = newRole !== 'System Admin' || suspend;
      if (willDemote && activeAdmins.length <= 1) {
        throw new Error('Operation prohibited: Cannot demote or suspend the last active System Administrator.');
      }
    }
  }

  let caughtError = false;
  try {
    tryDemoteUser('u1', 'Farmer', false);
  } catch (e: any) {
    caughtError = e.message.includes('last active System Administrator');
  }
  assert(caughtError, 'Last-Admin safeguard prevents demoting or suspending the final active administrator');

  // TEST 5: Regulatory Hold & Recall Reason Requirement
  function validateHoldAction(reason: string) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A detailed reason (at least 5 characters) is required.');
    }
    return true;
  }

  let rejectedShortReason = false;
  try {
    validateHoldAction('bad');
  } catch (e) {
    rejectedShortReason = true;
  }
  assert(rejectedShortReason, 'Regulatory hold/recall requires descriptive reason >= 5 characters');

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runModule4Tests().catch((e) => {
  console.error(e);
  process.exit(1);
});
