/**
 * Built-in template library.
 *
 * Each template is a category + name + array of field definitions.
 * Field types: text, number, date, currency, dropdown, boolean, email, phone
 *
 * Users can fork any of these into a custom template via "Save as my template".
 */

const T = {
  text: (name, opts = {}) => ({ name, type: "text", ...opts }),
  number: (name, opts = {}) => ({ name, type: "number", ...opts }),
  currency: (name, opts = {}) => ({ name, type: "currency", ...opts }),
  date: (name, opts = {}) => ({ name, type: "date", ...opts }),
  email: (name, opts = {}) => ({ name, type: "email", ...opts }),
  phone: (name, opts = {}) => ({ name, type: "phone", ...opts }),
  bool: (name, opts = {}) => ({ name, type: "boolean", ...opts }),
  dropdown: (name, options, opts = {}) => ({ name, type: "dropdown", options, ...opts }),
};

export const BUILTIN_TEMPLATES = [
  // ───────── HR ─────────
  {
    key: "hr.employee_master",
    sector: "HR",
    name: "Employee Master",
    description: "Core employee directory with role, department, contact, and hire date.",
    fields: [
      T.text("Employee ID", { required: true }),
      T.text("Full Name", { required: true }),
      T.email("Email", { required: true }),
      T.phone("Phone"),
      T.text("Department"),
      T.text("Role"),
      T.dropdown("Employment Type", ["Full-time", "Part-time", "Contract", "Intern"]),
      T.date("Hire Date"),
      T.currency("Salary"),
      T.bool("Active", { defaultValue: true }),
    ],
  },
  {
    key: "hr.attendance",
    sector: "HR",
    name: "Attendance Tracker",
    description: "Daily attendance log per employee.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Employee ID", { required: true }),
      T.text("Employee Name"),
      T.dropdown("Status", ["Present", "Absent", "Leave", "WFH", "Late"]),
      T.text("Check In"),
      T.text("Check Out"),
      T.number("Hours Worked"),
      T.text("Notes"),
    ],
  },
  {
    key: "hr.leave_requests",
    sector: "HR",
    name: "Leave Requests",
    description: "Track employee leave applications and approvals.",
    fields: [
      T.text("Request ID", { required: true }),
      T.text("Employee Name", { required: true }),
      T.dropdown("Leave Type", ["Annual", "Sick", "Casual", "Maternity", "Unpaid"]),
      T.date("From", { required: true }),
      T.date("To", { required: true }),
      T.number("Days"),
      T.dropdown("Status", ["Pending", "Approved", "Rejected"]),
      T.text("Approver"),
      T.text("Reason"),
    ],
  },

  // ───────── Sales ─────────
  {
    key: "sales.pipeline",
    sector: "Sales",
    name: "Sales Pipeline",
    description: "Deal tracker with stage, value, owner, and expected close.",
    fields: [
      T.text("Deal ID", { required: true }),
      T.text("Company", { required: true }),
      T.text("Contact"),
      T.email("Email"),
      T.dropdown("Stage", ["Prospecting", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]),
      T.currency("Deal Value"),
      T.number("Probability %"),
      T.date("Expected Close"),
      T.text("Owner"),
      T.text("Notes"),
    ],
  },
  {
    key: "sales.orders",
    sector: "Sales",
    name: "Orders",
    description: "Customer order log with line items and status.",
    fields: [
      T.text("Order ID", { required: true }),
      T.date("Order Date", { required: true }),
      T.text("Customer"),
      T.text("Product"),
      T.number("Quantity"),
      T.currency("Unit Price"),
      T.currency("Total"),
      T.dropdown("Status", ["New", "Processing", "Shipped", "Delivered", "Cancelled"]),
      T.text("Salesperson"),
    ],
  },

  // ───────── Inventory ─────────
  {
    key: "inventory.stock",
    sector: "Inventory",
    name: "Stock Register",
    description: "Current inventory levels by SKU with reorder thresholds.",
    fields: [
      T.text("SKU", { required: true }),
      T.text("Product Name", { required: true }),
      T.text("Category"),
      T.number("Quantity in Stock"),
      T.number("Reorder Level"),
      T.currency("Unit Cost"),
      T.currency("Selling Price"),
      T.text("Supplier"),
      T.text("Warehouse"),
      T.date("Last Updated"),
    ],
  },
  {
    key: "inventory.purchase_orders",
    sector: "Inventory",
    name: "Purchase Orders",
    description: "Track purchase orders sent to suppliers.",
    fields: [
      T.text("PO Number", { required: true }),
      T.date("PO Date"),
      T.text("Supplier"),
      T.text("Item"),
      T.number("Quantity"),
      T.currency("Unit Price"),
      T.currency("Total"),
      T.dropdown("Status", ["Draft", "Sent", "Acknowledged", "Received", "Cancelled"]),
      T.date("Expected Delivery"),
    ],
  },

  // ───────── Finance ─────────
  {
    key: "finance.invoices",
    sector: "Finance",
    name: "Invoices",
    description: "Customer invoices with due dates and payment status.",
    fields: [
      T.text("Invoice #", { required: true }),
      T.date("Issue Date"),
      T.date("Due Date"),
      T.text("Customer"),
      T.currency("Subtotal"),
      T.currency("Tax"),
      T.currency("Total"),
      T.dropdown("Status", ["Draft", "Sent", "Paid", "Overdue", "Cancelled"]),
      T.date("Paid Date"),
    ],
  },
  {
    key: "finance.expenses",
    sector: "Finance",
    name: "Expenses",
    description: "Expense entries by category, employee, and date.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Submitted By"),
      T.dropdown("Category", ["Travel", "Meals", "Software", "Office", "Marketing", "Other"]),
      T.text("Description"),
      T.currency("Amount", { required: true }),
      T.dropdown("Payment Method", ["Cash", "Card", "Bank Transfer", "Reimburse"]),
      T.dropdown("Status", ["Pending", "Approved", "Rejected", "Reimbursed"]),
    ],
  },

  // ───────── Tasks / Projects ─────────
  {
    key: "tasks.work_allotment",
    sector: "Operations",
    name: "Work Allotment",
    description: "Assign tasks with owner, deadline, and priority.",
    fields: [
      T.text("Task ID", { required: true }),
      T.text("Task Name", { required: true }),
      T.text("Assigned To"),
      T.dropdown("Priority", ["Low", "Medium", "High", "Critical"]),
      T.dropdown("Status", ["Not Started", "In Progress", "Blocked", "Done"]),
      T.date("Start Date"),
      T.date("Due Date"),
      T.number("Estimated Hours"),
      T.number("Actual Hours"),
      T.text("Notes"),
    ],
  },
  {
    key: "tasks.project_tracker",
    sector: "Operations",
    name: "Project Tracker",
    description: "Multi-project portfolio with budget and progress.",
    fields: [
      T.text("Project Code"),
      T.text("Project Name", { required: true }),
      T.text("Owner"),
      T.dropdown("Status", ["Planning", "Active", "On Hold", "Completed", "Cancelled"]),
      T.date("Start Date"),
      T.date("End Date"),
      T.currency("Budget"),
      T.currency("Spent"),
      T.number("Progress %"),
    ],
  },

  // ───────── Healthcare ─────────
  {
    key: "healthcare.patient_register",
    sector: "Healthcare",
    name: "Patient Register",
    description: "Patient demographic and visit log.",
    fields: [
      T.text("Patient ID", { required: true }),
      T.text("Full Name", { required: true }),
      T.dropdown("Gender", ["Male", "Female", "Other"]),
      T.date("Date of Birth"),
      T.phone("Phone"),
      T.text("Address"),
      T.text("Diagnosis"),
      T.text("Doctor"),
      T.date("Visit Date"),
      T.currency("Amount Charged"),
    ],
  },

  // ───────── Education ─────────
  {
    key: "education.student_grades",
    sector: "Education",
    name: "Student Grades",
    description: "Academic record per student per subject.",
    fields: [
      T.text("Student ID", { required: true }),
      T.text("Student Name", { required: true }),
      T.text("Class"),
      T.text("Subject"),
      T.number("Marks"),
      T.number("Total Marks"),
      T.text("Grade"),
      T.text("Term"),
      T.text("Teacher"),
    ],
  },

  // ───────── Logistics ─────────
  {
    key: "logistics.shipments",
    sector: "Logistics",
    name: "Shipment Tracker",
    description: "Outbound and inbound shipment status.",
    fields: [
      T.text("Tracking #", { required: true }),
      T.text("Carrier"),
      T.text("Origin"),
      T.text("Destination"),
      T.date("Ship Date"),
      T.date("Expected Delivery"),
      T.dropdown("Status", ["Pending", "In Transit", "Out for Delivery", "Delivered", "Returned", "Lost"]),
      T.number("Weight (kg)"),
      T.currency("Shipping Cost"),
    ],
  },

  // ───────── Marketing ─────────
  {
    key: "marketing.campaigns",
    sector: "Marketing",
    name: "Campaign Tracker",
    description: "Campaigns with budget, channel, and performance.",
    fields: [
      T.text("Campaign Name", { required: true }),
      T.dropdown("Channel", ["Email", "Social", "Search", "Display", "Event", "Other"]),
      T.date("Start Date"),
      T.date("End Date"),
      T.currency("Budget"),
      T.currency("Spent"),
      T.number("Impressions"),
      T.number("Clicks"),
      T.number("Conversions"),
      T.text("Owner"),
    ],
  },

  // ───────── Customer Support ─────────
  {
    key: "support.tickets",
    sector: "Support",
    name: "Support Tickets",
    description: "Customer support ticket queue.",
    fields: [
      T.text("Ticket #", { required: true }),
      T.date("Opened"),
      T.text("Customer"),
      T.email("Email"),
      T.text("Subject"),
      T.dropdown("Priority", ["Low", "Medium", "High", "Urgent"]),
      T.dropdown("Status", ["Open", "Pending", "Resolved", "Closed"]),
      T.text("Assigned To"),
      T.text("Category"),
    ],
  },

  // ───────── E-commerce ─────────
  {
    key: "ecommerce.products",
    sector: "E-commerce",
    name: "Product Catalog",
    description: "Online product listings with pricing and inventory.",
    fields: [
      T.text("Product ID", { required: true }),
      T.text("Product Name", { required: true }),
      T.text("Category"),
      T.text("Brand"),
      T.currency("Price"),
      T.currency("Sale Price"),
      T.number("Stock"),
      T.text("Image URL"),
      T.bool("Published"),
    ],
  },

  // ───────── Real Estate ─────────
  {
    key: "realestate.properties",
    sector: "Real Estate",
    name: "Property Listings",
    description: "Property inventory with location and status.",
    fields: [
      T.text("Listing ID", { required: true }),
      T.text("Address", { required: true }),
      T.text("City"),
      T.dropdown("Type", ["Apartment", "House", "Villa", "Commercial", "Land"]),
      T.number("Bedrooms"),
      T.number("Bathrooms"),
      T.number("Area (sqft)"),
      T.currency("Asking Price"),
      T.dropdown("Status", ["Available", "Under Offer", "Sold", "Off Market"]),
      T.text("Agent"),
    ],
  },

  // ───────── Restaurant / Hospitality ─────────
  {
    key: "hospitality.bookings",
    sector: "Hospitality",
    name: "Bookings",
    description: "Reservation log for hotel/restaurant.",
    fields: [
      T.text("Booking ID", { required: true }),
      T.text("Guest Name", { required: true }),
      T.phone("Phone"),
      T.date("Check In"),
      T.date("Check Out"),
      T.number("Guests"),
      T.text("Room/Table"),
      T.dropdown("Status", ["Confirmed", "Pending", "Cancelled", "Completed", "No-show"]),
      T.currency("Amount"),
    ],
  },

  // ───────── Manufacturing ─────────
  {
    key: "manufacturing.production",
    sector: "Manufacturing",
    name: "Production Log",
    description: "Daily production output per line and product.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Product"),
      T.text("Production Line"),
      T.number("Target Units"),
      T.number("Actual Units"),
      T.number("Defects"),
      T.text("Shift"),
      T.text("Supervisor"),
      T.text("Notes"),
    ],
  },
];

