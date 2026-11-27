import { db, runInTransaction, getValidUserId } from '../db.js';
import { recordStockMovement, StockMovementType } from './stockService.js';

export function createProductionRun({
  bomId,
  runDate,
  batchMultiplier = 1.0,
  actualIssues = [], // [{ itemId, actualQty, damagedQty, uom }]
  actualGoodPackets,
  labourCostPaisa = 0,
  powerCostPaisa = 0,
  notes = '',
  userId = null
}) {
  return runInTransaction(() => {
    if (!bomId || Number(bomId) <= 0) {
      throw new Error('Valid BOM ID is required for production run');
    }

    const bom = db.prepare('SELECT * FROM boms WHERE id = ?').get(Number(bomId));
    if (!bom) throw new Error(`BOM with ID ${bomId} not found in database`);

    const product = db.prepare('SELECT id, name FROM inventory_items WHERE id = ?').get(bom.product_id);
    if (!product) throw new Error(`Finished good item with ID ${bom.product_id} not found`);

    const validUserId = getValidUserId(userId, true);

    const bomItems = db.prepare(`
      SELECT bi.*, ii.name, ii.category, ii.unit_cost_paisa
      FROM bom_items bi
      JOIN inventory_items ii ON bi.item_id = ii.id
      WHERE bi.bom_id = ?
    `).all(bom.id);

    const expectedPackets = Math.round(Number(bom.expected_output_packets) * Number(batchMultiplier));
    const actualPackets = Number(actualGoodPackets);

    // Yield variance calculation
    const yieldVariancePct = expectedPackets > 0 
      ? Math.round(((actualPackets - expectedPackets) / expectedPackets) * 10000) / 100
      : 0;
    const yieldVarianceFlagged = Math.abs(yieldVariancePct) > 3.0 ? 1 : 0;

    // Generate sequential Run Number
    const countRow = db.prepare('SELECT COUNT(*) as count FROM production_runs').get();
    const runNumber = `PR-${new Date().getFullYear()}-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

    // Calculate costs and line item variances
    let rawMaterialCostPaisa = 0;
    let packagingCostPaisa = 0;

    const runItemsCalculated = [];

    for (const bi of bomItems) {
      const plannedQty = Math.round(Number(bi.standard_qty) * Number(batchMultiplier) * 1000) / 1000;
      
      // Find matching actual issue submitted
      const issueMatch = actualIssues.find(i => Number(i.itemId) === Number(bi.item_id));
      const actualQty = issueMatch ? Number(issueMatch.actualQty) : plannedQty;
      const damagedQty = (issueMatch && issueMatch.damagedQty) ? Number(issueMatch.damagedQty) : 0;
      const totalQtyConsumed = actualQty + damagedQty;

      // Variance calculation
      let variancePct = 0;
      if (plannedQty > 0) {
        variancePct = Math.round(((actualQty - plannedQty) / plannedQty) * 10000) / 100;
      }
      const varianceFlagged = Math.abs(variancePct) > 3.0 ? 1 : 0;

      // Fetch latest weighted-average unit cost
      const item = db.prepare('SELECT unit_cost_paisa, current_stock FROM inventory_items WHERE id = ?').get(bi.item_id);
      const unitCostPaisa = item ? Number(item.unit_cost_paisa) : Number(bi.unit_cost_paisa);

      const totalCostPaisa = Math.round(totalQtyConsumed * unitCostPaisa);

      if (bi.category === 'RAW_MATERIAL') {
        rawMaterialCostPaisa += totalCostPaisa;
      } else if (bi.category === 'PACKAGING') {
        packagingCostPaisa += totalCostPaisa;
      }

      runItemsCalculated.push({
        itemId: bi.item_id,
        itemCategory: bi.category,
        plannedQty,
        actualQty,
        damagedQty,
        totalQtyConsumed,
        uom: bi.uom,
        variancePct,
        varianceFlagged,
        unitCostPaisa,
        totalCostPaisa
      });
    }

    const totalCostPaisa = rawMaterialCostPaisa + packagingCostPaisa + Number(labourCostPaisa) + Number(powerCostPaisa);
    const costPerPacketPaisa = actualPackets > 0 ? Math.round(totalCostPaisa / actualPackets) : 0;

    // Insert production run
    const insertRun = db.prepare(`
      INSERT INTO production_runs (
        run_number, bom_id, product_id, run_date, batch_multiplier,
        expected_output_packets, actual_good_packets, yield_variance_pct, yield_variance_flagged,
        raw_material_cost_paisa, packaging_cost_paisa, labour_cost_paisa, power_cost_paisa,
        total_cost_paisa, cost_per_packet_paisa, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'POSTED', ?, ?)
    `);

    const runRes = insertRun.run(
      runNumber,
      bom.id,
      bom.product_id,
      runDate || new Date().toISOString().split('T')[0],
      batchMultiplier,
      expectedPackets,
      actualPackets,
      yieldVariancePct,
      yieldVarianceFlagged,
      rawMaterialCostPaisa,
      packagingCostPaisa,
      labourCostPaisa,
      powerCostPaisa,
      totalCostPaisa,
      costPerPacketPaisa,
      notes,
      validUserId
    );
    const runId = Number(runRes.lastInsertRowid);

    // Insert items and execute stock movements
    const insertItemStmt = db.prepare(`
      INSERT INTO production_run_items (
        production_run_id, item_id, item_category, planned_qty, actual_qty,
        damaged_qty, uom, variance_pct, variance_flagged, unit_cost_paisa, total_cost_paisa
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const it of runItemsCalculated) {
      insertItemStmt.run(
        runId,
        it.itemId,
        it.itemCategory,
        it.plannedQty,
        it.actualQty,
        it.damagedQty,
        it.uom,
        it.variancePct,
        it.varianceFlagged,
        it.unitCostPaisa,
        it.totalCostPaisa
      );

      // Stock deduction for raw materials
      if (it.itemCategory === 'RAW_MATERIAL') {
        recordStockMovement({
          itemId: it.itemId,
          movementType: StockMovementType.PRODUCTION_ISSUE,
          qtyChange: -it.actualQty,
          unitCostPaisa: it.unitCostPaisa,
          sourceDocType: 'PRODUCTION_RUN',
          sourceDocId: runId,
          notes: `Production issue for Run ${runNumber} (Variance: ${it.variancePct > 0 ? '+' : ''}${it.variancePct}%)`,
          userId: validUserId
        });
      }

      // Stock deduction for packaging (actual good usage + damaged wastage)
      if (it.itemCategory === 'PACKAGING') {
        recordStockMovement({
          itemId: it.itemId,
          movementType: it.damagedQty > 0 ? StockMovementType.PACKAGING_WASTE : StockMovementType.PRODUCTION_ISSUE,
          qtyChange: -it.totalQtyConsumed,
          unitCostPaisa: it.unitCostPaisa,
          sourceDocType: 'PRODUCTION_RUN',
          sourceDocId: runId,
          notes: `Packaging used for Run ${runNumber} (${it.actualQty} used, ${it.damagedQty} damaged/scrap)`,
          userId: validUserId
        });
      }
    }

    // Stock addition for finished goods output
    recordStockMovement({
      itemId: bom.product_id,
      movementType: StockMovementType.PRODUCTION_OUTPUT,
      qtyChange: actualPackets,
      unitCostPaisa: costPerPacketPaisa,
      sourceDocType: 'PRODUCTION_RUN',
      sourceDocId: runId,
      notes: `Production output for Run ${runNumber} (Yield: ${actualPackets}/${expectedPackets}, ${yieldVariancePct}%)`,
      userId: validUserId
    });

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'POST_PRODUCTION_RUN', 'PRODUCTION_RUN', ?, ?)
    `).run(
      validUserId,
      String(runId),
      JSON.stringify({
        runNumber,
        actualGoodPackets: actualPackets,
        yieldVariancePct,
        yieldVarianceFlagged,
        costPerPacketPaisa,
        totalCostPaisa
      })
    );

    return {
      runId,
      runNumber,
      expectedPackets,
      actualGoodPackets: actualPackets,
      yieldVariancePct,
      yieldVarianceFlagged,
      rawMaterialCostPaisa,
      packagingCostPaisa,
      labourCostPaisa,
      powerCostPaisa,
      totalCostPaisa,
      costPerPacketPaisa
    };
  });
}
