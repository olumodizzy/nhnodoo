import { scrollTo } from "@html_builder/utils/scrolling";
import {
    Component,
    onMounted,
    onWillStart,
    onWillUnmount,
    useEffect,
    useExternalListener,
    useRef,
} from "@odoo/owl";

export class BackgroundPositionOverlay extends Component {
    static template = "website.BackgroundPositionOverlay";
    static props = {
        editingElement: { validate: (p) => p.nodeType === Node.ELEMENT_NODE },
        mockEditingElOnImg: { validate: (p) => p.tagName === "IMG" },
        applyPosition: { type: Function },
        discardPosition: { type: Function },
        editable: { validate: (p) => p.nodeType === Node.ELEMENT_NODE },
    };

    setup() {
        this.iframe = this.props.editable.ownerDocument.defaultView.frameElement;
        this.bgDraggerRef = useRef("bgDragger");
        this.backgroundOverlayRef = useRef("backgroundOverlay");
        this.overlayContentRef = useRef("overlayContent");
        this.overlayMask = useRef("overlayMask");
        this.builderOverlayContainer = document.querySelector(
            "[data-oe-local-overlay-id='builder-overlay-container']"
        );
        this._dimensionOverlay = this.dimensionOverlay.bind(this);
        this.targetContainerEl = this.props.editingElement.classList.contains("s_parallax_bg")
            ? this.props.editingElement.parentElement
            : this.props.editingElement;

        // Discard when clicking anywhere on the page
        const editableDocument = this.props.editable.ownerDocument;
        useExternalListener(editableDocument, "pointerdown", this.discard.bind(this));
        useExternalListener(document, "pointerdown", this.discard.bind(this));

        onWillStart(async () => {
            const position = getComputedStyle(this.props.editingElement)
                .backgroundPosition.split(" ")
                .map((v) => parseInt(v));
            const delta = this.getBackgroundDelta();
            // originalPosition kept in % for when movement in one direction
            // doesn't make sense.
            this.originalPosition = { left: position[0], top: position[1] };
            // Convert % values to pixels for current position because
            // mouse movement is in pixels.
            this.currentPosition = {
                left: (position[0] / 100) * delta.x || 0,
                top: (position[1] / 100) * delta.y || 0,
            };
            // Make sure the editing element is visible
            // TODO: check; the overlay could fail to be visible if the editing
            // element is too big.
            const rect = this.props.editingElement.getBoundingClientRect();
            const isEditingElEntirelyVisible =
                rect.top >= 0 &&
                rect.bottom <= this.props.editingElement.ownerDocument.defaultView.innerHeight;
            if (!isEditingElEntirelyVisible) {
                await scrollTo(this.props.editingElement, { extraOffset: 50 });
            }
        });

        onMounted(() => {
            this.dimensionOverlay();
            this.targetContainerEl.classList.add("o_we_background_positioning");
            this.backgroundOverlayRef.el.addEventListener("wheel", (e) => {
                if (e.ctrlKey) {
                    return;
                }
                this.iframe.contentWindow.scrollBy(e.deltaX, e.deltaY);
            });

            this.iframe.contentWindow.addEventListener("resize", this._dimensionOverlay);
            this.iframe.contentWindow.addEventListener("scroll", this._dimensionOverlay);
        });

        useEffect(() => {
            this.tooltip = window.Tooltip.getOrCreateInstance(this.bgDraggerRef.el, {
                trigger: "manual",
                container: this.backgroundOverlayRef.el,
            });
            this.tooltip.show();
        });

        onWillUnmount(() => {
            this.iframe.contentWindow.removeEventListener("resize", this._dimensionOverlay);
            this.iframe.contentWindow.removeEventListener("scroll", this._dimensionOverlay);
            this.builderOverlayContainer.style.clipPath = "";
            this.targetContainerEl.classList.remove("o_we_background_positioning");
            this.tooltip.dispose();
            if (this._styleObserver) {
                this._styleObserver.disconnect();
            }
        });
    }

    apply() {
        this.props.applyPosition(getComputedStyle(this.props.editingElement).backgroundPosition);
    }

    discard() {
        this.props.editingElement.style.backgroundPosition = `${this.originalPosition.left}% ${this.originalPosition.top}%`;
        this.props.discardPosition();
    }

    onDragBackgroundStart(ev) {
        const onDragBackgroundMove = this.onDragBackgroundMove.bind(this);
        this.bgDraggerRef.el.classList.add("o_we_grabbing");

        const documentEl = window.document;
        documentEl.body.style.cursor = "grabbing";
        documentEl.addEventListener("mousemove", onDragBackgroundMove);
        documentEl.addEventListener(
            "mouseup",
            () => {
                this.bgDraggerRef.el.classList.remove("o_we_grabbing");
                documentEl.body.style.cursor = "";
                documentEl.removeEventListener("mousemove", onDragBackgroundMove);
            },
            { once: true }
        );
    }