export const BUILTIN_BY_KEY = Object.fromEntries(BUILTIN_TEMPLATES.map((t) => [t.key, t]));

export const BUILTIN_BY_SECTOR = BUILTIN_TEMPLATES.reduce((acc, t) => {
  (acc[t.sector] = acc[t.sector] || []).push(t);
  return acc;
}, {});

// ─── Additional templates (appended in chunk 4) ───

const extraTemplates = [
  // ───────── IT & Tech ─────────
  {
    key: "it.bug_tracker",
    sector: "IT",
    name: "Bug Tracker",
    description: "Software defect log with severity, status, and assignee.",
    fields: [
      T.text("Bug ID", { required: true }),
      T.text("Title", { required: true }),
      T.dropdown("Severity", ["Critical", "High", "Medium", "Low"]),
      T.dropdown("Status", ["Open", "In Progress", "Testing", "Closed", "Won't Fix"]),
      T.text("Reporter"),
      T.text("Assignee"),
      T.text("Component"),
      T.date("Reported Date"),
      T.date("Resolved Date"),
      T.text("Description"),
    ],
  },
  {
    key: "it.asset_register",
    sector: "IT",
    name: "IT Asset Register",
    description: "Hardware and software inventory with assignment and warranty status.",
    fields: [
      T.text("Asset Tag", { required: true }),
      T.dropdown("Type", ["Laptop", "Desktop", "Monitor", "Server", "Phone", "Software License", "Network Device", "Other"]),
      T.text("Make / Model"),
      T.text("Serial Number"),
      T.text("Assigned To"),
      T.date("Purchase Date"),
      T.date("Warranty Expiry"),
      T.currency("Purchase Price"),
      T.dropdown("Status", ["In Use", "Available", "In Repair", "Retired"]),
    ],
  },

  // ───────── Legal & Compliance ─────────
  {
    key: "legal.contract_register",
    sector: "Legal",
    name: "Contract Register",
    description: "Track all vendor, client, and partner contracts with key dates.",
    fields: [
      T.text("Contract ID", { required: true }),
      T.text("Contract Title"),
      T.text("Counterparty"),
      T.dropdown("Type", ["NDA", "Service Agreement", "Employment", "SLA", "Lease", "Other"]),
      T.date("Start Date"),
      T.date("Expiry Date"),
      T.currency("Contract Value"),
      T.dropdown("Status", ["Draft", "Active", "Expired", "Terminated"]),
      T.text("Owner"),
      T.text("Notes"),
    ],
  },
  {
    key: "legal.compliance_checklist",
    sector: "Legal",
    name: "Compliance Checklist",
    description: "Regulatory compliance items with owners and deadlines.",
    fields: [
      T.text("Item", { required: true }),
      T.text("Regulation / Standard"),
      T.dropdown("Category", ["Data Privacy", "Financial", "Safety", "Environmental", "HR", "Other"]),
      T.text("Owner"),
      T.date("Due Date"),
      T.dropdown("Status", ["Not Started", "In Progress", "Compliant", "Non-Compliant", "N/A"]),
      T.text("Evidence"),
      T.text("Notes"),
    ],
  },

  // ───────── Finance — extended ─────────
  {
    key: "finance.budget_vs_actual",
    sector: "Finance",
    name: "Budget vs Actual",
    description: "Monthly department budget tracking with variance analysis.",
    fields: [
      T.text("Department", { required: true }),
      T.text("Category"),
      T.text("Month"),
      T.currency("Budgeted"),
      T.currency("Actual"),
      T.currency("Variance"),
      T.number("Variance %"),
      T.dropdown("Status", ["On Track", "Over Budget", "Under Budget"]),
      T.text("Comments"),
    ],
  },

  // ───────── Procurement ─────────
  {
    key: "procurement.vendor_list",
    sector: "Procurement",
    name: "Vendor Master",
    description: "Approved vendor directory with contact, category, and rating.",
    fields: [
      T.text("Vendor ID", { required: true }),
      T.text("Vendor Name", { required: true }),
      T.text("Category"),
      T.email("Contact Email"),
      T.phone("Contact Phone"),
      T.text("Account Manager"),
      T.dropdown("Payment Terms", ["Net 15", "Net 30", "Net 45", "Net 60", "Advance"]),
      T.number("Rating (1-5)"),
      T.dropdown("Status", ["Active", "Inactive", "Blacklisted"]),
    ],
  },
  {
    key: "procurement.rfq_tracker",
    sector: "Procurement",
    name: "RFQ Tracker",
    description: "Track requests for quotation from multiple vendors.",
    fields: [
      T.text("RFQ #", { required: true }),
      T.text("Item / Service"),
      T.date("Issued Date"),
      T.date("Response Deadline"),
      T.text("Vendor"),
      T.currency("Quoted Price"),
      T.text("Lead Time"),
      T.dropdown("Status", ["Sent", "Received", "Shortlisted", "Awarded", "Declined"]),
      T.text("Notes"),
    ],
  },

  // ───────── Restaurant / Food ─────────
  {
    key: "food.menu_items",
    sector: "Restaurant",
    name: "Menu Items",
    description: "Restaurant menu with pricing, category, and dietary info.",
    fields: [
      T.text("Item Name", { required: true }),
      T.dropdown("Category", ["Starter", "Main Course", "Dessert", "Beverage", "Snack"]),
      T.currency("Price"),
      T.currency("Cost"),
      T.text("Ingredients"),
      T.bool("Vegetarian"),
      T.bool("Vegan"),
      T.bool("Gluten-Free"),
      T.bool("Available"),
    ],
  },

  // ───────── Non-Profit / NGO ─────────
  {
    key: "ngo.donations",
    sector: "Non-Profit",
    name: "Donations Register",
    description: "Track donor contributions with campaign and receipt details.",
    fields: [
      T.text("Donation ID", { required: true }),
      T.date("Date"),
      T.text("Donor Name"),
      T.email("Email"),
      T.currency("Amount", { required: true }),
      T.dropdown("Method", ["Cash", "Bank Transfer", "UPI", "Cheque", "Online"]),
      T.text("Campaign / Purpose"),
      T.bool("Receipt Issued"),
      T.bool("Tax Deductible"),
    ],
  },

  // ───────── Construction ─────────
  {
    key: "construction.daily_log",
    sector: "Construction",
    name: "Daily Site Log",
    description: "Daily construction progress, workforce, and material log.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Site"),
      T.text("Supervisor"),
      T.number("Workers on Site"),
      T.dropdown("Weather", ["Clear", "Cloudy", "Rainy", "Windy", "Extreme"]),
      T.text("Work Done"),
      T.text("Materials Used"),
      T.dropdown("Progress", ["On Schedule", "Delayed", "Ahead of Schedule"]),
      T.text("Issues / Remarks"),
    ],
  },

  // ───────── Agriculture ─────────
  {
    key: "agriculture.crop_register",
    sector: "Agriculture",
    name: "Crop Register",
    description: "Farm crop tracking from sowing to harvest.",
    fields: [
      T.text("Field / Plot"),
      T.text("Crop"),
      T.number("Area (acres)"),
      T.date("Sowing Date"),
      T.date("Expected Harvest"),
      T.date("Actual Harvest"),
      T.number("Yield (kg)"),
      T.currency("Revenue"),
      T.currency("Input Cost"),
      T.text("Notes"),
    ],
  },

  // ───────── Events ─────────
  {
    key: "events.attendees",
    sector: "Events",
    name: "Attendee List",
    description: "Event attendee registration and check-in tracking.",
    fields: [
      T.text("Reg. No.", { required: true }),
      T.text("Full Name", { required: true }),
      T.email("Email"),
      T.phone("Phone"),
      T.text("Company"),
      T.dropdown("Ticket Type", ["General", "VIP", "Speaker", "Sponsor", "Press"]),
      T.bool("Paid"),
      T.bool("Checked In"),
      T.date("Check-In Time"),
    ],
  },

  // ───────── School Admin ─────────
  {
    key: "education.fee_collection",
    sector: "Education",
    name: "Fee Collection",
    description: "Student fee payment tracking by term and category.",
    fields: [
      T.text("Student ID", { required: true }),
      T.text("Student Name"),
      T.text("Class"),
      T.dropdown("Fee Type", ["Tuition", "Transport", "Exam", "Activity", "Other"]),
      T.currency("Amount Due"),
      T.currency("Amount Paid"),
      T.date("Due Date"),
      T.date("Paid Date"),
      T.dropdown("Status", ["Pending", "Paid", "Partial", "Overdue", "Waived"]),
    ],
  },

  // ───────── Freelance / Agency ─────────
  {
    key: "freelance.time_tracker",
    sector: "Freelance",
    name: "Time Tracker",
    description: "Billable hours log per project and client.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Client"),
      T.text("Project"),
      T.text("Task Description"),
      T.number("Hours"),
      T.currency("Hourly Rate"),
      T.currency("Amount"),
      T.dropdown("Status", ["Unbilled", "Invoiced", "Paid"]),
    ],
  },
];

