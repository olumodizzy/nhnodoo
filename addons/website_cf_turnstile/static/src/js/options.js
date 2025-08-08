/** @odoo-module **/

import options from "@web_editor/js/editor/snippets.options";
import "@website/js/editor/snippets.options";

options.registry.WebsiteFormEditor.include({
    /**
     * @override
     */
    cleanForSave: function () {
        this._super.apply(this, arguments);
        // remove 'disabled' from any button in the form
        this.$target.find('.s_website_form_send').removeClass('disabled');
        // remove any element with the 'turnstile-spinner' class inside .s_website_form_send
        this.$target.find('.s_website_form_send .turnstile-spinner').remove();
    }
});
