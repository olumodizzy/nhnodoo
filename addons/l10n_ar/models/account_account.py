from odoo import api, fields, models


class AccountAccount(models.Model):
    _inherit = 'account.account'

    l10n_ar_arca_activity_id = fields.Many2one(
        'l10n_ar.arca.activity', 
        string='Associated Activity',
        help="Activity associated with this account. If not set, the company's default activity will be used."
    )

    @api.model_create_multi
    def create(self, vals_list):
        """Set default activity from company when creating new accounts"""
        accounts = super().create(vals_list)
        ar_account_no_activity = accounts.filtered(lambda a: 'AR' in a.company_ids.mapped('country_code') and not a.l10n_ar_arca_activity_id)
        for ar_acc in ar_account_no_activity:
            ar_acc.l10n_ar_arca_activity_id = ar_acc.company_ids[0].l10n_ar_arca_activity_id
        return accounts