BUILTIN_TEMPLATES.push(...extraTemplates);

// Rebuild indexes after appending
Object.assign(BUILTIN_BY_KEY, Object.fromEntries(extraTemplates.map((t) => [t.key, t])));
for (const t of extraTemplates) {
  (BUILTIN_BY_SECTOR[t.sector] = BUILTIN_BY_SECTOR[t.sector] || []).push(t);
}

// ─── Additional templates (chunk 5) ───
const moreTemplates = [
  // ───────── Insurance ─────────
  {
    key: "insurance.policies",
    sector: "Insurance",
    name: "Policy Register",
    description: "Insurance policy holder records with coverage and premium info.",
    fields: [
      T.text("Policy #", { required: true }),
      T.text("Holder Name", { required: true }),
      T.dropdown("Type", ["Life", "Health", "Vehicle", "Property", "Travel", "Business"]),
      T.date("Start Date"),
      T.date("Expiry Date"),
      T.currency("Sum Insured"),
      T.currency("Premium"),
      T.dropdown("Status", ["Active", "Expired", "Lapsed", "Claimed", "Cancelled"]),
      T.text("Agent"),
    ],
  },
  {
    key: "insurance.claims",
    sector: "Insurance",
    name: "Claims Tracker",
    description: "Insurance claim processing log with status and amounts.",
    fields: [
      T.text("Claim #", { required: true }),
      T.text("Policy #"),
      T.date("Incident Date"),
      T.date("Reported Date"),
      T.currency("Claim Amount"),
      T.currency("Approved Amount"),
      T.dropdown("Status", ["Submitted", "Under Review", "Approved", "Rejected", "Paid"]),
      T.text("Adjuster"),
      T.text("Notes"),
    ],
  },

  // ───────── Banking ─────────
  {
    key: "banking.transactions",
    sector: "Banking",
    name: "Account Transactions",
    description: "Bank account transaction log.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Account"),
      T.dropdown("Type", ["Credit", "Debit", "Transfer", "Fee", "Interest"]),
      T.text("Description"),
      T.text("Reference"),
      T.currency("Amount"),
      T.currency("Balance"),
      T.text("Category"),
    ],
  },
  {
    key: "banking.loan_register",
    sector: "Banking",
    name: "Loan Register",
    description: "Loan portfolio with EMI tracking.",
    fields: [
      T.text("Loan ID", { required: true }),
      T.text("Borrower"),
      T.dropdown("Loan Type", ["Personal", "Home", "Vehicle", "Education", "Business"]),
      T.currency("Principal"),
      T.number("Interest Rate %"),
      T.number("Tenure (months)"),
      T.currency("EMI"),
      T.date("Start Date"),
      T.dropdown("Status", ["Active", "Closed", "Defaulted", "Restructured"]),
    ],
  },

  // ───────── Travel & Tourism ─────────
  {
    key: "travel.bookings",
    sector: "Travel",
    name: "Travel Bookings",
    description: "Trip and travel package bookings.",
    fields: [
      T.text("Booking ID", { required: true }),
      T.text("Customer Name"),
      T.text("Destination"),
      T.dropdown("Type", ["Flight", "Hotel", "Tour Package", "Train", "Bus", "Car Rental"]),
      T.date("Travel Date"),
      T.number("Travelers"),
      T.currency("Total Amount"),
      T.dropdown("Status", ["Pending", "Confirmed", "Cancelled", "Completed"]),
      T.text("Agent"),
    ],
  },

  // ───────── Fitness / Gym ─────────
  {
    key: "fitness.members",
    sector: "Fitness",
    name: "Gym Members",
    description: "Gym/fitness center membership tracking.",
    fields: [
      T.text("Member ID", { required: true }),
      T.text("Full Name"),
      T.phone("Phone"),
      T.email("Email"),
      T.dropdown("Plan", ["Monthly", "Quarterly", "Half-Yearly", "Annual", "Day Pass"]),
      T.date("Join Date"),
      T.date("Renewal Date"),
      T.currency("Fee Paid"),
      T.dropdown("Status", ["Active", "Expired", "Frozen", "Cancelled"]),
      T.text("Trainer"),
    ],
  },

  // ───────── Beauty / Salon ─────────
  {
    key: "salon.appointments",
    sector: "Beauty",
    name: "Salon Appointments",
    description: "Salon and spa appointment scheduling.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Time Slot"),
      T.text("Client Name"),
      T.phone("Phone"),
      T.text("Service"),
      T.text("Stylist / Therapist"),
      T.currency("Price"),
      T.dropdown("Status", ["Booked", "Confirmed", "Completed", "Cancelled", "No-show"]),
    ],
  },

  // ───────── Pharmacy ─────────
  {
    key: "pharmacy.prescriptions",
    sector: "Pharmacy",
    name: "Prescription Register",
    description: "Pharmacy prescription dispensing log.",
    fields: [
      T.text("Rx #", { required: true }),
      T.date("Date"),
      T.text("Patient Name"),
      T.text("Doctor"),
      T.text("Medicine"),
      T.text("Dosage"),
      T.number("Quantity"),
      T.currency("Total"),
      T.bool("Insurance Claim"),
    ],
  },

  // ───────── Veterinary ─────────
  {
    key: "vet.patient_log",
    sector: "Veterinary",
    name: "Vet Patient Log",
    description: "Animal patient records and treatments.",
    fields: [
      T.text("Pet ID", { required: true }),
      T.text("Pet Name"),
      T.dropdown("Species", ["Dog", "Cat", "Bird", "Rabbit", "Reptile", "Other"]),
      T.text("Breed"),
      T.text("Owner Name"),
      T.phone("Owner Phone"),
      T.date("Visit Date"),
      T.text("Reason"),
      T.text("Treatment"),
      T.currency("Amount"),
    ],
  },

  // ───────── Library ─────────
  {
    key: "library.book_register",
    sector: "Library",
    name: "Book Register",
    description: "Library book catalog with availability.",
    fields: [
      T.text("ISBN"),
      T.text("Title", { required: true }),
      T.text("Author"),
      T.text("Genre"),
      T.text("Publisher"),
      T.number("Year"),
      T.number("Copies"),
      T.number("Available"),
      T.text("Location"),
    ],
  },
  {
    key: "library.checkouts",
    sector: "Library",
    name: "Book Checkouts",
    description: "Track book lending and returns.",
    fields: [
      T.text("Member ID", { required: true }),
      T.text("Member Name"),
      T.text("Book ISBN"),
      T.text("Book Title"),
      T.date("Checkout Date"),
      T.date("Due Date"),
      T.date("Return Date"),
      T.dropdown("Status", ["Checked Out", "Returned", "Overdue", "Lost"]),
      T.currency("Late Fee"),
    ],
  },

  // ───────── Auto Service ─────────
  {
    key: "auto.service_history",
    sector: "Auto Service",
    name: "Vehicle Service History",
    description: "Workshop/garage service records.",
    fields: [
      T.text("Vehicle Reg. #", { required: true }),
      T.text("Make / Model"),
      T.text("Customer Name"),
      T.phone("Phone"),
      T.date("Service Date"),
      T.dropdown("Service Type", ["Routine", "Repair", "Bodywork", "Tyres", "Battery", "Other"]),
      T.text("Work Done"),
      T.currency("Labor Cost"),
      T.currency("Parts Cost"),
      T.currency("Total"),
      T.date("Next Service Due"),
    ],
  },

  // ───────── Government / Admin ─────────
  {
    key: "gov.permit_applications",
    sector: "Government",
    name: "Permit Applications",
    description: "Permit/license application tracking.",
    fields: [
      T.text("App. #", { required: true }),
      T.text("Applicant Name"),
      T.dropdown("Permit Type", ["Building", "Trade License", "Vehicle", "Event", "Health", "Other"]),
      T.date("Submitted"),
      T.text("Department"),
      T.dropdown("Status", ["Submitted", "Under Review", "Approved", "Rejected", "Issued"]),
      T.currency("Fees Paid"),
      T.date("Approval Date"),
    ],
  },

  // ───────── Sports ─────────
  {
    key: "sports.match_results",
    sector: "Sports",
    name: "Match Results",
    description: "Sports league/tournament match log.",
    fields: [
      T.date("Match Date", { required: true }),
      T.text("Tournament"),
      T.text("Home Team"),
      T.text("Away Team"),
      T.number("Home Score"),
      T.number("Away Score"),
      T.text("Venue"),
      T.text("Referee"),
      T.dropdown("Status", ["Scheduled", "Live", "Completed", "Postponed", "Cancelled"]),
    ],
  },

  // ───────── Photography ─────────
  {
    key: "photo.shoot_register",
    sector: "Photography",
    name: "Photo Shoot Bookings",
    description: "Photographer/studio booking log.",
    fields: [
      T.text("Booking ID"),
      T.text("Client Name", { required: true }),
      T.phone("Phone"),
      T.dropdown("Shoot Type", ["Wedding", "Portrait", "Product", "Event", "Maternity", "Other"]),
      T.date("Shoot Date"),
      T.text("Location"),
      T.currency("Package Price"),
      T.currency("Advance Paid"),
      T.dropdown("Status", ["Inquiry", "Confirmed", "Shot", "Edited", "Delivered"]),
    ],
  },

  // ───────── Music / Entertainment ─────────
  {
    key: "music.gig_log",
    sector: "Entertainment",
    name: "Gig & Show Log",
    description: "Performer/band gig schedule and earnings.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Venue"),
      T.text("City"),
      T.text("Event Name"),
      T.text("Set Length"),
      T.currency("Performance Fee"),
      T.currency("Travel Cost"),
      T.dropdown("Status", ["Booked", "Confirmed", "Performed", "Cancelled"]),
      T.text("Notes"),
    ],
  },
];

