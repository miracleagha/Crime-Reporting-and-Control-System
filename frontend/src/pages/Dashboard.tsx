import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUploadZone } from '@/components/ui/FileUploadZone';
import { GlassModal } from '@/components/ui/GlassModal';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { MediaThumbnail } from '@/components/ui/MediaThumbnail';
import { MediaViewer } from '@/components/ui/MediaViewer';
import { reportService } from '@/services/reportService';
import { Report, ReportListItem, CrimeType } from '@/types';
import { format } from 'date-fns';

const sidebarLinks = [
  {
    label: 'My Reports',
    path: '/dashboard',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    label: 'New Report',
    path: '/dashboard/new-report',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
      </svg>
    ),
  },
];

export function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [viewerMedia, setViewerMedia] = useState<{ src: string; type: 'image' | 'video'; fileName: string } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    crime_type: 'violence' as CrimeType,
    description: '',
    incident_date: '',
    incident_time: '',
    location: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const data = await reportService.getMyReports();
      setReports(data);
    } catch (error) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = async (reportId: string) => {
    try {
      const detail = await reportService.getReportDetail(reportId);
      setSelectedReport(detail);
      setShowModal(true);
    } catch (error) {
      toast.error('Failed to load report details');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await reportService.createReport(formData, files.length > 0 ? files : undefined);
      toast.success('Report submitted successfully!');
      setFormData({ crime_type: 'violence', description: '', incident_date: '', incident_time: '', location: '' });
      setFiles([]);
      setShowForm(false);
      fetchReports();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to submit report';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <Sidebar links={sidebarLinks} />

      <main className="lg:ml-64 pt-16 min-h-screen">
        <div className="p-6 lg:p-8 max-w-6xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="heading text-3xl font-light">
              Welcome, <span className="text-emerald-400">{user?.full_name}</span>
            </h1>
            <p className="text-white/50 text-sm mt-1">Manage your crime reports</p>
          </motion.div>

          {/* Toggle between reports and form */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => setShowForm(false)}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                !showForm ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-white/50 hover:text-white'
              }`}
            >
              My Reports
            </button>
            <button
              onClick={() => setShowForm(true)}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                showForm ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-white/50 hover:text-white'
              }`}
            >
              + New Report
            </button>
          </div>

          {showForm ? (
            /* New Report Form */
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-6 max-w-2xl"
            >
              <h2 className="heading text-xl font-medium mb-6">Submit a Crime Report</h2>
              <form onSubmit={handleSubmitReport} className="space-y-5">
                <div>
                  <label className="tech-label text-white/40 block mb-2">Crime Type</label>
                  <select
                    value={formData.crime_type}
                    onChange={(e) => setFormData({ ...formData, crime_type: e.target.value as CrimeType })}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:border-emerald-500/50 focus:outline-none transition-all"
                  >
                    <option value="violence" className="bg-[#0a0a0a]">Violence</option>
                    <option value="non_violence" className="bg-[#0a0a0a]">Non-Violence</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="tech-label text-white/40 block mb-2">Incident Date</label>
                    <input
                      type="date"
                      value={formData.incident_date}
                      onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:border-emerald-500/50 focus:outline-none transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="tech-label text-white/40 block mb-2">Incident Time</label>
                    <input
                      type="time"
                      value={formData.incident_time}
                      onChange={(e) => setFormData({ ...formData, incident_time: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:border-emerald-500/50 focus:outline-none transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="tech-label text-white/40 block mb-2">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none transition-all"
                    placeholder="Enter incident location"
                    required
                  />
                </div>

                <div>
                  <label className="tech-label text-white/40 block mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-500/50 focus:outline-none transition-all resize-none"
                    rows={5}
                    placeholder="Provide detailed description of the incident (min 10 characters)"
                    required
                    minLength={10}
                  />
                </div>

                <div>
                  <label className="tech-label text-white/40 block mb-2">Evidence (Optional)</label>
                  <FileUploadZone onFilesSelected={setFiles} />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-emerald-500 text-black font-medium btn-glow hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </form>
            </motion.div>
          ) : (
            /* Reports List */
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {loading ? (
                <SkeletonLoader variant="row" count={5} />
              ) : reports.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                  <svg className="w-16 h-16 text-white/20 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-white/40 mb-4">No reports submitted yet</p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
                  >
                    Submit Your First Report
                  </button>
                </div>
              ) : (
                <div className="glass rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/5">
                          <th className="text-left px-4 py-3 tech-label text-white/40">ID</th>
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
                            <td className="px-4 py-3 text-sm text-white/60 font-mono">
                              {report.id.slice(-6)}
                            </td>
                            <td className="px-4 py-3 text-sm capitalize">
                              {report.crime_type.replace('_', '-')}
                            </td>
                            <td className="px-4 py-3 text-sm text-white/60">
                              {format(new Date(report.incident_date), 'MMM dd, yyyy')}
                            </td>
                            <td className="px-4 py-3 text-sm text-white/60 max-w-[150px] truncate">
                              {report.location}
                            </td>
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
                </div>
              )}
            </motion.div>
          )}
        </div>
      </main>

      {/* Report Detail Modal */}
      <GlassModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Report Details"
        size="lg"
      >
        {selectedReport && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedReport.status} />
              <span className="text-xs text-white/40 font-mono">ID: {selectedReport.id.slice(-8)}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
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
              <div>
                <p className="tech-label text-white/40 mb-1">Submitted</p>
                <p className="text-sm">{format(new Date(selectedReport.created_at), 'MMM dd, yyyy')}</p>
              </div>
            </div>

            <div>
              <p className="tech-label text-white/40 mb-2">Description</p>
              <p className="text-sm text-white/70 leading-relaxed">{selectedReport.description}</p>
            </div>

            {selectedReport.admin_notes && (
              <div className="glass rounded-lg p-4">
                <p className="tech-label text-emerald-400/60 mb-2">Admin Notes</p>
                <p className="text-sm text-white/70">{selectedReport.admin_notes}</p>
              </div>
            )}

            {selectedReport.judgment_report && (
              <div className="glass rounded-lg p-4">
                <p className="tech-label text-emerald-400/60 mb-2">Judgment Report</p>
                <p className="text-sm text-white/70">{selectedReport.judgment_report}</p>
                {selectedReport.lessons_learned && (
                  <>
                    <p className="tech-label text-white/40 mt-3 mb-1">Lessons Learned</p>
                    <p className="text-sm text-white/60">{selectedReport.lessons_learned}</p>
                  </>
                )}
              </div>
            )}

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
          </div>
        )}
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
