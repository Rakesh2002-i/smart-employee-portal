// SMART EMPLOYEE PORTAL

let employees = [];
let users = [];
let currentUser = null;
let pendingDeleteIndex = null;

try {
  employees = JSON.parse(localStorage.getItem("employees")) || [];
  users = JSON.parse(localStorage.getItem("portalUsers")) || [];
} catch (error) {
  employees = [];
  users = [];
}

const $ = id => document.getElementById(id);

// LOGIN / SIGNUP

function showLogin() {
  $("loginForm").classList.remove("hidden");
  $("signupForm").classList.add("hidden");
  $("loginTab").classList.add("active");
  $("signupTab").classList.remove("active");
  $("authMessage").textContent = "";
}

function showSignup() {
  $("signupForm").classList.remove("hidden");
  $("loginForm").classList.add("hidden");
  $("signupTab").classList.add("active");
  $("loginTab").classList.remove("active");
  $("authMessage").textContent = "";
}

function togglePassword(id) {
  const field = $(id);
  field.type = field.type === "password" ? "text" : "password";
}

function showAuthMessage(message, color) {
  $("authMessage").textContent = message;
  $("authMessage").style.color = color;
}

function saveUsers() {
  try {
    localStorage.setItem("portalUsers", JSON.stringify(users));
    return true;
  } catch (error) {
    return false;
  }
}

// SIGNUP

$("signupForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const name = $("signupName").value.trim();
  const email = $("signupEmail").value.trim().toLowerCase();
  const password = $("signupPassword").value;

  if (password.length < 6) {
    showAuthMessage("Password must contain at least 6 characters.", "red");
    return;
  }

  if (users.some(user => user.email === email)) {
    showAuthMessage("This email is already registered.", "red");
    return;
  }

  users.push({ name, email, password });

  if (!saveUsers()) {
    users.pop();
    showAuthMessage("Unable to save account.", "red");
    return;
  }

  $("signupForm").reset();
  $("loginEmail").value = email;

  showLogin();
  showAuthMessage("Account created successfully! Please login.", "green");
});

// LOGIN

$("loginForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  const user = users.find(item =>
    item.email === email && item.password === password
  );

  if (!user) {
    showAuthMessage("Invalid email or password.", "red");
    return;
  }

  currentUser = user;
  openDashboard();
});

// OPEN DASHBOARD

function openDashboard() {
  $("authScreen").classList.add("hidden");
  $("dashboard").classList.remove("hidden");

  $("welcomeUser").textContent = currentUser.name;
  $("welcomeName").textContent = currentUser.name;
  $("sidebarUser").textContent = currentUser.name;

  const initial = currentUser.name.charAt(0).toUpperCase();

  $("userAvatar").textContent = initial;
  $("topAvatar").textContent = initial;

  showView("overview");
  refreshDashboard();
}

// LOGOUT

function logout() {
  currentUser = null;

  closeDeletePopup();
  $("loginForm").reset();

  $("dashboard").classList.add("hidden");
  $("authScreen").classList.remove("hidden");

  showLogin();
}

// NAVIGATION

function showView(view) {
  const views = [
    "overview",
    "employees",
    "addEmployee",
    "departments"
  ];

  views.forEach(name => {
    $(name + "View").classList.toggle("hidden", name !== view);
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  const titles = {
    overview: "Dashboard Overview",
    employees: "Employee Directory",
    addEmployee: "Add Employee",
    departments: "Departments"
  };

  $("pageTitle").textContent = titles[view] || "Dashboard";
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", function() {
    const view = this.dataset.view;
    showView(view);

    if (view === "addEmployee") {
      resetEmployeeForm();
    }
  });
});

// SAVE EMPLOYEE DATA

function saveData() {
  try {
    localStorage.setItem("employees", JSON.stringify(employees));
    return true;
  } catch (error) {
    alert("Storage is full. Please use a smaller photo.");
    return false;
  }
}

// GENERATE EMPLOYEE ID

function generateEmployeeId() {
  let highest = 0;

  employees.forEach(employee => {
    const number = parseInt(
      String(employee.id || "").replace("EMP", ""),
      10
    );

    if (!isNaN(number) && number > highest) {
      highest = number;
    }
  });

  return "EMP" + String(highest + 1).padStart(3, "0");
}

// PHOTO UPLOAD

function getEmployeePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image."));
      return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
      const img = new Image();

      img.onload = function() {
        const canvas = document.createElement("canvas");
        const maxSize = 400;

        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height = Math.round(height * maxSize / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round(width * maxSize / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };

      img.onerror = () => reject(new Error("Unable to read image."));
      img.src = event.target.result;
    };

    reader.onerror = () => reject(new Error("Unable to upload image."));
    reader.readAsDataURL(file);
  });
}