BUILTIN_TEMPLATES.push(...moreTemplates);
Object.assign(BUILTIN_BY_KEY, Object.fromEntries(moreTemplates.map((t) => [t.key, t])));
for (const t of moreTemplates) {
  (BUILTIN_BY_SECTOR[t.sector] = BUILTIN_BY_SECTOR[t.sector] || []).push(t);
}

// ─── Additional templates (chunk 7) ───
const evenMoreTemplates = [
  // ───────── Recruitment / Hiring ─────────
  {
    key: "hr.candidate_pipeline",
    sector: "HR",
    name: "Candidate Pipeline",
    description: "Track job applicants from sourcing to offer.",
    fields: [
      T.text("Candidate Name", { required: true }),
      T.email("Email"),
      T.phone("Phone"),
      T.text("Position"),
      T.dropdown("Stage", ["Applied", "Screening", "Interview", "Technical", "Offer", "Hired", "Rejected"]),
      T.text("Source"),
      T.currency("Expected Salary"),
      T.date("Application Date"),
      T.text("Recruiter"),
      T.text("Notes"),
    ],
  },
  {
    key: "hr.training_records",
    sector: "HR",
    name: "Training Records",
    description: "Employee training and certification log.",
    fields: [
      T.text("Employee Name", { required: true }),
      T.text("Course / Training"),
      T.text("Provider"),
      T.date("Completion Date"),
      T.date("Expiry Date"),
      T.dropdown("Status", ["Enrolled", "In Progress", "Completed", "Expired"]),
      T.currency("Cost"),
      T.text("Certificate #"),
    ],
  },

  // ───────── Sales (extended) ─────────
  {
    key: "sales.quotes",
    sector: "Sales",
    name: "Quotes & Proposals",
    description: "Track quote/proposal status with clients.",
    fields: [
      T.text("Quote #", { required: true }),
      T.date("Issued"),
      T.text("Customer"),
      T.text("Item / Service"),
      T.currency("Amount"),
      T.dropdown("Status", ["Draft", "Sent", "Negotiating", "Won", "Lost", "Expired"]),
      T.date("Valid Until"),
      T.text("Salesperson"),
    ],
  },
  {
    key: "sales.commissions",
    sector: "Sales",
    name: "Sales Commissions",
    description: "Track commission earnings per salesperson per deal.",
    fields: [
      T.text("Salesperson", { required: true }),
      T.text("Deal #"),
      T.text("Customer"),
      T.date("Close Date"),
      T.currency("Deal Value"),
      T.number("Commission %"),
      T.currency("Commission Amount"),
      T.dropdown("Payment Status", ["Pending", "Approved", "Paid"]),
    ],
  },

  // ───────── Customer Success ─────────
  {
    key: "cs.customer_health",
    sector: "Customer Success",
    name: "Customer Health Scores",
    description: "Track customer health and churn risk.",
    fields: [
      T.text("Customer", { required: true }),
      T.dropdown("Tier", ["Enterprise", "Mid-Market", "SMB"]),
      T.currency("MRR"),
      T.number("Health Score (0-100)"),
      T.dropdown("Status", ["Healthy", "At Risk", "Churning", "Renewed"]),
      T.text("CSM"),
      T.date("Last QBR"),
      T.date("Renewal Date"),
      T.text("Notes"),
    ],
  },
  {
    key: "cs.feedback_log",
    sector: "Customer Success",
    name: "Customer Feedback",
    description: "NPS & feedback collection log.",
    fields: [
      T.date("Date"),
      T.text("Customer"),
      T.dropdown("Source", ["NPS Survey", "Email", "Call", "Support Ticket", "Social Media"]),
      T.number("NPS Score (0-10)"),
      T.dropdown("Category", ["Praise", "Bug", "Feature Request", "Complaint", "Other"]),
      T.text("Summary"),
      T.dropdown("Status", ["New", "Reviewed", "Actioned", "Closed"]),
    ],
  },

  // ───────── DevOps / SRE ─────────
  {
    key: "devops.incidents",
    sector: "DevOps",
    name: "Incident Log",
    description: "Production incident postmortem tracker.",
    fields: [
      T.text("Incident ID", { required: true }),
      T.date("Started"),
      T.date("Resolved"),
      T.dropdown("Severity", ["SEV1", "SEV2", "SEV3", "SEV4"]),
      T.text("Service Affected"),
      T.text("Summary"),
      T.text("Root Cause"),
      T.text("Owner"),
      T.dropdown("Status", ["Active", "Mitigated", "Resolved", "Postmortem Done"]),
      T.number("Downtime (minutes)"),
    ],
  },
  {
    key: "devops.deployments",
    sector: "DevOps",
    name: "Deployment Log",
    description: "Production deployment tracker.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Service / App"),
      T.text("Version / Tag"),
      T.text("Released By"),
      T.dropdown("Environment", ["Dev", "Staging", "Production"]),
      T.dropdown("Status", ["Success", "Rolled Back", "Failed"]),
      T.text("Release Notes"),
    ],
  },

  // ───────── Inventory (extended) ─────────
  {
    key: "inventory.serial_register",
    sector: "Inventory",
    name: "Serial Number Register",
    description: "Track high-value items by serial number.",
    fields: [
      T.text("Serial #", { required: true }),
      T.text("Product"),
      T.text("SKU"),
      T.date("Manufacture Date"),
      T.date("Warranty Expiry"),
      T.dropdown("Status", ["In Stock", "Sold", "RMA", "Defective", "Returned"]),
      T.text("Customer / Location"),
      T.currency("Unit Cost"),
    ],
  },

  // ───────── Property Management ─────────
  {
    key: "property.rent_roll",
    sector: "Real Estate",
    name: "Rent Roll",
    description: "Tenant register with lease and rent details.",
    fields: [
      T.text("Unit", { required: true }),
      T.text("Tenant"),
      T.phone("Tenant Phone"),
      T.date("Lease Start"),
      T.date("Lease End"),
      T.currency("Monthly Rent"),
      T.currency("Deposit"),
      T.dropdown("Status", ["Occupied", "Vacant", "Notice Given", "Maintenance"]),
      T.dropdown("Payment Status", ["Up to Date", "Late", "Defaulted"]),
    ],
  },

  // ───────── Construction (extended) ─────────
  {
    key: "construction.material_requisition",
    sector: "Construction",
    name: "Material Requisitions",
    description: "Site material requests and approvals.",
    fields: [
      T.text("Req #", { required: true }),
      T.date("Date"),
      T.text("Site"),
      T.text("Requested By"),
      T.text("Material"),
      T.number("Quantity"),
      T.text("Unit"),
      T.currency("Estimated Cost"),
      T.dropdown("Status", ["Submitted", "Approved", "Rejected", "Issued", "Used"]),
    ],
  },

  // ───────── Healthcare (extended) ─────────
  {
    key: "healthcare.appointments",
    sector: "Healthcare",
    name: "Appointment Schedule",
    description: "Patient appointment tracking by doctor and time slot.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Time Slot"),
      T.text("Patient ID"),
      T.text("Patient Name"),
      T.phone("Patient Phone"),
      T.text("Doctor"),
      T.text("Department"),
      T.dropdown("Type", ["New Visit", "Follow-up", "Emergency", "Procedure", "Check-up"]),
      T.dropdown("Status", ["Booked", "Confirmed", "Checked-in", "Completed", "Cancelled", "No-show"]),
      T.currency("Fees"),
    ],
  },
  {
    key: "healthcare.lab_results",
    sector: "Healthcare",
    name: "Lab Results",
    description: "Laboratory test results log.",
    fields: [
      T.text("Patient ID", { required: true }),
      T.text("Patient Name"),
      T.date("Test Date"),
      T.text("Test Name"),
      T.text("Result"),
      T.text("Reference Range"),
      T.dropdown("Status", ["Normal", "Abnormal", "Critical", "Pending"]),
      T.text("Lab Technician"),
      T.text("Doctor"),
    ],
  },

  // ───────── E-commerce (extended) ─────────
  {
    key: "ecommerce.returns",
    sector: "E-commerce",
    name: "Returns & Refunds",
    description: "Track product returns and refund processing.",
    fields: [
      T.text("Return #", { required: true }),
      T.date("Return Date"),
      T.text("Order #"),
      T.text("Customer"),
      T.text("Product"),
      T.dropdown("Reason", ["Defective", "Wrong Item", "Not as Described", "Changed Mind", "Damaged in Transit", "Other"]),
      T.currency("Refund Amount"),
      T.dropdown("Status", ["Requested", "Approved", "Received", "Refunded", "Rejected"]),
      T.text("Notes"),
    ],
  },
  {
    key: "ecommerce.coupons",
    sector: "E-commerce",
    name: "Coupon & Promo Codes",
    description: "Track active discounts and usage.",
    fields: [
      T.text("Code", { required: true }),
      T.dropdown("Type", ["Percentage", "Fixed Amount", "BOGO", "Free Shipping"]),
      T.number("Discount Value"),
      T.date("Start Date"),
      T.date("End Date"),
      T.number("Usage Count"),
      T.number("Max Uses"),
      T.currency("Min Order Value"),
      T.dropdown("Status", ["Active", "Paused", "Expired"]),
    ],
  },

  // ───────── Auto / Vehicle ─────────
  {
    key: "auto.vehicle_register",
    sector: "Auto",
    name: "Vehicle Fleet Register",
    description: "Company/personal vehicle fleet management.",
    fields: [
      T.text("Reg. #", { required: true }),
      T.text("Make / Model"),
      T.number("Year"),
      T.text("Color"),
      T.text("Owner / Assigned To"),
      T.date("Insurance Expiry"),
      T.date("RC Expiry"),
      T.date("PUC Expiry"),
      T.number("Odometer (km)"),
      T.dropdown("Status", ["Active", "Service", "Idle", "Sold"]),
    ],
  },
  {
    key: "auto.fuel_log",
    sector: "Auto",
    name: "Fuel Log",
    description: "Vehicle fuel consumption tracking.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Vehicle"),
      T.text("Driver"),
      T.number("Odometer Reading"),
      T.number("Litres / Gallons"),
      T.currency("Cost"),
      T.text("Station / Location"),
      T.text("Notes"),
    ],
  },

  // ───────── Personal Finance ─────────
  {
    key: "personal.budget_tracker",
    sector: "Personal",
    name: "Personal Budget",
    description: "Monthly personal income & expense tracker.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Type", ["Income", "Expense"]),
      T.dropdown("Category", ["Salary", "Rent", "Groceries", "Transport", "Entertainment", "Bills", "Healthcare", "Investment", "Other"]),
      T.text("Description"),
      T.currency("Amount"),
      T.dropdown("Account", ["Cash", "Bank", "Credit Card", "Savings", "Wallet"]),
    ],
  },
  {
    key: "personal.subscriptions",
    sector: "Personal",
    name: "Subscription Tracker",
    description: "Track all your recurring subscriptions and bills.",
    fields: [
      T.text("Service Name", { required: true }),
      T.dropdown("Category", ["Streaming", "Software", "News", "Cloud", "Fitness", "Other"]),
      T.currency("Cost"),
      T.dropdown("Frequency", ["Monthly", "Quarterly", "Yearly"]),
      T.date("Next Renewal"),
      T.text("Payment Method"),
      T.bool("Auto-renew"),
      T.dropdown("Status", ["Active", "Cancelled", "Trial", "Paused"]),
    ],
  },

  // ───────── Marketing (extended) ─────────
  {
    key: "marketing.content_calendar",
    sector: "Marketing",
    name: "Content Calendar",
    description: "Social media and blog content planning.",
    fields: [
      T.date("Publish Date", { required: true }),
      T.text("Title / Topic"),
      T.dropdown("Platform", ["Blog", "Instagram", "Twitter/X", "LinkedIn", "YouTube", "TikTok", "Email", "Other"]),
      T.dropdown("Format", ["Article", "Video", "Image", "Story", "Reel", "Newsletter", "Podcast"]),
      T.text("Author"),
      T.dropdown("Status", ["Idea", "Draft", "Review", "Scheduled", "Published"]),
      T.text("URL / Link"),
      T.text("Tags"),
    ],
  },
];

