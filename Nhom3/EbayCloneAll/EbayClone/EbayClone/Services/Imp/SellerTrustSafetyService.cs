using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.Queue;

namespace EbayClone.Services.Implement
{
    public class SellerTrustSafetyService : ISellerTrustSafetyService
    {
        private readonly SQLServerDBContext _db;
        private readonly IEmailService _emailService;
        private readonly NotificationChannelQueue _notificationQueue;
        private SQLServerDBContext context;

        public SellerTrustSafetyService(SQLServerDBContext db, IEmailService emailService, NotificationChannelQueue notificationQueue)
        {
            _db = db;
            _emailService = emailService;
            _notificationQueue = notificationQueue;
        }

        public SellerTrustSafetyService(SQLServerDBContext context)
        {
            this.context = context;
        }

        public async Task<SellerRiskSnapshot> EvaluateSellerAsync(int sellerId, int windowDays = 30)
        {
            var from = DateTime.Now.AddDays(-windowDays);

            var ordersQ = _db.Orders.AsNoTracking()
                .Where(o => o.SellerId == sellerId && o.CreateAt >= from);

            var totalOrders = await ordersQ.CountAsync();
            var orderIds = await ordersQ.Select(o => o.Id).ToListAsync();
            var disputes = await _db.Disputes.AsNoTracking()
                .Where(d => orderIds.Contains(d.OrderId)
                            && d.CreateAt >= from
                            && d.DisputeType != null
                            && d.DisputeType != "")
                .ToListAsync();

            var disputeCount = disputes.Count;
            var buyerRaisedDisputeCount = disputes.Count(d => d.RaisedById != sellerId);

            var inrCount = disputes.Count(d => d.DisputeType.ToUpper() == "INR");
            var snadCount = disputes.Count(d => d.DisputeType.ToUpper() == "SNAD");

            // Payment failed (bạn chỉnh string nếu khác)
            var paymentFailedCount = await _db.Payments.AsNoTracking()
                .Where(p => orderIds.Contains(p.OrderId) && p.Status.ToLower() == "failed")
                .CountAsync();

            // Cancelled orders (bạn chỉnh theo enum status thật)
            var cancelledCount = await _db.Orders.AsNoTracking()
                .Where(o => o.SellerId == sellerId && o.CreateAt >= from && o.Status == 0)
                .CountAsync();

            decimal disputeRate = 0;
            if (totalOrders > 0) disputeRate = (decimal)disputeCount / totalOrders;

            // RiskScore: bạn có thể chỉnh weight sau
            decimal riskScore = 0;
            riskScore += disputeRate * 100m * 1.5m;

            if (totalOrders > 0)
            {
                riskScore += ((decimal)buyerRaisedDisputeCount / totalOrders) * 100m * 1.0m;
                riskScore += ((decimal)paymentFailedCount / totalOrders) * 100m * 0.8m;
                riskScore += ((decimal)cancelledCount / totalOrders) * 100m * 0.6m;

                // INR/SNAD nặng hơn
                riskScore += ((decimal)inrCount / totalOrders) * 100m * 1.2m;
                riskScore += ((decimal)snadCount / totalOrders) * 100m * 1.0m;
            }

            var reasons = new List<string>();
            if (totalOrders >= 20 && disputeRate >= 0.02m)
                reasons.Add($"DisputeRate={(disputeRate * 100m):0.##}%/{windowDays}d");
            if (buyerRaisedDisputeCount >= 3) reasons.Add($"BuyerRaisedDisputes={buyerRaisedDisputeCount}");
            if (inrCount >= 2) reasons.Add($"INR={inrCount}");
            if (snadCount >= 2) reasons.Add($"SNAD={snadCount}");
            if (paymentFailedCount >= 2) reasons.Add($"PaymentFailed={paymentFailedCount}");
            if (cancelledCount >= 3) reasons.Add($"Cancelled={cancelledCount}");

            var snapshot = new SellerRiskSnapshot
            {
                SellerId = sellerId,
                WindowDays = windowDays,
                TotalOrders = totalOrders,
                DisputeCount = disputeCount,
                BuyerRaisedDisputeCount = buyerRaisedDisputeCount,
                InrCount = inrCount,
                SnadCount = snadCount,
                PaymentFailedCount = paymentFailedCount,
                CancelledCount = cancelledCount,
                DisputeRate = disputeRate,
                RiskScore = riskScore,
                Reasons = string.Join("; ", reasons)
            };

            _db.SellerRiskSnapshots.Add(snapshot);

            await ApplyRulesAndCreateArtifacts(sellerId, snapshot, disputes);

            await _db.SaveChangesAsync();
            return snapshot;
        }

