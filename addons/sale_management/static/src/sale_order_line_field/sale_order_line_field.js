import { patch } from '@web/core/utils/patch';
import { SaleOrderLineListRenderer } from '@sale/js/sale_order_line_field/sale_order_line_field'; 
import { x2ManyCommands } from "@web/core/orm_service";
import { getSectionRecords, DISPLAY_TYPES } from '@account/components/section_and_note_fields_backend/section_and_note_fields_backend';

export function getParentSectionRecord(list, record, includeSubSection = false) {
    const stopAtTypes = [DISPLAY_TYPES.SECTION];
    if (includeSubSection) {
        stopAtTypes.push(DISPLAY_TYPES.SUBSECTION);
    }

    let index = list.records.indexOf(record) - 1;
    while (index >= 0) {
        const current = list.records[index];
        if (stopAtTypes.includes(current.data.display_type)) {
            return current; // Found parent section/subsection
        }
        index--;
    }
    return null; // No parent section found
}


patch(SaleOrderLineListRenderer.prototype, {
    get isOptional() {
        return this.record.data.is_optional;
    },

    getRowClass(record) {
        let classNames = super.getRowClass(record);
        if (
            getParentSectionRecord(this.props.list, record, true)?.data.is_optional
            || getParentSectionRecord(this.props.list, record, false)?.data.is_optional
        ) {
            classNames += " text-primary";
        }
        return classNames;
    },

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
    },
});
