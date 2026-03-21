import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:3000";

const STATUS_COLORS = {
  running: "#4ade80",
  stopped: "#f87171",
  available: "#4ade80",
  stopping: "#facc15",
  pending: "#facc15",
  terminated: "#94a3b8",
};

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status?.toLowerCase()] || "#94a3b8";
  return (
    <span style={{
      background: `${color}22`,
      color,
      border: `1px solid ${color}44`,
      borderRadius: "20px",
      padding: "2px 10px",
      fontSize: "11px",
      fontWeight: 600,
      letterSpacing: "0.05em",
      textTransform: "uppercase",
      display: "inline-flex",
      alignItems: "center",
      gap: "5px",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, display: "inline-block" }} />
      {status}
    </span>
  );
}

function Card({ title, children, icon, count }) {
  return (
    <div style={{
      background: "linear-gradient(135deg, #0f1a2e 0%, #0d1b33 100%)",
      border: "1px solid #1e3a5f",
      borderRadius: "12px",
      padding: "20px",
      marginBottom: "20px",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "18px" }}>{icon}</span>
          <h2 style={{ color: "#e2e8f0", fontSize: "14px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>{title}</h2>
        </div>
        {count !== undefined && (
          <span style={{ background: "#1e3a5f", color: "#38bdf8", borderRadius: "20px", padding: "2px 10px", fontSize: "12px", fontWeight: 700 }}>
            {count}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function Table({ headers, rows }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
        <thead>
          <tr>
            {headers.map(h => (
              <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: "#64748b", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", fontSize: "11px", borderBottom: "1px solid #1e3a5f" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ borderBottom: "1px solid #0d1b33" }}>
              {row.map((cell, j) => (
                <td key={j} style={{ padding: "10px 12px", color: "#cbd5e1", verticalAlign: "middle" }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MiniChart({ datapoints }) {
  if (!datapoints || datapoints.length === 0) return <p style={{ color: "#64748b", fontSize: "13px" }}>No data available</p>;

  const max = Math.max(...datapoints.map(d => d.value), 1);
  const w = 400, h = 80;

  const points = datapoints.map((d, i) => {
    const x = (i / (datapoints.length - 1)) * w;
    const y = h - (d.value / max) * (h - 10);
    return `${x},${y}`;
  }).join(" ");

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
        <defs>
          <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${h} ${points} ${w},${h}`} fill="url(#grad)" />
        <polyline points={points} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
        <span style={{ color: "#64748b", fontSize: "11px" }}>1 hour ago</span>
        <span style={{ color: "#38bdf8", fontSize: "11px", fontWeight: 700 }}>
          Latest: {datapoints[datapoints.length - 1]?.value?.toFixed(1)}%
        </span>
        <span style={{ color: "#64748b", fontSize: "11px" }}>Now</span>
      </div>
    </div>
  );
}

export default function App() {
  const [ec2Data, setEc2Data] = useState(null);
  const [rdsData, setRdsData] = useState(null);
  const [s3Data, setS3Data] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ec2, rds, s3, met] = await Promise.all([
        fetch(`${API}/api/ec2`).then(r => r.json()),
        fetch(`${API}/api/rds`).then(r => r.json()),
        fetch(`${API}/api/s3`).then(r => r.json()),
        fetch(`${API}/api/metrics`).then(r => r.json()),
      ]);
      setEc2Data(ec2);
      setRdsData(rds);
      setS3Data(s3);
      setMetrics(met);
      setLastRefresh(new Date());
    } catch (err) {
      setError("Unable to connect to backend. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const runningInstances = ec2Data?.instances?.filter(i => i.state === "running").length || 0;
  const totalInstances = ec2Data?.count || 0;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#060e1a",
      fontFamily: "'DM Mono', 'Fira Code', monospace",
      color: "#e2e8f0",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(90deg, #0a1628 0%, #0d1f3c 100%)",
        borderBottom: "1px solid #1e3a5f",
        padding: "16px 32px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "22px" }}>☁️</span>
          <div>
            <h1 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#38bdf8", letterSpacing: "0.1em" }}>
              CLOUDOPSHUB
            </h1>
            <p style={{ margin: 0, fontSize: "11px", color: "#64748b", letterSpacing: "0.05em" }}>
              INFRASTRUCTURE DASHBOARD
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Last refresh: {lastRefresh.toLocaleTimeString()}
          </span>
          <button
            onClick={fetchAll}
            disabled={loading}
            style={{
              background: loading ? "#1e3a5f" : "#38bdf8",
              color: loading ? "#64748b" : "#060e1a",
              border: "none",
              borderRadius: "6px",
              padding: "6px 16px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: "0.05em",
            }}
          >
            {loading ? "REFRESHING..." : "↻ REFRESH"}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ padding: "24px 32px", maxWidth: "1200px", margin: "0 auto" }}>

        {error && (
          <div style={{
            background: "#1a0a0a",
            border: "1px solid #f87171",
            borderRadius: "8px",
            padding: "16px",
            marginBottom: "20px",
            color: "#f87171",
            fontSize: "13px",
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Summary Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" }}>
          {[
            { label: "EC2 Instances", value: totalInstances, sub: `${runningInstances} running`, color: "#4ade80", icon: "🖥️" },
            { label: "Databases", value: rdsData?.count || 0, sub: "RDS instances", color: "#38bdf8", icon: "🗄️" },
            { label: "S3 Buckets", value: s3Data?.count || 0, sub: "Storage buckets", color: "#a78bfa", icon: "🪣" },
            { label: "CPU Avg", value: metrics?.datapoints?.length ? `${metrics.datapoints[metrics.datapoints.length - 1]?.value?.toFixed(1)}%` : "N/A", sub: "Last datapoint", color: "#facc15", icon: "📊" },
          ].map(card => (
            <div key={card.label} style={{
              background: "linear-gradient(135deg, #0f1a2e 0%, #0d1b33 100%)",
              border: "1px solid #1e3a5f",
              borderRadius: "12px",
              padding: "20px",
              borderTop: `3px solid ${card.color}`,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <p style={{ margin: 0, color: "#64748b", fontSize: "11px", letterSpacing: "0.08em", textTransform: "uppercase" }}>{card.label}</p>
                  <p style={{ margin: "8px 0 4px", color: card.color, fontSize: "28px", fontWeight: 700 }}>{loading ? "..." : card.value}</p>
                  <p style={{ margin: 0, color: "#475569", fontSize: "11px" }}>{card.sub}</p>
                </div>
                <span style={{ fontSize: "24px" }}>{card.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* EC2 */}
        <Card title="EC2 Instances" icon="🖥️" count={ec2Data?.count}>
          {loading ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>Loading...</p>
          ) : ec2Data?.instances?.length > 0 ? (
            <Table
              headers={["Instance ID", "Name", "Type", "State", "Public IP", "AZ"]}
              rows={ec2Data.instances.map(i => [
                <span style={{ color: "#38bdf8", fontFamily: "monospace" }}>{i.id}</span>,
                i.name,
                i.type,
                <StatusBadge status={i.state} />,
                i.publicIp,
                i.az,
              ])}
            />
          ) : (
            <p style={{ color: "#64748b", fontSize: "13px" }}>No EC2 instances found.</p>
          )}
        </Card>

        {/* RDS */}
        <Card title="RDS Databases" icon="🗄️" count={rdsData?.count}>
          {loading ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>Loading...</p>
          ) : rdsData?.databases?.length > 0 ? (
            <Table
              headers={["Identifier", "Engine", "Status", "Class", "Storage", "Multi-AZ"]}
              rows={rdsData.databases.map(db => [
                <span style={{ color: "#38bdf8", fontFamily: "monospace" }}>{db.id}</span>,
                db.engine,
                <StatusBadge status={db.status} />,
                db.class,
                db.storage,
                db.multiAz ? "✅ Yes" : "❌ No",
              ])}
            />
          ) : (
            <p style={{ color: "#64748b", fontSize: "13px" }}>No RDS instances found.</p>
          )}
        </Card>

        {/* S3 */}
        <Card title="S3 Buckets" icon="🪣" count={s3Data?.count}>
          {loading ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>Loading...</p>
          ) : s3Data?.buckets?.length > 0 ? (
            <Table
              headers={["Bucket Name", "Region", "Created"]}
              rows={s3Data.buckets.map(b => [
                <span style={{ color: "#38bdf8", fontFamily: "monospace" }}>{b.name}</span>,
                b.region,
                new Date(b.created).toLocaleDateString(),
              ])}
            />
          ) : (
            <p style={{ color: "#64748b", fontSize: "13px" }}>No S3 buckets found.</p>
          )}
        </Card>

        {/* CloudWatch Metrics */}
        <Card title="CloudWatch — CPU Utilization (1hr)" icon="📊">
          {loading ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>Loading...</p>
          ) : (
            <MiniChart datapoints={metrics?.datapoints} />
          )}
        </Card>

      </div>

      {/* Footer */}
      <div style={{ textAlign: "center", padding: "20px", borderTop: "1px solid #1e3a5f", color: "#334155", fontSize: "11px", letterSpacing: "0.1em" }}>
        CLOUDOPSHUB · INFRASTRUCTURE MONITORING · {new Date().getFullYear()}
      </div>
    </div>
  );
}