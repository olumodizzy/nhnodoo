import { registry } from "@web/core/registry";
import { stepUtils } from "@web_tour/tour_utils";

registry.category("web_tour.tours").add('event_question_answers_lead_creation_tour', {
    url: "/odoo",
    steps: () => [
    ...stepUtils.goToAppSteps("event.event_main_menu"),
{
    trigger: 'button[data-menu-xmlid="event.menu_event_configuration"]',
    run: "click",
}, {
    trigger: 'a[data-menu-xmlid="event.menu_event_questions"]',
    run: "click",
}, {
    trigger: 'td[name="title"]:contains("Question Test")',
    run: "click",
}, {
    trigger: 'tr:contains("Answer Test") button[name="action_add_rule_button"]',
    run: "click",
}, {
    trigger: '.modal:contains("Event lead rule") .o_form_button_save',
    run: "click",
}, {
    trigger: 'a[data-menu-xmlid="event.menu_event_event"]',
    run: "click",
}, {
    trigger: '.o_kanban_record:contains("TestEvent")',
    run: "click",
}, {
    trigger: 'div[name="seats_taken"]',
    run: "click",
}, {
    trigger: ".o_list_button_add",
    run: "click",
}, {
    trigger: 'input[name="email"]',
    run: "edit event_question_answer_lead@odoo.com",
},
{
    trigger: 'div[name="registration_answer_ids"] .o_field_x2many_list_row_add a:contains("Add a line")',
    run: "click",
}, {
    trigger: 'div[name="question_id"]',
    run: "click",
    break: true,
}, {
    trigger: 'li:contains("Question test")',
    run: 'click',
}, {
    trigger: 'div[name="value_answer_id"]',
    run: "click",
}, {
    trigger: 'li:contains("Answer Test")',
    run: 'click',
},
    ...stepUtils.saveForm(),

]});