    /**
     * Drags the overlay's background image.
     *
     */
    onDragBackgroundMove(ev) {
        ev.preventDefault();

        const delta = this.getBackgroundDelta();
        this.currentPosition.left = clamp(this.currentPosition.left + ev.movementX, [0, delta.x]);
        this.currentPosition.top = clamp(this.currentPosition.top + ev.movementY, [0, delta.y]);

        const percentPosition = {
            left: (this.currentPosition.left / delta.x) * 100,
            top: (this.currentPosition.top / delta.y) * 100,
        };
        // In cover mode, one delta will be 0 and dividing by it will yield
        // Infinity. Defaulting to originalPosition in that case (can't be
        // dragged).
        percentPosition.left = isFinite(percentPosition.left)
            ? percentPosition.left
            : this.originalPosition.left;
        percentPosition.top = isFinite(percentPosition.top)
            ? percentPosition.top
            : this.originalPosition.top;

        this.props.editingElement.style.backgroundPosition = `${percentPosition.left}% ${percentPosition.top}%`;

        function clamp(val, bounds) {
            // We sort the bounds because when one dimension of the rendered
            // background is larger than the container, delta is negative, and
            // we want to use it as lower bound.
            bounds = bounds.sort();
            return Math.max(bounds[0], Math.min(val, bounds[1]));
        }
    }

    dimensionOverlay() {
        const iframeRect = this.iframe.getBoundingClientRect();
        const targetContainerRect = this.targetContainerEl.getBoundingClientRect();
        const scale = this.getIframeContainerScale();
        const scaledTargetContainerRect = {
            top: scale * targetContainerRect.top,
            right: scale * targetContainerRect.right,
            bottom: scale * targetContainerRect.bottom,
            left: scale * targetContainerRect.left,
            width: scale * targetContainerRect.width,
            height: scale * targetContainerRect.height,
        };

        const clipPath = `polygon(
            evenodd,
            0 0, 100% 0,100% 100%, 0 100%, 0 0,
            ${scaledTargetContainerRect.left}px ${scaledTargetContainerRect.top}px,
            ${scaledTargetContainerRect.right}px ${scaledTargetContainerRect.top}px,
            ${scaledTargetContainerRect.right}px ${scaledTargetContainerRect.bottom}px,
            ${scaledTargetContainerRect.left}px ${scaledTargetContainerRect.bottom}px,
            ${scaledTargetContainerRect.left}px ${scaledTargetContainerRect.top}px)
        `;
        this.overlayMask.el.style.clipPath = clipPath;
        this.builderOverlayContainer.style.clipPath = clipPath;

        Object.assign(this.backgroundOverlayRef.el.style, {
            left: `${iframeRect.left}px`,
            top: `${iframeRect.top}px`,
            height: `${iframeRect.height}px`,
            width: `${this.props.editable.clientWidth * scale}px`,
        });
        Object.assign(this.overlayContentRef.el.style, {
            left: `${scaledTargetContainerRect.left}px`,
            top: `${scaledTargetContainerRect.top}px`,
        });
        const overlayButtonsEl = this.overlayContentRef.el.querySelector(".o_we_overlay_buttons");
        overlayButtonsEl.style.top = `${Math.max(0, -scaledTargetContainerRect.top)}px`;

        this.bgDraggerRef.el.style.setProperty(
            "width",
            `${scaledTargetContainerRect.width}px`,
            "important"
        );
        this.bgDraggerRef.el.style.setProperty(
            "height",
            `${scaledTargetContainerRect.height}px`,
            "important"
        );

        // Refresh tooltip position after overlay reposition
        if (this.tooltip) {
            this.tooltip.update();
        }
    }

    getIframeContainerScale() {
        const matrix = getComputedStyle(this.iframe.parentElement).transform;
        if (matrix === "none") {
            return 1;
        }
        const values = matrix
            .match(/matrix\(([^)]+)\)/)[1]
            .split(",")
            .map(parseFloat);
        return values[0];
    }

    /**
     * Returns the difference between the editing element's size and the
     * background's rendered size. Background position values in % are a
     * percentage of this.
     *
     */
    getBackgroundDelta() {
        const bgSize = getComputedStyle(this.props.editingElement).backgroundSize;
        const editingElDimension = this.props.editingElement.getBoundingClientRect();
        if (bgSize !== "cover") {
            let [width, height] = bgSize.split(" ");
            if (width === "auto" && (height === "auto" || !height)) {
                return {
                    x: editingElDimension.width - this.props.mockEditingElOnImg.naturalWidth,
                    y: editingElDimension.height - this.props.mockEditingElOnImg.naturalHeight,
                };
            }
            // At least one of width or height is not auto, so we can use it to
            // calculate the other if it's not set.
            [width, height] = [parseInt(width), parseInt(height)];
            return {
                x:
                    editingElDimension.width -
                    (width ||
                        (height * this.props.mockEditingElOnImg.naturalWidth) /
                            this.props.mockEditingElOnImg.naturalHeight),
                y:
                    editingElDimension.height -
                    (height ||
                        (width * this.props.mockEditingElOnImg.naturalHeight) /
                            this.props.mockEditingElOnImg.naturalWidth),
            };
        }

        const renderRatio = Math.max(
            editingElDimension.width / this.props.mockEditingElOnImg.naturalWidth,
            editingElDimension.height / this.props.mockEditingElOnImg.naturalHeight
        );

        return {
            x:
                editingElDimension.width -
                Math.round(renderRatio * this.props.mockEditingElOnImg.naturalWidth),
            y:
                editingElDimension.height -
                Math.round(renderRatio * this.props.mockEditingElOnImg.naturalHeight),
        };
    }
}
