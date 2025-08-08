import { patch } from "@web/core/utils/patch";
import * as spreadsheet from "@odoo/o-spreadsheet";
import { useService } from "@web/core/utils/hooks";
import { navigateToOdooDatasourceFromChart } from "../odoo_chart/odoo_chart_helpers";

patch(spreadsheet.components.FigureComponent.prototype, {
    setup() {
        super.setup();
        this.menuService = useService("menu");
        this.actionService = useService("action");
        this.notificationService = useService("notification");
    },
    async navigateToOdooDataSource(newWindow) {
        await navigateToOdooDatasourceFromChart(this.env, this.props.figureUI.id, newWindow);
    },
    get hasOdooLink() {
        return (
            this.env.model.getters.getChartLinkedDataSource(this.props.figureUI.id) !== undefined
        );
    },
    async onClick() {
        try {
            const definition = this.env.model.getters.getChartDefinition(this.props.figureUI.id);
            if (
                this.env.isDashboard() &&
                this.hasOdooLink &&
                (definition.type === "scorecard" || definition.type === "gauge")
            ) {
                await this.navigateToOdooDataSource();
            }
        } catch {
            // Throws if the figure isn't a chart
        }
    },
});
