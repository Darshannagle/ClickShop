import { Router } from "express";

// Middlewares
import userAuth from "@middleware/user/Auth";

// Controllers
import Auth from "@controllers/User/Auth";
import Category from "@controllers/User/Category";
import Subcategory from "@controllers/User/Subcategory";
import Product from "@controllers/User/Product";
import CartIItem from "@controllers/User/CartIItem";
import Order from "@controllers/User/Order";
import Address from "@controllers/User/Address";

//--------------------------------------------------------------
const route = Router();
//--------------------------------------------------------------

// Auth ------------------------------------------
route.post("/auth/signup", Auth.Main.signup);
route.post("/auth/login", Auth.Main.login);
route.get("/user/get-profile", userAuth, Auth.Main.getProfile);
route.post("/auth/google-login", Auth.Main.googleLogin);

// Category ------------------------------------------
route.post("/category/create", userAuth, Category.Main.create);
route.get("/category/list", userAuth, Category.Main.list);

// Subcategory ------------------------------------------
route.post("/subcategory/create", userAuth, Subcategory.Main.create);
route.get("/subcategory/list", userAuth, Subcategory.Main.list);
route.get(
  "/subcategory/list-by-category",
  userAuth,
  Subcategory.Main.categorisedList,
);

// Product ------------------------------------------
route.post("/product/list", Product.Main.list);
route.get("/product/details", Product.Main.details);
route.post("/product/create", userAuth, Product.Main.create);
route.get("/product/brand-list", Product.Main.brandList);
route.get("/product/special-list", Product.Main.getSpecialList);

// Cart Item ------------------------------------------
route.post("/cart-item/create", userAuth, CartIItem.Main.create);
route.get("/cart-item/get-cart", userAuth, CartIItem.Main.getCart);
route.post("/cart-item/set-quantity", userAuth, CartIItem.Main.setQuantity);
route.delete("/cart-item/delete", userAuth, CartIItem.Main.delete);

// Order ------------------------------------------
route.post("/order/create", userAuth, Order.Main.create);
route.get("/order/list", userAuth, Order.Main.list);
route.get("/order/details/:id", userAuth, Order.Main.details);

// Address ------------------------------------------
route.post("/address/create", userAuth, Address.Main.create);
route.get("/address/list", userAuth, Address.Main.list);
route.put("/address/update", userAuth, Address.Main.update);
route.delete("/address/delete", userAuth, Address.Main.delete);

export default route;
