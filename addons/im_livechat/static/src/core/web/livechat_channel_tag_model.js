import { Record } from "@mail/core/common/record";

export class LivechatChannelTag extends Record {
    static _name = "im_livechat.channel.tag";
    static id = "id";

    /** @type {number} */
    id;
    /** @type {string} */
    name;
}
LivechatChannelTag.register();
