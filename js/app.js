(function () {
  'use strict';

  class ExpenseTracker {
    constructor() {
      this.transactions = [];
      this.charts = { pie: null, bar: null };
      this.currentEditId = null;
      this.filters = {
        search: '',
        category: '',
        type: '',
        dateFrom: '',
        dateTo: ''
      };
      this.INCOME_CATEGORIES = ['Salary', 'Bonus', 'Freelance', 'Investment', 'Other'];
      this.EXPENSE_CATEGORIES = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Health', 'Education', 'Dating', 'Gasoline', 'Pay Back', 'Other'];
      this.PIE_COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1'];
      this.elements = {};
      this.init();
    }

    init() {
      this.loadFromStorage();
      this.cacheDOM();
      this.populateCategoryDropdowns();
      this.setupEventListeners();
      this.setDefaultDate();
      this.applyTheme();
      this.updateUI();
    }

    cacheDOM() {
      this.elements = {
        form: document.getElementById('transactionForm'),
        titleInput: document.getElementById('title'),
        amountInput: document.getElementById('amount'),
        typeSelect: document.getElementById('type'),
        categorySelect: document.getElementById('category'),
        dateInput: document.getElementById('date'),
        notesInput: document.getElementById('notes'),
        formSubmit: document.getElementById('formSubmit'),
        formTitle: document.getElementById('formTitle'),
        cancelEdit: document.getElementById('cancelEdit'),
        transactionBody: document.getElementById('transactionBody'),
        transactionTable: document.getElementById('transactionTable'),
        emptyState: document.getElementById('emptyState'),
        transactionCount: document.getElementById('transactionCount'),
        balance: document.getElementById('balance'),
        totalIncome: document.getElementById('totalIncome'),
        totalExpenses: document.getElementById('totalExpenses'),
        searchInput: document.getElementById('searchInput'),
        filterCategory: document.getElementById('filterCategory'),
        filterType: document.getElementById('filterType'),
        filterDateFrom: document.getElementById('filterDateFrom'),
        filterDateTo: document.getElementById('filterDateTo'),
        clearFilters: document.getElementById('clearFilters'),
        themeToggle: document.getElementById('themeToggle'),
        exportBtn: document.getElementById('exportBtn'),
        importBtn: document.getElementById('importBtn'),
        importFile: document.getElementById('importFile'),
        pieChart: document.getElementById('pieChart'),
        barChart: document.getElementById('barChart'),
        pieEmpty: document.getElementById('pieEmpty'),
        barEmpty: document.getElementById('barEmpty'),
        monthlyInsight: document.getElementById('monthlyInsight'),
        topCategoryInsight: document.getElementById('topCategoryInsight'),
        recentTransactions: document.getElementById('recentTransactions')
      };
    }

    populateCategoryDropdowns() {
      this.updateCategoryOptions('expense');
      this.populateFilterCategories();
    }

    populateFilterCategories() {
      const allCategories = [...new Set([...this.INCOME_CATEGORIES, ...this.EXPENSE_CATEGORIES])];
      const select = this.elements.filterCategory;
      select.innerHTML = '<option value="">All Categories</option>';
      allCategories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
      });
    }

    updateCategoryOptions(type, selectedCategory) {
      const categories = type === 'income' ? this.INCOME_CATEGORIES : this.EXPENSE_CATEGORIES;
      const select = this.elements.categorySelect;
      select.innerHTML = '';
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if (cat === selectedCategory) opt.selected = true;
        select.appendChild(opt);
      });
    }

    setDefaultDate() {
      const today = new Date().toISOString().split('T')[0];
      this.elements.dateInput.value = today;
    }

    setupEventListeners() {
      this.elements.form.addEventListener('submit', (e) => this.handleFormSubmit(e));

      this.elements.typeSelect.addEventListener('change', () => {
        this.updateCategoryOptions(this.elements.typeSelect.value);
      });

      this.elements.cancelEdit.addEventListener('click', () => this.cancelEdit());

      this.elements.searchInput.addEventListener('input', () => {
        this.filters.search = this.elements.searchInput.value;
        this.renderTransactionList();
      });

      this.elements.filterCategory.addEventListener('change', () => {
        this.filters.category = this.elements.filterCategory.value;
        this.renderTransactionList();
      });

      this.elements.filterType.addEventListener('change', () => {
        this.filters.type = this.elements.filterType.value;
        this.renderTransactionList();
      });

      this.elements.filterDateFrom.addEventListener('change', () => {
        this.filters.dateFrom = this.elements.filterDateFrom.value;
        this.renderTransactionList();
      });

      this.elements.filterDateTo.addEventListener('change', () => {
        this.filters.dateTo = this.elements.filterDateTo.value;
        this.renderTransactionList();
      });

      this.elements.clearFilters.addEventListener('click', () => this.clearAllFilters());

      this.elements.themeToggle.addEventListener('click', () => this.toggleDarkMode());

      this.elements.exportBtn.addEventListener('click', () => this.exportToCSV());

      this.elements.importBtn.addEventListener('click', () => {
        this.elements.importFile.click();
      });

      this.elements.importFile.addEventListener('change', (e) => this.handleImport(e));
    }

    handleFormSubmit(e) {
      e.preventDefault();
      if (!this.validateForm()) return;
      const transaction = this.getFormData();
      if (this.currentEditId) {
        this.updateTransaction(transaction);
      } else {
        this.addTransaction(transaction);
      }
      this.resetForm();
      this.saveToStorage();
      this.updateUI();
    }

    validateForm() {
      const title = this.elements.titleInput.value.trim();
      const amount = parseFloat(this.elements.amountInput.value);
      const type = this.elements.typeSelect.value;
      const category = this.elements.categorySelect.value;
      const date = this.elements.dateInput.value;

      if (!title) {
        this.showError('Please enter a transaction title.');
        this.elements.titleInput.focus();
        return false;
      }
      if (!amount || isNaN(amount) || amount <= 0) {
        this.showError('Please enter a valid positive amount.');
        this.elements.amountInput.focus();
        return false;
      }
      if (!type) {
        this.showError('Please select a transaction type.');
        return false;
      }
      if (!category) {
        this.showError('Please select a category.');
        return false;
      }
      if (!date) {
        this.showError('Please select a date.');
        this.elements.dateInput.focus();
        return false;
      }
      return true;
    }

    showError(message) {
      alert(message);
    }

    getFormData() {
      return {
        id: this.currentEditId || this.generateId(),
        title: this.elements.titleInput.value.trim(),
        amount: parseFloat(this.elements.amountInput.value),
        type: this.elements.typeSelect.value,
        category: this.elements.categorySelect.value,
        date: this.elements.dateInput.value,
        notes: this.elements.notesInput.value.trim(),
        createdAt: this.currentEditId
          ? (this.transactions.find(t => t.id === this.currentEditId)?.createdAt || new Date().toISOString())
          : new Date().toISOString()
      };
    }

    generateId() {
      return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
    }

    addTransaction(transaction) {
      this.transactions.push(transaction);
    }

    updateTransaction(transaction) {
      const index = this.transactions.findIndex(t => t.id === this.currentEditId);
      if (index !== -1) {
        transaction.createdAt = this.transactions[index].createdAt;
        this.transactions[index] = transaction;
      }
    }

    deleteTransaction(id) {
      if (!confirm('Are you sure you want to delete this transaction?')) return;
      this.transactions = this.transactions.filter(t => t.id !== id);
      if (this.currentEditId === id) this.resetForm();
      this.saveToStorage();
      this.updateUI();
    }

    editTransaction(id) {
      const transaction = this.transactions.find(t => t.id === id);
      if (!transaction) return;
      this.currentEditId = id;
      this.elements.titleInput.value = transaction.title;
      this.elements.amountInput.value = transaction.amount;
      this.elements.typeSelect.value = transaction.type;
      this.updateCategoryOptions(transaction.type, transaction.category);
      this.elements.dateInput.value = transaction.date;
      this.elements.notesInput.value = transaction.notes || '';
      this.elements.formSubmit.textContent = 'Update Transaction';
      this.elements.formTitle.textContent = 'Edit Transaction';
      this.elements.cancelEdit.style.display = 'inline-flex';
      this.elements.form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    resetForm() {
      this.currentEditId = null;
      this.elements.form.reset();
      this.elements.formSubmit.textContent = 'Add Transaction';
      this.elements.formTitle.textContent = 'Add Transaction';
      this.elements.cancelEdit.style.display = 'none';
      this.setDefaultDate();
      this.updateCategoryOptions('expense');
    }

    cancelEdit() {
      this.resetForm();
    }

    clearAllFilters() {
      this.filters = { search: '', category: '', type: '', dateFrom: '', dateTo: '' };
      this.elements.searchInput.value = '';
      this.elements.filterCategory.value = '';
      this.elements.filterType.value = '';
      this.elements.filterDateFrom.value = '';
      this.elements.filterDateTo.value = '';
      this.renderTransactionList();
    }

    saveToStorage() {
      try {
        localStorage.setItem('expenseTracker_transactions', JSON.stringify(this.transactions));
      } catch (err) {
        console.error('Failed to save to localStorage:', err);
      }
    }

    loadFromStorage() {
      try {
        const data = localStorage.getItem('expenseTracker_transactions');
        this.transactions = data ? JSON.parse(data) : [];
      } catch (err) {
        console.error('Failed to load from localStorage:', err);
        this.transactions = [];
      }
    }

    getTotalIncome() {
      return this.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    }

    getTotalExpenses() {
      return this.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    }

    getBalance() {
      return this.getTotalIncome() - this.getTotalExpenses();
    }

    getExpenseCategoryTotals() {
      const totals = {};
      this.transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
          totals[t.category] = (totals[t.category] || 0) + t.amount;
        });
      return totals;
    }

    getMonthlyData() {
      const monthlyData = {};
      this.transactions.forEach(t => {
        const month = t.date.substring(0, 7);
        if (!monthlyData[month]) monthlyData[month] = { income: 0, expense: 0 };
        monthlyData[month][t.type] += t.amount;
      });
      return Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
    }

    getFilteredTransactions() {
      return this.transactions.filter(t => {
        if (this.filters.search && !t.title.toLowerCase().includes(this.filters.search.toLowerCase())) return false;
        if (this.filters.category && t.category !== this.filters.category) return false;
        if (this.filters.type && t.type !== this.filters.type) return false;
        if (this.filters.dateFrom && t.date < this.filters.dateFrom) return false;
        if (this.filters.dateTo && t.date > this.filters.dateTo) return false;
        return true;
      });
    }

    updateUI() {
      this.renderDashboard();
      this.renderTransactionList();
      this.renderCharts();
      this.renderInsights();
    }

    renderDashboard() {
      const income = this.getTotalIncome();
      const expenses = this.getTotalExpenses();
      const balance = this.getBalance();
      this.elements.totalIncome.textContent = this.formatCurrency(income);
      this.elements.totalExpenses.textContent = this.formatCurrency(expenses);
      this.elements.balance.textContent = this.formatCurrency(balance);
    }

    renderTransactionList() {
      const filtered = this.getFilteredTransactions();
      const body = this.elements.transactionBody;
      const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

      body.innerHTML = '';
      if (sorted.length === 0) {
        this.elements.emptyState.style.display = 'flex';
        this.elements.transactionTable.style.display = 'none';
        this.elements.transactionCount.textContent = '0 transactions';
        return;
      }

      this.elements.emptyState.style.display = 'none';
      this.elements.transactionTable.style.display = '';
      this.elements.transactionCount.textContent = `${sorted.length} transaction${sorted.length !== 1 ? 's' : ''}`;

      sorted.forEach(t => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="date-cell">${this.formatDate(t.date)}</td>
          <td class="title-cell">${this.escapeHtml(t.title)}</td>
          <td class="category-cell">${this.escapeHtml(t.category)}</td>
          <td><span class="type-badge type-badge-${t.type}">${t.type}</span></td>
          <td class="amount-cell amount-${t.type}">${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}</td>
          <td class="actions-cell">
            <button class="btn-edit" data-id="${t.id}" title="Edit">Edit</button>
            <button class="btn-danger" data-id="${t.id}" title="Delete">Delete</button>
          </td>`;
        body.appendChild(row);

        row.querySelector('.btn-edit').addEventListener('click', () => this.editTransaction(t.id));
        row.querySelector('.btn-danger').addEventListener('click', () => this.deleteTransaction(t.id));
      });
    }

    renderCharts() {
      this.renderPieChart();
      this.renderBarChart();
    }

    renderPieChart() {
      const categoryTotals = this.getExpenseCategoryTotals();
      const categories = Object.keys(categoryTotals);
      const amounts = Object.values(categoryTotals);

      if (this.charts.pie) {
        this.charts.pie.destroy();
        this.charts.pie = null;
      }

      if (categories.length === 0) {
        this.elements.pieChart.style.display = 'none';
        this.elements.pieEmpty.style.display = 'block';
        return;
      }

      this.elements.pieChart.style.display = 'block';
      this.elements.pieEmpty.style.display = 'none';

      if (typeof Chart === 'undefined') { this.elements.pieEmpty.textContent = 'Chart library not loaded'; this.elements.pieEmpty.style.display = 'block'; this.elements.pieChart.style.display = 'none'; return; }
      const ctx = this.elements.pieChart.getContext('2d');
      this.charts.pie = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: categories,
          datasets: [{
            data: amounts,
            backgroundColor: categories.map((_, i) => this.PIE_COLORS[i % this.PIE_COLORS.length]),
            borderColor: 'transparent',
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 16,
                usePointStyle: true,
                pointStyle: 'circle',
                color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b'
              }
            },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const total = context.dataset.data.reduce((a, b) => a + b, 0);
                  const pct = ((context.parsed / total) * 100).toFixed(1);
                  return ` $${context.parsed.toFixed(2)} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }

    renderBarChart() {
      const monthlyData = this.getMonthlyData();

      if (this.charts.bar) {
        this.charts.bar.destroy();
        this.charts.bar = null;
      }

      if (monthlyData.length === 0) {
        this.elements.barChart.style.display = 'none';
        this.elements.barEmpty.style.display = 'block';
        return;
      }

      this.elements.barChart.style.display = 'block';
      this.elements.barEmpty.style.display = 'none';

      const labels = monthlyData.map(([month]) => this.formatMonthLabel(month));
      const income = monthlyData.map(([, data]) => data.income);
      const expense = monthlyData.map(([, data]) => data.expense);

      const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b';
      const gridColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e8f0';

      if (typeof Chart === 'undefined') { this.elements.barEmpty.textContent = 'Chart library not loaded'; this.elements.barEmpty.style.display = 'block'; this.elements.barChart.style.display = 'none'; return; }
      const ctx = this.elements.barChart.getContext('2d');
      this.charts.bar = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'Income',
              data: income,
              backgroundColor: 'rgba(22, 163, 74, 0.8)',
              borderColor: '#16a34a',
              borderWidth: 1,
              borderRadius: 4
            },
            {
              label: 'Expenses',
              data: expense,
              backgroundColor: 'rgba(220, 38, 38, 0.8)',
              borderColor: '#dc2626',
              borderWidth: 1,
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor }
            },
            y: {
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: {
                color: textColor,
                callback: function (value) { return '$' + value; }
              }
            }
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 16,
                usePointStyle: true,
                pointStyle: 'rectRounded',
                color: textColor
              }
            },
            tooltip: {
              callbacks: {
                label: function (context) {
                  return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
                }
              }
            }
          }
        }
      });
    }

    renderInsights() {
      this.renderMonthlySpending();
      this.renderTopCategory();
      this.renderRecentTransactions();
    }

    renderMonthlySpending() {
      const now = new Date();
      const currentMonth = now.toISOString().substring(0, 7);
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonth = prevDate.toISOString().substring(0, 7);

      const currentExpenses = this.transactions
        .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
        .reduce((sum, t) => sum + t.amount, 0);

      const prevExpenses = this.transactions
        .filter(t => t.type === 'expense' && t.date.startsWith(prevMonth))
        .reduce((sum, t) => sum + t.amount, 0);

      const container = this.elements.monthlyInsight;
      const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });

      if (currentExpenses === 0 && prevExpenses === 0) {
        container.innerHTML = `
          <div class="monthly-spending">
            <p style="color: var(--text-muted); font-size: 0.9rem;">No spending data yet</p>
          </div>`;
        return;
      }

      let changeHTML = '';
      if (prevExpenses > 0) {
        const diff = currentExpenses - prevExpenses;
        const pct = ((diff / prevExpenses) * 100).toFixed(1);
        const isUp = diff > 0;
        changeHTML = `
          <div class="monthly-change ${isUp ? 'up' : 'down'}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              ${isUp ? '<polyline points="18 15 12 9 6 15"/>' : '<polyline points="6 9 12 15 18 9"/>'}
            </svg>
            ${isUp ? '+' : ''}${pct}% vs last month
          </div>`;
      }

      container.innerHTML = `
        <div class="monthly-spending">
          <div class="monthly-amount">${this.formatCurrency(currentExpenses)}</div>
          <div class="monthly-period">Spent in ${monthName}</div>
          ${changeHTML}
        </div>`;
    }

    renderTopCategory() {
      const categoryTotals = this.getExpenseCategoryTotals();
      const entries = Object.entries(categoryTotals);
      const container = this.elements.topCategoryInsight;

      if (entries.length === 0) {
        container.innerHTML = `
          <div class="top-category">
            <p style="color: var(--text-muted); font-size: 0.9rem;">No expense data yet</p>
          </div>`;
        return;
      }

      entries.sort(([, a], [, b]) => b - a);
      const [topCategory, topAmount] = entries[0];
      const totalExpenses = this.getTotalExpenses();
      const percentage = ((topAmount / totalExpenses) * 100).toFixed(1);

      container.innerHTML = `
        <div class="top-category">
          <div class="top-category-name">${this.escapeHtml(topCategory)}</div>
          <div class="top-category-amount">${this.formatCurrency(topAmount)}</div>
          <div class="top-category-bar">
            <div class="top-category-bar-fill" style="width: ${percentage}%"></div>
          </div>
          <div class="top-category-pct">${percentage}% of total expenses</div>
        </div>`;
    }

    renderRecentTransactions() {
      const container = this.elements.recentTransactions;
      const recent = [...this.transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
        .slice(0, 5);

      if (recent.length === 0) {
        container.innerHTML = `
          <div class="recent-list">
            <p style="color: var(--text-muted); font-size: 0.9rem; text-align: center;">No transactions yet</p>
          </div>`;
        return;
      }

      let html = '<div class="recent-list">';
      recent.forEach(t => {
        const color = t.type === 'income' ? 'var(--success)' : 'var(--danger)';
        const sign = t.type === 'income' ? '+' : '-';
        html += `
          <div class="recent-item">
            <div class="recent-item-left">
              <span class="recent-item-title">${this.escapeHtml(t.title)}</span>
              <span class="recent-item-date">${this.formatDate(t.date)} &middot; ${this.escapeHtml(t.category)}</span>
            </div>
            <span class="recent-item-amount" style="color: ${color}">${sign}$${t.amount.toFixed(2)}</span>
          </div>`;
      });
      html += '</div>';
      container.innerHTML = html;
    }

    formatCurrency(amount) {
      return '$' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    formatDate(dateString) {
      const [year, month, day] = dateString.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    formatMonthLabel(monthStr) {
      const [year, month] = monthStr.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    }

    escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    toggleDarkMode() {
      const isDark = document.body.classList.toggle('dark');
      localStorage.setItem('expenseTracker_darkMode', isDark);
      this.updateChartColors();
    }

    applyTheme() {
      const isDark = localStorage.getItem('expenseTracker_darkMode') === 'true';
      if (isDark) {
        document.body.classList.add('dark');
      }
    }

    updateChartColors() {
      if (this.charts.pie) {
        const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b';
        if (this.charts.pie.options.plugins?.legend?.labels) {
          this.charts.pie.options.plugins.legend.labels.color = textColor;
        }
        this.charts.pie.update();
      }
      if (this.charts.bar) {
        const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b';
        const gridColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e8f0';
        if (this.charts.bar.options.scales?.x) {
          this.charts.bar.options.scales.x.grid.color = gridColor;
          this.charts.bar.options.scales.x.ticks.color = textColor;
        }
        if (this.charts.bar.options.scales?.y) {
          this.charts.bar.options.scales.y.grid.color = gridColor;
          this.charts.bar.options.scales.y.ticks.color = textColor;
        }
        if (this.charts.bar.options.plugins?.legend?.labels) {
          this.charts.bar.options.plugins.legend.labels.color = textColor;
        }
        this.charts.bar.update();
      }
    }

    exportToCSV() {
      if (this.transactions.length === 0) {
        alert('No transactions to export.');
        return;
      }
      const headers = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Notes'];
      const rows = this.transactions.map(t => [
        t.date,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${t.category}"`,
        t.type,
        t.amount.toFixed(2),
        `"${(t.notes || '').replace(/"/g, '""')}"`
      ]);
      const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    }

    handleImport(e) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        this.importFromCSV(event.target.result);
      };
      reader.onerror = () => {
        alert('Failed to read file.');
      };
      reader.readAsText(file);
      e.target.value = '';
    }

    importFromCSV(csvText) {
      try {
        const lines = csvText.split('\n').filter(line => line.trim());
        if (lines.length < 2) {
          alert('CSV file is empty or has no data rows.');
          return;
        }
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const dateIdx = headers.indexOf('date');
        const titleIdx = headers.indexOf('title');
        const categoryIdx = headers.indexOf('category');
        const typeIdx = headers.indexOf('type');
        const amountIdx = headers.indexOf('amount');
        const notesIdx = headers.indexOf('notes');

        if (dateIdx === -1 || titleIdx === -1 || categoryIdx === -1 || typeIdx === -1 || amountIdx === -1) {
          alert('CSV must contain columns: Date, Title, Category, Type, Amount');
          return;
        }

        let added = 0;
        let errors = 0;

        for (let i = 1; i < lines.length; i++) {
          try {
            const cols = this.parseCSVLine(lines[i]);
            const type = cols[typeIdx]?.trim().toLowerCase();
            if (type !== 'income' && type !== 'expense') { errors++; continue; }
            const amount = parseFloat(cols[amountIdx]);
            if (isNaN(amount) || amount <= 0) { errors++; continue; }
            const date = cols[dateIdx]?.trim();
            if (!date || isNaN(new Date(date).getTime())) { errors++; continue; }
            const title = cols[titleIdx]?.trim();
            if (!title) { errors++; continue; }
            const category = cols[categoryIdx]?.trim();
            const validCategories = type === 'income' ? this.INCOME_CATEGORIES : this.EXPENSE_CATEGORIES;
            const finalCategory = validCategories.includes(category) ? category : (type === 'income' ? 'Other' : 'Other');
            const formattedDate = new Date(date).toISOString().split('T')[0];
            const notes = notesIdx !== -1 ? cols[notesIdx]?.trim() || '' : '';
            this.transactions.push({
              id: this.generateId(),
              title,
              amount,
              type,
              category: finalCategory,
              date: formattedDate,
              notes,
              createdAt: new Date().toISOString()
            });
            added++;
          } catch (e) {
            errors++;
          }
        }

        if (added > 0) {
          this.saveToStorage();
          this.updateUI();
          alert(`Imported ${added} transaction${added !== 1 ? 's' : ''} successfully.${errors > 0 ? `\n${errors} row${errors !== 1 ? 's' : ''} skipped due to errors.` : ''}`);
          this.clearAllFilters();
        } else {
          alert('No valid transactions found in the CSV file.');
        }
      } catch (err) {
        alert('Failed to import CSV. Please check the file format.');
        console.error('CSV import error:', err);
      }
    }

    parseCSVLine(line) {
      const result = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current);
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current);
      return result;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    new ExpenseTracker();
  });
})();