        private async Task ApplyRulesAndCreateArtifacts(int sellerId, SellerRiskSnapshot snapshot, List<Dispute> disputes)
        {
            var seller = await _db.Users.FirstOrDefaultAsync(u => u.Id == sellerId);
            if (seller == null) return;

            // tránh spam case 24h
            async Task<bool> HasRecentOpenCase(string category, string key)
            {
                var since = DateTime.Now.AddHours(-24);
                return await _db.SellerEnforcementCases.AnyAsync(c =>
                    c.SellerId == sellerId &&
                    c.Status == "Open" &&
                    c.Category == category &&
                    c.CreatedAt >= since &&
                    c.Summary.Contains(key));
            }

            // ===== RULE 1: INR spike (rất nặng)
            if (snapshot.TotalOrders >= 20 && snapshot.InrCount >= 3)
            {
                if (seller.Status != UserStatus.Banned) seller.Status = UserStatus.Suspended;

                await CreateAlertIfNotExists(
                    sellerId,
                    AlertSeverity.Critical,
                    "INR_SPIKE",
                    "Treo tạm do tranh chấp Không nhận hàng (INR) tăng",
                    $"Hệ thống phát hiện {snapshot.InrCount} dispute loại INR trong {snapshot.WindowDays} ngày. Tài khoản tạm treo để điều tra.",
                    "RULE_INR_SUSPEND");

                if (!await HasRecentOpenCase("DISPUTE", "INR"))
                {
                    await CreateCase(
                        sellerId,
                        AlertSeverity.Critical,
                        "DISPUTE",
                        $"Suspended: INR spike (INR={snapshot.InrCount})",
                        new
                        {
                            snapshot,
                            topInrDisputeIds = disputes
                                .Where(d => d.DisputeType.ToUpper() == "INR")
                                .Select(d => d.Id)
                                .Take(80).ToList()
                        },
                        "SUSPEND");
                }
            }

            // ===== RULE 2: SNAD spike -> Restrict
            if (snapshot.TotalOrders >= 20 && snapshot.SnadCount >= 4)
            {
                if (seller.Status == UserStatus.Active) seller.Status = UserStatus.Restricted;

                await CreateAlertIfNotExists(
                    sellerId,
                    AlertSeverity.Warning,
                    "SNAD_SPIKE",
                    "Bị hạn chế do tranh chấp Sai mô tả (SNAD) tăng",
                    $"Hệ thống phát hiện {snapshot.SnadCount} dispute loại SNAD trong {snapshot.WindowDays} ngày. Vui lòng kiểm tra mô tả/ảnh sản phẩm.",
                    "RULE_SNAD_RESTRICT");

                if (!await HasRecentOpenCase("DISPUTE", "SNAD"))
                {
                    await CreateCase(
                        sellerId,
                        AlertSeverity.Warning,
                        "DISPUTE",
                        $"Restrict: SNAD spike (SNAD={snapshot.SnadCount})",
                        new
                        {
                            snapshot,
                            topSnadDisputeIds = disputes
                                .Where(d => d.DisputeType.ToUpper() == "SNAD")
                                .Select(d => d.Id)
                                .Take(80).ToList()
                        },
                        "RESTRICT");
                }
            }

            // ===== RULE 3: dispute rate chung
            if (snapshot.TotalOrders >= 20)
            {
                // WARN
                if (snapshot.DisputeRate >= 0.02m && snapshot.DisputeRate < 0.05m)
                {
                    await CreateAlertIfNotExists(
                        sellerId,
                        AlertSeverity.Warning,
                        "DISPUTE_RATE_HIGH",
                        "Tỷ lệ tranh chấp đang tăng",
                        $"Tỷ lệ dispute {snapshot.WindowDays} ngày: {(snapshot.DisputeRate * 100m):0.##}%. Vui lòng cải thiện mô tả/ship/CS.",
                        "RULE_DISPUTE_WARN");

                    if (!await HasRecentOpenCase("DISPUTE", "Dispute rate"))
                    {
                        await CreateCase(
                            sellerId,
                            AlertSeverity.Warning,
                            "DISPUTE",
                            $"Dispute rate cao ({(snapshot.DisputeRate * 100m):0.##}%)",
                            new
                            {
                                snapshot,
                                topTypes = disputes
                                    .GroupBy(d => d.DisputeType)
                                    .OrderByDescending(g => g.Count())
                                    .Take(5)
                                    .Select(g => new { type = g.Key, count = g.Count() })
                                    .ToList(),
                                topDisputeIds = disputes.Select(d => d.Id).Take(50).ToList()
                            },
                            "WARN");
                    }
                }

                // RESTRICT
                if (snapshot.DisputeRate >= 0.05m && snapshot.DisputeRate < 0.10m)
                {
                    if (seller.Status == UserStatus.Active) seller.Status = UserStatus.Restricted;

                    await CreateAlertIfNotExists(
                        sellerId,
                        AlertSeverity.Critical,
                        "DISPUTE_RATE_CRITICAL",
                        "Tài khoản bị hạn chế do tranh chấp cao",
                        $"Tỷ lệ dispute {snapshot.WindowDays} ngày: {(snapshot.DisputeRate * 100m):0.##}%. Tài khoản bị hạn chế tạm thời.",
                        "RULE_DISPUTE_RESTRICT");

                    if (!await HasRecentOpenCase("DISPUTE", "critical"))
                    {
                        await CreateCase(
                            sellerId,
                            AlertSeverity.Critical,
                            "DISPUTE",
                            $"Dispute rate critical ({(snapshot.DisputeRate * 100m):0.##}%)",
                            new { snapshot, topDisputeIds = disputes.Select(d => d.Id).Take(80).ToList() },
                            "RESTRICT");
                    }
                }

                // SUSPEND
                if (snapshot.DisputeRate >= 0.10m || snapshot.BuyerRaisedDisputeCount >= 8)
                {
                    if (seller.Status != UserStatus.Banned) seller.Status = UserStatus.Suspended;

                    await CreateAlertIfNotExists(
                        sellerId,
                        AlertSeverity.Critical,
                        "SELLER_SUSPENDED_RISK",
                        "Tài khoản bị treo tạm thời do rủi ro cao",
                        $"Rủi ro cao: disputeRate={(snapshot.DisputeRate * 100m):0.##}%, buyerDisputes={snapshot.BuyerRaisedDisputeCount}.",
                        "RULE_SUSPEND_RISK");

                    if (!await HasRecentOpenCase("DISPUTE", "Suspended"))
                    {
                        await CreateCase(
                            sellerId,
                            AlertSeverity.Critical,
                            "DISPUTE",
                            $"Suspended due to high risk (rate={(snapshot.DisputeRate * 100m):0.##}%, buyerDisputes={snapshot.BuyerRaisedDisputeCount})",
                            new { snapshot, topDisputeIds = disputes.Select(d => d.Id).Take(120).ToList() },
                            "SUSPEND");
                    }
                }
            }

            // ===== RULE 4: Payment failed spike -> Restrict
            if (snapshot.TotalOrders >= 20 && snapshot.PaymentFailedCount >= 5)
            {
                if (seller.Status == UserStatus.Active) seller.Status = UserStatus.Restricted;

                await CreateAlertIfNotExists(
                    sellerId,
                    AlertSeverity.Warning,
                    "PAYMENT_FAILED_SPIKE",
                    "Thanh toán thất bại bất thường",
                    $"Hệ thống phát hiện Payment Failed cao ({snapshot.PaymentFailedCount}/{snapshot.WindowDays} ngày).",
                    "RULE_PAYMENT_FAILED");

                if (!await HasRecentOpenCase("PAYMENT", "Payment failed"))
                {
                    await CreateCase(
                        sellerId,
                        AlertSeverity.Warning,
                        "PAYMENT",
                        $"Payment failed spike ({snapshot.PaymentFailedCount})",
                        new { snapshot },
                        "RESTRICT");
                }
            }

            // ===== RULE 5: Cancelled spike -> Restrict
            if (snapshot.TotalOrders >= 20 && snapshot.CancelledCount >= 6)
            {
                if (seller.Status == UserStatus.Active) seller.Status = UserStatus.Restricted;

                await CreateAlertIfNotExists(
                    sellerId,
                    AlertSeverity.Warning,
                    "CANCELLED_SPIKE",
                    "Tỷ lệ hủy đơn cao",
                    $"Bạn có {snapshot.CancelledCount} đơn bị hủy trong {snapshot.WindowDays} ngày.",
                    "RULE_CANCELLED");

                if (!await HasRecentOpenCase("SHIPPING", "Cancelled"))
                {
                    await CreateCase(
                        sellerId,
                        AlertSeverity.Warning,
                        "SHIPPING",
                        $"Cancelled orders spike ({snapshot.CancelledCount})",
                        new { snapshot },
                        "RESTRICT");
                }
            }
        }

