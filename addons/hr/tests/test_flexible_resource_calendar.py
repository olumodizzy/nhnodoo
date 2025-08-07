# Part of Odoo. See LICENSE file for full copyright and licensing details.
import pytz
from datetime import datetime, date

from odoo.tests.common import TransactionCase

UTC = pytz.timezone('UTC')

# /!\ these methods are only used for planning and project apps

class TestFlexibleResourceCalendar(TransactionCase):

    def test_flexible_resource_work_intervals_with_contracts(self):
        flex_resource = self.env['resource.resource'].create({
            'name': 'Wade Wilson',
            'tz': 'UTC',
        })

        calendar_40h_flex = self.env['resource.calendar'].create({
            'name': 'Flexible 40h/week',
            'tz': 'UTC',
            'hours_per_day': 8.0,
            'flexible_hours': True,
        })

        flex_employee = self.env['hr.employee'].create({
            'name': "Johhny Contract",
            'date_version': date(2025, 1, 1),
            'contract_date_start': date(2025, 1, 1),
            'contract_date_end': date(2025, 7, 29),
            'wage': 10,
            'resource_calendar_id': calendar_40h_flex.id,
            'resource_id': flex_resource.id,
        })

        flex_employee.create_version({
            'date_version': date(2025, 8, 2),
            'contract_date_start': date(2025, 8, 2),
            'wage': 10,
            'resource_calendar_id': calendar_40h_flex.id,
        })

        start_dt = datetime(2025, 7, 28).astimezone(UTC)
        end_dt = datetime(2025, 8, 3, 17).astimezone(UTC)

        work_intervals, hours_per_day = flex_resource._get_flexible_resource_valid_work_intervals(start_dt, end_dt)
        self.maxDiff = None
        self.assertEqual(work_intervals[flex_resource.id]._items, [
            (datetime(2025, 7, 28, 0, 0, tzinfo=UTC), datetime(2025, 7, 28, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 7, 29, 0, 0, tzinfo=UTC), datetime(2025, 7, 29, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 8, 2, 0, 0, tzinfo=UTC), datetime(2025, 8, 2, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 8, 3, 0, 0, tzinfo=UTC), datetime(2025, 8, 3, 17, 0, tzinfo=UTC), self.env['resource.calendar.attendance']),
        ], "work intervals should be inside contract 1 and 2 periods, no contracts on 30, 31, 1")

        self.assertDictEqual(hours_per_day[flex_resource.id], {
            date(2025, 7, 28): 8.0,
            date(2025, 7, 29): 8.0,
            date(2025, 8, 2): 8.0,
            date(2025, 8, 3): 8.0,
        }, "hours_per_day/2 for half days off, and hours_per_day - number_of_hoursfor custom time off")

    def test_flexible_resource_work_intervals_without_contracts(self):
        flex_resource = self.env['resource.resource'].create({
            'name': 'Wade Wilson',
            'tz': 'UTC',
            'calendar_id': self.env['resource.calendar'].create({
                'name': 'Flexible 40h/week',
                'tz': 'UTC',
                'hours_per_day': 8.0,
                'flexible_hours': True,
            }).id,
        })

        start_dt = datetime(2025, 7, 28).astimezone(UTC)
        end_dt = datetime(2025, 8, 3, 17).astimezone(UTC)

        work_intervals, hours_per_day = flex_resource._get_flexible_resource_valid_work_intervals(start_dt, end_dt)
        self.maxDiff = None
        self.assertEqual(work_intervals[flex_resource.id]._items, [
            (datetime(2025, 7, 28, 0, 0, tzinfo=UTC), datetime(2025, 7, 28, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 7, 29, 0, 0, tzinfo=UTC), datetime(2025, 7, 29, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 7, 30, 0, 0, tzinfo=UTC), datetime(2025, 7, 30, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 7, 31, 0, 0, tzinfo=UTC), datetime(2025, 7, 31, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 8, 1, 0, 0, tzinfo=UTC), datetime(2025, 8, 1, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 8, 2, 0, 0, tzinfo=UTC), datetime(2025, 8, 2, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
            (datetime(2025, 8, 3, 0, 0, tzinfo=UTC), datetime(2025, 8, 3, 23, 59, 59, 999999, tzinfo=UTC), self.env['resource.calendar.attendance']),
        ], "when no contracts at all, we get the full period")

        self.assertDictEqual(hours_per_day[flex_resource.id], {
            date(2025, 7, 28): 8.0,
            date(2025, 7, 29): 8.0,
            date(2025, 7, 30): 8.0,
            date(2025, 7, 31): 8.0,
            date(2025, 8, 1): 8.0,
            date(2025, 8, 2): 8.0,
            date(2025, 8, 3): 8.0,
        }, "when no contracts at all, we get the full period")
