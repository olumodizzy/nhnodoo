import { convertNumericToUnit, getHtmlStyle } from "@html_editor/utils/formatting";
import { describe, expect, test } from "@odoo/hoot";

describe("NumericToUnitConverter", () => {
    test("displays the correct value (no floating point precision error)", () => {
        const style = getHtmlStyle(document);
        expect(convertNumericToUnit(1400, "ms", "s", style)).toBe(1.4);
    });
});
