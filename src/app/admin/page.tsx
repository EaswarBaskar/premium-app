"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { computePlanExpiryIso } from "@/lib/auth-guards";
import {
  ArrowUpRight,
  Clock,
  Download,
  Eye,
  Globe2,
  Heart,
  LayoutDashboard,
  Layers,
  LockKeyhole,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Settings,
  Trash2,
} from "lucide-react";
import styles from "./admin.module.css";
import BrandLogo from "@/components/BrandLogo";
import AdminVisitorGlobe from "@/components/AdminVisitorGlobe";

type EnrichedInvitation = {
  id: string;
  ownerId?: string | null;
  ownerEmail?: string | null;
  ownerName?: string | null;
  authType?: "logged_in" | "guest" | "local";
  slug: string;
  firstName: string;
  secondName?: string | null;
  eventType: string;
  date: string;
  time: string;
  venue: string;
  template: string;
  plan: string;
  views: number;
  viewsByPlace?: Record<string, number>;
  createdAt: string;
  expiresAt?: string;
  isExpired: boolean;
  rsvpsCount: number;
  attendingCount: number;
};

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type MasterRsvp = {
  id: string;
  invitation_id: string;
  name: string;
  guest_count: number;
  response: string;
  message: string;
  event_name?: string | null;
  created_at: string;
  invitations?: {
    slug: string;
    first_name: string;
    second_name?: string | null;
  } | null;
};

