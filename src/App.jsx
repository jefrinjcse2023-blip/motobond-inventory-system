
import { useState, useEffect } from "react";
import axios from "axios";
import {
  LayoutDashboard, Package, Boxes, Scissors, History,
  Search, Plus, ArrowLeft, Factory, TrendingUp,
  AlertTriangle, X, Truck, Users, Activity,
  CircleDollarSign, ClipboardList, ChevronRight,
  BarChart3, Settings, Filter, Power, Pencil,
  Save, Eye, FileSpreadsheet, Download, FileText
} from "lucide-react";
import {
  exportStockReport,
  exportProductReport,
  exportSupplierReport,
  exportLowStockReport,
  exportMovementReport
} from "./utils/reportExport";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [page, setPage] = useState("home");
  const [section, setSection] = useState("dashboard");
  const [role, setRole] = useState("employee");

  const [stock, setStock] = useState([]);
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [history, setHistory] = useState([]);

  const [search, setSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [vendorSearch, setVendorSearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState("All");

  const [showAdd, setShowAdd] = useState(false);
  const [showCut, setShowCut] = useState(false);
  const [showProduct, setShowProduct] = useState(false);
  const [showVendor, setShowVendor] = useState(false);
  const [showEditProduct, setShowEditProduct] = useState(false);
  const [showEditVendor, setShowEditVendor] = useState(false);
  const [showPurchases, setShowPurchases] = useState(false);

  const [purchaseData, setPurchaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const emptyStock = {
    name: "", sku: "", roll: "", length: "",
    vendor: "", purchasePrice: ""
  };

  const emptyVendor = {
    name: "", supplierCode: "", contactPerson: "",
    phone: "", email: "", address: ""
  };

  const [newStock, setNewStock] = useState(emptyStock);
  const [cut, setCut] = useState({ id: "", length: "" });

  const [newProduct, setNewProduct] = useState({
    name: "", sku: "", category: ""
  });

  const [editProduct, setEditProduct] = useState({
    id: "", name: "", sku: "", category: "",
    description: "", lowStockThreshold: 100
  });

  const [newVendor, setNewVendor] = useState(emptyVendor);
  const [editVendor, setEditVendor] = useState({
    id: "", ...emptyVendor
  });

  async function loadData() {
    try {
      const [r, p, v, h] = await Promise.all([
        axios.get(`${API}/rolls`),
        axios.get(`${API}/products`),
        axios.get(`${API}/vendors`),
        axios.get(`${API}/movements`)
      ]);

      setStock(r.data.map(item => ({
        id: item._id,
        name: item.productName,
        sku: item.sku,
        roll: item.rollId,
        length: Number(item.remainingLength),
        totalLength: Number(item.totalLength),
        vendor: item.vendor || "",
        status: item.status,
        purchasePrice: Number(item.purchasePrice || 0)
      })));

      setProducts(p.data.map(item => ({
        id: item._id,
        name: item.name,
        sku: item.sku,
        category: item.category,
        description: item.description || "",
        lowStockThreshold: item.lowStockThreshold ?? 100,
        isActive: item.isActive !== false
      })));

      setVendors(v.data);

      setHistory(h.data.map(item => ({
        id: item._id,
        action: item.movementType,
        roll: item.rollId,
        product: item.productName,
        sku: item.sku,
        quantity: Number(item.quantity),
        previousLength: Number(item.previousLength || 0),
        remainingLength: Number(item.remainingLength || 0),
        vendor: item.vendor || "",
        notes: item.notes || "",
        date: new Date(item.createdAt).toLocaleString()
      })));
    } catch (error) {
      console.error(error);
      alert("Could not load data. Check your backend server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const activeStock = stock.filter(
    item => item.status !== "Damaged" && item.length > 0
  );

  const totalMetres = activeStock.reduce(
    (sum, item) => sum + item.length, 0
  );

  const totalRolls = activeStock.length;
  const totalProducts = products.filter(p => p.isActive).length;

  const lowStockRolls = activeStock.filter(item => {
    const product = products.find(p => p.sku === item.sku);
    return item.length < (product?.lowStockThreshold ?? 100);
  });

  const inventoryValue = activeStock.reduce((sum, item) => {
    if (!item.totalLength) return sum;
    return sum + (item.length / item.totalLength) * item.purchasePrice;
  }, 0);

  const averageRollLength = totalRolls
    ? totalMetres / totalRolls : 0;

  const filteredStock = stock.filter(item =>
    `${item.name} ${item.sku} ${item.roll} ${item.vendor}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const filteredProducts = products.filter(product =>
    `${product.name} ${product.sku} ${product.category}`
      .toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredVendors = vendors.filter(vendor =>
    `${vendor.name} ${vendor.supplierCode || ""} ${vendor.contactPerson || ""}`
      .toLowerCase().includes(vendorSearch.toLowerCase())
  );

  const filteredHistory = history.filter(item => {
    const matchesType =
      historyFilter === "All" || item.action === historyFilter;
    const matchesSearch =
      `${item.product} ${item.roll} ${item.sku} ${item.action}`
        .toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesSearch;
  });

  function goHome() {
    setPage("home");
    setSection("dashboard");
    setSearch("");
  }

  function openPortal(selectedRole) {
    setRole(selectedRole);
    setPage("portal");
    setSection("dashboard");
    setSearch("");
  }

  // PRODUCT MANAGEMENT
  function openEditProduct(product) {
    setEditProduct({
      id: product.id,
      name: product.name,
      sku: product.sku,
      category: product.category,
      description: product.description || "",
      lowStockThreshold: product.lowStockThreshold ?? 100
    });
    setShowEditProduct(true);
  }

  async function updateProduct(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(`${API}/products/${editProduct.id}`, {
        name: editProduct.name.trim(),
        sku: editProduct.sku.trim(),
        category: editProduct.category.trim(),
        description: editProduct.description,
        lowStockThreshold: Number(editProduct.lowStockThreshold)
      });
      await loadData();
      setShowEditProduct(false);
      alert("Product updated successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to update product.");
    } finally {
      setSaving(false);
    }
  }

  async function addProduct(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post(`${API}/products`, newProduct);
      await loadData();
      setNewProduct({ name: "", sku: "", category: "" });
      setShowProduct(false);
      alert("Product added successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to add product.");
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(product) {
    if (!window.confirm(`Deactivate ${product.name}?`)) return;
    try {
      await axios.patch(`${API}/products/${product.id}/deactivate`);
      await loadData();
    } catch (error) {
      alert(error.response?.data?.message || "Unable to deactivate product.");
    }
  }

  // STOCK RECEIVING
  async function addStock(e) {
    e.preventDefault();
    const length = Number(newStock.length);
    const price = Number(newStock.purchasePrice || 0);

    if (!Number.isFinite(length) || length <= 0 ||
        !Number.isFinite(price) || price < 0) {
      alert("Enter a valid length and purchase price.");
      return;
    }

    setSaving(true);
    try {
      const existing = products.find(
        p => p.sku.toLowerCase() === newStock.sku.trim().toLowerCase()
      );

      if (!existing) {
        await axios.post(`${API}/products`, {
          name: newStock.name.trim(),
          sku: newStock.sku.trim(),
          category: "Other"
        });
      }

      await axios.post(`${API}/rolls/add`, {
        productName: newStock.name.trim(),
        sku: newStock.sku.trim(),
        rollId: newStock.roll.trim(),
        totalLength: length,
        vendor: newStock.vendor,
        purchasePrice: price
      });

      await loadData();
      setNewStock(emptyStock);
      setShowAdd(false);
      setSection("inventory");
      alert("Stock added successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to add stock.");
    } finally {
      setSaving(false);
    }
  }

  // TAPE CUTTING
  async function cutStock(e) {
    e.preventDefault();
    const selected = stock.find(item => item.id === cut.id);
    const amount = Number(cut.length);

    if (!selected || !Number.isFinite(amount) ||
        amount <= 0 || amount > selected.length) {
      alert("Enter a valid cutting length.");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/rolls/cut`, {
        rollId: selected.roll,
        cutLength: amount
      });
      await loadData();
      setCut({ id: "", length: "" });
      setShowCut(false);
      alert("Tape cut successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to cut tape.");
    } finally {
      setSaving(false);
    }
  }

  // SUPPLIER MANAGEMENT
  async function addVendor(e) {
    e.preventDefault();
    if (!newVendor.name.trim()) {
      alert("Supplier name is required.");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/vendors`, newVendor);
      await loadData();
      setNewVendor(emptyVendor);
      setShowVendor(false);
      alert("Supplier added successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to add supplier.");
    } finally {
      setSaving(false);
    }
  }

  function openEditVendor(vendor) {
    setEditVendor({
      id: vendor._id,
      name: vendor.name || "",
      supplierCode: vendor.supplierCode || "",
      contactPerson: vendor.contactPerson || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      address: vendor.address || ""
    });
    setShowEditVendor(true);
  }

  async function updateVendor(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(`${API}/vendors/${editVendor.id}`, {
        name: editVendor.name.trim(),
        supplierCode: editVendor.supplierCode,
        contactPerson: editVendor.contactPerson,
        phone: editVendor.phone,
        email: editVendor.email,
        address: editVendor.address
      });
      await loadData();
      setShowEditVendor(false);
      alert("Supplier updated successfully.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to update supplier.");
    } finally {
      setSaving(false);
    }
  }

  async function viewPurchases(vendor) {
    try {
      const response = await axios.get(
        `${API}/vendors/${vendor._id}/purchases`
      );
      setPurchaseData(response.data);
      setShowPurchases(true);
    } catch (error) {
      alert(error.response?.data?.message || "Unable to load purchase history.");
    }
  }

  async function deactivateVendor(vendor) {
    if (!window.confirm(`Deactivate ${vendor.name}?`)) return;
    try {
      await axios.patch(`${API}/vendors/${vendor._id}/deactivate`);
      await loadData();
      alert("Supplier deactivated.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to deactivate supplier.");
    }
  }

  async function activateVendor(vendor) {
    try {
      await axios.patch(`${API}/vendors/${vendor._id}/activate`);
      await loadData();
      alert("Supplier reactivated.");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to reactivate supplier.");
    }
  }

  const employeeNav = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "history", label: "Stock History", icon: History }
  ];

  const adminNav = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "products", label: "Product Catalogue", icon: Package },
    { id: "vendors", label: "Suppliers", icon: Truck },
    { id: "history", label: "Audit Trail", icon: ClipboardList },
    { id: "reports", label: "Reports & Export", icon: FileSpreadsheet }
  ];

  const navItems = role === "employee" ? employeeNav : adminNav;

  const titleMap = {
    dashboard: role === "admin" ? "Admin Overview" : "Employee Dashboard",
    inventory: "Inventory Management",
    history: role === "admin" ? "Inventory Audit Trail" : "Stock History",
    products: "Product Catalogue",
    vendors: "Supplier Management",
    reports: "Reports & Export"
  };

  function renderMetric(icon, label, value, note) {
    const Icon = icon;
    return (
      <div className="metric-card" key={label}>
        <div className="metric-top">
          <div className="metric-icon"><Icon size={21} /></div>
          <span className="metric-trend">{label}</span>
        </div>
        <span className="metric-label">{label}</span>
        <h2>{value}</h2>
        <p>{note}</p>
      </div>
    );
  }

  function renderDashboard() {
    return (
      <>
        <div className="welcome-banner">
          <div>
            <span className="banner-tag">
              {role === "admin" ? "ADMINISTRATION CENTRE" : "EMPLOYEE WORKSPACE"}
            </span>
            <h2>{role === "admin" ? "Inventory Control Centre" : "Welcome to Motobond Industries"}</h2>
            <p>Monitor inventory, roll lengths and stock movements.</p>
          </div>
          <Factory size={48} />
        </div>

        <section className="metric-grid">
          {renderMetric(Package, "Products", totalProducts, "Active product types")}
          {renderMetric(Boxes, "Available Rolls", totalRolls, "Usable individual rolls")}
          {renderMetric(TrendingUp, "Available Metres", `${totalMetres.toLocaleString()} m`, "Remaining usable stock")}
          {renderMetric(CircleDollarSign, "Inventory Value", `₹${inventoryValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`, "Estimated remaining value")}
          {renderMetric(AlertTriangle, "Low Stock Rolls", lowStockRolls.length, "Based on product thresholds")}
          {role === "admin" && renderMetric(BarChart3, "Average Roll Length", `${averageRollLength.toFixed(1)} m`, "Average remaining length")}
        </section>

        <div className="dashboard-grid">
          <section className="inventory-panel">
            <div className="panel-heading">
              <div><span className="eyebrow">INVENTORY</span><h2>Recent Stock</h2></div>
              <button className="text-button" onClick={() => setSection("inventory")}>View all <ChevronRight size={16} /></button>
            </div>
            {stock.slice(0, 6).map(item => (
              <div className="stock-item" key={item.id}>
                <div className="stock-symbol"><Package size={19} /></div>
                <div className="stock-description">
                  <strong>{item.name}</strong><span>{item.roll} · {item.sku}</span>
                </div>
                <strong>{item.length} m</strong>
              </div>
            ))}
            {stock.length === 0 && <p className="empty-state">No stock available.</p>}
          </section>

          <section className="inventory-panel quick-actions">
            <span className="eyebrow">OPERATIONS</span><h2>Quick Actions</h2>
            <button onClick={() => setShowAdd(true)}><Plus /> Receive Stock <ChevronRight /></button>
            <button onClick={() => setShowCut(true)}><Scissors /> Cut Tape <ChevronRight /></button>
            <button onClick={() => setSection("history")}><History /> View History <ChevronRight /></button>
          </section>
        </div>

        {role === "admin" && (
          <section className="inventory-panel">
            <div className="panel-heading">
              <div><span className="eyebrow">ATTENTION REQUIRED</span><h2>Low Stock Monitoring</h2></div>
            </div>
            {lowStockRolls.length === 0 ? (
              <p className="empty-state">All stock levels look good.</p>
            ) : lowStockRolls.map(item => {
              const product = products.find(p => p.sku === item.sku);
              return (
                <div className="stock-item" key={item.id}>
                  <AlertTriangle />
                  <div className="stock-description">
                    <strong>{item.name}</strong>
                    <span>{item.roll} · Threshold: {product?.lowStockThreshold ?? 100} m</span>
                  </div>
                  <strong>{item.length} m</strong>
                </div>
              );
            })}
          </section>
        )}
      </>
    );
  }

  function renderInventory() {
    return (
      <section className="inventory-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">STOCK CONTROL</span><h2>Inventory Overview</h2></div>
          <div className="panel-actions">
            <button className="primary-button small-button" onClick={() => setShowAdd(true)}><Plus /> Add Stock</button>
            <button className="outline-button small-button" onClick={() => setShowCut(true)}><Scissors /> Cut Tape</button>
          </div>
        </div>

        <div className="search-box">
          <Search />
          <input placeholder="Search product, SKU, roll or vendor..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>Product</th><th>SKU</th><th>Roll</th><th>Vendor</th>
              <th>Remaining</th><th>Stock Value</th><th>Status</th>
            </tr></thead>
            <tbody>
              {filteredStock.map(item => {
                const product = products.find(p => p.sku === item.sku);
                const threshold = product?.lowStockThreshold ?? 100;
                const status = item.status === "Damaged" ? "Damaged" :
                  item.length === 0 ? "Empty" :
                  item.length < threshold ? "Low Stock" : "Available";
                const value = item.totalLength > 0
                  ? item.length / item.totalLength * item.purchasePrice : 0;
                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td><td>{item.sku}</td>
                    <td>{item.roll}</td><td>{item.vendor || "—"}</td>
                    <td>{item.length} m</td>
                    <td>₹{value.toFixed(2)}</td>
                    <td><span className="status-pill">{status}</span></td>
                  </tr>
                );
              })}
              {filteredStock.length === 0 && <tr><td colSpan="7">No stock found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function renderProducts() {
    return (
      <section className="inventory-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">PRODUCT CATALOGUE</span><h2>Product Management</h2></div>
          <button className="primary-button small-button" onClick={() => setShowProduct(true)}><Plus /> Add Product</button>
        </div>

        <div className="search-box">
          <Search />
          <input placeholder="Search products..." value={productSearch}
            onChange={e => setProductSearch(e.target.value)} />
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>Product</th><th>SKU</th><th>Category</th>
              <th>Rolls</th><th>Metres</th><th>Threshold</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {filteredProducts.map(product => {
                const rolls = stock.filter(s =>
                  s.sku === product.sku && s.status !== "Damaged" && s.length > 0
                );
                const metres = rolls.reduce((sum, s) => sum + s.length, 0);
                return (
                  <tr key={product.id}>
                    <td>{product.name}</td><td>{product.sku}</td><td>{product.category}</td>
                    <td>{rolls.length}</td><td>{metres} m</td>
                    <td>{product.lowStockThreshold} m</td>
                    <td>{product.isActive ? "Active" : "Inactive"}</td>
                    <td>
                      <button className="table-action-button" onClick={() => openEditProduct(product)}><Pencil size={14} /> Edit</button>
                      {product.isActive && <button className="table-action-button" onClick={() => deactivateProduct(product)}><Power size={14} /> Deactivate</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function renderVendors() {
    return (
      <section className="inventory-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">SUPPLIER DIRECTORY</span>
            <h2>Supplier Management</h2>
            <p className="section-description">Manage supplier details and purchase history.</p>
          </div>
          <button className="primary-button small-button" onClick={() => setShowVendor(true)}>
            <Plus /> Add Supplier
          </button>
        </div>

        <div className="admin-page-summary">
          <div><strong>{vendors.length}</strong><span>Total suppliers</span></div>
          <div><strong>{vendors.filter(v => v.isActive !== false).length}</strong><span>Active suppliers</span></div>
          <div><strong>{stock.filter(s => s.vendor).length}</strong><span>Supplied rolls</span></div>
        </div>

        <div className="search-box">
          <Search />
          <input placeholder="Search supplier name, code or contact..."
            value={vendorSearch} onChange={e => setVendorSearch(e.target.value)} />
        </div>

        <div className="vendor-grid admin-vendor-grid">
          {filteredVendors.map((vendor, index) => {
            const supplied = stock.filter(s => s.vendor === vendor.name);
            const metres = supplied.reduce((sum, s) => sum + s.totalLength, 0);
            const value = supplied.reduce((sum, s) => sum + s.purchasePrice, 0);

            return (
              <div className="vendor-card admin-vendor-card" key={vendor._id}>
                <div className="vendor-card-top">
                  <div className="vendor-symbol"><Truck /></div>
                  <span className="status-pill">{vendor.isActive === false ? "Inactive" : "Active"}</span>
                </div>

                <strong>{vendor.name}</strong>
                <span>{vendor.supplierCode || `Supplier #${index + 1}`}</span>

                <div className="vendor-card-stats">
                  <div><strong>{supplied.length}</strong><small>Rolls</small></div>
                  <div><strong>{metres} m</strong><small>Received</small></div>
                  <div><strong>₹{value.toLocaleString("en-IN")}</strong><small>Purchase value</small></div>
                </div>

                <div className="vendor-contact-details">
                  {vendor.contactPerson && <small>Contact: {vendor.contactPerson}</small>}
                  {vendor.phone && <small>Phone: {vendor.phone}</small>}
                  {vendor.email && <small>Email: {vendor.email}</small>}
                </div>

                <div className="product-action-group">
                  <button className="table-action-button" onClick={() => openEditVendor(vendor)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="table-action-button" onClick={() => viewPurchases(vendor)}>
                    <Eye size={14} /> Purchases
                  </button>
                </div>

                {vendor.isActive === false ? (
                  <button className="table-action-button" onClick={() => activateVendor(vendor)}>
                    Reactivate
                  </button>
                ) : (
                  <button className="table-action-button" onClick={() => deactivateVendor(vendor)}>
                    <Power size={14} /> Deactivate
                  </button>
                )}
              </div>
            );
          })}
          {filteredVendors.length === 0 && <p className="empty-state">No suppliers found.</p>}
        </div>
      </section>
    );
  }

  function renderHistory() {
    return (
      <section className="inventory-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">INVENTORY AUDIT</span><h2>Stock Movement History</h2></div>
          <strong>{history.length} Movements</strong>
        </div>

        <div className="history-toolbar">
          <div className="search-box">
            <Search />
            <input placeholder="Search product, roll or activity..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="filter-control">
            <Filter />
            <select value={historyFilter} onChange={e => setHistoryFilter(e.target.value)}>
              <option>All</option><option>Stock Added</option>
              <option>Tape Cut</option><option>Adjustment</option><option>Damaged</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>Activity</th><th>Product</th><th>Roll</th><th>Quantity</th>
              <th>Previous</th><th>Remaining</th><th>Date</th>
            </tr></thead>
            <tbody>
              {filteredHistory.map(item => (
                <tr key={item.id}>
                  <td>{item.action}</td><td>{item.product}</td><td>{item.roll}</td>
                  <td>{item.quantity} m</td><td>{item.previousLength} m</td>
                  <td>{item.remainingLength} m</td><td>{item.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // NEW REPORTS PAGE
  function renderReports() {
    const reportCards = [
      {
        title: "Complete Stock Report",
        description: "Export every roll with product, SKU, supplier, original length, remaining length and status.",
        icon: Boxes,
        button: "Download Stock Report",
        action: () => exportStockReport(stock),
        count: `${stock.length} rolls`
      },
      {
        title: "Product Summary Report",
        description: "View product categories, available roll counts, total remaining metres and stock thresholds.",
        icon: Package,
        button: "Download Product Report",
        action: () => exportProductReport(products, stock),
        count: `${products.length} products`
      },
      {
        title: "Supplier Purchase Report",
        description: "Export supplier contact information, received rolls, total metres and purchase values.",
        icon: Truck,
        button: "Download Supplier Report",
        action: () => exportSupplierReport(vendors, stock),
        count: `${vendors.length} suppliers`
      },
      {
        title: "Low Stock Report",
        description: "Identify rolls whose remaining lengths are below their product-level stock thresholds.",
        icon: AlertTriangle,
        button: "Download Low Stock Report",
        action: () => exportLowStockReport(stock, products),
        count: `${lowStockRolls.length} low-stock rolls`
      },
      {
        title: "Stock Movement Report",
        description: "Export stock receipts, tape cutting records and other recorded inventory movements.",
        icon: History,
        button: "Download Movement Report",
        action: () => exportMovementReport(history),
        count: `${history.length} movements`
      }
    ];

    return (
      <div className="reports-page">
        <section className="reports-intro inventory-panel">
          <div className="reports-intro-icon"><FileSpreadsheet size={32} /></div>
          <div>
            <span className="eyebrow">BUSINESS REPORTING</span>
            <h2>Inventory Reports & Export Centre</h2>
            <p>Download your inventory information as CSV files that can be opened in Microsoft Excel.</p>
          </div>
        </section>

        <div className="report-summary-grid">
          <div className="report-summary-card">
            <Package />
            <span>Total Products</span>
            <strong>{totalProducts}</strong>
          </div>
          <div className="report-summary-card">
            <Boxes />
            <span>Available Rolls</span>
            <strong>{totalRolls}</strong>
          </div>
          <div className="report-summary-card">
            <TrendingUp />
            <span>Available Metres</span>
            <strong>{totalMetres.toLocaleString()} m</strong>
          </div>
          <div className="report-summary-card">
            <AlertTriangle />
            <span>Low Stock Rolls</span>
            <strong>{lowStockRolls.length}</strong>
          </div>
        </div>

        <div className="reports-heading">
          <div><span className="eyebrow">AVAILABLE DOWNLOADS</span><h2>Choose a Report</h2></div>
          <span>CSV / Excel compatible</span>
        </div>

        <div className="reports-grid">
          {reportCards.map((report, index) => {
            const Icon = report.icon;
            return (
              <article className="report-card" key={report.title}>
                <div className="report-card-top">
                  <div className="report-icon"><Icon size={23} /></div>
                  <span className="report-number">0{index + 1}</span>
                </div>
                <h3>{report.title}</h3>
                <p>{report.description}</p>
                <span className="report-count">{report.count}</span>
                <button className="primary-button report-download" onClick={report.action}>
                  <Download size={17} /> {report.button}
                </button>
              </article>
            );
          })}
        </div>

        <section className="report-note inventory-panel">
          <FileText size={22} />
          <div>
            <strong>About these reports</strong>
            <p>Reports are generated from the data currently loaded in your inventory system. Refresh the page after making stock changes before downloading a new report. CSV files can be opened using Excel or Google Sheets.</p>
          </div>
        </section>
      </div>
    );
  }

  // PUBLIC WEBSITE
  if (page === "home") {
    return (
      <div className="app">
        <nav className="navbar">
          <div className="brand">
            <div className="brand-icon"><Factory /></div>
            <div><h2>MOTOBOND</h2><span>INDUSTRIES</span></div>
          </div>
          <div className="nav-links">
            <a href="#home">Home</a><a href="#about">About</a>
            <a href="#products">Products</a><a href="#contact">Contact</a>
          </div>
          <button className="nav-button" onClick={() => openPortal("employee")}>Open Portal <ArrowLeft /></button>
        </nav>

        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">PRECISION • QUALITY • TRUST</span>
            <h1>Engineering Quality.<br /><span>Delivering Excellence.</span></h1>
            <p>Reliable industrial tape solutions backed by quality, innovation and efficient manufacturing.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => openPortal("employee")}>Employee Portal <ArrowLeft /></button>
              <button className="outline-button" onClick={() => openPortal("admin")}>Admin Portal</button>
            </div>
          </div>
          <div className="hero-image">
            <div className="image-label"><span>INDUSTRIAL SOLUTIONS</span><h3>Built for Performance</h3></div>
          </div>
        </section>

        <section className="stats-section">
          <div><h2>Quality</h2><p>Focused manufacturing</p></div>
          <div><h2>Precision</h2><p>Reliable products</p></div>
          <div><h2>Innovation</h2><p>Modern solutions</p></div>
          <div><h2>Trust</h2><p>Customer commitment</p></div>
        </section>

        <section className="content-section" id="about">
          <span className="eyebrow">WHO WE ARE</span>
          <h2>Solutions That Keep Industries Moving</h2>
          <p>Motobond Industries focuses on delivering dependable tape solutions for industrial applications.</p>
        </section>

        <section className="content-section products-section" id="products">
          <span className="eyebrow">OUR SOLUTIONS</span><h2>Product Categories</h2>
          <div className="product-grid">
            {products.filter(p => p.isActive).map(product => (
              <div className="product-card" key={product.id}>
                <Package size={30} /><h3>{product.name}</h3>
                <p>{product.description || "Industrial tape solution."}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div><span className="eyebrow">GET IN TOUCH</span><h2>Let's build something reliable.</h2></div>
          <button className="primary-button" onClick={() => openPortal("employee")}>Explore Inventory</button>
        </section>

        <footer className="footer"><strong>MOTOBOND INDUSTRIES</strong><span>© 2026 Motobond Industries. All rights reserved.</span></footer>
      </div>
    );
  }

  // PORTAL LAYOUT
  return (
    <div className={`portal-layout ${role === "admin" ? "admin-layout" : ""}`}>
      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <div className="brand-icon"><Factory /></div>
          <div><h2>MOTOBOND</h2><span>INDUSTRIES</span></div>
        </div>

        <div className="sidebar-role">
          <span className="sidebar-role-icon">{role === "admin" ? <Settings /> : <Users />}</span>
          <div><strong>{role === "admin" ? "Admin Workspace" : "Employee Workspace"}</strong><small>Motobond Industries</small></div>
        </div>

        <p className="sidebar-label">WORKSPACE</p>
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={`side-link ${section === item.id ? "active" : ""}`}
              onClick={() => { setSection(item.id); setSearch(""); }}>
              <Icon size={18} />{item.label}
            </button>
          );
        })}

        <p className="sidebar-label">STOCK OPERATIONS</p>
        <button className="side-link" onClick={() => setShowAdd(true)}><Plus /> Receive Stock</button>
        <button className="side-link" onClick={() => setShowCut(true)}><Scissors /> Cut Tape</button>

        <div className="sidebar-bottom">
          <span>INVENTORY MANAGEMENT SYSTEM</span>
          <small>Version 1.0</small>
          <button className="side-link back-link" onClick={goHome}><ArrowLeft /> Back to Website</button>
        </div>
      </aside>

      <main className="portal-main">
        <header className="portal-header">
          <div>
            <span className="eyebrow">MOTOBOND INDUSTRIES / {role.toUpperCase()}</span>
            <h1>{titleMap[section]}</h1>
          </div>
          <div className="header-right">
            <div className="header-user-details">
              <strong>{role === "admin" ? "Administrator" : "Employee"}</strong>
              <small>{role === "admin" ? "System management" : "Stock operations"}</small>
            </div>
            <div className="user-avatar">{role === "admin" ? "A" : "E"}</div>
          </div>
        </header>

        {loading ? (
          <section className="inventory-panel"><h2>Loading inventory data...</h2></section>
        ) : (
          <>
            {section === "dashboard" && renderDashboard()}
            {section === "inventory" && renderInventory()}
            {section === "history" && renderHistory()}
            {section === "products" && role === "admin" && renderProducts()}
            {section === "vendors" && role === "admin" && renderVendors()}
            {section === "reports" && role === "admin" && renderReports()}
          </>
        )}

        <footer className="portal-footer">Motobond Industries <span>Inventory Management System</span></footer>
      </main>

      {/* RECEIVE STOCK */}
      {showAdd && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={addStock}>
            <button type="button" className="modal-close" onClick={() => setShowAdd(false)}><X /></button>
            <span className="eyebrow">INVENTORY OPERATIONS</span><h2>Receive New Stock</h2>
            <input required placeholder="Product name" value={newStock.name} onChange={e => setNewStock({ ...newStock, name: e.target.value })} />
            <input required placeholder="SKU" value={newStock.sku} onChange={e => setNewStock({ ...newStock, sku: e.target.value })} />
            <input required placeholder="Unique roll number" value={newStock.roll} onChange={e => setNewStock({ ...newStock, roll: e.target.value })} />
            <input required type="number" min="0.01" step="0.01" placeholder="Length in metres" value={newStock.length} onChange={e => setNewStock({ ...newStock, length: e.target.value })} />
            <input type="number" min="0" step="0.01" placeholder="Purchase price for complete roll (₹)" value={newStock.purchasePrice} onChange={e => setNewStock({ ...newStock, purchasePrice: e.target.value })} />
            <select value={newStock.vendor} onChange={e => setNewStock({ ...newStock, vendor: e.target.value })}>
              <option value="">Select supplier</option>
              {vendors.filter(v => v.isActive !== false).map(v => <option key={v._id} value={v.name}>{v.name}</option>)}
            </select>
            <button className="primary-button" disabled={saving}>{saving ? "Saving..." : "Save Stock"}</button>
          </form>
        </div>
      )}

      {/* CUT TAPE */}
      {showCut && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={cutStock}>
            <button type="button" className="modal-close" onClick={() => setShowCut(false)}><X /></button>
            <span className="eyebrow">INVENTORY OPERATIONS</span><h2>Cut Tape from Roll</h2>
            <label>Select roll</label>
            <select required value={cut.id} onChange={e => setCut({ ...cut, id: e.target.value })}>
              <option value="">Choose a roll</option>
              {stock.filter(s => s.status !== "Damaged" && s.length > 0).map(s => <option key={s.id} value={s.id}>{s.roll} · {s.name} · {s.length} m</option>)}
            </select>
            <label>Cut length (metres)</label>
            <input required type="number" min="0.01" step="0.01" value={cut.length} onChange={e => setCut({ ...cut, length: e.target.value })} placeholder="Enter cutting length" />
            <button className="primary-button" disabled={saving}>{saving ? "Processing..." : "Confirm Cutting"}</button>
          </form>
        </div>
      )}

      {/* ADD PRODUCT */}
      {showProduct && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={addProduct}>
            <button type="button" className="modal-close" onClick={() => setShowProduct(false)}><X /></button>
            <span className="eyebrow">PRODUCT CATALOGUE</span><h2>Add New Product</h2>
            <input required placeholder="Product name" value={newProduct.name} onChange={e => setNewProduct({ ...newProduct, name: e.target.value })} />
            <input required placeholder="Product SKU" value={newProduct.sku} onChange={e => setNewProduct({ ...newProduct, sku: e.target.value })} />
            <input required placeholder="Category" value={newProduct.category} onChange={e => setNewProduct({ ...newProduct, category: e.target.value })} />
            <button className="primary-button" disabled={saving}>{saving ? "Saving..." : "Save Product"}</button>
          </form>
        </div>
      )}

      {/* EDIT PRODUCT */}
      {showEditProduct && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={updateProduct}>
            <button type="button" className="modal-close" onClick={() => setShowEditProduct(false)}><X /></button>
            <span className="eyebrow">PRODUCT CATALOGUE</span><h2>Edit Product</h2>
            <label>Product name</label>
            <input required value={editProduct.name} onChange={e => setEditProduct({ ...editProduct, name: e.target.value })} />
            <label>SKU</label>
            <input required value={editProduct.sku} onChange={e => setEditProduct({ ...editProduct, sku: e.target.value })} />
            <label>Category</label>
            <input required value={editProduct.category} onChange={e => setEditProduct({ ...editProduct, category: e.target.value })} />
            <label>Description</label>
            <textarea rows="3" value={editProduct.description} onChange={e => setEditProduct({ ...editProduct, description: e.target.value })} />
            <label>Low stock threshold (metres)</label>
            <input type="number" min="0" value={editProduct.lowStockThreshold} onChange={e => setEditProduct({ ...editProduct, lowStockThreshold: e.target.value })} />
            <button className="primary-button" disabled={saving}><Save /> {saving ? "Saving..." : "Save Changes"}</button>
          </form>
        </div>
      )}

      {/* ADD SUPPLIER */}
      {showVendor && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={addVendor}>
            <button type="button" className="modal-close" onClick={() => setShowVendor(false)}><X /></button>
            <span className="eyebrow">SUPPLIER DIRECTORY</span><h2>Add Supplier</h2>
            <input required placeholder="Supplier name" value={newVendor.name} onChange={e => setNewVendor({ ...newVendor, name: e.target.value })} />
            <input placeholder="Supplier code" value={newVendor.supplierCode} onChange={e => setNewVendor({ ...newVendor, supplierCode: e.target.value })} />
            <input placeholder="Contact person" value={newVendor.contactPerson} onChange={e => setNewVendor({ ...newVendor, contactPerson: e.target.value })} />
            <input placeholder="Phone number" value={newVendor.phone} onChange={e => setNewVendor({ ...newVendor, phone: e.target.value })} />
            <input type="email" placeholder="Email address" value={newVendor.email} onChange={e => setNewVendor({ ...newVendor, email: e.target.value })} />
            <textarea rows="3" placeholder="Supplier address" value={newVendor.address} onChange={e => setNewVendor({ ...newVendor, address: e.target.value })} />
            <button className="primary-button" disabled={saving}>{saving ? "Saving..." : "Save Supplier"}</button>
          </form>
        </div>
      )}

      {/* EDIT SUPPLIER */}
      {showEditVendor && (
        <div className="modal-overlay">
          <form className="modal-card" onSubmit={updateVendor}>
            <button type="button" className="modal-close" onClick={() => setShowEditVendor(false)}><X /></button>
            <span className="eyebrow">SUPPLIER DIRECTORY</span><h2>Edit Supplier</h2>
            <label>Supplier name</label>
            <input required value={editVendor.name} onChange={e => setEditVendor({ ...editVendor, name: e.target.value })} />
            <label>Supplier code</label>
            <input value={editVendor.supplierCode} onChange={e => setEditVendor({ ...editVendor, supplierCode: e.target.value })} />
            <label>Contact person</label>
            <input value={editVendor.contactPerson} onChange={e => setEditVendor({ ...editVendor, contactPerson: e.target.value })} />
            <label>Phone</label>
            <input value={editVendor.phone} onChange={e => setEditVendor({ ...editVendor, phone: e.target.value })} />
            <label>Email</label>
            <input type="email" value={editVendor.email} onChange={e => setEditVendor({ ...editVendor, email: e.target.value })} />
            <label>Address</label>
            <textarea rows="3" value={editVendor.address} onChange={e => setEditVendor({ ...editVendor, address: e.target.value })} />
            <button className="primary-button" disabled={saving}><Save /> {saving ? "Saving..." : "Update Supplier"}</button>
          </form>
        </div>
      )}

      {/* SUPPLIER PURCHASE HISTORY */}
      {showPurchases && purchaseData && (
        <div className="modal-overlay">
          <div className="modal-card purchase-modal">
            <button type="button" className="modal-close" onClick={() => setShowPurchases(false)}><X /></button>
            <span className="eyebrow">SUPPLIER RECORDS</span>
            <h2>{purchaseData.vendor.name}</h2>
            <div className="admin-page-summary">
              <div><strong>{purchaseData.totalRolls}</strong><span>Rolls</span></div>
              <div><strong>{purchaseData.totalMetres} m</strong><span>Total received</span></div>
              <div><strong>₹{Number(purchaseData.totalPurchaseValue).toLocaleString("en-IN")}</strong><span>Purchase value</span></div>
            </div>
            <h3>Purchase Records</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Roll ID</th><th>Product</th><th>Length</th><th>Price</th><th>Remaining</th></tr></thead>
                <tbody>
                  {purchaseData.purchases.map(item => (
                    <tr key={item._id}>
                      <td>{item.rollId}</td><td>{item.productName}</td>
                      <td>{item.totalLength} m</td>
                      <td>₹{Number(item.purchasePrice).toLocaleString("en-IN")}</td>
                      <td>{item.remainingLength} m</td>
                    </tr>
                  ))}
                  {purchaseData.purchases.length === 0 && <tr><td colSpan="5">No purchase records found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
