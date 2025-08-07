from odoo import models, fields, api
from odoo.exceptions import ValidationError
from odoo.tools.float_utils import float_is_zero


class BankAccountAllocationWizard(models.TransientModel):
    _name = 'hr.bank.account.allocation.wizard'
    _description = 'Bank Account Allocation Wizard'

    employee_id = fields.Many2one('hr.employee', required=True)
    allocation_ids = fields.One2many('hr.bank.account.allocation.wizard.line', 'wizard_id', string="Allocations", readonly=False)

    def action_save(self):
        self.ensure_one()

        distribution = {}
        total = 0.0
        check_for_total = False

        for index, line in enumerate(self.allocation_ids):
            distribution[str(line.bank_account_id.id)] = {
                'amount': line.amount,
                'sequence': index,
                'amount_is_percentage': line.amount_type == 'percentage'
            }
            if line.amount_type == 'percentage':
                total += line.amount
                check_for_total = True
            line.bank_account_id.sudo().write({
                'allow_out_payment': line.trusted
            })
        if check_for_total and not float_is_zero(total - 100.0, precision_digits=4):
            raise ValidationError("Total allocation must equal 100%.")

        self.employee_id.salary_distribution_json = distribution
