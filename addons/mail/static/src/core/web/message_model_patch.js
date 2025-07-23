import { Message } from "@mail/core/common/message_model";

import { patch } from "@web/core/utils/patch";

/** @type {import("models").Message} */
const messagePatch = {
    /** @param {import("models").Thread} thread the thread where the message is shown */
    canReplyAll(thread) {
        return this.canForward(thread) && !this.isNote;
    },
    /** @param {import("models").Thread} thread */
    canForward(thread) {
        if (!thread) {
            return false;
        }
        return (
            !["discuss.channel", "mail.box"].includes(thread.model) &&
            ["comment", "email"].includes(this.message_type)
        );
    },
    /** @param {import("models").Thread} thread  */
    canMoveToInbox(thread, isInChatter) {
        if (!thread) {
            return false;
        }
        return (
            this.store.self?.main_user_id?.notification_type === "inbox" &&
            this.needaction != true &&
            (thread.id === "history" || isInChatter)
        );
    },
};
patch(Message.prototype, messagePatch);
