import { describe, test, expect } from "@odoo/hoot";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { setupPosEnv } from "@point_of_sale/../tests/unit/utils";
import { ControlButtons } from "@point_of_sale/app/screens/product_screen/control_buttons/control_buttons";
import { definePosModels } from "@point_of_sale/../tests/unit/data/generate_model_definitions";
import { addProductLineToOrder } from "@pos_loyalty/../tests/unit/utils";

definePosModels();

describe("control_buttons.js", () => {
    test("_applyReward", async () => {
        const store = await setupPosEnv();
        const models = store.models;
        const order = store.addNewOrder();

        const card = models["loyalty.card"].get(1);
        const reward = models["loyalty.reward"].get(2);

        await addProductLineToOrder(store, order);
        const potentialQty = order.getOrderlines().reduce((acc, line) => acc + line.qty, 0);

        const component = await mountWithCleanup(ControlButtons, {});

        const result = await component._applyReward(reward, card.id, potentialQty);

        expect(result).toBe(true);
    });

    test("getPotentialRewards", async () => {
        const store = await setupPosEnv();
        const models = store.models;
        const order = store.addNewOrder();

        const loyaltyProgram = models["loyalty.program"].get(1);

        const card = models["loyalty.card"].get(1);

        await addProductLineToOrder(store, order);
        order._code_activated_coupon_ids = [card];

        const component = await mountWithCleanup(ControlButtons, {});

        const rewards = component.getPotentialRewards();

        expect(rewards.map((r) => r.reward.id)).toEqual([1]);
        expect(rewards[0].reward.program_id).toEqual(loyaltyProgram);
        expect(rewards[0].reward.program_id.name).toBe("Loyalty Program");
    });
});
