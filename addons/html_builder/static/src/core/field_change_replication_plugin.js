import { Plugin } from "@html_editor/plugin";
import { closestElement, selectElements } from "@html_editor/utils/dom_traversal";
import { withSequence } from "@html_editor/utils/resource";

export class FieldChangeReplicationPlugin extends Plugin {
    static id = "fieldChangeReplication";
    static dependencies = ["history"];

    resources = {
        handleNewRecords: this.handleMutations.bind(this),
        normalize_handlers: withSequence(9000, this.normalizeHandler.bind(this)),
    };

    setup() {
        this.fieldsToReplicate = new Set();
        this.ignoredClasses = new Set(this.getResource("system_classes"));
        this.ignoredAttrs = new Set(this.getResource("system_attributes"));
        this.ignoreClassesSelector = [...this.ignoredClasses].map((c) => "." + c).join(",");
        this.ignoredAttrsSelector = [...this.ignoredAttrs].map((a) => "[" + a + "]").join(",");
    }

    /**
     * @typedef { import("./history_plugin").HistoryMutationRecord } HistoryMutationRecord
     *
     * @param { HistoryMutationRecord[] } records
     * @param { "consumed"|"undo"|"redo"|null } stepState
     */
    handleMutations(records, stepState) {
        if (stepState || !this.fieldsToReplicate) {
            return;
        }
        records
            .filter((r) => !(r.type === "attributes" && r.attributeName.startsWith("data-oe-t")))
            .map((r) =>
                closestElement(r.target, "[data-oe-model], [data-oe-translation-source-sha]")
            )
            .filter(Boolean)
            // Do not forward "unstyled" copies to other nodes.
            .filter((field) => !field.classList.contains("o_translation_without_style"))
            .forEach((field) => this.fieldsToReplicate.add(field));
    }

    /**
     * @param { HTMLElement } commonAncestor
     * @param { "consumed"|"undo"|"redo"|null } stepState
     */
    normalizeHandler(commonAncestor, stepState) {
        if (stepState || !this.fieldsToReplicate) {
            return;
        }

        const fields = this.fieldsToReplicate;
        this.fieldsToReplicate = null;
        const touchedEls = new Set();

        for (const sourceEl of fields) {
            const same = (attribute, quote = '"') =>
                `[${attribute}=${quote}${sourceEl.getAttribute(attribute)}${quote}]`;
            let selector = "";
            if (sourceEl.getAttribute("data-oe-model")) {
                selector += same("data-oe-model") + same("data-oe-id") + same("data-oe-field");
            }
            if (sourceEl.getAttribute("data-oe-translation-source-sha")) {
                selector += same("data-oe-translation-source-sha");
            }
            if (sourceEl.getAttribute("data-oe-type")) {
                selector += same("data-oe-type");
            }
            if (sourceEl.getAttribute("data-oe-expression")) {
                selector += same("data-oe-expression");
            } else if (sourceEl.getAttribute("data-oe-xpath")) {
                selector += same("data-oe-xpath");
            }
            if (sourceEl.getAttribute("data-oe-contact-options")) {
                selector += same("data-oe-contact-options", "'");
            }

            if (sourceEl.getAttribute("data-oe-type") === "many2one") {
                selector +=
                    ",[data-oe-model]" +
                    same("data-oe-type") +
                    same("data-oe-many2one-model") +
                    same("data-oe-many2one-id");
                selector +=
                    ",[data-oe-model][data-oe-field=name]" +
                    `[data-oe-model="${sourceEl.getAttribute("data-oe-many2one-model")}"]` +
                    `[data-oe-id="${sourceEl.getAttribute("data-oe-many2one-id")}"]`;
            }

            if (sourceEl.getAttribute("data-oe-field") === "name") {
                selector +=
                    ",[data-oe-model][data-oe-type=many2one]" +
                    `[data-oe-many2one-model="${sourceEl.getAttribute("data-oe-model")}"]` +
                    `[data-oe-many2one-id="${sourceEl.getAttribute("data-oe-id")}"]`;
            }

            const targetEls = [...this.editable.querySelectorAll(selector)].filter(
                (targetEl) => targetEl !== sourceEl
            );
            if (targetEls.length) {
                const cloneEl = sourceEl.cloneNode(true);
                this.cleanElement(cloneEl);
                this.dispatchTo("clean_for_save_handlers", { root: cloneEl });
                for (const targetEl of targetEls) {
                    if (targetEl.classList.contains("o_translation_without_style")) {
                        // For generated elements such as the navigation
                        // labels of website's table of content, only the
                        // text of the referenced translation must be used.
                        if (targetEl.innerText !== cloneEl.innerText) {
                            targetEl.innerText = cloneEl.innerText;
                            touchedEls.add(targetEl);
                        }
                    } else {
                        if (targetEl.innerHTML !== cloneEl.innerHTML) {
                            targetEl.replaceChildren(...cloneEl.cloneNode(true).childNodes);
                            touchedEls.add(targetEl);
                        }
                    }
                }
            }
        }
        for (const touchedEl of touchedEls) {
            this.dispatchTo("normalize_handlers", touchedEl);
            if (!fields.has(touchedEl)) {
                this.dependencies.history.ignoreDOMMutations(() => {
                    touchedEl.classList.remove("o_dirty");
                });
            }
        }
        this.fieldsToReplicate = new Set();
    }

    cleanElement(toCleanEl) {
        for (const el of selectElements(toCleanEl, this.ignoreClassesSelector)) {
            el.classList.remove(...this.ignoredClasses);
        }
        for (const el of selectElements(toCleanEl, this.ignoreAttrsSelector)) {
            el.classList.remove(...this.ignoredAttrs);
        }
    }
}