// EMPLOYEE FORM

$("employeeForm").addEventListener("submit", async function(event) {
  event.preventDefault();

  const editIndex = $("editIndex").value;
  const name = $("empName").value.trim();
  const department = $("departmentSelect").value;
  const email = $("empEmail").value.trim();
  const phone = $("empPhone").value.trim();

  if (!name || !department || !email) {
    alert("Please fill all required fields.");
    return;
  }

  const duplicate = employees.some((employee, index) =>
    employee.email.toLowerCase() === email.toLowerCase() &&
    index !== Number(editIndex)
  );

  if (duplicate) {
    alert("This employee email already exists.");
    return;
  }

  const oldEmployee = editIndex !== ""
    ? employees[Number(editIndex)]
    : null;

  let photo = oldEmployee ? oldEmployee.photo || "" : "";

  try {
    const file = $("empPhoto").files[0];

    if (file) {
      photo = await getEmployeePhoto(file);
    }
  } catch (error) {
    alert(error.message);
    return;
  }

  const employee = {
    id: oldEmployee ? oldEmployee.id : generateEmployeeId(),
    name,
    department,
    email,
    phone,
    photo,
    createdAt: oldEmployee
      ? oldEmployee.createdAt || new Date().toISOString()
      : new Date().toISOString()
  };

  if (oldEmployee) {
    employees[Number(editIndex)] = employee;
  } else {
    employees.push(employee);
  }

  if (!saveData()) {
    if (oldEmployee) {
      employees[Number(editIndex)] = oldEmployee;
    } else {
      employees.pop();
    }
    return;
  }

  alert(oldEmployee
    ? "Employee updated successfully!"
    : "Employee added successfully! ID: " + employee.id
  );

  resetEmployeeForm();
  refreshDashboard();
  showView("employees");
});

// RESET FORM

function resetEmployeeForm() {
  $("employeeForm").reset();
  $("editIndex").value = "";
  $("empId").value = "";
  $("formHeading").textContent = "Add New Employee";
  $("submitBtn").textContent = "Save Employee";
}

// CANCEL FORM

$("cancelBtn").addEventListener("click", function() {
  resetEmployeeForm();
  showView("employees");
});

// DEFAULT PHOTO

