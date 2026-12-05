import { ModelName } from "./Base";
import BaseDao from "./BaseDao";

export class OrderDao extends BaseDao {
  protected static modelName: ModelName = "Order";
  constructor() {
    super();
  }
}
