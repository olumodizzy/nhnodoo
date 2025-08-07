from odoo import api, models, fields


class BankAccountAllocationLineWizard(models.TransientModel):
    _name = 'hr.bank.account.allocation.wizard.line'
    _description = 'Bank Account Allocation Line (Wizard)'

    wizard_id = fields.Many2one('hr.bank.account.allocation.wizard', required=True, ondelete="cascade")
    bank_account_id = fields.Many2one('res.partner.bank', required=True, readonly=True)
    acc_number = fields.Char(related='bank_account_id.acc_number', readonly=True)
    amount = fields.Float(string="Amount", readonly=False, digits=(16, 4))

    amount_type = fields.Selection(selection='_get_amount_type_selection_vals', string="Unit", readonly=False)
    trusted = fields.Boolean(string="Trusted")

    def _get_amount_type_selection_vals(self):
        return [('percentage', 'Percentage (%)'), ('fixed', 'fixed')]
