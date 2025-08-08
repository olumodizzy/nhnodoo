import {
    SectionAndNoteFieldOne2Many,
    sectionAndNoteFieldOne2Many,
    SectionAndNoteListRenderer,
    getSectionRecords,
} from "@account/components/section_and_note_fields_backend/section_and_note_fields_backend";
import { getParentSectionRecord } from '../sale_order_line_field/sale_order_line_field';
import { x2ManyCommands } from "@web/core/orm_service";
import { registry } from "@web/core/registry";

export class SaleOrderTemplateLineListRenderer extends SectionAndNoteListRenderer {
    static recordRowTemplate = "sale_management.ListRenderer.RecordRow";

    get isOptional() {
        return this.record.data.is_optional;
    }

    getRowClass(record) {
        let classNames = super.getRowClass(record);
        if (
            getParentSectionRecord(this.props.list, record, true)?.data.is_optional
            || getParentSectionRecord(this.props.list, record, false)?.data.is_optional
        ) {
            classNames += " text-primary";
        }
        return classNames;
    }

    async toggleOptional(record) {
        const commands = [(x2ManyCommands.update(record.resId || record._virtualId, {
            is_optional: !record.data.is_optional,
        }))];
        const sectionRecords = getSectionRecords(this.props.list, record);
        for (const sectionRecord of sectionRecords) {
            let recordChanges = {}
            if(!record.data.is_optional) {
                recordChanges.product_uom_qty = 0;
                recordChanges.price_total = 0;
                recordChanges.price_subtotal = 0;
            }
            commands.push(x2ManyCommands.update(sectionRecord.resId || sectionRecord._virtualId, recordChanges));
        }
        await this.props.list.applyCommands(commands, { sort: true });
    }
}
export class SaleOrderTemplateLineOne2Many extends SectionAndNoteFieldOne2Many {
    static components = {
        ...super.components,
        ListRenderer: SaleOrderTemplateLineListRenderer,
    };
}

export const saleOrderTemplateLineOne2Many = {
    ...sectionAndNoteFieldOne2Many,
    component: SaleOrderTemplateLineOne2Many,
};

registry.category("fields").add("sol_template_o2m", saleOrderTemplateLineOne2Many);