        private async Task CreateAlertIfNotExists(int sellerId, int severity, string type, string title, string message, string triggerRule)
        {
            // chống spam alerts: 2 ngày tạo 1 lần cùng type
            var since = DateTime.Now.AddDays(-2);

            var exists = await _db.SellerAlerts.AnyAsync(a =>
                a.SellerId == sellerId &&
                a.Type == type &&
                a.CreatedAt >= since);

            if (exists) return;

            _db.SellerAlerts.Add(new SellerAlert
            {
                SellerId = sellerId,
                Severity = severity,
                Type = type,
                Title = title,
                Message = message,
                TriggerRule = triggerRule
            });
        }

        private Task CreateCase(int sellerId, int severity, string category, string summary, object evidenceObj, string recommendedAction)
        {
            var evidenceJson = JsonSerializer.Serialize(evidenceObj);

            _db.SellerEnforcementCases.Add(new SellerEnforcementCase
            {
                SellerId = sellerId,
                Severity = severity,
                Category = category,
                Summary = summary,
                EvidenceJson = evidenceJson,
                RecommendedAction = recommendedAction,
                Status = "Open"
            });

            return Task.CompletedTask;
        }

        public async Task<int> RunAutoScanAsync(int windowDays = 30)
        {
            var sellerIds = await _db.Users.AsNoTracking()
                .Where(u => u.Role == "Seller")
                .Select(u => u.Id)
                .ToListAsync();

            int count = 0;
            foreach (var sellerId in sellerIds)
            {
                await EvaluateSellerAsync(sellerId, windowDays);
                count++;
            }
            return count;
        }