BUILTIN_TEMPLATES.push(...evenMoreTemplates);
Object.assign(BUILTIN_BY_KEY, Object.fromEntries(evenMoreTemplates.map((t) => [t.key, t])));
for (const t of evenMoreTemplates) {
  (BUILTIN_BY_SECTOR[t.sector] = BUILTIN_BY_SECTOR[t.sector] || []).push(t);
}

// ─── Additional templates (chunk 8) ───
const finalTemplates = [
  // ───────── Crypto & Investing ─────────
  {
    key: "finance.crypto_portfolio",
    sector: "Investing",
    name: "Crypto Portfolio",
    description: "Track cryptocurrency holdings, costs, and gains.",
    fields: [
      T.text("Asset", { required: true }),
      T.dropdown("Type", ["Bitcoin", "Ethereum", "Stablecoin", "Altcoin", "NFT", "Other"]),
      T.number("Quantity"),
      T.currency("Avg Buy Price"),
      T.currency("Current Price"),
      T.currency("Total Value"),
      T.text("Wallet / Exchange"),
      T.date("Last Updated"),
    ],
  },
  {
    key: "finance.stock_portfolio",
    sector: "Investing",
    name: "Stock Portfolio",
    description: "Equity portfolio tracker with P&L.",
    fields: [
      T.text("Ticker", { required: true }),
      T.text("Company"),
      T.text("Sector"),
      T.number("Shares"),
      T.currency("Avg Cost"),
      T.currency("Current Price"),
      T.currency("Market Value"),
      T.currency("Unrealized Gain"),
      T.dropdown("Position", ["Long", "Short"]),
      T.text("Broker"),
    ],
  },

  // ───────── SaaS Metrics ─────────
  {
    key: "saas.churn_log",
    sector: "SaaS",
    name: "Churn Log",
    description: "Track customer churn with reason and recovery attempts.",
    fields: [
      T.date("Churn Date", { required: true }),
      T.text("Customer"),
      T.currency("MRR Lost"),
      T.dropdown("Reason", ["Pricing", "Missing Feature", "Bug / Reliability", "Switched Competitor", "Going Out of Business", "Other"]),
      T.dropdown("Tier", ["Enterprise", "Mid-Market", "SMB", "Individual"]),
      T.number("Months as Customer"),
      T.bool("Win-back Attempted"),
      T.text("Notes"),
    ],
  },
  {
    key: "saas.feature_requests",
    sector: "SaaS",
    name: "Feature Request Backlog",
    description: "Aggregate user-requested features with vote count.",
    fields: [
      T.text("Feature", { required: true }),
      T.text("Requested By"),
      T.dropdown("Source", ["Customer Email", "Support Ticket", "Sales Call", "User Research", "Internal"]),
      T.number("Vote Count"),
      T.dropdown("Priority", ["Critical", "High", "Medium", "Low", "Won't Do"]),
      T.dropdown("Status", ["Submitted", "Reviewing", "Planned", "In Progress", "Released", "Rejected"]),
      T.text("PRD / Issue Link"),
    ],
  },

  // ───────── Health & Fitness (Personal) ─────────
  {
    key: "personal.workout_log",
    sector: "Health",
    name: "Workout Log",
    description: "Daily workout and exercise tracking.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Workout Type", ["Strength", "Cardio", "Yoga", "HIIT", "Sports", "Walking", "Other"]),
      T.text("Exercise"),
      T.number("Sets"),
      T.number("Reps / Duration"),
      T.number("Weight (kg)"),
      T.number("Calories Burned"),
      T.text("Notes"),
    ],
  },
  {
    key: "personal.meal_log",
    sector: "Health",
    name: "Meal & Calorie Tracker",
    description: "Daily food intake with macros.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Meal", ["Breakfast", "Lunch", "Dinner", "Snack"]),
      T.text("Food"),
      T.number("Servings"),
      T.number("Calories"),
      T.number("Protein (g)"),
      T.number("Carbs (g)"),
      T.number("Fat (g)"),
    ],
  },
  {
    key: "personal.medication_log",
    sector: "Health",
    name: "Medication Tracker",
    description: "Personal medication schedule and dosage log.",
    fields: [
      T.text("Medication", { required: true }),
      T.text("Dosage"),
      T.dropdown("Frequency", ["Once daily", "Twice daily", "Three times daily", "As needed", "Weekly"]),
      T.date("Start Date"),
      T.date("End Date"),
      T.text("Prescribing Doctor"),
      T.text("Reason"),
      T.text("Side Effects"),
    ],
  },

  // ───────── Restaurant Operations ─────────
  {
    key: "restaurant.recipe_card",
    sector: "Restaurant",
    name: "Recipe Cards",
    description: "Standardized recipe and cost tracking.",
    fields: [
      T.text("Dish Name", { required: true }),
      T.text("Category"),
      T.number("Yield / Servings"),
      T.number("Prep Time (min)"),
      T.number("Cook Time (min)"),
      T.currency("Food Cost"),
      T.currency("Selling Price"),
      T.number("Margin %"),
      T.text("Allergens"),
    ],
  },
  {
    key: "restaurant.daily_sales",
    sector: "Restaurant",
    name: "Daily Sales Report",
    description: "Daily restaurant revenue, covers, and metrics.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Day Part", ["Breakfast", "Lunch", "Dinner", "Late Night", "All Day"]),
      T.number("Covers"),
      T.currency("Food Sales"),
      T.currency("Beverage Sales"),
      T.currency("Total Revenue"),
      T.currency("Average Check"),
      T.text("Manager on Duty"),
      T.text("Notes"),
    ],
  },

  // ───────── HR (extended) ─────────
  {
    key: "hr.performance_reviews",
    sector: "HR",
    name: "Performance Reviews",
    description: "Track employee performance reviews and ratings.",
    fields: [
      T.text("Employee", { required: true }),
      T.text("Reviewer"),
      T.dropdown("Period", ["Q1", "Q2", "Q3", "Q4", "Annual", "Mid-year"]),
      T.date("Review Date"),
      T.dropdown("Rating", ["Exceeds Expectations", "Meets Expectations", "Needs Improvement", "Below Expectations"]),
      T.text("Strengths"),
      T.text("Areas for Improvement"),
      T.text("Goals"),
    ],
  },
  {
    key: "hr.expense_claims",
    sector: "HR",
    name: "Employee Expense Claims",
    description: "Reimbursable employee expenses.",
    fields: [
      T.text("Employee", { required: true }),
      T.date("Submission Date"),
      T.dropdown("Category", ["Travel", "Meals", "Software", "Equipment", "Office Supplies", "Other"]),
      T.text("Description"),
      T.currency("Amount"),
      T.text("Receipt #"),
      T.dropdown("Status", ["Submitted", "Approved", "Rejected", "Reimbursed"]),
      T.text("Approver"),
    ],
  },

  // ───────── Tech Sales / Channel ─────────
  {
    key: "sales.partner_register",
    sector: "Sales",
    name: "Partner Channel Register",
    description: "Track reseller and channel partners.",
    fields: [
      T.text("Partner Name", { required: true }),
      T.dropdown("Tier", ["Platinum", "Gold", "Silver", "Bronze", "Registered"]),
      T.text("Region"),
      T.email("Primary Contact Email"),
      T.phone("Phone"),
      T.currency("YTD Revenue"),
      T.number("Commission %"),
      T.dropdown("Status", ["Active", "Onboarding", "Inactive", "Terminated"]),
    ],
  },

  // ───────── Manufacturing (extended) ─────────
  {
    key: "manufacturing.qc_log",
    sector: "Manufacturing",
    name: "Quality Control Log",
    description: "Per-batch quality control inspection results.",
    fields: [
      T.text("Batch #", { required: true }),
      T.date("Inspection Date"),
      T.text("Product"),
      T.text("Inspector"),
      T.number("Sample Size"),
      T.number("Defects Found"),
      T.dropdown("Result", ["Pass", "Fail", "Conditional Pass"]),
      T.text("Defect Notes"),
      T.dropdown("Disposition", ["Released", "Rework", "Quarantine", "Scrap"]),
    ],
  },

  // ───────── Pet Care ─────────
  {
    key: "pet.care_log",
    sector: "Pet Care",
    name: "Pet Care Log",
    description: "Personal pet health and care record.",
    fields: [
      T.text("Pet Name", { required: true }),
      T.dropdown("Species", ["Dog", "Cat", "Bird", "Rabbit", "Reptile", "Fish", "Other"]),
      T.date("Date"),
      T.dropdown("Activity", ["Vet Visit", "Vaccination", "Grooming", "Medication", "Diet Change", "Exercise"]),
      T.text("Description"),
      T.currency("Cost"),
      T.text("Provider"),
      T.date("Next Reminder"),
    ],
  },

  // ───────── Wedding / Event Planning ─────────
  {
    key: "events.wedding_guest_list",
    sector: "Events",
    name: "Wedding Guest List",
    description: "Comprehensive wedding guest tracker with RSVPs.",
    fields: [
      T.text("Guest Name", { required: true }),
      T.dropdown("Side", ["Bride", "Groom", "Mutual"]),
      T.dropdown("Relationship", ["Family", "Friend", "Colleague", "Plus One"]),
      T.email("Email"),
      T.phone("Phone"),
      T.text("Address"),
      T.dropdown("RSVP", ["Pending", "Attending", "Declined", "Maybe"]),
      T.bool("Plus-one"),
      T.text("Dietary Restrictions"),
      T.text("Table"),
    ],
  },

  // ───────── Consulting / Agency ─────────
  {
    key: "agency.client_register",
    sector: "Consulting",
    name: "Client Register",
    description: "Consulting/agency client list with engagement details.",
    fields: [
      T.text("Client Name", { required: true }),
      T.text("Industry"),
      T.text("Primary Contact"),
      T.email("Contact Email"),
      T.dropdown("Engagement Type", ["Retainer", "Project", "Hourly", "Fixed Bid"]),
      T.currency("Monthly Fee"),
      T.date("Start Date"),
      T.date("End Date"),
      T.dropdown("Status", ["Prospecting", "Active", "On Hold", "Completed", "Lost"]),
      T.text("Account Manager"),
    ],
  },

  // ───────── Books / Reading ─────────
  {
    key: "personal.reading_list",
    sector: "Personal",
    name: "Reading List",
    description: "Personal book tracker with progress and ratings.",
    fields: [
      T.text("Title", { required: true }),
      T.text("Author"),
      T.text("Genre"),
      T.dropdown("Status", ["Want to Read", "Currently Reading", "Completed", "Abandoned"]),
      T.date("Started"),
      T.date("Finished"),
      T.number("Rating (1-5)"),
      T.number("Pages"),
      T.text("Notes / Review"),
    ],
  },

  // ───────── Social Media Analytics ─────────
  {
    key: "marketing.social_metrics",
    sector: "Marketing",
    name: "Social Media Metrics",
    description: "Weekly/daily social media performance tracker.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Platform", ["Instagram", "Twitter/X", "LinkedIn", "TikTok", "YouTube", "Facebook"]),
      T.number("Followers"),
      T.number("Posts Published"),
      T.number("Impressions"),
      T.number("Engagement"),
      T.number("Profile Visits"),
      T.number("Clicks"),
      T.text("Top Post"),
    ],
  },

  // ───────── Real Estate Investments ─────────
  {
    key: "realestate.investments",
    sector: "Real Estate",
    name: "Investment Property Portfolio",
    description: "Track rental property investments and ROI.",
    fields: [
      T.text("Property Address", { required: true }),
      T.dropdown("Type", ["Single Family", "Condo", "Multi-family", "Commercial", "Land"]),
      T.currency("Purchase Price"),
      T.date("Purchase Date"),
      T.currency("Down Payment"),
      T.currency("Mortgage Balance"),
      T.currency("Monthly Rent"),
      T.currency("Monthly Expenses"),
      T.currency("Net Cash Flow"),
      T.number("Cap Rate %"),
    ],
  },

  // ───────── Volunteer Management ─────────
  {
    key: "ngo.volunteers",
    sector: "Non-Profit",
    name: "Volunteer Hours Log",
    description: "Track volunteer time and contributions.",
    fields: [
      T.text("Volunteer Name", { required: true }),
      T.email("Email"),
      T.date("Date"),
      T.text("Activity"),
      T.number("Hours"),
      T.text("Project / Event"),
      T.text("Coordinator"),
      T.text("Notes"),
    ],
  },
];

