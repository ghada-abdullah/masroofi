// ===== البيانات =====
let expenses = JSON.parse(localStorage.getItem("masroofi_expenses") || "[]");
let budgets  = JSON.parse(localStorage.getItem("masroofi_budgets")  || "{}");

const $ = id => document.getElementById(id);
const monthInput = $("monthInput");

const now = new Date();
monthInput.value = now.toISOString().slice(0, 7);
$("dateInput").value = now.toISOString().slice(0, 10);

// ===== أدوات مساعدة =====
function save() {
  localStorage.setItem("masroofi_expenses", JSON.stringify(expenses));
  localStorage.setItem("masroofi_budgets", JSON.stringify(budgets));
}
function money(n) {
  return n.toLocaleString("ar-SA-u-nu-latn") + " ر.س";
}

// ===== عرض الصفحة =====
function render() {
  const month = monthInput.value;
  const list = expenses
    .filter(e => e.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));

  const spent  = list.reduce((sum, e) => sum + e.amount, 0);
  const budget = budgets[month] || 0;
  const left   = budget - spent;

  const byCategory = {};
  list.forEach(e => byCategory[e.category] = (byCategory[e.category] || 0) + e.amount);
  const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  $("statBudget").textContent = money(budget);
  $("statSpent").textContent  = money(spent);
  $("statLeft").textContent   = money(left);
  $("statTop").textContent    = top ? top[0] : "—";

  const percent = budget ? Math.round(spent / budget * 100) : 0;
  $("budgetBar").style.width = Math.min(percent, 100) + "%";
  $("budgetBar").style.background = percent >= 100 ? "#d64545" : percent >= 80 ? "#e8a13a" : "#22a06b";
  $("budgetPercent").textContent = budget ? `صرفتِ ${percent}% من ميزانيتك` : "حدّدي ميزانية هذا الشهر أولًا";

  const alertBox = $("budgetAlert");
  if (budget && percent >= 100) {
    alertBox.className = "over";
    alertBox.textContent = "⚠️ تجاوزتِ ميزانية هذا الشهر!";
  } else if (budget && percent >= 80) {
    alertBox.className = "warn";
    alertBox.textContent = "تنبيه: اقتربتِ من تجاوز الميزانية، المتبقي " + money(left);
  } else {
    alertBox.className = "";
    alertBox.textContent = "";
  }

  const maxCat = top ? top[1] : 1;
  $("categoryChart").innerHTML = top
    ? Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([name, total]) => `
        <div class="bar-row">
          <span>${name}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${total / maxCat * 100}%"></div></div>
          <span>${money(total)}</span>
        </div>`).join("")
    : '<p class="empty">لا توجد مصروفات هذا الشهر بعد</p>';

  const filter = $("filterCategory").value;
  const displayList = list.filter(e => filter === "all" || e.category === filter);
  $("expenseList").innerHTML = displayList.length
    ? displayList.map(e => `
        <div class="expense">
          <div>
            <strong>${e.category}</strong>
            <small>${e.date}</small>
          </div>
          <span class="amount">${money(e.amount)}</span>
          <span class="btns">
            <button onclick="editExpense(${e.id})">تعديل</button>
            <button class="del" onclick="deleteExpense(${e.id})">حذف</button>
          </span>
        </div>`).join("")
    : '<p class="empty">لا توجد مصروفات مطابقة</p>';

  const byMonth = {};
  expenses.forEach(e => {
    const m = e.date.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + e.amount;
  });
  const months = Object.entries(byMonth).sort();
  const maxMonth = Math.max(...months.map(m => m[1]), 1);
  $("monthChart").innerHTML = months.length
    ? months.map(([m, total]) => `
        <div class="bar-row">
          <span>${m}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${total / maxMonth * 100}%"></div></div>
          <span>${money(total)}</span>
        </div>`).join("")
    : '<p class="empty">ستظهر المقارنة بعد إضافة مصروفات</p>';
}

// ===== حفظ الميزانية =====
$("budgetForm").addEventListener("submit", event => {
  event.preventDefault();
  budgets[monthInput.value] = Number($("budgetInput").value);
  save();
  render();
});

// ===== إضافة / تعديل مصروف =====
$("expenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = {
    amount: Number($("amountInput").value),
    category: $("categoryInput").value,
    date: $("dateInput").value
  };
  const id = $("expenseId").value;
  if (id) {
    expenses = expenses.map(e => e.id == id ? { ...e, ...data } : e);
  } else {
    expenses.push({ id: Date.now(), ...data });
  }
  save();
  resetForm();
  render();
});

function editExpense(id) {
  const e = expenses.find(x => x.id === id);
  $("expenseId").value = e.id;
  $("amountInput").value = e.amount;
  $("categoryInput").value = e.category;
  $("dateInput").value = e.date;
  $("formTitle").textContent = "تعديل المصروف";
  $("saveBtn").textContent = "حفظ التعديل";
  $("cancelEdit").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteExpense(id) {
  if (!confirm("حذف هذا المصروف؟")) return;
  expenses = expenses.filter(e => e.id !== id);
  save();
  render();
}

function resetForm() {
  $("expenseForm").reset();
  $("expenseId").value = "";
  $("dateInput").value = new Date().toISOString().slice(0, 10);
  $("formTitle").textContent = "إضافة مصروف جديد";
  $("saveBtn").textContent = "إضافة المصروف";
  $("cancelEdit").hidden = true;
}
$("cancelEdit").addEventListener("click", resetForm);
monthInput.addEventListener("change", render);
$("filterCategory").addEventListener("change", render);

// ===== تصدير CSV =====
$("exportBtn").addEventListener("click", () => {
  const month = monthInput.value;
  const rows = expenses
    .filter(e => e.date.startsWith(month))
    .map(e => [e.date, e.category, e.amount].join(","));
  const csv = "\uFEFFالتاريخ,التصنيف,المبلغ\n" + rows.join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = "masroofi-" + month + ".csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

render();