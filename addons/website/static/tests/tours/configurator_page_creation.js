import { registry } from "@web/core/registry";

registry.category("web_tour.tours").add("configurator_page_creation", {
    url: "/website/configurator",
    steps: () => [
        // Configurator first screen
        {
            content: "Click next",
            trigger: "button.o_configurator_show",
            run: "click",
        },
        // Description screen
        {
            content: "Select a website type",
            trigger: "a.o_change_website_type",
            run: "click",
        },
        {
            content: "Insert a website industry",
            trigger: ".o_configurator_industry input",
            run: "edit ab",
        },
        {
            content: "Select a website industry from the autocomplete",
            trigger: ".o_configurator_industry ul li a",
            run: "click",
        },
        {
            content: "Select an objective",
            trigger: ".o_configurator_purpose_dd a",
            run: "click",
        },
        {
            content: "Choose from the objective list",
            trigger: "a.o_change_website_purpose",
            run: "click",
        },
        // Palette screen
        {
            content: "Choose a palette card",
            trigger: ".palette_card",
            run: "click",
        },
        // Features screen
        {
            content: "Select Pricing",
            trigger: ".card:contains('Pricing')",
            run: "click",
        },
        {
            trigger: ".card.border-success:contains('Pricing')",
        },
        {
            id: "build_website",
            content: "Click on build my website",
            trigger: "button.btn-primary",
            run: "click",
        },
        {
            content: "Loader should be shown",
            trigger: ".o_website_loader_container",
            expectUnloadPage: true,
        },
        {
            content: "Wait until the configurator is finished",
            trigger: ":iframe [data-view-xmlid='website.homepage']",
            timeout: 30000,
        },
        // Verify configurator page templates exist in landing pages category.
        {
            content: "Open create content menu",
            trigger: ".o_new_content_container button",
            run: "click",
        },
        {
            content: "Create a new page",
            trigger: "button[title='New Page']",
            run: "click",
        },
        {
            content: "Click on landing pages category",
            trigger: "[data-id='landing']",
            run: "click",
        },
        {
            content: "Verify landing page templates",
            trigger: "[data-id='landing'].o_website_page_templates_pane",
            run() {
                const templateCount = this.anchor.querySelectorAll(".o_page_template").length;
                // 6 default templates in landing pages category
                if (templateCount === 6) {
                    console.error(
                        "Landing Pages category does not include configurator page templates and should contain more than six templates."
                    );
                }
            },
        },
        {
            content: "Exit dialog",
            trigger: ".modal-header .btn-close",
            run: "click",
        },
    ],
});
