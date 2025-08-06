import { patch } from '@web/core/utils/patch';
import { SaleOrderLineListRenderer } from '@sale/js/sale_order_line_field/sale_order_line_field'; 
import { x2ManyCommands } from "@web/core/orm_service";
import { getSectionRecords } from '@account/components/section_and_note_fields_backend/section_and_note_fields_backend';

patch(SaleOrderLineListRenderer.prototype, {
    get isOptional() {
        return this.record.data.is_optional;
    },

    getRowClass(record) {
        let classNames = super.getRowClass(record);
        if(record.data.is_optional) {
            classNames += ' text-primary';
        }
        return classNames;
    },

    async toggleOptional(record) {
        const sectionRecords = getSectionRecords(this.props.list, record);
        const commands = [];
        for (const sectionRecord of sectionRecords) {
            let changes = {
                is_optional: !record.data.is_optional,
            }
            if(changes.is_optional) {
                changes.product_uom_qty = 0;
                changes.price_total = 0;
                changes.price_subtotal = 0;
            }
            commands.push(x2ManyCommands.update(sectionRecord.resId || sectionRecord._virtualId, changes));
        }
        await this.props.list.applyCommands(commands, { sort: true });
    }
});
