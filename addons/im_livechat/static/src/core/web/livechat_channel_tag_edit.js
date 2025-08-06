import { Component, onWillStart, useEffect, useRef, useState } from "@odoo/owl";

import { useService } from "@web/core/utils/hooks";
import { useSequential } from "@mail/utils/common/hooks";
import { useDebounced } from "@web/core/utils/timing";

export class ChannelTagEdit extends Component {
    static components = {};
    static props = ["autofocus?", "thread?", "close?", "selectedTags?", "state?"];
    static template = "im_livechat.ChannelTagEdit";

    setup() {
        super.setup();
        this.orm = useService("orm");
        this.store = useService("mail.store");
        this.inputRef = useRef("input");
        this.sequential = useSequential();
        this.state = useState({
            selectableTags: [],
            selectedTags: [...(this.props.selectedTags || [])],
            searchStr: "",
        });
        this.debouncedFetchChannelTags = useDebounced(this.fetchChannelTags.bind(this), 250);
        onWillStart(() => {
            this.fetchChannelTags();
        });
        useEffect(
            () => {
                if (this.props.autofocus) {
                    this.inputRef.el?.focus();
                }
            },
            () => [this.props.autofocus]
        );
    }

    async fetchChannelTags() {
        const results = await this.sequential(() =>
            this.orm.searchRead(
                "im_livechat.channel.tag",
                [["name", "ilike", this.state.searchStr]],
                ["id", "name"],
                { limit: 30 }
            )
        );
        if (!results) {
            return;
        }
        const result = this.store["im_livechat.channel.tag"].insert(results);
        this.state.selectableTags = result;
    }

    onInput() {
        this.state.searchStr = this.inputRef.el.value;
        this.debouncedFetchChannelTags();
    }

    onClickSelectableTag(tag) {
        if (tag.in(this.state.selectedTags)) {
            const index = this.state.selectedTags.indexOf(tag);
            if (index !== -1) {
                this.state.selectedTags.splice(index, 1);
            }
            return;
        }
        this.state.selectedTags.push(tag);
    }

    onClickSelectedTag(tag) {
        const index = this.state.selectedTags.indexOf(tag);
        this.state.selectedTags.splice(index, 1);
    }

    async onClickSave() {
        const selectedTagIds = this.state.selectedTags.map((tag) => tag.id).sort();
        const currentTagIds = this.props.thread.livechat_channel_tag_ids
            .map((tag) => tag.id)
            .sort();
        if (JSON.stringify(selectedTagIds) === JSON.stringify(currentTagIds)) {
            this.props.close();
            return;
        }
        await this.orm.write("discuss.channel", [this.props.thread.id], {
            livechat_channel_tag_ids: selectedTagIds.length ? selectedTagIds : false,
        });
        this.props.close();
    }
}
