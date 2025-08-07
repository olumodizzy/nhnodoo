from odoo import fields, models
from odoo.exceptions import UserError, RedirectWarning

class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    l10n_ar_arca_activity_id = fields.Many2one(
        'l10n_ar.arca.activity', string='Principal Activity',
        help="Principal registered activity of the company",
        related='company_id.l10n_ar_arca_activity_id', readonly=False)
