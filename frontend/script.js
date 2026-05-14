const menuDiv = document.getElementById('menu');
const orderDiv = document.getElementById('orderItems');
const placeOrderBtn = document.getElementById('placeOrder');
const messageDiv = document.getElementById('message');

let order = [];

// Fetch menu from backend
fetch('http://localhost:5000/menu')
  .then(res => res.json())
  .then(menuItems => {
    menuItems.forEach(item => {
      const div = document.createElement('div');
      div.classList.add('menu-item');
      div.innerHTML = `
        <h3>${item.name} - $${item.price}</h3>
        <p>${item.description}</p>
        <label>Quantity: </label>
        <input type="number" min="0" value="0" data-id="${item.id}" />
      `;
      menuDiv.appendChild(div);
    });
  });

// Add selected items to order
function updateOrder() {
  order = [];
  const inputs = menuDiv.querySelectorAll('input[type="number"]');
  inputs.forEach(input => {
    const quantity = parseInt(input.value);
    if (quantity > 0) {
      order.push({
        menu_item_id: parseInt(input.dataset.id),
        quantity: quantity
      });
    }
  });

  // Display order summary
  orderDiv.innerHTML = '';
  order.forEach(item => {
    const div = document.createElement('div');
    div.classList.add('order-item');
    div.textContent = `Item ID: ${item.menu_item_id}, Quantity: ${item.quantity}`;
    orderDiv.appendChild(div);
  });
}

// Listen for quantity changes
menuDiv.addEventListener('input', updateOrder);

// Place order
placeOrderBtn.addEventListener('click', () => {
  if (order.length === 0) {
    messageDiv.textContent = 'Please select at least one item!';
    return;
  }

  fetch('http://localhost:5000/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: order })
  })
    .then(res => res.json())
    .then(response => {
      messageDiv.textContent = response.message;
      orderDiv.innerHTML = '';
      order = [];
      // Reset inputs
      menuDiv.querySelectorAll('input[type="number"]').forEach(input => input.value = 0);
    })
    .catch(err => {
      console.error(err);
      messageDiv.textContent = 'Error placing order.';
    });
});
