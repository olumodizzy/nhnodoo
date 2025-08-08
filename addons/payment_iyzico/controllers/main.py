# Part of Odoo. See LICENSE file for full copyright and licensing details.

import hmac
import json
import pprint

from werkzeug.exceptions import Forbidden

from odoo import http
from odoo.exceptions import ValidationError
from odoo.http import request

from odoo.addons.payment.logging import get_payment_logger


_logger = get_payment_logger(__name__)


class IyzicoController(http.Controller):
    _return_url = '/payment/iyzico/return'

    @http.route(_return_url, type='http', auth='public', methods=['POST'], csrf=False)
    def iyzico_return_from_checkout(self, **data):
        """Process the payment data sent by Iyzico after redirection from checkout.

        :param dict data: The payment data.
        """
        _logger.info("Handling redirection from Iyzico with data:\n%s", pprint.pformat(data))
        self._verify_and_process(data)

        return request.redirect('/payment/status')

    @staticmethod
    def _verify_and_process(data):
        """Verify and process the payment data sent by Iyzico.

        :param dict data: The payment data.
        :return: None
        """
        tx_sudo = request.env['payment.transaction'].sudo()._search_by_reference('iyzico', data)
        if not tx_sudo:
            return

        try:
            cf_response = tx_sudo._send_api_request(
                'POST',
                'payment/iyzipos/checkoutform/auth/ecom/detail',
                data=json.dumps({
                    'conversationId': tx_sudo.reference,
                    'locale': request.env.lang == 'tr_TR' and 'tr' or 'en',
                    'token': data.get('token'),
                }),
            )

            # Check the integrity of the payment
            IyzicoController._verify_signature(cf_response, tx_sudo)
            tx_sudo._process('iyzico', cf_response)
        except ValidationError:
            _logger.exception("Unable to process the payment data.")

    @staticmethod
    def _verify_signature(payment_data, tx_sudo):
        """Check that the received signature matches the expected one.

        :param dict payment_data: The payment data.
        :param recordset tx_sudo: The sudoed transaction referenced by the payment data, as a
                                  `payment.transaction` record.
        :return: None
        :raise Forbidden: If the signatures don't match.
        """
        received_signature = payment_data.get('signature')
        if not received_signature:
            _logger.warning("Received payment data with missing signature")
            raise Forbidden()

        # Compare the received signature with the expected signature computed from the data.
        expected_signature = tx_sudo.provider_id._iyzico_calculate_signature(payment_data)
        if not hmac.compare_digest(received_signature, expected_signature):
            _logger.warning("Received payment data with invalid signature")
            raise Forbidden()
