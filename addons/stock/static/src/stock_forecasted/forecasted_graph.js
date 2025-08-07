import { registry } from "@web/core/registry";
import { GraphRenderer } from "@web/views/graph/graph_renderer";
import { graphView } from "@web/views/graph/graph_view";

export class StockForecastedGraphRenderer extends GraphRenderer {
    static template = "stock.ForecastedGraphRenderer";

    getLineChartData() {
        const data = super.getLineChartData();
        // Ensure the line chart is stepped
        data.datasets.forEach((dataset) => {
            dataset.stepped = true;
            dataset.spanGaps = true;
            for(let i = 0; i < dataset.data.length; i++) {
                if (dataset.data[i] === false) {
                    dataset.data[i] = null; // Convert false to null for the graph
                }
            }
        });
        return data;
    }
};

export const StockForecastedGraphView = {
    ...graphView,
    Renderer: StockForecastedGraphRenderer,
};

registry.category("views").add("stock_forecasted_graph", StockForecastedGraphView);
