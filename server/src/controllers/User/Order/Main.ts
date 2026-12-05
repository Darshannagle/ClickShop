// DAOs

import { USER_MSG } from "@common/messages";

import OrderItemDao from "@models/OrderItemDao";
import { ProductDao } from "@models/ProductDao";
import { PaymentMethod } from "@prisma/client";
import { empty, isQueryError, logError, sanitize } from "@utils";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { CartItemDao } from "@models/CartItemDao";
import stripe from "@config/Stripe";
import config from "@config";
import Constant from "@config/Constant";
import prisma from "../../../prisma";
import Format from "./helper";
import { OrderDao } from "@models/OrderDao";

//--------------------------------------------------------------
export default class Main {
  static async create(req: any) {
    const { contextResponse, contextError, contextUser } = req;
    try {
      // sanitize data {
      const sanitizeResult = await sanitize(req.body, {
        addressId: `required | exist: Address.id (${USER_MSG.ORDER.CREATE.ADDRESS_NOT_FOUND})`,
        totalAmount: `required | number | normalize: number`,
        paymentMethod: `required | in: ${Object.values(PaymentMethod).join(",")}`,
      });
      if (sanitizeResult?.error || !sanitizeResult?.body) {
        throw contextError.client(sanitizeResult);
      }
      const body = sanitizeResult.body;
      // } sanitize data

      const cartItemsRes = await Promise.all(
        body.cartItems.map(async (cartItem: any) => {
          const res = await sanitize(cartItem, {
            id: `required | exist: CartItem.id (${USER_MSG.CART_ITEM.SET_QUANTITY.CART_ITEM_NOT_FOUND})`,
            productId: `required | exist: Product.id (${USER_MSG.CART_ITEM.CREATE.PRODUCT_NOT_FOUND})`,
            quantity: `required | number | min: 1 | normalize: number`,
            soldPrice: `required | number | normalize: number`,
          });
          if (res?.error || !res?.body) throw contextError.client(res);
          return res.body;
        }),
      );

      const cartItems = cartItemsRes;
      body.cartItems = cartItems;
      const user = contextUser;
      let order: any;
      const result = await prisma.$transaction(
        async (tx) => {
          order = await OrderDao.create(
            {
              totalAmount: 0,
              orderStatus: OrderStatus.PENDING,
              paymentStatus: PaymentStatus.PENDING,
              paymentMethod: body.paymentMethod,
              user: { connect: { id: user.id } },
              address: { connect: { id: body.addressId } },
            },
            tx,
            { include: { orderItems: true } },
          );
          if (isQueryError(order))
            throw contextError.client(
              USER_MSG.ORDER.CREATE.FAILED + " while createing order",
            );

          let totalAmount = 0;
          // const orderItems = [];

          for (const cartItem of cartItems) {
            const product = await ProductDao.findById(cartItem.productId, tx);
            if (isQueryError(product))
              throw contextError.client(
                USER_MSG.ORDER.CREATE.FAILED + " while fetching product",
              );
            totalAmount += cartItem.quantity * cartItem.soldPrice;
            const orderItem = await OrderItemDao.create(
              {
                // productId: cartItem.productId,
                product: { connect: { id: cartItem.productId } },
                quantity: cartItem.quantity,
                soldPrice: cartItem.soldPrice,
                productSnapshot: JSON.parse(JSON.stringify(product)),
                order: { connect: { id: order.id } },
              },
              tx,
            );
            if (isQueryError(orderItem))
              throw contextError.client(
                USER_MSG.ORDER.CREATE.FAILED + " while creating order item",
              );
            // orderItems.push(orderItem);
          }
          order = await OrderDao.findByIdAndUpdate(
            order.id,
            { totalAmount: totalAmount },
            tx,
            {
              include: { orderItems: true, address: true },
            },
          );
          if (isQueryError(order))
            throw contextError.client(
              USER_MSG.ORDER.CREATE.FAILED +
                "while saving address and totalAmount",
            );
        },
        { timeout: 15000 },
      );

      if (body.paymentMethod === PaymentMethod.ONLINE) {
        const lineItems = (order?.orderItems || [])?.map((orderItem: any) => {
          return {
            price_data: {
              currency: "inr",
              product_data: {
                name: orderItem?.productSnapshot?.name,
              },
              unit_amount: Math.round(orderItem.soldPrice * 100),
            },
            quantity: orderItem.quantity,
          };
        });
        lineItems.push(
          {
            price_data: {
              currency: "inr",
              product_data: { name: "Estimated Shipping" },
              unit_amount: Math.round(Constant.ESTIMATED_SHIPPING * 100),
            },
            quantity: 1,
          },
          {
            price_data: {
              currency: "inr",
              product_data: { name: "Estimated Tax" },
              unit_amount: Math.round(Constant.ESTIMATED_TAX * 100),
            },
            quantity: 1,
          },
        );
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ["card"],
          line_items: lineItems,
          mode: "payment",
          success_url: `${config.WEB_APP.URL}/${config.STRIPE.STRIPE_SUCCESS_URL}/{CHECKOUT_SESSION_ID}`,
          cancel_url: `${config.WEB_APP.URL}/${config.STRIPE.STRIPE_CANCEL_URL}/{CHECKOUT_SESSION_ID}`,
          metadata: {
            id: contextUser.id,
            user: contextUser.fullName,
            order: order.id,
          },
        });
        if (!session || !session?.id)
          throw contextError.client(USER_MSG.ORDER.CREATE.FAILED);

        order = await OrderDao.findByIdAndUpdate(
          order.id,
          { stripeSessionId: session.id },
          // tx,
        );
        if (isQueryError(order))
          throw contextError.client(
            USER_MSG.ORDER.CREATE.FAILED + " while saving session",
          );

        return contextResponse.sendOk(
          {
            orderId: order.id,
            totalAmount: order.totalAmount,
            sessionId: session.id,
            checkoutUrl: session.url,
          },
          USER_MSG.PAYMENT.CREATE.SUCCESS,
        );
      } else {
        return contextResponse.sendOk(order, USER_MSG.PAYMENT.CREATE.SUCCESS);
      }

