import { _t } from '@web/core/l10n/translation';
import {patch} from '@web/core/utils/patch';
import {PaymentForm} from '@payment/interactions/payment_form';

patch(PaymentForm.prototype, {

    /**
     * @override
     */
    setup() {
        this.submitButton = this.el.querySelector('[adapt-label-for-cod="True"]');
        this.submitButtonDefaultLabel = this.submitButton.textContent;
        super.setup(...arguments);
    },


     /**
     * Override of `payment`.
     *
     * @private
     * @param {HTMLInputElement} radio - The radio button linked to the payment option.
     * @return {void}
     */
     async _expandInlineForm(radio) {
         if (radio.dataset.paymentMethodCode === 'cash_on_delivery') {
             this.submitButton.textContent = _t("Place order");
         }
         else {
             this.submitButton.textContent = this.submitButtonDefaultLabel;
         }
         return await super._expandInlineForm(...arguments);
     }

});
