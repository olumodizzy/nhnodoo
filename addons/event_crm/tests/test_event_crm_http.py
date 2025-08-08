from odoo.addons.event_crm.tests.common import TestEventCrmCommon
from odoo.tests import HttpCase


class TestEventCrmHttp(TestEventCrmCommon, HttpCase):

    def test_event_question_answers_lead_creation(self):
        question = self.env["event.question"].create({"title": "Question test"})
        self.env["event.question.answer"].create({
            "name": "Answer test",
            "question_id": question.id,
        })

        self.start_tour("/", "event_question_answers_lead_creation_tour", login="admin", debug=True)
