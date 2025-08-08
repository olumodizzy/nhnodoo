import {
    defineMailModels,
    openFormView,
    openKanbanView,
    openListView,
    start,
    startServer,
} from "@mail/../tests/mail_test_helpers";
import { describe, expect, test } from "@odoo/hoot";

defineMailModels();
describe.current.tags("desktop");

test("placeholder_private widget displays the appropriate private label in kanban view", async () => {
    const pyEnv = await startServer();
    pyEnv["mail.canned.response"].create([{ source: "hello" }]);
    await start();
    await openKanbanView("mail.canned.response", {
        arch: `
            <kanban>
                <templates>
                    <t t-name="card">
                        <field name="source" widget="shortcut"/>
                        <field name="group_ids" widget="placeholder_private"/>
                    </t>
                </templates>
            </kanban>
        `,
    });
    const selector = `div[name='group_ids']`;
    expect(selector).toHaveCount(1);
    expect(`${selector} span.text-muted`).toHaveCount(1);
    expect(`${selector} span.text-muted`).toHaveText("Private");
    expect(`${selector} span.text-muted i.fa-lock`).toHaveCount(1);
});

test("placeholder_private widget displays the appropriate private label in form view", async () => {
    const pyEnv = await startServer();
    const resId = pyEnv["mail.canned.response"].create({ source: "hello" });
    await start();
    await openFormView("mail.canned.response", resId, {
        arch: `
            <form>
                <field name="source" widget="shortcut"/>
                <field name="group_ids" widget="placeholder_private"/>
            </form>
        `,
    });
    const selector = `div[name='group_ids']`;
    expect(selector).toHaveCount(1);
    expect(`${selector} input`).toHaveCount(1);
    expect(`${selector} input`).toHaveAttribute("placeholder", "Private");
});

test("placeholder_private widget displays the appropriate private label in list view", async () => {
    const pyEnv = await startServer();
    pyEnv["mail.canned.response"].create([{ source: "hello" }]);
    await start();
    await openListView("mail.canned.response", {
        arch: `
            <list editable="bottom">
                <field name="source" widget="shortcut"/>
                <field name="group_ids" widget="placeholder_private"/>
            </list>
        `,
    });
    const selector = `div[name='group_ids']`;
    expect(selector).toHaveCount(1);
    expect(`${selector} span.text-muted`).toHaveCount(1);
    expect(`${selector} span.text-muted`).toHaveText("Private");
    expect(`${selector} span.text-muted i.fa-lock`).toHaveCount(1);
});