type AdminData = {
  isLive: boolean;
  databaseEngine: string;
  databaseHost: string;
  supabaseUrl: string;
  envHealth?: {
    supabaseConfigured: boolean;
    supabaseUrlValid: boolean;
    adminPasscodeConfigured: boolean;
    googleOAuthConfigured: boolean;
    metaWhatsappConfigured: boolean;
    twilioConfigured: boolean;
    adsenseConfigured?: boolean;
    isProduction: boolean;
  };
  adSettings?: {
    starter: boolean;
    signature: boolean;
    keepsake: boolean;
  };
  serverTimestamp: string;
  unsyncedCounts?: {
    invitations: number;
    rsvps: number;
  };
  pagination?: {
    page: number;
    pageSize: number;
    totalFilteredInvitations: number;
    totalPages: number;
    rsvpPage: number;
    rsvpPageSize: number;
    totalRsvpsCount: number;
    totalRsvpPages: number;
  };
  metrics: {
    totalInvitations: number;
    activeCount: number;
    expiredCount: number;
    totalViews: number;
    totalRsvps: number;
    attendingRsvps: number;
    declinedRsvps: number;
    maybeRsvps: number;
    templateBreakdown: Record<string, number>;
    globalPlaces?: Record<string, number>;
    planBreakdown: Record<string, number>;
    conversionByTemplate?: Record<
      string,
      {
        invitations: number;
        views: number;
        rsvps: number;
        attending: number;
        viewToRsvpRate: number;
      }
    >;
  };
  invitations: EnrichedInvitation[];
  rsvps: MasterRsvp[];
};

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState("");
  const [activeTab, setActiveTab] = useState<"invitations" | "rsvps" | "globe" | "whatsapp" | "settings">("invitations");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [templateFilter, setTemplateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [updatingPlanSlug, setUpdatingPlanSlug] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rsvpPage, setRsvpPage] = useState(1);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isLocked, setIsLocked] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [passcodeError, setPasscodeError] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  function buildOverviewUrl() {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "25",
      rsvpPage: String(rsvpPage),
      rsvpPageSize: "25",
      template: templateFilter,
      status: statusFilter,
      plan: planFilter,
    });
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    return `/api/admin/overview?${params.toString()}`;
  }

  async function loadData(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(buildOverviewUrl(), { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setLastSyncTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      } else if (res.status === 401) {
        setIsLocked(true);
      }
    } catch (err) {
      console.error("Failed to fetch admin data", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const url = buildOverviewUrl();
    const fetchData = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok && active) {
          const json = await res.json();
          setData(json);
          setLastSyncTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        } else if (res.status === 401 && active) {
          setIsLocked(true);
        }
      } catch (err) {
        console.error("Failed to fetch admin data", err);
      } finally {
        if (active && !silent) setLoading(false);
      }
    };

    fetchData(false);
    const interval = setInterval(() => {
      fetchData(true);
    }, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, rsvpPage, debouncedSearch, templateFilter, statusFilter, planFilter]);

  async function syncLocalRecords() {
    setSyncingLocal(true);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_local" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedback(`Synced ${json.syncedInvitations || 0} invitations and ${json.syncedRsvps || 0} RSVPs to Supabase.`);
        loadData();
      } else {
        setFeedback(json.error || "Failed to sync local records.");
      }
    } catch {
      setFeedback("Network error while syncing local records.");
    } finally {
      setSyncingLocal(false);
    }
  }

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setSubmittingAuth(true);
    setPasscodeError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const json = await res.json();
      if (res.ok) {
        setIsLocked(false);
        setPasscode("");
        loadData();
      } else {
        setPasscodeError(json.error || "Incorrect passcode.");
      }
    } catch {
      setPasscodeError("Could not connect to server.");
    } finally {
      setSubmittingAuth(false);
    }
  }

  async function lockConsole() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setIsLocked(true);
    setData(null);
  }

  async function deleteInvite(slug: string, title: string) {
    if (!window.confirm(`Are you sure you want to delete "${title}" (/invite/${slug})?`)) return;
    try {
      const res = await fetch(`/api/admin/overview?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
      if (res.ok) {
        setFeedback(`Deleted invitation "${slug}".`);
        loadData();
      }
    } catch {
      alert("Failed to delete invitation.");
    }
  }

  async function extendInvite(slug: string, extraDays = 7) {
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, action: "extend", extraDays }),
      });
      if (res.ok) {
        setFeedback(`Extended validity for "${slug}" by +${extraDays} days.`);
        loadData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to extend invitation.");
      }
    } catch {
      alert("Failed to extend invitation.");
    }
  }

  function handleCustomExtend(inv: EnrichedInvitation) {
    let defaultDays = 30;
    if (inv.date) {
      const target = new Date(`${inv.date}T00:00:00`).getTime() + 3 * 86400000;
      const base = Math.max(Date.now(), inv.expiresAt ? new Date(inv.expiresAt).getTime() : Date.now());
      const diff = Math.ceil((target - base) / 86400000);
      if (diff > 0 && diff <= 365) defaultDays = diff;
    }
    const raw = window.prompt(
      `Extend "${inv.slug}" by how many days? (1–365)\nSuggested to cover event + 3 days: ${defaultDays}`,
      String(defaultDays)
    );
    if (!raw) return;
    const days = Math.floor(Number(raw));
    if (!Number.isFinite(days) || days < 1 || days > 365) {
      alert("Please enter a valid number of days between 1 and 365.");
      return;
    }
    extendInvite(inv.slug, days);
  }

  async function updateInvitePlan(
    inv: EnrichedInvitation,
    nextPlan: "starter" | "signature" | "keepsake"
  ) {
    const currentPlan = (inv.plan || "starter").toLowerCase();
    if (nextPlan === currentPlan) return;

    const labelMap = {
      starter: "Starter (Free)",
      signature: "Signature (Paid · Event Date / 7d+)",
      keepsake: "Keepsake (Paid · Event Date / 30d+)",
    };
    const ok = window.confirm(
      `Change plan for "${inv.slug}" from ${currentPlan} to ${labelMap[nextPlan]}?`
    );
    if (!ok) return;

    const payload: { plan: string; expires_at?: string } = { plan: nextPlan };
    if (nextPlan !== "starter") {
      const nextExpiry = computePlanExpiryIso(nextPlan, inv.date, inv.expiresAt);
      const existingExpiryMs = inv.expiresAt ? new Date(inv.expiresAt).getTime() : 0;
      if (!existingExpiryMs || new Date(nextExpiry).getTime() > existingExpiryMs) {
        payload.expires_at = nextExpiry;
      }
    }

    setUpdatingPlanSlug(inv.slug);
    try {
      const res = await fetch(`/api/invitations/${encodeURIComponent(inv.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFeedback(`Updated "${inv.slug}" plan to ${labelMap[nextPlan]}.`);
        await loadData(true);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update invitation plan.");
      }
    } catch {
      alert("Failed to update invitation plan.");
    } finally {
      setUpdatingPlanSlug(null);
    }
  }

  async function togglePlanAds(planKey: "starter" | "signature" | "keepsake") {
    const current = data?.adSettings || { starter: true, signature: false, keepsake: false };
    const nextValue = !current[planKey];
    try {
      const res = await fetch("/api/admin/overview", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_ad_settings",
          adSettings: { [planKey]: nextValue },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setData((prev) => (prev ? { ...prev, adSettings: json.adSettings } : prev));
        setFeedback(`${nextValue ? "Enabled" : "Disabled"} AdSense ads for ${planKey} plan.`);
      } else {
        alert("Failed to update ad settings.");
      }
    } catch {
      alert("Failed to update ad settings.");
    }
  }

  async function deleteRsvp(rsvpId: string, guestName: string) {
    if (!window.confirm(`Remove RSVP / wish from "${guestName}"?`)) return;
    try {
      const res = await fetch(`/api/admin/overview?rsvpId=${encodeURIComponent(rsvpId)}`, { method: "DELETE" });
      if (res.ok) {
        setFeedback(`Removed RSVP from "${guestName}".`);
        loadData(true);
      } else {
        alert("Failed to remove RSVP.");
      }
    } catch {
      alert("Failed to remove RSVP.");
    }
  }

  function exportMasterCsv() {
    if (!data?.rsvps?.length) return;
    const rows = [
      ["Guest Name", "Guests", "Response", "Event / Ceremony", "Couple / Slug", "Message", "Submitted At"],
      ...data.rsvps.map((r) => [
        r.name,
        r.guest_count,
        r.response,
        r.event_name || "All Events",
        r.invitations?.slug || r.invitation_id,
        r.message || "",
        new Date(r.created_at).toLocaleString("en-IN"),
      ]),
    ];
    const csvContent = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `invite7-master-rsvps-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const filteredInvitations = useMemo(() => {
    if (!data?.invitations) return [];
    return data.invitations.filter((inv) => {
      const title = `${inv.firstName} ${inv.secondName || ""}`.toLowerCase();
      const matchSearch =
        title.includes(search.toLowerCase()) ||
        inv.slug.toLowerCase().includes(search.toLowerCase()) ||
        inv.venue.toLowerCase().includes(search.toLowerCase());
      const matchTemplate = templateFilter === "all" || inv.template.toLowerCase().replace(/\s+/g, "") === templateFilter.toLowerCase().replace(/\s+/g, "");
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && !inv.isExpired) ||
        (statusFilter === "expired" && inv.isExpired);
      const matchPlan =
        planFilter === "all" || (inv.plan || "starter").toLowerCase() === planFilter;
      return matchSearch && matchTemplate && matchStatus && matchPlan;
    });
  }, [data, search, templateFilter, statusFilter, planFilter]);

  if (isLocked) {
    return (
      <main className={styles.adminLockPage}>
        <div className={styles.lockCard}>
          <BrandLogo href="/" variant="admin" extraBadge="ADMIN LOCK" />
          <div className={styles.lockIconBox}>
            <LockKeyhole size={28} />
          </div>
          <h2>Restricted Console</h2>
          <p>Please enter the administrator passcode to access platform metrics, database records, and control tools.</p>

          <form onSubmit={unlock} className={styles.lockForm}>
            <input
              type="password"
              placeholder="Enter admin passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoFocus
              className={styles.lockInput}
            />
            {passcodeError && <p className={styles.lockError}>{passcodeError}</p>}
            <button
              type="submit"
              disabled={submittingAuth || !passcode.trim()}
              className={styles.lockSubmitBtn}
            >
              {submittingAuth ? "Verifying..." : "Unlock Console →"}
            </button>
          </form>

          <Link href="/" className={styles.lockBackLink}>
            Return to Homepage
          </Link>
        </div>
      </main>
    );
  }

  if (loading && !data) {
    return (
      <main className={styles.adminPage}>
        <div style={{ display: "grid", placeItems: "center", minHeight: "80vh", color: "#a7553f", fontSize: "20px", fontFamily: "Georgia, serif" }}>
          Loading Admin Platform Overview...
        </div>
      </main>
    );
  }

  return (
    <main className={styles.adminPage}>
      {/* Top Admin Header */}
      <header className={styles.adminHeader}>
        <BrandLogo href="/admin" variant="admin" extraBadge="Superadmin" />
        <div className={styles.headerRight}>
          <div className={styles.systemStatusLive} title={`Connected live to ${data?.databaseHost || "Supabase PostgreSQL"}`}>
            <span className={styles.livePulseDot} />
            <span>{data?.isLive ? "LIVE SUPABASE POSTGRESQL" : "OFFLINE LOCAL STORE"}</span>
          </div>
          <Link href="/dashboard" className={styles.headerLink}>
            <LayoutDashboard size={14} /> Host Dashboard
          </Link>
          <Link href="/" className={styles.headerLink}>
            <Globe2 size={14} /> Main Site <ArrowUpRight size={13} />
          </Link>
          <button type="button" onClick={lockConsole} className={styles.lockHeaderBtn} title="Lock Admin Console">
            <LogOut size={13} /> Lock Console
          </button>
        </div>
      </header>

      <div className={styles.container}>
        {feedback && (
          <div style={{ background: "#e8f5ec", color: "#2e7d32", padding: "10px 16px", borderRadius: "8px", marginBottom: "18px", fontSize: "12px", fontWeight: "500", display: "flex", justifyContent: "space-between" }}>
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback("")} style={{ border: 0, background: "transparent", cursor: "pointer", color: "#2e7d32" }}>×</button>
          </div>
        )}

        {/* Live Database Status Banner */}
        <div className={styles.liveStatusBar}>
          <div className={styles.liveStatusLeft}>
            <span className={styles.livePill}>
              <i className={styles.livePillDot} /> LIVE DATABASE
            </span>
            <strong>{data?.databaseEngine || "Supabase PostgreSQL (Live Production)"}</strong>
            <span>Directly syncing {data?.metrics.totalInvitations || 0} celebrations and {data?.metrics.totalRsvps || 0} live RSVPs across the cloud.</span>
          </div>
          <div className={styles.liveStatusRight}>
            <span className={styles.syncTime}>Last synced: {lastSyncTime || "Just now"}</span>
            <button
              type="button"
              onClick={() => loadData()}
              className={styles.refreshLiveBtn}
              disabled={loading}
              title="Sync live records from Supabase"
            >
              <RefreshCw size={12} className={loading ? styles.spinning : ""} />
              {loading ? "Syncing..." : "Sync Live Data"}
            </button>
          </div>
        </div>

        <div className={styles.pageTitleRow}>
          <div>
            <div className={styles.kicker}>PLATFORM MANAGEMENT</div>
            <h1>Superadmin Portal</h1>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === "globe" ? "invitations" : "globe")}
              className={styles.actionBtn}
              style={{
                background: activeTab === "globe" ? "#171615" : "#fff",
                color: activeTab === "globe" ? "#fff" : "#171615",
                padding: "8px 14px",
                fontSize: "12px",
                borderColor: activeTab === "globe" ? "#171615" : "#e5dfd6",
              }}
            >
              <Globe2 size={13} /> {activeTab === "globe" ? "Exit Globe View" : "3D Visitor Globe"}
            </button>
            <button
              type="button"
              onClick={() => loadData()}
              className={styles.actionBtn}
              style={{ background: "#fff", padding: "8px 14px", fontSize: "12px" }}
            >
              <RefreshCw size={13} /> Refresh Data
            </button>
          </div>
        </div>

        {/* Global KPIs */}
        <section className={styles.kpiGrid}>
          <div className={styles.kpiCard}>
            <small>Total Invitations</small>
            <strong>{data?.metrics.totalInvitations || 0}</strong>
            <span>{data?.metrics.activeCount || 0} active · {data?.metrics.expiredCount || 0} expired</span>
          </div>

          <div className={styles.kpiCard}>
            <small>Total RSVPs Received</small>
            <strong style={{ color: "#357a4a" }}>{data?.metrics.totalRsvps || 0}</strong>
            <span>{data?.metrics.attendingRsvps || 0} attending · {data?.metrics.declinedRsvps || 0} declined</span>
          </div>

          <div
            className={styles.kpiCard}
            onClick={() => setActiveTab("globe")}
            style={{ cursor: "pointer", position: "relative" }}
            title="Click to explore interactive 3D Visitor Globe"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <small>Global Page Views</small>
              <span style={{ fontSize: "9px", background: "rgba(212, 175, 55, 0.18)", color: "#b4945b", padding: "2px 7px", borderRadius: "999px", fontWeight: 700 }}>
                3D GLOBE ↗
              </span>
            </div>
            <strong style={{ color: "#b4945b" }}>{data?.metrics.totalViews || 0}</strong>
            <span>{Object.keys(data?.metrics.globalPlaces || {}).length > 0 ? Object.entries(data?.metrics.globalPlaces || {}).slice(0, 3).map(([p, c]) => `${p} (${c})`).join(" · ") : "Across all live invitations"}</span>
          </div>

          <div className={styles.kpiCard}>
            <small>Plan Distribution</small>
            <strong>{data?.metrics.totalInvitations || 0}</strong>
            <span>
              Starter: {data?.metrics.planBreakdown?.starter || 0} · Signature: {data?.metrics.planBreakdown?.signature || 0} · Keepsake: {data?.metrics.planBreakdown?.keepsake || 0}
            </span>
          </div>
        </section>

        {/* Un-synced Local Records Banner */}
        {data?.isLive && ((data.unsyncedCounts?.invitations || 0) > 0 || (data.unsyncedCounts?.rsvps || 0) > 0) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              padding: "12px 16px",
              marginBottom: "18px",
              borderRadius: "10px",
              background: "#fff8eb",
              border: "1px solid #ecd49d",
              color: "#6b4f1d",
              fontSize: "13px",
            }}
          >
            <span>
              <strong>Local fallback records pending sync:</strong> {data.unsyncedCounts?.invitations || 0} invitations and{" "}
              {data.unsyncedCounts?.rsvps || 0} RSVPs exist in local storage but not in Supabase.
            </span>
            <button
              type="button"
              onClick={syncLocalRecords}
              disabled={syncingLocal}
              className={styles.actionBtn}
              style={{ background: "#263b33", color: "#fff", padding: "7px 14px", whiteSpace: "nowrap" }}
            >
              <RefreshCw size={13} /> {syncingLocal ? "Syncing..." : "Sync Local to Supabase"}
            </button>
          </div>
        )}

        {/* Template Conversion Funnel */}
        {data?.metrics.conversionByTemplate && Object.keys(data.metrics.conversionByTemplate).length > 0 && (
          <section
            style={{
              background: "#fff",
              border: "1px solid #ece6dc",
              borderRadius: "12px",
              padding: "14px 18px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <small style={{ fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: "#8c857a" }}>
                Template Conversion Funnel (Views → RSVPs)
              </small>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" }}>
              {Object.entries(data.metrics.conversionByTemplate)
                .sort((a, b) => b[1].views - a[1].views)
                .map(([tpl, stats]) => (
                  <div
                    key={tpl}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "#faf8f4",
                      border: "1px solid #efe9df",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                      <strong style={{ fontSize: "13px", color: "#2c2823" }}>{tpl}</strong>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#263b33" }}>{stats.viewToRsvpRate}%</span>
                    </div>
                    <div style={{ fontSize: "11px", color: "#766f65" }}>
                      {stats.invitations} invites · {stats.views} views · {stats.rsvps} RSVPs ({stats.attending} attending)
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Tabs */}
        <nav className={styles.tabNav}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "invitations" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("invitations")}
          >
            <Layers size={15} /> All Invitations ({data?.metrics.totalInvitations || 0})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "rsvps" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("rsvps")}
          >
            <Heart size={15} /> Master RSVP Stream ({data?.metrics.totalRsvps || 0})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "globe" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("globe")}
          >
            <Globe2 size={15} /> 3D Visitor Globe
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "whatsapp" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("whatsapp")}
          >
            <MessageSquare size={15} /> WhatsApp Broadcast Gateway
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "settings" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Settings size={15} /> System & Environment Health
          </button>
        </nav>

        {/* TAB 1: ALL INVITATIONS */}
        {activeTab === "invitations" && (
          <div>
            <div className={styles.tableHeader}>
              <div className={styles.searchBox}>
                <Search size={14} color="#8c857a" />
                <input
                  placeholder="Search by couple, slug, or venue..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <select
                  value={templateFilter}
                  onChange={(e) => {
                    setTemplateFilter(e.target.value);
                    setPage(1);
                  }}
                  className={styles.filterSelect}
                >
                  <option value="all">All Templates</option>
                  <option value="elegantgold">Elegant Gold</option>
                  <option value="royalindian">Royal Indian</option>
                  <option value="modernivory">Modern Ivory</option>
                  <option value="gardenfloral">Garden Floral</option>
                  <option value="funbright">Fun & Bright</option>
                  <option value="midnightluxe">Midnight Luxe</option>
                  <option value="minimaljoy">Minimal Joy</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className={styles.filterSelect}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="expired">Expired Only</option>
                </select>

                <select
                  value={planFilter}
                  onChange={(e) => {
                    setPlanFilter(e.target.value);
                    setPage(1);
                  }}
                  className={styles.filterSelect}
                >
                  <option value="all">All Plans</option>
                  <option value="starter">Starter (Free)</option>
                  <option value="signature">Signature (Paid)</option>
                  <option value="keepsake">Keepsake (Paid)</option>
                </select>
              </div>
            </div>

            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Couple / Event</th>
                    <th>User &amp; Plan</th>
                    <th>Slug &amp; Link</th>
                    <th>Template</th>
                    <th>Dates</th>
                    <th>Views</th>
                    <th>RSVPs</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvitations.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: "center", padding: "34px", color: "#8c857a" }}>
                        No invitations match the current search or filter.
                      </td>
                    </tr>
                  ) : (
                    filteredInvitations.map((inv) => {
                      const title = inv.eventType === "Birthday" ? inv.firstName : `${inv.firstName} & ${inv.secondName || ""}`;
                      const planKey = (inv.plan || "starter").toLowerCase();
                      const normalizedPlan: "starter" | "signature" | "keepsake" =
                        planKey === "keepsake" || planKey === "signature" ? planKey : "starter";
                      const isPaid = normalizedPlan !== "starter";
                      const authLabel =
                        inv.authType === "logged_in"
                          ? "Logged-in"
                          : inv.authType === "local"
                            ? "Local"
                            : "Guest / Admin";
                      const ownerDisplay =
                        inv.ownerName ||
                        inv.ownerEmail ||
                        (inv.ownerId ? `${inv.ownerId.slice(0, 8)}…` : "No user linked");
                      return (
                        <tr key={inv.slug}>
                          <td className={styles.titleCell}>
                            <strong>{title}</strong>
                            <small>{inv.eventType} · {inv.venue}</small>
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                              <strong style={{ fontSize: "12px", color: "#2d2822" }}>{ownerDisplay}</strong>
                              {inv.ownerName && inv.ownerEmail && (
                                <small style={{ fontSize: "11px", color: "#766f65" }}>{inv.ownerEmail}</small>
                              )}
                              <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", alignItems: "center" }}>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 600,
                                    padding: "2px 6px",
                                    borderRadius: "999px",
                                    background: inv.authType === "logged_in" ? "#e8eef7" : "#f1ede4",
                                    color: inv.authType === "logged_in" ? "#2c4f82" : "#6c655c",
                                  }}
                                >
                                  {authLabel}
                                </span>
                                <select
                                  aria-label={`Change plan for ${inv.slug}`}
                                  value={normalizedPlan}
                                  disabled={updatingPlanSlug === inv.slug}
                                  onChange={(e) =>
                                    updateInvitePlan(
                                      inv,
                                      e.target.value as "starter" | "signature" | "keepsake"
                                    )
                                  }
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 600,
                                    padding: "2px 6px",
                                    borderRadius: "999px",
                                    border: isPaid ? "1px solid #d97706" : "1px solid #d6cfc2",
                                    background: isPaid ? "#fef3c7" : "#f1ede4",
                                    color: isPaid ? "#92400e" : "#595146",
                                    cursor: updatingPlanSlug === inv.slug ? "wait" : "pointer",
                                  }}
                                >
                                  <option value="starter">Free · Starter</option>
                                  <option value="signature">Paid · Signature</option>
                                  <option value="keepsake">Paid · Keepsake</option>
                                </select>
                              </div>
                            </div>
                          </td>
                          <td>
                            <code className={styles.slugCode}>{inv.slug}</code>
                          </td>
                          <td>
                            <span className={styles.templateBadge}>{inv.template}</span>
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "11px", color: "#595146" }}>
                              <span><strong>Event:</strong> {inv.date}</span>
                              <span><strong>Created:</strong> {formatShortDate(inv.createdAt)}</span>
                              <span><strong>Expires:</strong> {inv.expiresAt ? formatShortDate(inv.expiresAt) : "Never"}</span>
                            </div>
                          </td>
                          <td>
                            <strong>{inv.views}</strong>{inv.viewsByPlace && Object.keys(inv.viewsByPlace).length > 0 && <small style={{ display: "block", fontSize: "10px", color: "#8c857a" }}>{Object.entries(inv.viewsByPlace).slice(0, 1).map(([p]) => `${p}`).join("")}</small>}
                          </td>
                          <td>
                            <strong>{inv.rsvpsCount}</strong>{" "}
                            <small style={{ color: "#357a4a" }}>({inv.attendingCount} attending)</small>
                          </td>
                          <td>
                            <span className={inv.isExpired ? styles.expiredBadge : styles.activeBadge}>
                              {inv.isExpired ? "Expired" : "Active"}
                            </span>
                          </td>
                          <td>
                            <div className={styles.actionBtns}>
                              <Link
                                href={`/invite/${inv.slug}`}
                                target="_blank"
                                className={styles.actionBtn}
                                title="Open Live Invitation"
                              >
                                <Eye size={12} /> View
                              </Link>
                              <button
                                type="button"
                                onClick={() => extendInvite(inv.slug, 7)}
                                className={styles.actionBtn}
                                title="Extend validity by +7 days"
                              >
                                <Clock size={12} /> +7d
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCustomExtend(inv)}
                                className={styles.actionBtn}
                                title="Extend validity by custom days (or to event + 3 days)"
                              >
                                Custom
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteInvite(inv.slug, title)}
                                className={`${styles.actionBtn} ${styles.deleteBtn}`}
                                title="Delete Invitation"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {data?.pagination && data.pagination.totalPages > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: "14px",
                  fontSize: "13px",
                  color: "#6e675d",
                }}
              >
                <span>
                  Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.totalFilteredInvitations} matching)
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={styles.actionBtn}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className={styles.actionBtn}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MASTER RSVP STREAM */}
        {activeTab === "rsvps" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <p style={{ fontSize: "13px", color: "#6e675d", margin: 0 }}>
                Live global stream of all guest replies submitted across every celebration.
              </p>
              <button
                type="button"
                onClick={exportMasterCsv}
                className={styles.actionBtn}
                style={{ background: "#263b33", color: "#fff", padding: "8px 16px" }}
              >
                <Download size={13} /> Export Master RSVPs (CSV)
              </button>
            </div>

            <div className={styles.rsvpStream}>
              {data?.rsvps.length === 0 ? (
                <div style={{ background: "#fff", padding: "34px", textAlign: "center", borderRadius: "10px", color: "#8c857a" }}>
                  No RSVPs have been submitted yet.
                </div>
              ) : (
                data?.rsvps.map((rsvp) => (
                  <div className={styles.rsvpCard} key={rsvp.id}>
                    <div className={styles.rsvpCardLeft}>
                      <strong>{rsvp.name}</strong>
                      <small>({rsvp.guest_count} {rsvp.guest_count === 1 ? "guest" : "guests"})</small>
                      <small style={{ color: "#a7553f" }}>
                        · Event: {rsvp.event_name || "Wedding Celebration"}
                      </small>
                      {rsvp.message && <p>“{rsvp.message}”</p>}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                      <span
                        className={
                          rsvp.response === "attending"
                            ? styles.activeBadge
                            : rsvp.response === "maybe"
                            ? styles.templateBadge
                            : styles.expiredBadge
                        }
                      >
                        {rsvp.response === "attending" ? "Attending" : rsvp.response}
                      </span>
                      <small style={{ color: "#8c857a", fontSize: "10px" }}>
                        {new Date(rsvp.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                      </small>
                      <button
                        type="button"
                        onClick={() => deleteRsvp(rsvp.id, rsvp.name)}
                        className={`${styles.actionBtn} ${styles.deleteBtn}`}
                        title="Remove inappropriate wish or spam RSVP"
                      >
                        <Trash2 size={11} /> Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {data?.pagination && data.pagination.totalRsvpPages > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: "14px",
                  fontSize: "13px",
                  color: "#6e675d",
                }}
              >
                <span>
                  Page {data.pagination.rsvpPage} of {data.pagination.totalRsvpPages} ({data.pagination.totalRsvpsCount} total)
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    disabled={rsvpPage <= 1}
                    onClick={() => setRsvpPage((p) => Math.max(1, p - 1))}
                    className={styles.actionBtn}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={rsvpPage >= data.pagination.totalRsvpPages}
                    onClick={() => setRsvpPage((p) => p + 1)}
                    className={styles.actionBtn}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: 3D LIVE VISITOR GLOBE */}
        {activeTab === "globe" && (
          <div>
            <div className={styles.tableHeader} style={{ marginBottom: "18px" }}>
              <div>
                <h3 style={{ fontFamily: "Georgia, serif", fontSize: "1.28rem", margin: "0 0 4px", color: "#171615" }}>
                  Global Audience Telemetry &amp; Live Visits
                </h3>
                <p style={{ margin: 0, fontSize: "12px", color: "#746e64" }}>
                  Interactive 3D geospatial distribution of guests opening invitations, reviewing event locations, and confirming RSVPs worldwide.
                </p>
              </div>
            </div>
            <AdminVisitorGlobe
              globalPlaces={data?.metrics.globalPlaces}
              totalViews={data?.metrics.totalViews}
            />
          </div>
        )}

        {/* TAB 3: WHATSAPP BROADCAST GATEWAY */}
        {activeTab === "whatsapp" && (
          <div className={styles.settingsGrid}>
            <div className={styles.settingBox}>
              <h3>WhatsApp Gateway Status</h3>
              <p style={{ fontSize: "12px", color: "#6e675d", lineHeight: "1.5", marginBottom: "16px" }}>
                Manage the outbound broadcast service used by planners to send invitations and reminders.
              </p>
              <div className={styles.checkItem}>
                <div>
                  <strong>Meta WhatsApp Cloud API</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Official Meta Graph API v19.0</div>
                </div>
                <span className={data?.envHealth?.metaWhatsappConfigured ? styles.checkOk : styles.checkWarn}>
                  {data?.envHealth?.metaWhatsappConfigured ? "Configured & Active" : "Simulator / Keys not set"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Twilio WhatsApp API</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Twilio WhatsApp Gateway</div>
                </div>
                <span className={data?.envHealth?.twilioConfigured ? styles.checkOk : styles.checkWarn}>
                  {data?.envHealth?.twilioConfigured ? "Configured & Active" : "Not configured (optional)"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Direct 1-Click WhatsApp Queue</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Client-side sequential runner (100% free)</div>
                </div>
                <span className={styles.checkOk}>Active & Live</span>
              </div>
            </div>

            <div className={styles.settingBox}>
              <h3>Test Cloud API Broadcast</h3>
              <p style={{ fontSize: "12px", color: "#6e675d", lineHeight: "1.5", marginBottom: "16px" }}>
                Send a test ping to <code>/api/whatsapp/broadcast</code> to verify delivery payload.
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch("/api/whatsapp/broadcast", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        slug: data?.invitations[0]?.slug || "live",
                        templateTone: "warmth",
                        recipients: [{ name: "Admin Test", phone: "+919876543210" }],
                      }),
                    });
                    const resData = await res.json();
                    alert(`Gateway responded successfully! Provider: ${resData.provider}. Delivered: ${resData.successfulCount}`);
                  } catch {
                    alert("Test ping failed.");
                  }
                }}
                className={styles.actionBtn}
                style={{ background: "#263b33", color: "#fff", padding: "10px 18px" }}
              >
                <Send size={13} /> Send Gateway Test Ping
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM & ENVIRONMENT */}
        {activeTab === "settings" && (
          <div className={styles.settingsGrid}>
            <div className={styles.settingBox}>
              <h3>Database & Storage Engine</h3>
              <div className={styles.checkItem}>
                <div>
                  <strong>Primary Database Engine</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>{data?.databaseEngine || "Local JSON Store"}</div>
                </div>
                <span className={data?.isLive ? styles.checkOk : styles.checkWarn}>
                  {data?.isLive ? "Live & Healthy" : "Local Fallback"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Cloud Endpoint</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>{data?.databaseHost || "Local DB"}</div>
                </div>
                <span className={data?.isLive ? styles.checkOk : styles.checkWarn}>
                  {data?.isLive ? "100% Live Sync" : "Offline Local"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Image Storage</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>
                    {data?.isLive ? "Supabase Storage & Cloud CDN" : "Local Base64 Data URLs"}
                  </div>
                </div>
                <span className={data?.isLive ? styles.checkOk : styles.checkWarn}>
                  {data?.isLive ? "Active" : "Local Mode"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Live Records Monitored</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>{data?.metrics.totalInvitations || 0} Live Invitations · {data?.metrics.totalRsvps || 0} RSVPs</div>
                </div>
                <span className={styles.checkOk}>Real-Time Tracking</span>
              </div>
            </div>

            <div className={styles.settingBox}>
              <h3>Monetization &amp; AdSense Plan Controls</h3>
              <p style={{ fontSize: "12px", color: "#6e675d", lineHeight: "1.5", marginBottom: "14px" }}>
                Enable or disable Google AdSense units by invitation plan. White-label, demo, expired, and thin-content pages never show ads.
              </p>
              <div className={styles.checkItem}>
                <div>
                  <strong>Google AdSense Script &amp; Slot</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>
                    <code>NEXT_PUBLIC_ADSENSE_CLIENT_ID</code> &amp; <code>INVITE_SLOT_ID</code> · <Link href="/ads.txt" target="_blank" style={{ color: "#a7553f", textDecoration: "underline" }}>/ads.txt</Link>
                  </div>
                </div>
                <span className={data?.envHealth?.adsenseConfigured ? styles.checkOk : styles.checkWarn}>
                  {data?.envHealth?.adsenseConfigured ? "Configured" : "Env Vars Not Set"}
                </span>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Starter Plan (₹0)</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Free access through event + 3 days, RSVP tools</div>
                </div>
                <button
                  type="button"
                  onClick={() => togglePlanAds("starter")}
                  className={styles.actionBtn}
                  style={{
                    background: data?.adSettings?.starter ?? true ? "#263b33" : "#efece6",
                    color: data?.adSettings?.starter ?? true ? "#fff" : "#544f49",
                    padding: "6px 12px",
                  }}
                >
                  {data?.adSettings?.starter ?? true ? "Ads Enabled" : "Ads Disabled"}
                </button>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Signature Plan (₹199)</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Planned: longer access, ad-free pages, custom domains</div>
                </div>
                <button
                  type="button"
                  onClick={() => togglePlanAds("signature")}
                  className={styles.actionBtn}
                  style={{
                    background: data?.adSettings?.signature ? "#263b33" : "#efece6",
                    color: data?.adSettings?.signature ? "#fff" : "#544f49",
                    padding: "6px 12px",
                  }}
                >
                  {data?.adSettings?.signature ? "Ads Enabled" : "Ads Disabled"}
                </button>
              </div>
              <div className={styles.checkItem}>
                <div>
                  <strong>Keepsake Plan (₹399)</strong>
                  <div style={{ fontSize: "11px", color: "#8c857a" }}>Planned: 30-day post-event archive and white-label pages</div>
                </div>
                <button
                  type="button"
                  onClick={() => togglePlanAds("keepsake")}
                  className={styles.actionBtn}
                  style={{
                    background: data?.adSettings?.keepsake ? "#263b33" : "#efece6",
                    color: data?.adSettings?.keepsake ? "#fff" : "#544f49",
                    padding: "6px 12px",
                  }}
                >
                  {data?.adSettings?.keepsake ? "Ads Enabled" : "Ads Disabled"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

