import {
    clickOnEditAndWaitEditMode,
    clickOnSave,
    insertSnippet,
    registerWebsitePreviewTour,
    selectElementInWeSelectWidget,
    selectFullText,
} from "@website/js/tours/tour_utils";

function withoutContains(steps) {
    for (const step of steps) {
        step.trigger = step.trigger.replaceAll(/:contains\(.*\)/g, "");
    }
    return steps;
}

function createNewPage() {
    return [
        {
            content: "Open +New content",
            trigger: ".o_menu_systray .o_menu_systray_item.o_new_content_container",
            run: "click",
        },
        {
            content: "Create a New page",
            trigger: ".o_new_content_element button:has(.fa-file-o)",
            run: "click",
        },
        {
            content: "Select Blank page",
            trigger: ".o_page_template:has(div.text-muted) .o_button_area:not(:visible)",
            run: "click",
        },
        {
            content: "Page name",
            trigger: ".modal-dialog .o_website_dialog input",
            run: "edit Test",
        },
        {
            content: "Confirm creation",
            trigger: ".modal-dialog .o_website_dialog .btn-primary",
            run: "click",
        },
        {
            trigger: ".o_builder_sidebar_open",
            timeout: 20000,
        },
        ...insertSnippet({
            id: "s_banner",
            name: "Banner",
            groupName: "Intro",
        }),
        {
            content: "Click on the link",
            trigger: ":iframe main section.s_banner a",
            async run(helpers) {
                await helpers.click();
                const el = this.anchor;
                const sel = el.ownerDocument.getSelection();
                sel.collapse(el, 0);
                el.focus();
            },
        },
        {
            content: "Click on Edit link",
            trigger: ".o_we_edit_link",
            run: "click",
        },
        {
            content: "Replace URL",
            trigger: ".o-we-linkpopover .o_we_href_input_link",
            run: "edit /test_view",
        },
        {
            content: "Apply",
            trigger: ".o-we-linkpopover .btn-primary",
            run: "click",
        },
        ...withoutContains(clickOnSave()),
    ];
}

function openHtmlEditor() {
    return [
        {
            content: "Open Site menu",
            trigger: ".o_menu_sections [data-menu-xmlid='website.menu_site']",
            run: "click",
        },
        {
            content: "Open HTML editor",
            trigger: ".o-overlay-item .dropdown-item[data-menu-xmlid='website.menu_ace_editor']",
            run: "click",
        },
        {
            content: "Edit anyway",
            trigger: ".o_resource_editor_wrapper [role='alert'] button.btn-link",
            run: "click",
        },
    ];
}

function saveHtmlEditor() {
    return [
        {
            content: "Save the html editor",
            trigger: ".o_resource_editor button.btn-primary",
            run: "click",
        },
        {
            content: "Close the html editor",
            trigger: ".o_resource_editor button.btn-secondary",
            run: "click",
        },
    ];
}

registerWebsitePreviewTour(
    "translation_single_language",
    {
        url: "/",
    },
    () => [
        // new page
        ...createNewPage(),
        ...openHtmlEditor(),
        {
            content: "Change text",
            trigger: 'div.ace_line .ace_xml:contains("oe_structure")',
            run() {
                ace.edit(document.querySelector("#resource-editor div"))
                    .getSession()
                    .insert({row: 8, column: 1}, '<p>More text</p>\n');
            },
        },
        ...saveHtmlEditor(),
        {
            content: "Ensure page is updated",
            trigger: ":iframe body:contains(More text)",
        },
        // xml record
        {
            content: "Go to test_view page",
            trigger: ":iframe main section.s_banner a",
            run: "click",
        },
        {
            content: "Wait until page is reached",
            trigger: ":iframe body:contains(Test View)",
        },
        ...clickOnEditAndWaitEditMode(),
        {
            content: "Edit template text",
            trigger: ":iframe main p.o_editable[data-oe-field='arch'][contenteditable='true']",
            run: "editor Modified Text",
        },
        ...withoutContains(clickOnSave()),
        ...openHtmlEditor(),
        {
            content: "Change text",
            trigger: 'div.ace_line .ace_xml:contains("test_website.test_view")',
            run() {
                ace.edit(document.querySelector("#resource-editor div"))
                   .getSession()
                   .insert({row: 2, column: 36}, 'Further ');
            },
        },
        ...saveHtmlEditor(),
        {
            content: "Ensure view is updated",
            trigger: ":iframe body:contains(Further Modified Text)",
        },
    ]
);

// TODO multi language
registerWebsitePreviewTour(
    "translation_multi_language",
    {
        url: "/",
    },
    () => [
        // TODO
    ]
);
