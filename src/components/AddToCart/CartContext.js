import React, { createContext, useContext, useState, useEffect } from 'react';


const CART_STORAGE_KEY = 'cartItems';
const CartContext = createContext();

// Two basket entries are the same line only if everything the kitchen makes is the
// same: the item, its extras and its protein choices. A Beef taco and a Chicken taco
// are two lines.
const extraTypes = (line) => (line.extras || []).filter(Boolean).map((e) => e.type).sort();

export const sameLine = (a, b) =>
    a.name === b.name &&
    JSON.stringify(extraTypes(a)) === JSON.stringify(extraTypes(b)) &&
    (a.protein || null) === (b.protein || null) &&
    (a.secondProtein || null) === (b.secondProtein || null) &&
    (a.thirdProtein || null) === (b.thirdProtein || null);

export const useCart = () => {
    return useContext(CartContext);
};

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState(() => {
        try {
            const storedCartItems = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));
            return storedCartItems || [];
        } catch (error) {
            console.error('Error loading cart items from localStorage:', error);
            return [];
        }
    });
    const [isCartOpen, setIsCartOpen] = useState(false);

        // Save cart items to local storage whenever it changes
        useEffect(() => {
            try {
                localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
            } catch (error) {
                console.error('Error saving cart items to localStorage:', error);
            }
        }, [cartItems]);

    // Adds `quantity` of a line: more of the same line if it's already there.
    const addToCart = (item, quantity = 1) => {
        const count = Math.max(1, Math.floor(Number(quantity) || 1));
        setCartItems(prevItems =>
            prevItems.some(cartItem => sameLine(cartItem, item))
                ? prevItems.map(cartItem => sameLine(cartItem, item) ? { ...cartItem, quantity: cartItem.quantity + count } : cartItem)
                : [...prevItems, { ...item, quantity: count }]
        );
    };
    

    const increaseQuantity = (line) => {
        setCartItems(prevItems =>
            prevItems.map(item =>
                sameLine(item, line)
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            )
        );
    };
    
    const decreaseQuantity = (line) => {
        setCartItems(prevItems => 
            prevItems.reduce((acc, item) => {
                if (sameLine(item, line)) {
                    if (item.quantity > 1) {
                        acc.push({ ...item, quantity: item.quantity - 1 });
                    } else if (window.confirm('Do you want to remove this item from the cart?')) {
                        // Don't push the item to 'acc', effectively removing it from the cart
                    } else {
                        acc.push(item); // Keep the item in the cart if the user cancels the removal
                    }
                } else {
                    acc.push(item);
                }
                return acc;
            }, [])
        );
    };
    
    

    const toggleCart = () => {
        setIsCartOpen(!isCartOpen);
    };
    const openCart = () => setIsCartOpen(true);

    return (
        <CartContext.Provider value={{ cartItems, setCartItems, isCartOpen, toggleCart, openCart, addToCart, increaseQuantity, decreaseQuantity }}>
            {children}
        </CartContext.Provider>
    );
};
