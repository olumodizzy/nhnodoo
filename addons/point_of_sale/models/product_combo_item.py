# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import api, models


class ProductComboItem(models.Model):
    _name = 'product.combo.item'
    _inherit = ['product.combo.item', 'pos.load.mixin']

    @api.model
    def _load_pos_data_domain(self, data):
        combo_item_ids = self._get_useful_records(data, 'product.combo', 'combo_item_ids')
        combo_item_ids = list({c for combo_item in combo_item_ids for c in combo_item})
        return [('id', 'in', combo_item_ids)]

    @api.model
    def _load_pos_data_fields(self, config_id):
        return ['id', 'combo_id', 'product_id', 'extra_price']
