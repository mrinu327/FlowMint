import { db } from '../db.js';

export function getProductionCostingAnalysis(runId = null) {
  let query = `
    SELECT pr.*, b.bom_code, b.batch_size_desc, ii.name as product_name, ii.selling_price_paisa
    FROM production_runs pr
    JOIN boms b ON pr.bom_id = b.id
    JOIN inventory_items ii ON pr.product_id = ii.id
  `;
  const params = [];

  if (runId) {
    query += ` WHERE pr.id = ?`;
    params.push(runId);
  } else {
    query += ` ORDER BY pr.id DESC`;
  }

  const runs = db.prepare(query).all(...params);

  return runs.map(r => {
    const items = db.prepare(`
      SELECT pri.*, ii.name as item_name, ii.code as item_code
      FROM production_run_items pri
      JOIN inventory_items ii ON pri.item_id = ii.id
      WHERE pri.production_run_id = ?
    `).all(r.id);

    const sellingPricePaisa = Number(r.selling_price_paisa) || 5000;
    const costPerPacketPaisa = Number(r.cost_per_packet_paisa);
    const grossProfitPerPacketPaisa = sellingPricePaisa - costPerPacketPaisa;
    const profitMarginPct = sellingPricePaisa > 0 
      ? Math.round((grossProfitPerPacketPaisa / sellingPricePaisa) * 10000) / 100 
      : 0;

    return {
      runId: r.id,
      runNumber: r.run_number,
      runDate: r.run_date,
      productName: r.product_name,
      bomCode: r.bom_code,
      batchSizeDesc: r.batch_size_desc,
      expectedPackets: r.expected_output_packets,
      actualGoodPackets: r.actual_good_packets,
      yieldVariancePct: r.yield_variance_pct,
      yieldVarianceFlagged: Boolean(r.yield_variance_flagged),

      // Cost Components
      rawMaterialCostPaisa: r.raw_material_cost_paisa,
      packagingCostPaisa: r.packaging_cost_paisa,
      labourCostPaisa: r.labour_cost_paisa,
      powerCostPaisa: r.power_cost_paisa,
      totalProductionCostPaisa: r.total_cost_paisa,
      
      // Packet-level Cost & Margin
      costPerPacketPaisa,
      sellingPricePaisa,
      grossProfitPerPacketPaisa,
      profitMarginPct,

      // Breakdown items
      items: items.map(it => ({
        itemId: it.item_id,
        itemCode: it.item_code,
        itemName: it.item_name,
        category: it.item_category,
        plannedQty: it.planned_qty,
        actualQty: it.actual_qty,
        damagedQty: it.damaged_qty,
        uom: it.uom,
        variancePct: it.variance_pct,
        varianceFlagged: Boolean(it.variance_flagged),
        unitCostPaisa: it.unit_cost_paisa,
        totalCostPaisa: it.total_cost_paisa
      }))
    };
  });
}
