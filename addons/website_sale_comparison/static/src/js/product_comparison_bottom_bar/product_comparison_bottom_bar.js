import { Component, onWillStart, onWillDestroy, useState } from '@odoo/owl';
import { rpc } from '@web/core/network/rpc';
import { useBus } from '@web/core/utils/hooks';
import { formatCurrency } from '@web/core/currency';
import comparisonUtils from '@website_sale_comparison/js/website_sale_comparison_utils';
import { ProductRow } from '../product_row/product_row';

export class ProductComparisonBottomBar extends Component {
    static template = 'website_sale_comparison.ProductComparisonBottomBar';
    static components = { ProductRow };
    static props = {
        bus: Object,
    };

    setup() {
        super.setup();
        this.state = useState({
            products: new Map(),
            isVisible: false,
            isFullwidth: this._detectFullwidthLayout()
        });
        useBus(this.props.bus, 'comparison_products_changed', (_) => this._loadProducts());
        onWillStart(this._loadProducts);
        
        // Refresh state when page becomes visible (e.g., after back navigation)
        this._handleVisibilityChange = () => {
            if (!document.hidden) {
                this._loadProducts();
            }
        };
        document.addEventListener('visibilitychange', this._handleVisibilityChange);
        window.addEventListener('focus', this._handleVisibilityChange);
        
        // Cleanup event listeners when component is destroyed
        onWillDestroy(() => {
            document.removeEventListener('visibilitychange', this._handleVisibilityChange);
            window.removeEventListener('focus', this._handleVisibilityChange);
        });
    }

    /**
     * Detect if the current page uses fullwidth layout.
     */
    _detectFullwidthLayout() {
        // Check for the shop's fullwidth layout
        const shopContainer = document.querySelector('.oe_website_sale');
        if (shopContainer && shopContainer.classList.contains('container-fluid')) {
            return true;
        }
        
        // Fallback: check if any container-fluid exists in the main content area
        const mainContent = document.querySelector('main, .o_content, #wrapwrap');
        if (mainContent && mainContent.querySelector('.container-fluid')) {
            return true;
        }
        
        return false;
    }

    /**
     * Load the products to compare from the server.
     * This method also removes any products that are no longer available from the comparison.
     */
    async _loadProducts() {
        const productIds = comparisonUtils.getComparisonProductIds();
        this.state.isVisible = productIds.length > 0;

        if (!productIds.length) {
            this.state.products.clear();
            return;
        }

        // Quick check: if product IDs match current state, no need to reload
        const currentProductIds = Array.from(this.state.products.keys());
        if (productIds.length === currentProductIds.length && 
            productIds.every(id => currentProductIds.includes(id))) {
            return;
        }

        const productData = await rpc('/shop/compare/get_product_data', {
            product_ids: productIds,
        });

        this.state.products.clear();
        // Preserve the order from the cookie by iterating productIds in order
        productIds.forEach((productId) => {
            const product = productData.find(p => p.id === productId);
            if (product) {
                this.state.products.set(product.id, product);
            }
        });

        if (productIds.length > productData.length) {
            comparisonUtils.setComparisonProductIds(Array.from(this.state.products.keys()));
        }
    }

    /**
     * Get the URL of the comparison page with the selected products.
     * @return {string} The URL of the comparison page.
     */
    get comparisonUrl() {
        const productIds = Array.from(this.state.products.keys());
        return `/shop/compare?products=${encodeURIComponent(productIds.join(','))}`;
    }

    /**
     * Get the count of products being compared.
     * @return {number} The number of products.
     */
    get productCount() {
        return this.state.products.size;
    }

    /**
     * Check if we're currently on the comparison page.
     * @return {boolean} True if on comparison page.
     */
    get isOnComparisonPage() {
        return window.location.pathname.includes('/shop/compare');
    }

    /**
     * Clear all products from the comparison.
     */
    clearAll() {
        this._clearComparisonList();
    }

    /**
     * "Done comparing" action - clears all products and goes to shop.
     */
    doneComparing() {
        this._clearComparisonList();
        window.location.href = '/shop';
    }

    /**
     * Shared logic to clear the comparison list.
     */
    _clearComparisonList() {
        comparisonUtils.setComparisonProductIds([]);
        this.props.bus.dispatchEvent(new CustomEvent('comparison_products_changed', { bubbles: true }));
    }

    /**
     * Go back to previous page.
     */
    goBack() {
        // Store current URL to detect if back navigation worked
        const currentUrl = window.location.href;
        
        // Try to go back
        window.history.back();
        
        // Fallback: if we're still on the same page after a short delay, redirect to shop
        setTimeout(() => {
            if (window.location.href === currentUrl) {
                window.location.href = '/shop';
            }
        }, 100);
    }

    /**
     * Remove a specific product from the comparison.
     * @param {number} productId - The ID of the product to remove.
     */
    _removeProduct(productId) {
        comparisonUtils.removeComparisonProduct(productId);
        this.props.bus.dispatchEvent(new CustomEvent('comparison_products_changed', { bubbles: true }));
    }

    /**
     * Format a price with currency symbol.
     * @param {number} price - The price to format.
     * @param {number} currencyId - The currency ID.
     * @return {string} The formatted price.
     */
    formatPrice(price, currencyId) {
        return formatCurrency(price, currencyId);
    }
}
