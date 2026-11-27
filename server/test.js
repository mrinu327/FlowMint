import assert from 'node:assert';
import { runBenchmark } from './benchmark.js';
import { db } from './db.js';
import { reconcileItemStock } from './services/stockService.js';

console.log('--- RUNNING AUTOMATED UNIT & RECONCILIATION TESTS ---');

// 1. Run Benchmark suite
const benchmarkResult = runBenchmark();
assert.strictEqual(benchmarkResult.passedAll, true, 'Benchmark verification failed');

// 2. Reconcile all item stocks against the ledger
const items = db.prepare('SELECT id, code, current_stock FROM inventory_items').all();
for (const item of items) {
  const reconciled = reconcileItemStock(item.id);
  assert.strictEqual(reconciled, item.current_stock, `Ledger reconciliation mismatch for item ${item.code}`);
  console.log(`Reconciled stock for ${item.code}: ${reconciled} matches ledger.`);
}

console.log('✅ ALL UNIT & RECONCILIATION TESTS PASSED!');
