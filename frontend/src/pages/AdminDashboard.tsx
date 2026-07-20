import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { GlassModal } from '@/components/ui/GlassModal';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { MediaThumbnail } from '@/components/ui/MediaThumbnail';
import { MediaViewer } from '@/components/ui/MediaViewer';
import { adminService } from '@/services/adminService';
import { reportService } from '@/services/reportService';
import {
  DashboardStats,
  ReportListItem,
  Report,
  ReportStatus,
  CrimeControlMeasure,
  ReportFilters,
} from '@/types';
import { format } from 'date-fns';

const sidebarLinks = [
  {
    label: 'Overview',
    path: '/admin',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    label: 'All Reports',
    path: '/admin/reports',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    label: 'Control Measures',
    path: '/admin/control-measures',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
];

function CountUpNumber({ value }: { value: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}</span>;
}

export function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [measures, setMeasures] = useState<CrimeControlMeasure[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMeasureModal, setShowMeasureModal] = useState(false);
  const [viewerMedia, setViewerMedia] = useState<{ src: string; type: 'image' | 'video'; fileName: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'measures'>('overview');

  // Filters
  const [filters, setFilters] = useState<ReportFilters>({});

  // Status update state
  const [statusUpdate, setStatusUpdate] = useState({ status: '' as ReportStatus | '', admin_notes: '' });

  // New measure form
  const [measureForm, setMeasureForm] = useState({
    title: '',
    description: '',
    implemented_date: '',
    effectiveness_notes: '',
    report_id: '',
  });

  const location = useLocation();
  const navigate = useNavigate();

  // Sync activeTab with URL path
  useEffect(() => {
    if (location.pathname.startsWith('/admin/control-measures')) {
      setActiveTab('measures');
    } else if (location.pathname.startsWith('/admin/reports')) {
      setActiveTab('reports');
    } else {
      setActiveTab('overview');
    }
  }, [location.pathname]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, reportsData, measuresData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getAllReports(),
        adminService.getCrimeControlMeasures(),
      ]);
      setStats(statsData);
      setReports(reportsData);
      setMeasures(measuresData);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterReports = async () => {
    try {
      const data = await adminService.getAllReports(filters);
      setReports(data);
    } catch (error) {
      toast.error('Failed to filter reports');
    }
  };

  const handleViewReport = async (reportId: string) => {
    try {
      const detail = await reportService.getReportDetail(reportId);
      setSelectedReport(detail);
      setStatusUpdate({ status: detail.status, admin_notes: detail.admin_notes || '' });
      setShowReportModal(true);
    } catch (error) {
      toast.error('Failed to load report details');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedReport || !statusUpdate.status) return;
    try {
      const updated = await reportService.updateStatus(selectedReport.id, {
        status: statusUpdate.status as ReportStatus,
        admin_notes: statusUpdate.admin_notes || undefined,
      });
      setSelectedReport(updated);
      toast.success('Status updated successfully');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to update status');
    }
  };

  const handleCreateMeasure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Only send report_id if the admin actually picked one
      const payload = {
        title: measureForm.title,
        description: measureForm.description,
        implemented_date: measureForm.implemented_date,
        effectiveness_notes: measureForm.effectiveness_notes || undefined,
        report_id: measureForm.report_id || undefined,
      };
      await adminService.createCrimeControlMeasure(payload);
      toast.success('Control measure created');
      setShowMeasureModal(false);
      setMeasureForm({ title: '', description: '', implemented_date: '', effectiveness_notes: '', report_id: '' });
      const measuresData = await adminService.getCrimeControlMeasures();
      setMeasures(measuresData);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to create measure');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <Sidebar links={sidebarLinks} />
        <main className="lg:ml-64 pt-16 p-6 lg:p-8">
          <SkeletonLoader variant="stat" />
          <div className="mt-8">
            <SkeletonLoader variant="row" count={5} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <Sidebar links={sidebarLinks} />

      <main className="lg:ml-64 pt-16 min-h-screen">
        <div className="p-6 lg:p-8 max-w-7xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="heading text-3xl font-light">
              Admin <span className="text-emerald-400">Dashboard</span>
            </h1>
            <p className="text-white/50 text-sm mt-1">Manage reports and control measures</p>
          </motion.div>

          {/* Tabs */}
          <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2">
            {([
              { key: 'overview', label: 'Overview', path: '/admin' },
              { key: 'reports', label: 'All Reports', path: '/admin/reports' },
              { key: 'measures', label: 'Control Measures', path: '/admin/control-measures' },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                onClick={() => navigate(tab.path)}
                className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && stats && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Reports', value: stats.total_reports, color: 'text-white' },
                  { label: 'Pending', value: stats.unseen_reports + stats.viewed_reports + stats.under_review_reports, color: 'text-yellow-400' },
                  { label: 'Resolved', value: stats.resolved_reports, color: 'text-emerald-400' },
                  { label: 'Active Users', value: stats.total_users, color: 'text-blue-400' },
                ].map((stat, i) => (
                  <SpotlightCard key={i}>
                    <p className="tech-label text-white/40 mb-2">{stat.label}</p>
                    <p className={`heading text-3xl font-light ${stat.color}`}>
                      <CountUpNumber value={stat.value} />
                    </p>
                  </SpotlightCard>
                ))}
              </div>

              {/* Reports this month */}
              <div className="glass rounded-xl p-6">
                <p className="tech-label text-white/40 mb-2">Reports This Month</p>
                <p className="heading text-2xl font-light text-emerald-400">{stats.reports_this_month}</p>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  <div className="text-center p-2 rounded-lg bg-yellow-500/5">
                    <p className="text-xs text-white/40">Unseen</p>
                    <p className="text-lg font-light text-yellow-400">{stats.unseen_reports}</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-blue-500/5">
                    <p className="text-xs text-white/40">Viewed</p>
                    <p className="text-lg font-light text-blue-400">{stats.viewed_reports}</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-purple-500/5">
                    <p className="text-xs text-white/40">Under Review</p>
                    <p className="text-lg font-light text-purple-400">{stats.under_review_reports}</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-emerald-500/5">
                    <p className="text-xs text-white/40">Resolved</p>
                    <p className="text-lg font-light text-emerald-400">{stats.resolved_reports}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {/* Filters */}
              <div className="glass rounded-xl p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <select
                    value={filters.status_filter || ''}
                    onChange={(e) => setFilters({ ...filters, status_filter: e.target.value || undefined })}
                    className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white focus:border-emerald-500/50 focus:outline-none"
                  >
                    <option value="" className="bg-[#0a0a0a]">All Statuses</option>
                    <option value="unseen" className="bg-[#0a0a0a]">Unseen</option>
                    <option value="viewed" className="bg-[#0a0a0a]">Viewed</option>
                    <option value="under_review" className="bg-[#0a0a0a]">Under Review</option>
                    <option value="resolved" className="bg-[#0a0a0a]">Resolved</option>
                  </select>
                  <select
                    value={filters.crime_type || ''}
                    onChange={(e) => setFilters({ ...filters, crime_type: e.target.value || undefined })}
                    className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white focus:border-emerald-500/50 focus:outline-none"
                  >
                    <option value="" className="bg-[#0a0a0a]">All Types</option>
                    <option value="violence" className="bg-[#0a0a0a]">Violence</option>
                    <option value="non_violence" className="bg-[#0a0a0a]">Non-Violence</option>
                  </select>
                  <input
                    type="date"
                    value={filters.date_from || ''}
                    onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
                    className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white focus:border-emerald-500/50 focus:outline-none"
                    placeholder="From date"
                  />
                  <button
                    onClick={handleFilterReports}
                    className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all text-sm"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>

              {/* Reports Table */}
              <div className="glass rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/5">
                        <th className="text-left px-4 py-3 tech-label text-white/40">Reporter</th>
                        <th className="text-left px-4 py-3 tech-label text-white/40">Type</th>
                        <th className="text-left px-4 py-3 tech-label text-white/40">Date</th>
                        <th className="text-left px-4 py-3 tech-label text-white/40">Location</th>
                        <th className="text-left px-4 py-3 tech-label text-white/40">Status</th>
                        <th className="text-left px-4 py-3 tech-label text-white/40">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map((report) => (
                        <tr key={report.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-3 text-sm">{report.reporter_name}</td>
                          <td className="px-4 py-3 text-sm capitalize">{report.crime_type.replace('_', '-')}</td>
                          <td className="px-4 py-3 text-sm text-white/60">
                            {format(new Date(report.incident_date), 'MMM dd, yyyy')}
                          </td>
                          <td className="px-4 py-3 text-sm text-white/60 max-w-[150px] truncate">{report.location}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={report.status} size="sm" />
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleViewReport(report.id)}
                              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {reports.length === 0 && (
                  <div className="p-8 text-center text-white/40">No reports found</div>
                )}
              </div>
            </motion.div>
          )}

          {/* Control Measures Tab */}
          {activeTab === 'measures' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="heading text-xl font-medium">Crime Control Measures</h2>
                <button
                  onClick={() => setShowMeasureModal(true)}
                  className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all text-sm"
                >
                  + Add Measure
                </button>
              </div>

              <div className="space-y-4">
                {measures.map((measure) => (
                  <SpotlightCard key={measure.id} className="group">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium mb-1">{measure.title}</h3>
                        <p className="text-sm text-white/50 leading-relaxed">{measure.description}</p>
                        <div className="flex items-center gap-4 mt-3 flex-wrap">
                          <span className="tech-label text-white/30">
                            Implemented: {format(new Date(measure.implemented_date), 'MMM dd, yyyy')}
                          </span>
                          <span className="tech-label text-white/30">
                            By: {measure.created_by_name}
                          </span>
                        </div>
                        {measure.report_id && (
                          <button
                            onClick={() => handleViewReport(measure.report_id!)}
                            className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs hover:bg-emerald-500/20 transition-colors"
                            title="Open referenced report"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            <span className="truncate max-w-[280px]">
                              {measure.report_summary || `Report ${measure.report_id.slice(-8)}`}
                            </span>
                          </button>
                        )}
                        {measure.effectiveness_notes && (
                          <p className="text-xs text-emerald-400/60 mt-2 italic">{measure.effectiveness_notes}</p>
                        )}
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
                {measures.length === 0 && (
                  <div className="glass rounded-xl p-8 text-center text-white/40">
                    No control measures recorded yet
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </main>

      {/* Report Detail Modal */}
      <GlassModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title="Report Details"
        size="xl"
      >
        {selectedReport && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedReport.status} />
              <span className="text-xs text-white/40 font-mono">ID: {selectedReport.id.slice(-8)}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="tech-label text-white/40 mb-1">Reporter</p>
                <p className="text-sm">{selectedReport.reporter_name}</p>
                <p className="text-xs text-white/40">{selectedReport.reporter_email}</p>
              </div>
              <div>
                <p className="tech-label text-white/40 mb-1">Crime Type</p>
                <p className="text-sm capitalize">{selectedReport.crime_type.replace('_', '-')}</p>
              </div>
              <div>
                <p className="tech-label text-white/40 mb-1">Date & Time</p>
                <p className="text-sm">
                  {format(new Date(selectedReport.incident_date), 'MMM dd, yyyy')} at {selectedReport.incident_time}
                </p>
              </div>
              <div>
                <p className="tech-label text-white/40 mb-1">Location</p>
                <p className="text-sm">{selectedReport.location}</p>
              </div>
            </div>

            <div>
              <p className="tech-label text-white/40 mb-2">Description</p>
              <p className="text-sm text-white/70 leading-relaxed">{selectedReport.description}</p>
            </div>

            {/* Media files */}
            {selectedReport.media_files.length > 0 && (
              <div>
                <p className="tech-label text-white/40 mb-3">Evidence ({selectedReport.media_files.length} files)</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedReport.media_files.map((file, i) => {
                    const src = reportService.getFileUrl(selectedReport.id, file.file_name);
                    return (
                      <MediaThumbnail
                        key={i}
                        src={src}
                        type={file.file_type as 'image' | 'video'}
                        fileName={file.file_name}
                        onClick={() =>
                          setViewerMedia({ src, type: file.file_type as 'image' | 'video', fileName: file.file_name })
                        }
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Status Update */}
            <div className="glass rounded-lg p-4 space-y-3">
              <p className="tech-label text-emerald-400/60">Update Status</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={statusUpdate.status}
                  onChange={(e) => setStatusUpdate({ ...statusUpdate, status: e.target.value as ReportStatus })}
                  className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white focus:border-emerald-500/50 focus:outline-none"
                >
                  <option value="unseen" className="bg-[#0a0a0a]">Unseen</option>
                  <option value="viewed" className="bg-[#0a0a0a]">Viewed</option>
                  <option value="under_review" className="bg-[#0a0a0a]">Under Review</option>
                  <option value="resolved" className="bg-[#0a0a0a]">Resolved</option>
                </select>
                <button
                  onClick={handleUpdateStatus}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-black font-medium hover:bg-emerald-400 transition-all text-sm"
                >
                  Update Status
                </button>
              </div>
              <textarea
                value={statusUpdate.admin_notes}
                onChange={(e) => setStatusUpdate({ ...statusUpdate, admin_notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none resize-none"
                rows={2}
                placeholder="Admin notes (optional)"
              />
            </div>
          </div>
        )}
      </GlassModal>

      {/* New Measure Modal */}
      <GlassModal
        isOpen={showMeasureModal}
        onClose={() => setShowMeasureModal(false)}
        title="Add Crime Control Measure"
        size="md"
      >
        <form onSubmit={handleCreateMeasure} className="space-y-4">
          <div>
            <label className="tech-label text-white/40 block mb-2">Title</label>
            <input
              type="text"
              value={measureForm.title}
              onChange={(e) => setMeasureForm({ ...measureForm, title: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none transition-all"
              placeholder="Measure title"
              required
              minLength={3}
            />
          </div>
          <div>
            <label className="tech-label text-white/40 block mb-2">Description</label>
            <textarea
              value={measureForm.description}
              onChange={(e) => setMeasureForm({ ...measureForm, description: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none transition-all resize-none"
              rows={4}
              placeholder="Describe the control measure"
              required
              minLength={10}
            />
          </div>
          <div>
            <label className="tech-label text-white/40 block mb-2">Implementation Date</label>
            <input
              type="date"
              value={measureForm.implemented_date}
              onChange={(e) => setMeasureForm({ ...measureForm, implemented_date: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:border-emerald-500/50 focus:outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="tech-label text-white/40 block mb-2">Effectiveness Notes</label>
            <textarea
              value={measureForm.effectiveness_notes}
              onChange={(e) => setMeasureForm({ ...measureForm, effectiveness_notes: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none transition-all resize-none"
              rows={2}
              placeholder="Optional notes on effectiveness"
            />
          </div>
          <div>
            <label className="tech-label text-white/40 block mb-2">
              Referenced Report <span className="text-white/30 normal-case tracking-normal">(optional)</span>
            </label>
            <select
              value={measureForm.report_id}
              onChange={(e) => setMeasureForm({ ...measureForm, report_id: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:border-emerald-500/50 focus:outline-none transition-all"
            >
              <option value="" className="bg-[#0a0a0a]">None — general measure</option>
              {reports.map((r) => (
                <option key={r.id} value={r.id} className="bg-[#0a0a0a]">
                  {r.crime_type.replace('_', '-')} · {r.location.slice(0, 30)}
                  {r.location.length > 30 ? '…' : ''} · {format(new Date(r.incident_date), 'MMM dd, yyyy')}
                </option>
              ))}
            </select>
            <p className="text-xs text-white/30 mt-1">Link this measure to a specific report it addresses.</p>
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-emerald-500 text-black font-medium btn-glow hover:bg-emerald-400 transition-all"
          >
            Create Measure
          </button>
        </form>
      </GlassModal>

      {/* Fullscreen media viewer */}
      <MediaViewer
        isOpen={viewerMedia !== null}
        onClose={() => setViewerMedia(null)}
        src={viewerMedia?.src || ''}
        type={viewerMedia?.type || 'image'}
        fileName={viewerMedia?.fileName}
      />
    </div>
  );
}
