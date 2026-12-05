import React from 'react';
import { useCart } from './CartContext';
import { FaShoppingCart } from 'react-icons/fa';
import styled from 'styled-components';

const CartIcon = ({ size, isNavBar }) => {
    const { cartItems, toggleCart } = useCart();
    // The badge counts items, not lines: 2 Chicken + 2 Beef tacos is 4.
    const count = cartItems.reduce((n, line) => n + (Number(line.quantity) || 0), 0);

    return (
        <IconContainer onClick={toggleCart} data-testid={isNavBar ? "nav-cart" : undefined}>
            <FaShoppingCart size={size} />
            {count > 0 && isNavBar && <ItemCount aria-label={`${count} item${count === 1 ? "" : "s"} in your basket`}>{count}</ItemCount>}
        </IconContainer>
    );
};

const IconContainer = styled.div({  
    position: 'relative',
    cursor: 'pointer',
    color: 'white',
    fontSize: '24px',
    display: 'inline-block'
})


const ItemCount = styled.span({
    position: 'absolute',
    top: '-5px',
    right: '-10px',
    backgroundColor: 'red',
    color: 'white',
    borderRadius: '50%',
    padding: '2px 8px',
    fontSize: '12px',
    fontWeight: 'bold',
});

export default CartIcon;
