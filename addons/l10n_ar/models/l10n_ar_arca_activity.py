from odoo import fields, models, api


class AccountActivity(models.Model):
    _name = "l10n_ar.arca.activity"
    _description = "l10n_ar.arca.activity"
    _order = "code"

    code = fields.Char(required=True)
    name = fields.Char(required=True)

    @api.depends("code", "name")
    def _compute_display_name(self):
        """Recompute the display name for the activity model so it is more user-friendly.
        Display name: Activity code + Activity description"""
        super()._compute_display_name()
        for activity in self:
            activity.display_name = "%s - %s" % (activity.code, activity.name)
