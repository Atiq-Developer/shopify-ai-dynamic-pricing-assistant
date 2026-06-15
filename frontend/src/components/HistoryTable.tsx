type History = {
  id: number;
  productName: string;
  oldPrice: number;
  newPrice: number;
  inventoryLevel: number;
  aiReason: string;
  status: string;
  timestamp: string;
};

export function HistoryTable({ items }: { items: History[] }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2>Price History Tracking</h2>
          <p>All automatic Shopify price updates with AI reason and inventory level.</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Inventory</th>
              <th>Old Price</th>
              <th>New Price</th>
              <th>AI Reason</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="empty">No price updates yet. Run pricing cycle after adding API keys.</td></tr>
            ) : items.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.productName}</strong><small>{item.status}</small></td>
                <td>{item.inventoryLevel}</td>
                <td>${item.oldPrice.toFixed(2)}</td>
                <td className="price">${item.newPrice.toFixed(2)}</td>
                <td>{item.aiReason}</td>
                <td>{new Date(item.timestamp).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