      // return contextResponse.sendOk(result?.data, result?.message);
    } catch (e) {
      logError(e);
      return contextResponse.sendError(e);
    }
  }

  static async list(req: any) {
    const { contextResponse, contextError, contextUser } = req;
    try {
      const list = await OrderDao.find(
        { userId: contextUser.id },
        {
          include: {
            address: true,
            orderItems: {
              include: {
                product: {
                  select: {
                    images: true,
                  },
                },
              },
            },
          },
          // select: {
          //   id: true,
          //   totalAmount: true,
          //   orderStatus: true,
          //   paymentStatus: true,
          //   paymentMethod: true,
          //   createdAt: true,
          //   "address.id": true,
          //   "orderItems.product.images": true,
          // },
          orderBy: { createdAt: "desc" },
        },
      );
      if (isQueryError(list))
        throw contextError.client(USER_MSG.ORDER.LIST.FAILED);
      contextResponse.sendOk(Format.list(list), USER_MSG.ORDER.LIST.SUCCESS);
    } catch (e) {
      contextResponse.sendError(e);
    }
  }

  static async details(req: any) {
    const { contextResponse, contextError, contextUser } = req;
    try {
      console.log("req.params: ", req.params);
      const sanitizeResult = await sanitize(req.params, {
        id: `required | exist: Order.id (${USER_MSG.ORDER.DETAILS.NOT_FOUND})`,
      });
      if (sanitizeResult?.error || !sanitizeResult?.body) {
        throw contextError.client(sanitizeResult);
      }
      const body = sanitizeResult.body;
      const data = await OrderDao.findById(body.id, null, {
        include: {
          address: true,
          orderItems: {
            include: {
              product: true,
            },
          },
        },
      });

      if (isQueryError(data)) {
        throw contextError.client(USER_MSG.ORDER.DETAILS.FAILED);
      }
      contextResponse.sendOk(data);
    } catch (error) {
      contextResponse.sendError(error);
    }
  }
}
