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

test('shortcut widget displays the appropriate "::" icon in kanban view', async () => {
    const pyEnv = await startServer();
    pyEnv["mail.canned.response"].create([{ source: "hello" }]);
    await start();
    await openKanbanView("mail.canned.response", {
        arch: `
            <kanban>
                <templates>
                    <t t-name="card">
                        <field name="source" widget="shortcut"/>
                    </t>
                </templates>
            </kanban>
        `,
    });
    const selector = `div[name='source']`;
    expect(selector).toHaveCount(1);
    expect(selector).toHaveText("::\nhello");
});

test('shortcut widget displays the appropriate "::" icon in form view', async () => {
    const pyEnv = await startServer();
    const resId = pyEnv["mail.canned.response"].create({ source: "hello" });
    await start();
    await openFormView("mail.canned.response", resId, {
        arch: `
            <form>
                <field name="source" widget="shortcut"/>
            </form>
        `,
    });
    const selector = `div[name='source']`;
    expect(selector).toHaveCount(1);
    expect(`${selector} input[type='text']`).toHaveCount(1);
    expect(`${selector} input[type='text']`).toHaveValue("hello");
    expect(selector).toHaveText("::");
});

test('shortcut widget displays the appropriate "::" icon in list view', async () => {
    const pyEnv = await startServer();
    pyEnv["mail.canned.response"].create([{ source: "hello" }]);
    await start();
    await openListView("mail.canned.response", {
        arch: `
            <list editable="bottom">
                <field name="source" widget="shortcut"/>
            </list>
        `,
    });
    const selector = `div[name='source']`;
    expect(selector).toHaveCount(1);
    expect(selector).toHaveText("::\nhello");
});
