from odoo import api, fields, models


class StockValuationReport(models.AbstractModel):
    _name = 'stock_account.stock.valuation.report'
    _description = 'Stock Valuation'

    @api.model
    def get_report_values(self, date=False):
        return {
            'data': self._get_report_data(date=date),
            'context': self._get_report_context(),
        }

    @api.model
    def _get_report_values(self, docids, data=None):
        docs = []
        doc = self._get_report_data()
        docs.append(self._include_pdf_specifics(doc, data))
        return {
            'doc_ids': docids,
            'doc_model': 'stock.valuation.report',
            'docs': docs,
        }

    def _get_report_context(self):
        # TODO: set default warehouse ? Default category ?
        return {}

    def _get_report_data(self, date=False, product_category=False, warehouse=False):
        # Check if date is a string instance
        if isinstance(date, str):
            date = fields.Date.from_string(date)

        if date == fields.Date.today():
            inventory_data = self.env.company.stock_value()
            accounting_data = self.env.company.stock_accounting_value()
        else:
            inventory_data = self.env.company.stock_value(at_date=date)
            accounting_data = self.env.company.stock_accounting_value(at_date=date)

        accounts = inventory_data.keys() | accounting_data.keys()

        accounts_lines = []

        for account in accounts:
            opening_balance = accounting_data[account]
            ending_balance = inventory_data[account]
            variation = ending_balance - opening_balance
            accounts_lines.append({
                'account': account,
                'opening_balance': opening_balance,
                'ending_balance': ending_balance,
                'variation': variation,
            })

        # # - Work In Progress: total of the ongoing MO:
        # #   - An entry by MO;
        # #   - TOTAL
        # data['work_in_progress'] = {
        #     'lines': [
        #         {'name': "MO00051", 'value': 500},
        #     ],
        #     'total': 500,
        # }

        return {
            'company_id': self.env.company.id,
            'currency_id': self.env.company.currency_id.id,
            'lines': accounts_lines,
            'accounting_stock_valuation': False,
            'inventory_valuation': False,
            'inventory_variation': False,
        }

    def action_print_as_pdf(self):
        return

    def action_print_as_xlsx(self):
        return
