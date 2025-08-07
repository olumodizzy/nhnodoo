import {
    many2ManyTagsFieldColorEditable,
    Many2ManyTagsFieldColorEditable,
} from "@web/views/fields/many2many_tags/many2many_tags_field";
import { registry } from "@web/core/registry";
import { TagsList } from "@web/core/tags_list/tags_list";
import { _t } from "@web/core/l10n/translation";
import { useService } from "@web/core/utils/hooks";
import { onMounted } from "@odoo/owl";


export class FieldMany2ManyTagsSalaryBankTagsList extends TagsList {
    static template = "FieldMany2ManyTagsSalaryBankTagsList";
}

export class FieldMany2ManyTagsSalaryBank extends Many2ManyTagsFieldColorEditable {
    static template = "FieldMany2ManyTagsSalaryBank";
    static components = {
        ...Many2ManyTagsFieldColorEditable.components,
        TagsList: FieldMany2ManyTagsSalaryBankTagsList,
    };

    setup() {
        super.setup();
        this.actionService = useService("action");
        onMounted(async () => {
            const isDirty = await this.props.record.model.root.isDirty();
            if (isDirty) {
                this.props.record.model.root.save();
            }
        });
    }

    getTagProps(record) {
        if (record.data?.employee_salary_amount_type == '%'){
            const percentage = record.data?.employee_salary_amount;
            var label = (percentage != null ? `(${(percentage * 100).toFixed(2)}%) ` : "") + record.data?.display_name;
        }
        else{
            label = record.data?.display_name;
        }
        return {
            ...super.getTagProps(record),
            label,
        };
    }
}

export const fieldMany2ManyTagsSalaryBank = {
    ...many2ManyTagsFieldColorEditable,
    component: FieldMany2ManyTagsSalaryBank,
    relatedFields: () => [
        {name:"employee_salary_amount"},
        {name:"employee_salary_amount_type"},
        {name:"display_name"}
    ],
    additionalClasses: [
        ...(many2ManyTagsFieldColorEditable.additionalClasses || []),
        "o_field_many2many_tags",
    ],
};

registry.category("fields").add("many2many_tags_salary_bank", fieldMany2ManyTagsSalaryBank);
