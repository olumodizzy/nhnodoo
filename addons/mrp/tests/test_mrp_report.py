# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests import Form
from odoo.addons.mrp.tests.common import TestMrpCommon


class TestMrpReport(TestMrpCommon):

    def test_mrp_report_overview(self):
        self.product_2.write({'route_ids': self.warehouse_1.manufacture_pull_id.route_id.ids})
        self.product_3.write({'route_ids': self.warehouse_1.manufacture_pull_id.route_id.ids})

        product_parent = self.product_2
        product_child = self.product_3

        # reordering rule
        self.env['stock.warehouse.orderpoint'].create({
            'name': 'Child RR',
            'location_id': self.warehouse_1.lot_stock_id.id,
            'product_id': product_child.id,
            'product_min_qty': 0,
            'product_max_qty': 0,
        })
        child_bom = self.env['mrp.bom'].create([{  # child
            'product_id': product_child.id,
            'product_tmpl_id': product_child.product_tmpl_id.id,
            'product_qty': 1,
        }])
        parent_bom = self.env['mrp.bom'].create([{  # parent
            'product_id': product_parent.id,
            'product_tmpl_id': product_parent.product_tmpl_id.id,
            'product_qty': 1,
            'bom_line_ids': [
                (0, 0, {'product_id': product_child.id, 'product_qty': 1}),
            ],
        }])
        mo = self.env['mrp.production'].create({
            'product_id': product_parent.id,
            'product_qty': 6.0,
            'bom_id': parent_bom.id,
            'picking_type_id': self.warehouse_1.manu_type_id.id,
        })
        mo.action_confirm()

        child_mo = self.env['mrp.production'].search(['&', ('product_id.id', '=', product_child.id), ('bom_id.id', '=', child_bom.id)], limit=1)
        child_mo.action_confirm()
        child_mo.button_mark_done()

        scrap_wizard_dict = mo.button_scrap()
        scrap_form = Form(self.env[scrap_wizard_dict['res_model']].with_context(scrap_wizard_dict['context']))
        scrap_form.product_id = product_child
        scrap_form.should_replenish = True
        scrap_form.scrap_qty = 2
        scrap_form.save().action_validate()

        replenish_picking = mo.picking_ids.filtered(lambda x: x.state == 'assigned')
        replenish_picking.button_validate()

        report = self.env['report.mrp.report_mo_overview']._get_report_data(mo.id)
        self.assertEqual(len(report['components'][0]['replenishments']), 1)
        self.assertEqual(report['components'][0]['replenishments'][0]['summary']['quantity'], 2.0)
