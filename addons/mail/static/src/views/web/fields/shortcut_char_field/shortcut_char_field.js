import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { CharField } from "@web/views/fields/char/char_field";

export class ShortcutCharField extends Component {
    static template = "mail.ShortcutCharField";
    static components = { CharField };
    static props = { ...CharField.props };

    get charProps() {
        return {
            ...this.props,
        };
    }
}

registry.category("fields").add("shortcut", {
    component: ShortcutCharField,
});
