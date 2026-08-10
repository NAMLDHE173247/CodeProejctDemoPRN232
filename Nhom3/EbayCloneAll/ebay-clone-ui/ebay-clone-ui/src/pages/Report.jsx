import React, { useState, useMemo, useEffect } from "react";
import * as signalR from "@microsoft/signalr";
import requestApi from "../apis/apis";
import { Box, Container, Card, Typography, Stack, CircularProgress, Alert } from '@mui/material';
import { toast } from 'sonner';
import { HUB_REPORT } from "../constants/apiEndpoints";

import { SummaryCards } from "../components/report/SummaryCards";
import { FiltersSection } from "../components/report/FiltersSection";
import { ReportsTable } from "../components/report/ReportsTable";
import { ReportDetailsPanel } from "../components/report/ReportDetailsPanel";

export default function Report() {
    const [reports, setReports] = useState([]);
    const [detailReport, setDetailReport] = useState(null);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");
    const [reason, setReason] = useState("All");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchReports = async () => {
            try {
                setLoading(true);
                const result = await requestApi("reports", "GET");
                console.log("[Report] Initial fetch result:", result);

                const apiData = result.data?.data || result.data || result || [];
                let data = [];
                if (Array.isArray(apiData)) data = apiData;
                else if (Array.isArray(apiData.content)) data = apiData.content;
                else if (Array.isArray(apiData.items)) data = apiData.items;

                setReports(data);
            } catch (err) {
                console.error("[Report] Fetch reports error:", err);
                setError("Failed to load reports");
            } finally {
                setLoading(false);
            }
        };

        fetchReports();

        // ─── SignalR Realtime ───
        const token = localStorage.getItem("accessToken");
        if (!token) {
            console.warn("[SignalR] No access token found, skipping real-time connection.");
            return;
        }

        // Custom filter logger to suppress "stopped during negotiation" noise from React 18 StrictMode
        const filterLogger = {
            log: (logLevel, message) => {
                if (message.includes("stopped during negotiation") || message.includes("AbortError")) {
                    return;
                }
                if (logLevel >= signalR.LogLevel.Warning) {
                    console.warn(`[SignalR] ${message}`);
                }
            }
        };

        // Use relative URL to work with Vite proxy
        const connection = new signalR.HubConnectionBuilder()
            .withUrl(HUB_REPORT, {
                accessTokenFactory: () => localStorage.getItem("accessToken")
            })
            .withAutomaticReconnect()
            .configureLogging(filterLogger)
            .build();

        connection.start()
            .then(() => {
                console.log("[SignalR] Connected to ReportHub");

                // Generic listener for any report update (upsert)
                const handleReportUpdate = (report) => {
                    console.log("[SignalR] Report Update Received:", report);
                    if (!report || !report.id) return;

                    setReports(prev => {
                        const index = prev.findIndex(r => r.id === report.id);
                        if (index !== -1) {
                            // Update existing
                            const newReports = [...prev];
                            newReports[index] = { ...newReports[index], ...report };
                            return newReports;
                        } else {
                            // Add new to top
                            return [report, ...prev];
                        }
                    });

                    // Optional: Show toast for new reports
                    if (report.status === 'Pending') {
                        toast.info(`New report # ${report.id} received.`);
                    }
                };

                connection.on("ReceiveReport", handleReportUpdate);
                connection.on("UpdateReportStatus", handleReportUpdate);
                connection.on("ReportUpdated", handleReportUpdate); // Alias just in case

                // Listen for report deletion/removal
                connection.on("RemoveReport", (reportId) => {
                    console.log("[SignalR] Report Removed:", reportId);
                    setReports(prev => prev.filter(r => r.id !== reportId));
                });

                connection.on("ReportDeleted", (reportId) => {
                    console.log("[SignalR] Report Deleted:", reportId);
                    setReports(prev => prev.filter(r => r.id !== reportId));
                });
            })
            .catch(err => {
                // Suppress AbortError / "stopped during negotiation" noise from React 18 StrictMode double-mounting
                if (err.name === 'AbortError' || err.message?.includes('stopped during negotiation')) {
                    return;
                }
                console.error("[SignalR] Connection Error:", err);
            });

        return () => {
            if (connection) {
                console.log("[SignalR] Stopping connection...");
                connection.stop();
            }
        };
    }, []);


    const resetFilters = () => {
        setSearch("");
        setStatus("All");
        setReason("All");
        setDateFrom("");
        setDateTo("");
    };

    const filteredReports = useMemo(() => {
        return reports.filter(r => {
            const q = search.toLowerCase();

            const matchSearch =
                !search ||
                r.id?.toString().includes(q) ||
                r.productName?.toLowerCase()?.includes(q) ||
                r.seller?.toLowerCase()?.includes(q) ||
                r.reportedBy?.toLowerCase()?.includes(q);

            const matchStatus = status === "All" || r.status === status;

            const matchReason = reason === "All" || r.reason === reason;

            const matchFrom =
                !dateFrom || new Date(r.createdDate) >= new Date(dateFrom);

            const matchTo =
                !dateTo || new Date(r.createdDate) <= new Date(dateTo);

            return (
                matchSearch &&
                matchStatus &&
                matchReason &&
                matchFrom &&
                matchTo
            );
        });
    }, [reports, search, status, reason, dateFrom, dateTo]);

    const updateStatus = async (id, newStatus, note = "") => {
        // Optimistic UI Update
        const previousReports = [...reports];
        setReports(prev =>
            prev.map(r => (r.id === id ? { ...r, status: newStatus } : r))
        );

        try {
            if (newStatus === "Approved") {
                await requestApi(`reports/${id}/approve`, "POST", { note });
            } else if (newStatus === "Rejected") {
                await requestApi(`reports/${id}/reject`, "POST", { note });
            } else {
                await requestApi(`reports/status/${id}`, "PUT", { status: newStatus, note });
            }
            toast.success(`Report #${id} marked as ${newStatus}`);
        } catch (err) {
            console.error("Failed to update status:", err);
            toast.error("Failed to update report status on the server.");
            // Revert on error
            setReports(previousReports);
        }

    };

    const deleteReports = async ids => {
        const id = ids[0];
        const previousReports = [...reports];
        const previousDetail = detailReport;

        // Optimistic Update
        setReports(prev => prev.filter(r => !ids.includes(r.id)));
        if (detailReport && ids.includes(detailReport.id)) {
            setDetailReport(null);
        }

        try {
            // Adjust endpoint if your API expects something different (e.g., DELETE /product/:id)
            await requestApi(`/reports/${id}`, "DELETE");
            toast.success("Report successfully removed");
        } catch (err) {
            console.error("Failed to delete report:", err);
            toast.error("Failed to remove the product/report.");
            setReports(previousReports);
            setDetailReport(previousDetail);
        }
    };

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', pb: 6 }}>


            <Container maxWidth="xl" sx={{ pt: 4 }}>
                <Stack spacing={4}>
                    {/* SUMMARY */}
                    <Box>
                        <Typography variant="h6" fontWeight={700} color="text.primary" mb={2}>
                            Report Overview
                        </Typography>
                        {loading ? (
                            <Box display="flex" justifyContent="center" py={4}>
                                <CircularProgress />
                            </Box>
                        ) : (
                            <SummaryCards reports={reports} />
                        )}
                    </Box>

                    {/* FILTER */}
                    <Box>
                        <Typography variant="h6" fontWeight={700} color="text.primary" mb={2}>
                            Filter Reports
                        </Typography>
                        <FiltersSection
                            search={search}
                            onSearchChange={setSearch}
                            status={status}
                            onStatusChange={setStatus}
                            reason={reason}
                            onReasonChange={setReason}
                            dateFrom={dateFrom}
                            onDateFromChange={setDateFrom}
                            dateTo={dateTo}
                            onDateToChange={setDateTo}
                            onReset={resetFilters}
                        />
                    </Box>

                    {/* TABLE */}
                    <Box>
                        <Typography variant="h6" fontWeight={700} color="text.primary" mb={2}>
                            Reports List ({filteredReports.length})
                        </Typography>
                        {error && (
                            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
                        )}
                        {loading ? (
                            <Box display="flex" justifyContent="center" py={4}>
                                <CircularProgress />
                            </Box>
                        ) : (
                            <ReportsTable
                                reports={filteredReports}
                                onViewDetails={setDetailReport}
                                onResolve={(id) => updateStatus(id, "Approved")}
                                onReject={(id) => updateStatus(id, "Rejected")}
                            />
                        )}
                    </Box>
                </Stack>
            </Container>

            {detailReport && (
                <ReportDetailsPanel
                    report={detailReport}
                    onClose={() => setDetailReport(null)}
                    onResolve={(id, note) => {
                        updateStatus(id, "Approved", note);
                        setDetailReport(null);
                    }}
                    onReject={(id, note) => {
                        updateStatus(id, "Rejected", note);
                        setDetailReport(null);
                    }}
                    onRemoveProduct={(id) => {
                        deleteReports([id]);
                    }}
                />
            )}
        </Box>
    );
}