BUILTIN_TEMPLATES.push(...finalTemplates);
Object.assign(BUILTIN_BY_KEY, Object.fromEntries(finalTemplates.map((t) => [t.key, t])));
for (const t of finalTemplates) {
  (BUILTIN_BY_SECTOR[t.sector] = BUILTIN_BY_SECTOR[t.sector] || []).push(t);
}

// ─── Additional templates (chunk 9) ───
const chunk9Templates = [
  // ───────── Education ─────────
  {
    key: "education.gradebook",
    sector: "Education",
    name: "Class Gradebook",
    description: "Per-student gradebook with assignments and weighted scores.",
    fields: [
      T.text("Student Name", { required: true }),
      T.text("Student ID"),
      T.text("Class / Section"),
      T.number("Quiz 1 (10)"),
      T.number("Quiz 2 (10)"),
      T.number("Midterm (30)"),
      T.number("Final (40)"),
      T.number("Participation (10)"),
      T.number("Total"),
      T.dropdown("Letter Grade", ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "D", "F"]),
    ],
  },
  {
    key: "education.lesson_plan",
    sector: "Education",
    name: "Lesson Plan",
    description: "Weekly lesson planning by subject and grade.",
    fields: [
      T.date("Date", { required: true }),
      T.dropdown("Day", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]),
      T.text("Period / Time"),
      T.text("Subject"),
      T.text("Topic"),
      T.text("Learning Objective"),
      T.text("Activities"),
      T.text("Materials"),
      T.text("Homework"),
    ],
  },
  {
    key: "education.attendance",
    sector: "Education",
    name: "Student Attendance",
    description: "Daily classroom attendance tracker.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Student Name"),
      T.text("Student ID"),
      T.text("Class"),
      T.dropdown("Status", ["Present", "Absent", "Late", "Excused", "Sick"]),
      T.text("Notes"),
    ],
  },

  // ───────── Legal ─────────
  {
    key: "legal.case_register",
    sector: "Legal",
    name: "Case Register",
    description: "Law firm case management.",
    fields: [
      T.text("Case #", { required: true }),
      T.text("Case Name"),
      T.text("Client"),
      T.dropdown("Practice Area", ["Litigation", "Corporate", "Family", "Criminal", "Real Estate", "IP", "Tax", "Employment", "Other"]),
      T.text("Lead Attorney"),
      T.dropdown("Status", ["Open", "Pending Court", "Settled", "Closed", "On Hold"]),
      T.date("Filed Date"),
      T.date("Next Hearing"),
      T.currency("Retainer"),
      T.currency("Billed To-Date"),
    ],
  },
  {
    key: "legal.contract_register",
    sector: "Legal",
    name: "Contract Register",
    description: "Track contracts and renewal dates.",
    fields: [
      T.text("Contract Title", { required: true }),
      T.text("Counterparty"),
      T.dropdown("Type", ["NDA", "MSA", "Services Agreement", "Employment", "Lease", "Vendor", "License", "Partnership"]),
      T.date("Effective Date"),
      T.date("Expiry / Renewal Date"),
      T.currency("Contract Value"),
      T.dropdown("Status", ["Draft", "In Review", "Signed", "Active", "Expired", "Terminated"]),
      T.text("Owner"),
    ],
  },

  // ───────── Logistics ─────────
  {
    key: "logistics.shipment_tracker",
    sector: "Logistics",
    name: "Shipment Tracker",
    description: "Inbound/outbound shipment status.",
    fields: [
      T.text("Tracking #", { required: true }),
      T.dropdown("Direction", ["Inbound", "Outbound"]),
      T.text("Carrier"),
      T.text("Origin"),
      T.text("Destination"),
      T.date("Ship Date"),
      T.date("ETA"),
      T.date("Delivered Date"),
      T.dropdown("Status", ["Pending", "In Transit", "Out for Delivery", "Delivered", "Exception", "Returned"]),
      T.currency("Shipping Cost"),
      T.number("Weight (kg)"),
    ],
  },
  {
    key: "logistics.route_log",
    sector: "Logistics",
    name: "Route & Driver Log",
    description: "Daily route tracking for drivers.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Driver"),
      T.text("Vehicle"),
      T.text("Route"),
      T.number("Stops"),
      T.number("Distance (km)"),
      T.number("Duration (hrs)"),
      T.number("Deliveries Completed"),
      T.number("Failed Attempts"),
      T.dropdown("Status", ["Active", "Completed", "Cancelled"]),
    ],
  },

  // ───────── Insurance ─────────
  {
    key: "insurance.policy_register",
    sector: "Insurance",
    name: "Policy Register",
    description: "Insurance policy tracker.",
    fields: [
      T.text("Policy #", { required: true }),
      T.text("Policy Holder"),
      T.dropdown("Policy Type", ["Auto", "Home", "Life", "Health", "Business", "Travel", "Disability"]),
      T.currency("Coverage Amount"),
      T.currency("Premium"),
      T.dropdown("Premium Frequency", ["Monthly", "Quarterly", "Semi-Annual", "Annual"]),
      T.date("Start Date"),
      T.date("Renewal Date"),
      T.dropdown("Status", ["Active", "Lapsed", "Cancelled", "Pending"]),
      T.text("Agent"),
    ],
  },
  {
    key: "insurance.claims",
    sector: "Insurance",
    name: "Claims Tracker",
    description: "Insurance claim management.",
    fields: [
      T.text("Claim #", { required: true }),
      T.date("Date Filed"),
      T.text("Policy Holder"),
      T.text("Policy #"),
      T.text("Incident Type"),
      T.currency("Claim Amount"),
      T.currency("Approved Amount"),
      T.dropdown("Status", ["Submitted", "Under Review", "Approved", "Paid", "Denied", "Appeal"]),
      T.text("Adjuster"),
      T.date("Resolution Date"),
    ],
  },

  // ───────── Travel & Hospitality ─────────
  {
    key: "travel.itinerary",
    sector: "Travel",
    name: "Travel Itinerary",
    description: "Multi-leg trip planner with bookings.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Time"),
      T.dropdown("Type", ["Flight", "Hotel", "Train", "Car Rental", "Activity", "Restaurant", "Transfer"]),
      T.text("Description"),
      T.text("Confirmation #"),
      T.text("Location / From-To"),
      T.currency("Cost"),
      T.text("Notes"),
    ],
  },
  {
    key: "hotel.bookings",
    sector: "Hospitality",
    name: "Hotel Booking Log",
    description: "Hotel reservation register.",
    fields: [
      T.text("Booking #", { required: true }),
      T.text("Guest Name"),
      T.email("Guest Email"),
      T.phone("Phone"),
      T.text("Room #"),
      T.dropdown("Room Type", ["Standard", "Deluxe", "Suite", "Family", "Executive"]),
      T.date("Check-in"),
      T.date("Check-out"),
      T.number("Nights"),
      T.currency("Total"),
      T.dropdown("Status", ["Confirmed", "Checked-in", "Checked-out", "Cancelled", "No-show"]),
    ],
  },

  // ───────── Sports / Fitness Coaching ─────────
  {
    key: "sports.player_roster",
    sector: "Sports",
    name: "Team Roster",
    description: "Sports team player management.",
    fields: [
      T.text("Player Name", { required: true }),
      T.number("Jersey #"),
      T.text("Position"),
      T.date("Date of Birth"),
      T.number("Height (cm)"),
      T.number("Weight (kg)"),
      T.dropdown("Status", ["Active", "Injured", "Suspended", "Reserve", "Transferred"]),
      T.text("Contact"),
    ],
  },
  {
    key: "sports.match_log",
    sector: "Sports",
    name: "Match Results Log",
    description: "Game-by-game team results tracker.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Opponent"),
      T.dropdown("Home / Away", ["Home", "Away", "Neutral"]),
      T.text("Our Score"),
      T.text("Their Score"),
      T.dropdown("Result", ["Win", "Loss", "Draw"]),
      T.text("Top Performer"),
      T.text("Coach Notes"),
    ],
  },

  // ───────── Research ─────────
  {
    key: "research.experiment_log",
    sector: "Research",
    name: "Experiment Log",
    description: "Scientific experiment tracker.",
    fields: [
      T.text("Experiment ID", { required: true }),
      T.date("Date"),
      T.text("Researcher"),
      T.text("Hypothesis"),
      T.text("Method / Protocol"),
      T.text("Variables"),
      T.text("Results"),
      T.dropdown("Status", ["Planned", "In Progress", "Completed", "Failed", "Repeating"]),
      T.text("Notes"),
    ],
  },
  {
    key: "research.literature_review",
    sector: "Research",
    name: "Literature Review",
    description: "Track papers, authors, and key findings.",
    fields: [
      T.text("Paper Title", { required: true }),
      T.text("Authors"),
      T.text("Journal / Source"),
      T.number("Year"),
      T.text("DOI / URL"),
      T.dropdown("Read Status", ["To Read", "Reading", "Read", "Skimmed", "Discarded"]),
      T.text("Key Findings"),
      T.text("Relevance to My Work"),
      T.number("Citations"),
    ],
  },

  // ───────── Hospitality / Events ─────────
  {
    key: "events.event_register",
    sector: "Events",
    name: "Event Register",
    description: "Track events with vendors, costs, and attendance.",
    fields: [
      T.text("Event Name", { required: true }),
      T.dropdown("Type", ["Conference", "Workshop", "Wedding", "Concert", "Corporate", "Private", "Other"]),
      T.date("Event Date"),
      T.text("Venue"),
      T.number("Expected Attendees"),
      T.number("Actual Attendees"),
      T.currency("Budget"),
      T.currency("Actual Spend"),
      T.dropdown("Status", ["Planning", "Confirmed", "In Progress", "Completed", "Cancelled"]),
    ],
  },

  // ───────── Membership / Community ─────────
  {
    key: "membership.member_register",
    sector: "Community",
    name: "Member Register",
    description: "Club, gym, or community membership tracker.",
    fields: [
      T.text("Member Name", { required: true }),
      T.text("Member ID"),
      T.email("Email"),
      T.phone("Phone"),
      T.dropdown("Membership Type", ["Basic", "Premium", "VIP", "Trial", "Family"]),
      T.date("Join Date"),
      T.date("Renewal Date"),
      T.currency("Membership Fee"),
      T.dropdown("Status", ["Active", "Expired", "Suspended", "Cancelled"]),
    ],
  },

  // ───────── E-commerce: Inventory Reorder ─────────
  {
    key: "ecommerce.reorder_planner",
    sector: "E-commerce",
    name: "Reorder Planner",
    description: "Track stock levels and trigger reorder points.",
    fields: [
      T.text("SKU", { required: true }),
      T.text("Product"),
      T.number("Current Stock"),
      T.number("Reorder Point"),
      T.number("Reorder Quantity"),
      T.text("Supplier"),
      T.number("Lead Time (days)"),
      T.dropdown("Status", ["OK", "Reorder Soon", "Reorder Now", "Out of Stock"]),
      T.date("Last Reorder"),
    ],
  },

  // ───────── Daily Standup / Async Work ─────────
  {
    key: "ops.daily_standup",
    sector: "Operations",
    name: "Daily Standup Log",
    description: "Async standup tracker — what each team member is doing.",
    fields: [
      T.date("Date", { required: true }),
      T.text("Team Member"),
      T.text("Yesterday"),
      T.text("Today"),
      T.text("Blockers"),
      T.dropdown("Mood", ["🚀 Great", "👍 Good", "😐 OK", "😓 Struggling", "🚨 Blocked"]),
    ],
  },

  // ───────── Garden / Plant Care ─────────
  {
    key: "personal.plant_log",
    sector: "Personal",
    name: "Plant Care Log",
    description: "Garden / houseplant tracker.",
    fields: [
      T.text("Plant Name", { required: true }),
      T.text("Species / Variety"),
      T.dropdown("Location", ["Indoor", "Outdoor", "Greenhouse", "Balcony"]),
      T.date("Date Acquired"),
      T.date("Last Watered"),
      T.date("Last Fertilized"),
      T.dropdown("Health", ["Thriving", "Healthy", "Stressed", "Struggling", "Dead"]),
      T.text("Notes"),
    ],
  },
];

BUILTIN_TEMPLATES.push(...chunk9Templates);
Object.assign(BUILTIN_BY_KEY, Object.fromEntries(chunk9Templates.map((t) => [t.key, t])));
for (const t of chunk9Templates) {
  (BUILTIN_BY_SECTOR[t.sector] = BUILTIN_BY_SECTOR[t.sector] || []).push(t);
}