        public async Task<List<SellerAlert>> GetSellerAlertsAsync(int sellerId, bool onlyUnread = false)
        {
            var q = _db.SellerAlerts.AsNoTracking().Where(a => a.SellerId == sellerId);
            if (onlyUnread) q = q.Where(a => !a.IsRead);

            return await q.OrderByDescending(a => a.CreatedAt).Take(200).ToListAsync();
        }

        public async Task MarkAlertReadAsync(int sellerId, int alertId)
        {
            var alert = await _db.SellerAlerts.FirstOrDefaultAsync(a => a.Id == alertId && a.SellerId == sellerId);
            if (alert == null) return;

            alert.IsRead = true;
            await _db.SaveChangesAsync();
        }

        public async Task<List<SellerEnforcementCase>> GetSellerCasesAsync(int sellerId)
        {
            return await _db.SellerEnforcementCases.AsNoTracking()
                .Include(c => c.Seller)
                .Where(c => c.SellerId == sellerId)
                .OrderByDescending(c => c.CreatedAt)
                .ToListAsync();
        }

        public async Task<List<SellerEnforcementCase>> AdminGetCasesAsync(string status = "Open", int page = 1, int pageSize = 20)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 5, 100);

            return await _db.SellerEnforcementCases.AsNoTracking()
                .Include(c => c.Seller)
                .Where(c => c.Status == status)
                .OrderByDescending(c => c.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<SellerEnforcementCase> AdminGetCaseDetailAsync(int caseId)
        {
            return await _db.SellerEnforcementCases.FirstOrDefaultAsync(c => c.Id == caseId);
        }

        public async Task<SellerEnforcementCase> GetActiveCaseBySellerAsync(int sellerId)
        {
            // Exclude only terminal statuses so admin can see the case at any active step
            var terminalStatuses = new[] { "Resolved", "Rejected", "Closed" };
            return await _db.SellerEnforcementCases
                .Include(c => c.Seller)
                .Where(c => c.SellerId == sellerId && !terminalStatuses.Contains(c.Status))
                .OrderByDescending(c => c.CreatedAt)
                .FirstOrDefaultAsync();
        }

        public async Task AdminReviewCaseAsync(int caseId, int adminId, string action, string? adminNote)
        {
            var c = await _db.SellerEnforcementCases.FirstOrDefaultAsync(x => x.Id == caseId);
            if (c == null) throw new Exception("Case not found");

            var seller = await _db.Users.FirstOrDefaultAsync(u => u.Id == c.SellerId);
            if (seller == null) throw new Exception("Seller not found");

            action = (action ?? "").Trim().ToUpper();

            if (action == "WARN")
            {
                await CreateAlertIfNotExists(
                    seller.Id,
                    AlertSeverity.Warning,
                    "ADMIN_WARNING",
                    "Cảnh cáo từ quản trị",
                    adminNote ?? "Tài khoản của bạn bị cảnh cáo do có dấu hiệu rủi ro.",
                    "ADMIN_REVIEW");

                c.Status = "Resolved";
            }
            else if (action == "RESTRICT")
            {
                if (seller.Status == UserStatus.Active) seller.Status = UserStatus.Restricted;
                c.Status = "Resolved";
            }
            else if (action == "SUSPEND")
            {
                if (seller.Status != UserStatus.Banned) seller.Status = UserStatus.Suspended;
                c.Status = "Resolved";
            }
            else if (action == "BAN")
            {
                seller.Status = UserStatus.Banned;
                c.Status = "Resolved";
            }
            else if (action == "CLOSE")
            {
                c.Status = "Closed";
            }
            else if (action == "REJECT")
            {
                c.Status = "Rejected";

                await CreateAlertIfNotExists(
                    seller.Id,
                    AlertSeverity.Warning,
                    "APPEAL_REJECTED",
                    "Kháng nghị bị từ chối",
                    adminNote ?? "Kháng nghị của bạn đã bị từ chối vì thông tin cung cấp không đúng hoặc không đầy đủ. Nếu bạn có thêm bằng chứng, vui lòng liên hệ lại với chúng tôi.",
                    "ADMIN_REJECT");

                await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                {
                    TargetUserIds = new List<int> { seller.Id },
                    Title = "Kháng nghị bị từ chối",
                    Content = adminNote ?? "Kháng nghị của bạn đã bị từ chối vì thông tin cung cấp không đúng hoặc không đầy đủ. Tài khoản vẫn bị đình chỉ.",
                    SendEmail = true
                });

                await _emailService.SendAsync(
                    seller.Email,
                    "Kháng nghị bị từ chối (Appeal Rejected)",
                    $"Kháng nghị của bạn đã bị từ chối. {(adminNote ?? "Lý do: thông tin cung cấp không đúng hoặc không đầy đủ.")} Nếu bạn có thêm bằng chứng, vui lòng liên hệ lại với chúng tôi."
                );
            }
            else if (action == "ACTIVATE")
            {
                seller.Status = UserStatus.Active;
                c.Status = "Resolved";

                await CreateAlertIfNotExists(
                    seller.Id,
                    AlertSeverity.Info,
                    "APPEAL_APPROVED",
                    "Tài khoản đã được khôi phục",
                    "Kháng nghị của bạn đã được chấp thuận. Tài khoản của bạn đã được khôi phục trạng thái hoạt động.",
                    "ADMIN_ACTIVATE");

                await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                {
                    TargetUserIds = new List<int> { seller.Id },
                    Title = "Tài khoản đã được khôi phục",
                    Content = "Kháng nghị của bạn đã được chấp thuận! Tài khoản của bạn đã được khôi phục trạng thái hoạt động.",
                    SendEmail = true
                });

                await _emailService.SendAsync(
                    seller.Email,
                    "Kháng nghị được chấp thuận (Appeal Approved)",
                    "Kháng nghị của bạn đã được chấp thuận! Tài khoản của bạn đã được khôi phục và bạn có thể tiếp tục bán hàng."
                );
            }
            else
            {
                throw new Exception("Invalid action");
            }

