import { $Enums, Prisma } from "@prisma/client";
import { ModelName } from "./Base";
import BaseDao from "./BaseDao";
export class ProductDao extends BaseDao {
  protected static modelName: ModelName = "Product";
  constructor() {
    super();
  }

  static async findWithFilter(
    filters: {
      search?: string;
      categoryId?: string;
      subcategoryId?: string;
      minPrice?: number;
      maxPrice?: number;
      brand?: string;
      sortBy?: string;
      sortOrder?: "ASC" | "DESC";
    },
    page?: number,
    limit?: number,
  ) {
    let query: any = {};
    if (filters?.search)
      query.$or = [
        {
          name: { $contains: filters?.search || "" },
        },
        {
          description: { $contains: filters?.search || "" },
        },
        {
          brand: { $contains: filters?.search || "" },
        },
        {
          "category.name": { $contains: filters?.search || "" },
        },
        {
          "subcategory.name": { $contains: filters?.search || "" },
        },
      ];

    if (filters.categoryId) query.categoryId = filters.categoryId;
    if (filters.subcategoryId) query.subcategoryId = filters.subcategoryId;
    if (
      (filters.minPrice !== undefined && filters.minPrice !== null && filters.minPrice !== "") ||
      (filters.maxPrice !== undefined && filters.maxPrice !== null && filters.maxPrice !== "")
    ) {
      query.salePrice = {};
      if (filters.minPrice !== undefined && filters.minPrice !== null && filters.minPrice !== "") {
        query.salePrice.gte = Number(filters.minPrice);
      }
      if (filters.maxPrice !== undefined && filters.maxPrice !== null && filters.maxPrice !== "") {
        query.salePrice.lte = Number(filters.maxPrice);
      }
    }
    if (filters.brand) query.brand = filters.brand;

    const sortBy = filters?.sortBy || "createdAt";
    const sortOrder = (filters?.sortOrder?.toLowerCase() === "asc" ? "asc" : "desc") as "asc" | "desc";

    const result = await this.paginate(query, {
      page,
      limit,
      order: { [sortBy]: sortOrder },
    });
    return result;
  }

  static brandList = async () => {
    const result = await this.repository.findMany({
      where: { brand: { not: null } },
      select: { brand: true },
      distinct: ["brand"],
    });
    return result
      .map((item: any) => item.brand)
      .filter((b: any) => b && typeof b === "string" && b.trim() !== "");
  };

  static topOrderedProductIds = async (limit: number, days?: number) => {
    const since = days
      ? Prisma.sql`AND o."createdAt" >= NOW() - make_interval(days => ${days}::int)`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<{ productId: string }[]>`
    SELECT p.id AS "productId"
    FROM order_items oi
    JOIN orders o   ON o.id = oi."orderId"
    JOIN products p ON p.id = oi."productId"
    WHERE o."orderStatus"::text IN ('CONFIRMED', 'SHIPPED', 'DELIVERED')
      ${since}
    GROUP BY p.id
    ORDER BY COUNT(DISTINCT oi."orderId") DESC, p."createdAt" DESC
    LIMIT ${limit}`;
    console.log("🚀 ~ ProductDao ~ rows:", rows);

    return rows.map((r) => r.productId);
  };

  static specialList = async (
    type: "new_arrival" | "best_sellers" | "featured_products",
  ) => {
    const query: any = {};
    const options: any = { page: 1, limit: 6 };
    let rankedIds: string[] | null = null;

    console.log("🚀 ~ ProductDao ~ type:", type);
    switch (type) {
      case "best_sellers": // same idea, 15-day window
      case "featured_products": {
        const days = type === "best_sellers" ? 60 : undefined;
        rankedIds = await this.topOrderedProductIds(options.limit, days);

        if (rankedIds.length) {
          query.id = { in: rankedIds }; // adapt to whatever paginate expects
        } else {
          // cold start: no orders yet, fall back to newest
          options.order = { createdAt: "desc" };
        }
        break;
      }
      case "new_arrival": {
        options.order = { createdAt: "desc" };
        break;
      }
    }

    const result = await this.paginate(query, options);

    // `IN (...)` doesn't preserve ranking, so re-sort
    if (rankedIds?.length && Array.isArray(result?.records)) {
      result?.records.sort(
        (a: any, b: any) => rankedIds!.indexOf(a.id) - rankedIds!.indexOf(b.id),
      );
    }
    return result;
  };
}
