from odoo import api, models


class ResourceCalendarAttendance(models.Model):
    _name = 'resource.calendar.attendance'
    _inherit = ['resource.calendar.attendance', 'pos.load.mixin']

    @api.model
    def _load_pos_data_domain(self, data):
        attendance_ids = self._get_useful_records(data, 'pos.preset', 'attendance_ids')
        attendance_ids = list({a for attendance in attendance_ids for a in attendance})
        return [('id', 'in', attendance_ids)]

    @api.model
    def _load_pos_data_fields(self, config_id):
        return ['id', 'hour_from', 'hour_to', 'dayofweek', 'day_period']
