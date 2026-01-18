const balance = document.getElementById('balance');
const money_plus = document.getElementById('money-plus');
const money_minus = document.getElementById('money-minus');
const list = document.getElementById('list');
const form = document.getElementById('form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const chartCanvas = document.getElementById('expenseChart');
const search = document.getElementById('search');
const filterRadios = document.querySelectorAll('input[name="filter"]');
const addBtn = document.getElementById('add-btn');

// LocalStorage Transactions
const localStorageTransactions = JSON.parse(
    localStorage.getItem('transactions')
);

let transactions =
    localStorage.getItem('transactions') !== null ? localStorageTransactions : [];

let isEditing = false;
let editId = null;

// Chart Instance
let expenseChart = null;

// Currency Formatter
function formatMoney(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2
    }).format(amount);
}

// Add transaction
function addTransaction(e) {
    e.preventDefault();

    if (text.value.trim() === '' || amount.value.trim() === '') {
        showToast('Please add a text and amount', 'error');
    } else {
        if (isEditing) {
            // Update existing
            transactions = transactions.map(t => {
                if (t.id === editId) {
                    return {
                        ...t,
                        text: text.value,
                        amount: +amount.value,
                        // keep original date or update? Let's keep original date for history accuracy
                    };
                }
                return t;
            });
            showToast('Transaction updated', 'success');
            isEditing = false;
            editId = null;
            addBtn.innerText = 'Add Transaction';
            addBtn.style.background = 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)';
        } else {
            // Create new
            const transaction = {
                id: generateID(),
                text: text.value,
                amount: +amount.value,
                date: new Date()
            };
            transactions.push(transaction);
            showToast('Transaction added', 'success');
        }

        updateLocalStorage();
        init();

        text.value = '';
        amount.value = '';
    }
}

// Generate random ID
function generateID() {
    return Math.floor(Math.random() * 100000000);
}

// Edit Transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    text.value = transaction.text;
    amount.value = transaction.amount;

    isEditing = true;
    editId = id;

    addBtn.innerText = 'Update Transaction';
    addBtn.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'; // Amber color for edit

    // Scroll to form
    form.scrollIntoView({ behavior: 'smooth' });
}

// Add transactions to DOM list
function addTransactionDOM(transaction) {
    // Get sign
    const sign = transaction.amount < 0 ? '-' : '+';

    // Format Date
    const dateObj = new Date(transaction.date);
    const dateString = isNaN(dateObj.getTime()) ? 'Just now' : dateObj.toLocaleDateString('en-IN', {
        month: 'short', day: 'numeric', year: 'numeric'
    });

    const item = document.createElement('li');

    // Add class based on value
    item.classList.add(transaction.amount < 0 ? 'minus' : 'plus');

    // Click to edit
    item.onclick = (e) => {
        // Prevent triggering edit if delete button was clicked
        if (!e.target.classList.contains('delete-btn')) {
            editTransaction(transaction.id);
        }
    };
    item.style.cursor = 'pointer';

    item.innerHTML = `
    <div style="flex: 1;">
        ${transaction.text} 
        <span class="transaction-date">${dateString}</span>
    </div>
    <span>${sign}${formatMoney(Math.abs(transaction.amount))}</span> 
    <button class="delete-btn" onclick="removeTransaction(${transaction.id})">x</button>
  `;

    list.appendChild(item);
}

// Update the balance, income and expense
function updateValues() {
    const amounts = transactions.map(transaction => transaction.amount);

    const total = amounts.reduce((acc, item) => (acc += item), 0);

    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0);

    const expense = (
        amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) *
        -1
    );

    balance.innerText = formatMoney(total);
    money_plus.innerText = `+${formatMoney(income)}`;
    money_minus.innerText = `-${formatMoney(expense)}`;

    // Calculate Savings Rate
    const savingsEl = document.getElementById('savings-rate');
    if (income > 0) {
        const rate = (((income - expense) / income) * 100).toFixed(0);
        savingsEl.innerText = `${rate}% Savings`;

        // Color coding
        if (rate >= 20) {
            savingsEl.style.background = 'rgba(46, 204, 113, 0.2)';
            savingsEl.style.color = '#2ecc71';
        } else if (rate > 0) {
            savingsEl.style.background = 'rgba(243, 156, 18, 0.2)';
            savingsEl.style.color = '#f39c12';
        } else {
            savingsEl.style.background = 'rgba(239, 68, 68, 0.2)';
            savingsEl.style.color = '#ef4444';
        }
    } else {
        savingsEl.innerText = '';
        savingsEl.style.background = 'transparent';
    }

    updateChart(income, expense);
}

// Remove transaction by ID
function removeTransaction(id) {
    transactions = transactions.filter(transaction => transaction.id !== id);

    // If we were editing this item, cancel edit
    if (isEditing && editId === id) {
        isEditing = false;
        editId = null;
        addBtn.innerText = 'Add Transaction';
        text.value = '';
        amount.value = '';
    }

    updateLocalStorage();
    init();
    showToast('Transaction deleted', 'success');
}

// Update local storage transactions
function updateLocalStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Filter and Search Logic
function filterTransactions() {
    const searchTerm = search.value.toLowerCase();
    const filterType = document.querySelector('input[name="filter"]:checked').value;

    // Clear list
    list.innerHTML = '';

    // Filter
    const filtered = transactions.filter(t => {
        const matchesSearch = t.text.toLowerCase().includes(searchTerm);
        let matchesType = true;

        if (filterType === 'income') matchesType = t.amount > 0;
        else if (filterType === 'expense') matchesType = t.amount < 0;

        return matchesSearch && matchesType;
    });

    filtered.forEach(addTransactionDOM);
}

// Toast Notification
function showToast(message, type) {
    const toast = document.createElement('div');
    toast.classList.add('toast');
    toast.classList.add(type); // success or error

    toast.innerText = message;

    const container = document.getElementById('toast-container');
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease-in forwards';
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3000);
}

// Init Chart.js
function initChart(income, expense) {
    const ctx = chartCanvas.getContext('2d');

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Income', 'Expense'],
            datasets: [{
                label: 'Financials',
                data: [income, expense],
                backgroundColor: [
                    '#2ecc71', // Green for Income
                    '#ef4444'  // Red for Expense
                ],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        font: {
                            family: "'Outfit', sans-serif"
                        }
                    }
                }
            }
        }
    });
}

function updateChart(income, expense) {
    if (!expenseChart) {
        initChart(income, expense);
    } else {
        expenseChart.data.datasets[0].data = [income, expense];
        expenseChart.update();
    }
}

// Init app
function init() {
    // Instead of just clearing and re-rendering everything, we trigger the filter logic
    // which handles rendering. This keeps search/filter persistent after adds/deletes.
    filterTransactions();
    updateValues();
}

// Event Listeners
form.addEventListener('submit', addTransaction);
search.addEventListener('input', filterTransactions);
filterRadios.forEach(radio => radio.addEventListener('change', filterTransactions));

// Initial call
init();