function defaultAvatar(name) {
  const letter = (name || "U").charAt(0).toUpperCase();

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
      <rect width="100%" height="100%" fill="#dce7ff"/>
      <text x="50%" y="55%" text-anchor="middle"
        dominant-baseline="middle" font-size="45"
        fill="#3154b5" font-family="Arial">${letter}</text>
    </svg>`;

  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

// DISPLAY EMPLOYEES

function displayEmployees(list = employees) {
  const container = $("employeeList");
  container.replaceChildren();

  $("emptyMessage").classList.toggle("hidden", list.length !== 0);

  list.forEach(employee => {
    const originalIndex = employees.indexOf(employee);

    const card = document.createElement("div");
    card.className = "employee-card";

    const top = document.createElement("div");
    top.className = "employee-top";

    const photo = document.createElement("img");
    photo.className = "employee-photo";
    photo.alt = "Employee photo";
    photo.src = employee.photo || defaultAvatar(employee.name);

    const heading = document.createElement("div");

    const name = document.createElement("h4");
    name.textContent = employee.name;

    const id = document.createElement("small");
    id.textContent = employee.id;

    heading.append(name, id);
    top.append(photo, heading);

    const info = document.createElement("div");
    info.className = "employee-info";

    const dept = document.createElement("p");
    dept.textContent = "Department: " + employee.department;

    const email = document.createElement("p");
    email.textContent = "Email: " + employee.email;

    const phone = document.createElement("p");
    phone.textContent = "Phone: " + (employee.phone || "Not provided");

    info.append(dept, email, phone);

    const actions = document.createElement("div");
    actions.className = "employee-actions";

    const editButton = document.createElement("button");
    editButton.className = "edit-btn";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editEmployee(originalIndex));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => openDeletePopup(originalIndex));

    actions.append(editButton, deleteButton);

    card.append(top, info, actions);
    container.appendChild(card);
  });
}

// EDIT EMPLOYEE

function editEmployee(index) {
  const employee = employees[index];

  if (!employee) return;

  $("editIndex").value = index;
  $("empName").value = employee.name;
  $("empId").value = employee.id;
  $("departmentSelect").value = employee.department;
  $("empEmail").value = employee.email;
  $("empPhone").value = employee.phone || "";
  $("empPhoto").value = "";

  $("formHeading").textContent = "Edit Employee";
  $("submitBtn").textContent = "Update Employee";

  showView("addEmployee");
}

// CUSTOM DELETE POPUP

function openDeletePopup(index) {
  const employee = employees[index];

  if (!employee) return;

  pendingDeleteIndex = index;

  $("deleteEmployeeName").textContent = employee.name;
  $("deleteModal").classList.remove("hidden");
}

function closeDeletePopup() {
  $("deleteModal").classList.add("hidden");
  pendingDeleteIndex = null;
}

// CANCEL DELETE

$("cancelDelete").addEventListener("click", function() {
  closeDeletePopup();
});

// CONFIRM DELETE

$("confirmDelete").addEventListener("click", function() {
  if (pendingDeleteIndex === null) return;

  const index = pendingDeleteIndex;

  if (!employees[index]) {
    closeDeletePopup();
    return;
  }

  const deletedEmployee = employees.splice(index, 1)[0];

  if (!saveData()) {
    employees.splice(index, 0, deletedEmployee);
    closeDeletePopup();
    return;
  }

  closeDeletePopup();
  refreshDashboard();

  alert("Employee deleted successfully!");
});

// SEARCH EMPLOYEES

$("searchInput").addEventListener("input", function() {
  const search = this.value.toLowerCase().trim();

  const filtered = employees.filter(employee =>
    employee.name.toLowerCase().includes(search) ||
    employee.id.toLowerCase().includes(search) ||
    employee.department.toLowerCase().includes(search) ||
    employee.email.toLowerCase().includes(search)
  );

  displayEmployees(filtered);
});

// DASHBOARD REFRESH

function refreshDashboard() {
  displayEmployees();
  updateStats();
  displayRecentEmployees();
  displayDepartmentOverview();
  displayDepartmentCards();
}

// STATISTICS

function updateStats() {
  const departments = new Set(
    employees.map(employee => employee.department)
  );

  $("total").textContent = employees.length;
  $("departments").textContent = departments.size;
  $("activeEmployees").textContent = employees.length;
}

// RECENT EMPLOYEES

function displayRecentEmployees() {
  const container = $("recentEmployees");
  container.replaceChildren();

  const recent = [...employees].slice(-5).reverse();

  if (recent.length === 0) {
    container.textContent = "No employees added yet.";
    return;
  }

  recent.forEach(employee => {
    const item = document.createElement("div");
    item.className = "recent-item";

    const img = document.createElement("img");
    img.className = "employee-photo";
    img.alt = "Employee";
    img.src = employee.photo || defaultAvatar(employee.name);

    const details = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = employee.name;

    const dept = document.createElement("small");
    dept.textContent = employee.department + " • " + employee.id;

    details.append(name, dept);
    item.append(img, details);
    container.appendChild(item);
  });
}

// DEPARTMENT COUNTS

function getDepartmentCounts() {
  const counts = {};

  employees.forEach(employee => {
    const department = employee.department || "Other";
    counts[department] = (counts[department] || 0) + 1;
  });

  return counts;
}

// DEPARTMENT OVERVIEW

function displayDepartmentOverview() {
  const container = $("departmentOverview");
  container.replaceChildren();

  const counts = getDepartmentCounts();
  const entries = Object.entries(counts);

  if (entries.length === 0) {
    container.textContent = "No department data available.";
    return;
  }

  entries.forEach(([department, count]) => {
    const row = document.createElement("div");
    row.className = "department-row";

    const details = document.createElement("div");

    const name = document.createElement("span");
    name.textContent = department;

    const number = document.createElement("strong");
    number.textContent = count;

    details.append(name, number);

    const progress = document.createElement("div");
    progress.className = "progress";

    const bar = document.createElement("span");
    bar.style.width = (count / employees.length * 100) + "%";

    progress.appendChild(bar);
    row.append(details, progress);

    container.appendChild(row);
  });
}

// DEPARTMENT CARDS

function displayDepartmentCards() {
  const container = $("departmentCards");
  container.replaceChildren();

  const counts = getDepartmentCounts();
  const entries = Object.entries(counts);

  if (entries.length === 0) {
    container.textContent = "No departments available yet.";
    return;
  }

  entries.forEach(([department, count]) => {
    const card = document.createElement("div");
    card.className = "department-card";

    const title = document.createElement("h4");
    title.textContent = department;

    const total = document.createElement("p");
    total.textContent = count;

    const label = document.createElement("small");
    label.textContent = count === 1 ? "Employee" : "Employees";

    card.append(title, total, label);
    container.appendChild(card);
  });
}

// INITIAL SCREEN

showLogin();