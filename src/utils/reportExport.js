
function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert("There is no data to export.");
    return;
  }

  const headers = Object.keys(rows[0]);

  const escapeCSV = value => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row =>
      headers.map(header => escapeCSV(row[header])).join(",")
    )
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

export function exportStockReport(stock) {
  downloadCSV("Motobond_Stock_Report.csv", stock.map(item => ({
    Product: item.name,
    SKU: item.sku,
    Roll_ID: item.roll,
    Supplier: item.vendor,
    Original_Length_M: item.totalLength,
    Remaining_Length_M: item.length,
    Purchase_Price: item.purchasePrice,
    Status: item.status
  })));
}

export function exportProductReport(products, stock) {
  downloadCSV("Motobond_Product_Report.csv", products.map(product => {
    const rolls = stock.filter(item =>
      item.sku === product.sku &&
      item.status !== "Damaged" &&
      item.length > 0
    );

    return {
      Product: product.name,
      SKU: product.sku,
      Category: product.category,
      Roll_Count: rolls.length,
      Available_Metres: rolls.reduce((sum, item) => sum + item.length, 0),
      Low_Stock_Threshold: product.lowStockThreshold,
      Status: product.isActive ? "Active" : "Inactive"
    };
  }));
}

export function exportSupplierReport(vendors, stock) {
  downloadCSV("Motobond_Supplier_Report.csv", vendors.map(vendor => {
    const purchases = stock.filter(item => item.vendor === vendor.name);

    return {
      Supplier: vendor.name,
      Supplier_Code: vendor.supplierCode || "",
      Contact_Person: vendor.contactPerson || "",
      Phone: vendor.phone || "",
      Email: vendor.email || "",
      Total_Rolls: purchases.length,
      Total_Metres_Received: purchases.reduce(
        (sum, item) => sum + item.totalLength, 0
      ),
      Purchase_Value: purchases.reduce(
        (sum, item) => sum + item.purchasePrice, 0
      )
    };
  }));
}

export function exportLowStockReport(stock, products) {
  const rows = stock.filter(item => {
    if (item.status === "Damaged" || item.length <= 0) return false;

    const product = products.find(p => p.sku === item.sku);
    return item.length < (product?.lowStockThreshold ?? 100);
  });

  downloadCSV("Motobond_Low_Stock_Report.csv", rows.map(item => {
    const product = products.find(p => p.sku === item.sku);

    return {
      Product: item.name,
      SKU: item.sku,
      Roll_ID: item.roll,
      Remaining_Metres: item.length,
      Threshold_Metres: product?.lowStockThreshold ?? 100,
      Supplier: item.vendor
    };
  }));
}

export function exportMovementReport(history) {
  downloadCSV("Motobond_Stock_Movement_Report.csv", history.map(item => ({
    Activity: item.action,
    Product: item.product,
    SKU: item.sku,
    Roll_ID: item.roll,
    Quantity_Metres: item.quantity,
    Previous_Length: item.previousLength,
    Remaining_Length: item.remainingLength,
    Supplier: item.vendor,
    Date: item.date
  })));
}
