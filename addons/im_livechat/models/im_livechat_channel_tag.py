# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import fields, models


class Im_LivechatChannelTag(models.Model):
    """Tags for Live Chat users."""

    _name = "im_livechat.channel.tag"
    _description = "Live Chat Channel Tags"
    _order = "name"

    name = fields.Char("Name", required=True, translate=True)
    discuss_channel_ids = fields.Many2many(
        "discuss.channel",
        "discuss_channel_livechat_channel_tag_rel",
        string="Discuss Channels",
    )

    _name_unique = models.UniqueIndex("(name)")
