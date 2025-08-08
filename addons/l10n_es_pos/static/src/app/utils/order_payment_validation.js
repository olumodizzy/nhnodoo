import OrderPaymentValidation from "@point_of_sale/app/utils/order_payment_validation";
import { patch } from "@web/core/utils/patch";

patch(OrderPaymentValidation.prototype, {
    shouldDownloadInvoice() {
        return this.pos.config.is_spanish
            ? !this.order.is_l10n_es_simplified_invoice
            : super.shouldDownloadInvoice();
    },
    async beforePostPushOrderResolve(order, order_server_ids) {
        if (this.pos.config.is_spanish) {
            const invoiceName = await this.pos.data.call("pos.order", "get_invoice_name", [
                order_server_ids,
            ]);
            order.invoice_name = invoiceName;
        }
        return super.beforePostPushOrderResolve(...arguments);
    },
});
