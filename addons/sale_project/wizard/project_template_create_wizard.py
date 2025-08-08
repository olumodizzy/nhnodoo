from odoo import fields, models


class ProjectTemplateCreateWizard(models.TransientModel):
    _inherit = 'project.template.create.wizard'

    partner_id = fields.Many2one("res.partner")
    allow_billable = fields.Boolean(related="template_id.allow_billable")

    def _get_template_whitelist_fields(self):
        res = super()._get_template_whitelist_fields()
        if self.allow_billable:
            res.append("partner_id")
        return res

    def action_create_project_from_so(self):
        self.ensure_one()
        project_vals = {'name': self.name}
        if self.template_id:
            project = self.template_id.action_create_from_template(values=project_vals)
        else:
            project = self.env['project.project'].create(project_vals)
        action = self.env['ir.actions.act_window'].with_context(active_id=project.id)._for_xml_id('project.act_project_project_2_project_task_all')
        action['domain'] = [('project_id', '=', project.id)]
        action['context'] = {'default_project_id': project.id}
        return action
