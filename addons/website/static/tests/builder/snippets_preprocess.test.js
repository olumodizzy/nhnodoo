import { expect, test } from "@odoo/hoot";
import { queryOne } from "@odoo/hoot-dom";
import { registry } from "@web/core/registry";
import { contains } from "@web/../tests/web_test_helpers";
import {
    confirmAddSnippet,
    defineWebsiteModels,
    getDragHelper,
    setupWebsiteBuilder,
    waitForEndOfOperation,
    setupWebsiteBuilderWithSnippet,
} from "./website_helpers";

defineWebsiteModels();

test("preprocess modifies the snippet", async () => {
    registry
        .category("html_builder.snippetsPreprocessor")
        .add("test_snippets", function (namespace, snippets) {
            const bannerEls = snippets.querySelectorAll(".s_banner");
            for (const bannerEl of bannerEls) {
                bannerEl.classList.add("preprocessed");
            }
        });

    await setupWebsiteBuilder();
    const { moveTo, drop } = await contains(
        ".o-snippets-menu #snippet_groups .o_snippet_thumbnail"
    ).drag();
    const iframe = queryOne("iframe[data-src^='/website/force/1']");
    await moveTo(iframe);
    await drop(getDragHelper());
    await confirmAddSnippet();
    await waitForEndOfOperation();
    expect(":iframe [data-snippet='s_banner']").toHaveClass("preprocessed");
});

test("Image carousel snippets should have unique IDs", async () => {
    const { getEditableContent } = await setupWebsiteBuilderWithSnippet("s_image_gallery");

    const ImageSnippetButtonSelector =
        ".o-website-builder_sidebar  #snippet_groups .o_snippet[name='Images'] button";
    await contains(ImageSnippetButtonSelector).click();
    await confirmAddSnippet("s_image_gallery");

    const imageCarousels = getEditableContent().querySelectorAll(".s_image_gallery .carousel");
    expect(imageCarousels).toHaveCount(2);
    expect(imageCarousels[0].id).not.toEqual(imageCarousels[1].id);
});
