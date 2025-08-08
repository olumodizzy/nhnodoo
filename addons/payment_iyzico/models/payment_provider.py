# Part of Odoo. See LICENSE file for full copyright and licensing details.

import base64
import hashlib
import hmac
import random
import string

from odoo import fields, models

from odoo.addons.payment_iyzico import const


class PaymentProvider(models.Model):
    _inherit = 'payment.provider'

    code = fields.Selection(
        selection_add=[('iyzico', "Iyzico")], ondelete={'iyzico': 'set default'}
    )
    iyzico_key_id = fields.Char(
        string="Iyzico Key Id",
        help="The key solely used to identify the account with Iyzico.",
        required_if_provider='iyzico',
    )
    iyzico_key_secret = fields.Char(
        string="Iyzico Key Secret",
        required_if_provider='iyzico',
        groups='base.group_system',
    )

    # === COMPUTE METHODS === #

    def _get_supported_currencies(self):
        """Override of `payment` to return the supported currencies. """
        supported_currencies = super()._get_supported_currencies()
        if self.code == 'iyzico':
            supported_currencies = supported_currencies.filtered(
                lambda c: c.name in const.SUPPORTED_CURRENCIES
            )
        return supported_currencies

    # === CRUD METHODS === #

    def _get_default_payment_method_codes(self):
        """Override of `payment` to return the default payment method codes. """
        if self.code != 'iyzico':
            return super()._get_default_payment_method_codes()
        return const.DEFAULT_PAYMENT_METHOD_CODES

    # === BUSINESS METHODS === #

    def _iyzico_calculate_signature(self, data):
        """Compute the signature for the provided data according to the Iyzico documentation.

        Note: self.ensure_one()

        :param dict data: The data to sign.
        :return: The calculated signature.
        :rtype: str
        """
        self.ensure_one()

        def strip_tailing_zero(amount):
            return amount.endswith('.0') and amount.replace('.0', '') or amount

        # Create the key for HMAC
        data_to_encrypt = ':'.join([
            data.get('paymentStatus', ''),
            data.get('paymentId', ''),
            data.get('currency', ''),
            data.get('basketId', ''),
            data.get('conversationId', ''),
            strip_tailing_zero(str(data.get('paidPrice', 0))),
            strip_tailing_zero(str(data.get('price', 0))),
            data.get('token', ''),
        ])

        return self._iyzico_generate_signature(data_to_encrypt)

    # === REQUEST HELPERS === #

    def _build_request_url(self, endpoint, **kwargs):
        if self.code != 'iyzico':
            return super()._build_request_url(endpoint, **kwargs)

        if self.state == 'enabled':
            api_url = 'https://api.iyzipay.com'
        else:
            api_url = 'https://sandbox-api.iyzipay.com'

        return f'{api_url}/{endpoint}'

    def _build_request_headers(self, method, endpoint, payload=None, **kwargs):
        if self.code != 'iyzico':
            return super()._build_request_headers(method, endpoint, payload=payload, **kwargs)

        random_string = self._iyzico_generate_random_string()
        data_string = f'{random_string}/{endpoint}{payload}'
        signature = self._iyzico_generate_signature(data_string)
        authorization_params = [
            'apiKey:' + self.iyzico_key_id,
            'randomKey:' + random_string,
            'signature:' + signature
        ]
        # Base64 encoding
        hash_base64 = base64.b64encode('&'.join(authorization_params).encode()).decode()

        return {
            'Authorization': f'IYZWSv2 {hash_base64}',
            'Content-type': 'application/json',
            'x-iyzi-client-version': 'iyzipay-python-1.0.45',
            'x-iyzi-rnd': random_string,
        }

    @staticmethod
    def _iyzico_generate_random_string(size=8):
        """Generate random string of ASCII letters and digits of given size.

        :param int size: Required length of random string (default 8).
        :return: Random string of given size.
        :rtype: str
        """
        return ''.join(
            random.SystemRandom().choice(
                string.ascii_letters + string.digits
            ) for _ in range(size)
        )

    def _iyzico_generate_signature(self, data_to_encrypt):
        """Generate siqngature to call Iyzico API or Verify received response.

        :param str data_to_encrypt: Data to generate signature from.
        :return: Hexadecimal string to used as signature.
        :rtype: str
        """
        secret = self.iyzico_key_secret
        return hmac.new(
            secret.encode(), msg=data_to_encrypt.encode(), digestmod=hashlib.sha256
        ).hexdigest()

    def _parse_response_error(self, response):
        if self.code != 'iyzico':
            return super()._parse_response_error(response)
        return response.json().get('errorMessage')
