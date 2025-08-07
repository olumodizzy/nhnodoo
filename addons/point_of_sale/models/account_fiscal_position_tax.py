from odoo import models, api


class AccountFiscalPositionTax(models.Model):
    _name = 'account.fiscal.position.tax'
    _inherit = ['account.fiscal.position.tax', 'pos.load.mixin']

    @api.model
    def _load_pos_data_domain(self, data):
        account_fiscal_position_ids = self._get_useful_records(data, 'account.fiscal.position', fields='id')
        return [('position_id', 'in', account_fiscal_position_ids)]
