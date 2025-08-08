import {patch} from '@web/core/utils/patch';
import {PaymentForm} from '@payment/interactions/payment_form';

patch(PaymentForm.prototype, {

     /**
      * Create an event listener for the payment button located outside the payment form.
      * @override
     */
     async start() {
         const submitButtons = document.querySelectorAll('[name="o_payment_submit_button"]');
         submitButtons.forEach(  // Support the additional PayPal buttons acting as submit buttons.
             submitButton => submitButton.addEventListener('click', ev => this.submitForm(ev))
         );
         return await super.start(...arguments);
     }

});
