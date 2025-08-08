# Part of Odoo. See LICENSE file for full copyright and licensing details.

import json

from werkzeug import urls

from odoo import api, models
from odoo.exceptions import ValidationError

from odoo.addons.payment import utils as payment_utils
from odoo.addons.payment.logging import get_payment_logger
from odoo.addons.payment_iyzico.const import PAYMENT_STATUS_MAPPING
from odoo.addons.payment_iyzico.controllers.main import IyzicoController


_logger = get_payment_logger(__name__)


class PaymentTransaction(models.Model):
    _inherit = 'payment.transaction'

    # === BUSINESS METHODS - PRE-PROCESSING === #

    def _get_specific_rendering_values(self, processing_values):
        """Override of `payment` to return Iyzico specific processing values.

         Note: self.ensure_one() from `_get_specific_rendering_values`

        :param dict processing_values: The generic and specific processing values of the
                                       transaction.
        :return: The provider-specific processing values.
        :rtype: dict
        """
        if self.provider_code != 'iyzico':
            return super()._get_specific_rendering_values(processing_values)

        api_url = self._iyzico_payment_page_url()

        # Extract the payment link URL and params and embed them in the redirect form.
        parsed_url = urls.url_parse(api_url)
        url_params = urls.url_decode(parsed_url.query)

        return {
            'api_url': api_url,
            'url_params': url_params,  # Encore the params as inputs to preserve them.
        }

    def _iyzico_payment_page_url(self):
        """Intialize checkout form request and return Iyzico payment page url.

        :return: Payment page url.
        :rtype: str
        """
        payload = self._iyzico_prepare_checkoutform_initialize_payload()
        try:
            transaction_data = self._send_api_request(
                'POST',
                'payment/iyzipos/checkoutform/initialize/auth/ecom',
                data=json.dumps(payload),
            )
        except ValidationError as error:
            self._set_error(str(error))
            return {}

        # Temporary store transaction token to fetch transaction in the callback and overwrite with
        # actual provider reference while processing payment
        self.provider_reference = transaction_data.get('token')

        return transaction_data.get('paymentPageUrl')

    def _iyzico_prepare_checkoutform_initialize_payload(self):
        """Create payload for the checkoutform initialize request based on the transaction values.

        :return: The request payload.
        :rtype: dict
        """
        base_url = self.provider_id.get_base_url()
        first_name, last_name = payment_utils.split_partner_name(self.partner_name)
        return {
            'basketId': self.reference,
            # Dummy basket item as it is required in iyzico
            'basketItems': [{
                'id': 'Dummy ItemID',
                'price': self.amount,
                'name': 'Dummy Product',
                'category1': 'Dummy Category',
                'itemType': "VIRTUAL",
            }],
            'billingAddress': {
                'address': self.partner_address,
                'contactName': self.partner_name,
                'city': self.partner_city,
                'country': self.partner_country_id.name,
            },
            'buyer': {
                'id': self.id,
                'name': first_name,
                'surname': last_name,
                'identityNumber': f'{first_name}_{self.partner_id.id}',
                'email': self.partner_email,
                'registrationAddress': self.partner_address,
                'city': self.partner_city,
                'country': self.partner_country_id.name,
                'ip': self.id,
            },
            'callbackUrl': urls.url_join(base_url, IyzicoController._return_url),
            'conversationId': self.reference,
            'currency': self.currency_id.name,
            'locale': self.env.lang == 'tr_TR' and 'tr' or 'en',
            "paidPrice": self.amount,
            'price': self.amount,
        }

    # === BUSINESS METHODS - PROCESSING === #

    def _extract_amount_data(self, payment_data):
        """Override of `payment` to extract the amount and currency from the payment data. """
        if self.provider_code != 'iyzico':
            return super()._extract_amount_data(payment_data)

        return {
            'amount': payment_data.get('price'),
            'currency_code': payment_data.get('currency'),
        }

    @api.model
    def _search_by_reference(self, provider_code, payment_data):
        """Override of `payment` to find the transaction based on Iyzico data.

        :param str provider_code: The code of the provider that handled the transaction.
        :param dict payment_data: The payment data sent by the provider.
        :return: The transaction if found.
        :rtype: recordset of `payment.transaction`
        """
        if provider_code != 'iyzico':
            return super()._search_by_reference(provider_code, payment_data)

        transaction_token = payment_data.get('token')
        tx = self
        if not transaction_token:
            _logger.warning(
                "Received payment data from provider %s with missing transaction token.",
                provider_code,
            )
            return tx

        return self.search(
            domain=[('provider_reference', '=', transaction_token), ('provider_code', '=', 'iyzico')],
        limit=1)

    def _apply_updates(self, payment_data):
        """Override of payment to update the transaction based on the payment data. """
        if self.provider_code != 'iyzico':
            return super()._apply_updates(payment_data)

        # Update the provider reference.
        self.provider_reference = payment_data.get('paymentId')

        # Update the payment state.
        status = payment_data.get('paymentStatus')
        if status in PAYMENT_STATUS_MAPPING['done']:
            self._set_done()
        elif status in PAYMENT_STATUS_MAPPING['error']:
            self._set_error(self.env._(
                "An error occurred during processing of your payment (code %(code)s:"
                " %(explanation)s). Please try again.",
                code=status, explanation=payment_data.get('errorMessage'),
            ))
        else:
            _logger.warning(
                "Received data with invalid payment status (%s) for transaction with reference %s",
                status, self.reference
            )
            self._set_error(self.env._("Unknown status code: %s", status))
