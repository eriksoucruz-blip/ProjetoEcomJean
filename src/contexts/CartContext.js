import { context, createContext, useState } from "react";

export const CartContext = createContext(null);

export const getAmountOfItemsInCart = (cartItems) => {
  let amount = 0;

  for (const itemId in cartItems) {
    amount += cartItems[itemId].quantity;
  }

  return amount;
};