            c.ReviewedByAdminId = adminId;
            c.AdminNote = adminNote;
            c.UpdatedAt = DateTime.Now;
            c.AppealStep = 4; // Completed

            await _db.SaveChangesAsync();
        }

        public async Task SellerInitiateAppealAsync(int sellerId, int caseId, string appealText)
        {
            var c = await _db.SellerEnforcementCases.FirstOrDefaultAsync(x => x.Id == caseId && x.SellerId == sellerId);
            if (c == null) throw new Exception("Case not found");

            if (c.AppealStep != 0) throw new Exception("Appeal already initiated");

            var seller = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == sellerId);
            var sellerName = seller?.Name ?? $"Seller #{sellerId}";

            var defaultQuestionnaire = new[]
            {
                new { q = "1. What types of products you want to sell on eBay (write in detail what kind of products and manufacturers)?" },
                new { q = "2. Do you have these in stock?" },
                new { q = "3. Who is your supplier for these items?" },
                new { q = "4. What number of products you plan to exhibit on the site?" },
                new { q = "5. If the goods are new or used?" },
                new { q = "6. How fast you will send the goods after receiving the payment?" },
                new { q = "7. What shipping service you plan to use?" },
                new { q = "8. You are going to use the tracking number and delivery confirmation?" },
                new { q = "9. Do you have any other eBay accounts to make purchases or sales?" },
                new { q = "10. Is the registered address valid?" },
                new { q = "11. Please explain the location of items which you want to list on the site." },
                new { q = "12. Do you have proof of merchandise or receipts/invoices from your supplier/manufacturer/store?" }
            };

            c.HasAppeal = true;
            c.AppealText = appealText;
            c.AppealAt = DateTime.Now;
            c.Status = "Investigating";
            c.InquiryJson = JsonSerializer.Serialize(defaultQuestionnaire);
            c.AppealStep = 2; // Jump to Inquiry Sent
            c.UpdatedAt = DateTime.Now;

            await _db.SaveChangesAsync();

            // Notify seller
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new List<int> { sellerId },
                Title = "Appeal Received - Next Steps Required",
                Content = "We have received your appeal. To proceed, please answer the questions we've sent in your account safety dashboard.",
                SendEmail = true
            });

            // Notify all admins
            var adminIds = await _db.Users.AsNoTracking()
                .Where(u => u.Role == "Admin")
                .Select(u => u.Id)
                .ToListAsync();

            if (adminIds.Any())
            {
                await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                {
                    TargetUserIds = adminIds,
                    Title = "New Appeal Submitted",
                    Content = $"Seller {sellerName} (ID: {sellerId}) has submitted a new appeal for Case #{caseId}. Please review in Seller Management.",
                    SendEmail = false
                });
            }
        }

        public async Task AdminSendInquiryAsync(int caseId, int adminId, string inquiryJson)
        {
            var c = await _db.SellerEnforcementCases.FirstOrDefaultAsync(x => x.Id == caseId);
            if (c == null) throw new Exception("Case not found");

            c.InquiryJson = inquiryJson;
            c.AppealStep = 2; // Inquiry Sent
            c.UpdatedAt = DateTime.Now;

            await _db.SaveChangesAsync();

            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new List<int> { c.SellerId },
                Title = "Action Required: Appeal Inquiry",
                Content = "We need more information regarding your appeal. Please answer the questions provided in your account safety dashboard.",
                SendEmail = true
            });
        }

        public async Task SellerSubmitInquiryResponseAsync(int sellerId, int caseId, string responseJson)
        {
            var c = await _db.SellerEnforcementCases.FirstOrDefaultAsync(x => x.Id == caseId && x.SellerId == sellerId);
            if (c == null) throw new Exception("Case not found");

            if (c.AppealStep != 2) throw new Exception("Inquiry not sent yet or already responded");

            var seller = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == sellerId);
            var sellerName = seller?.Name ?? $"Seller #{sellerId}";

            c.ResponseJson = responseJson;
            c.AppealStep = 3; // Response Submitted
            c.UpdatedAt = DateTime.Now;

            await _db.SaveChangesAsync();

            // Notify seller
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new List<int> { sellerId },
                Title = "Response Submitted",
                Content = "Your response has been submitted successfully. We will review it shortly.",
                SendEmail = false
            });

            // Notify all admins
            var adminIds = await _db.Users.AsNoTracking()
                .Where(u => u.Role == "Admin")
                .Select(u => u.Id)
                .ToListAsync();

            if (adminIds.Any())
            {
                await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                {
                    TargetUserIds = adminIds,
                    Title = "Appeal Response Ready for Review",
                    Content = $"Seller {sellerName} (ID: {sellerId}) has submitted their questionnaire answers for Case #{caseId}. Please review and decide in Seller Management.",
                    SendEmail = false
                });
            }
        }

        public async Task AdminRestrictUserAsync(int userId, string reason, int adminId)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) throw new Exception("User not found");

            user.Status = UserStatus.Restricted;
            
            await CreateAlertIfNotExists(
                userId,
                AlertSeverity.Critical,
                "ADMIN_MANUAL_RESTRICT",
                "Tài khoản bị hạn chế bởi quản trị viên",
                reason,
                "ADMIN_MANUAL");

            await _db.SaveChangesAsync();

            await _emailService.SendAsync(user.Email, "Tài khoản bị hạn chế (Restricted)", $"Tài khoản của bạn đã bị hạn chế bởi quản trị viên. Lý do: {reason}");
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { userId },
                Title = "Your account is restricted",
                Content = $"Your account is restricted by an admin. Reason: {reason}",
                SendEmail = true
            });
        }

        public async Task AdminSuspendUserAsync(int userId, string reason, int adminId)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) throw new Exception("User not found");

            user.Status = UserStatus.Suspended;

            await CreateAlertIfNotExists(
                userId,
                AlertSeverity.Critical,
                "ADMIN_MANUAL_SUSPEND",
                "Tài khoản bị đình chỉ bởi quản trị viên",
                reason,
                "ADMIN_MANUAL");

            await _db.SaveChangesAsync();

            await _emailService.SendAsync(user.Email, "Tài khoản bị đình chỉ (Suspended)", $"Tài khoản của bạn đã bị đình chỉ bởi quản trị viên. Lý do: {reason}");
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { userId },
                Title = "Your account is suspended",
                Content = $"Your account is suspended by an admin. Reason: {reason}",
                SendEmail = true
            });
        }

        public async Task AdminActivateUserAsync(int userId, int adminId)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) throw new Exception("User not found");

            user.Status = UserStatus.Active;

            await CreateAlertIfNotExists(
                userId,
                AlertSeverity.Info,
                "ADMIN_MANUAL_ACTIVATE",
                "Tài khoản đã được khôi phục",
                "Tài khoản của bạn đã được quản trị viên khôi phục trạng thái hoạt động.",
                "ADMIN_MANUAL");

            await _db.SaveChangesAsync();

            await _emailService.SendAsync(user.Email, "Tài khoản đã được khôi phục", "Tài khoản của bạn đã được quản trị viên khôi phục trạng thái hoạt động.");
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { userId },
                Title = "Your account is Active",
                Content = "Great news! Your account has been restored to Active status by an admin.",
                SendEmail = true
            });
        }

        public async Task SuspendUserAsync(int userId, string reason)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return;

            user.Status = UserStatus.Suspended;

            // Create enforcement case so seller can appeal
            var existingCase = await _db.SellerEnforcementCases
                .AnyAsync(c => c.SellerId == user.Id && c.Status == "Open" && c.Summary.Contains(reason));
            
            if (!existingCase)
            {
                _db.SellerEnforcementCases.Add(new SellerEnforcementCase
                {
                    SellerId = user.Id,
                    Status = "Open",
                    Severity = 3, // High
                    Category = "POLICY_VIOLATION",
                    Summary = $"Suspended due to {reason}",
                    CreatedAt = DateTime.Now
                });
            }

            await _db.SaveChangesAsync();

            await _emailService.SendAsync(
                user.Email,
                "Tài khoản bị đình chỉ (Suspended)",
                $"Tài khoản của bạn đã bị đình chỉ hoạt động do {reason}. Mọi sản phẩm của bạn đã bị ẩn."
            );

            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { user.Id },
                Title = "Your account has been suspended",
                Content = $"Your account is suspended due to {reason}. Please contact support or use the appeal process in your dashboard.",
                SendEmail = true
            });
        }
    }
}