CREATE TABLE [AuditLogs] (
    [Id] uniqueidentifier NOT NULL,
    [UserId] int NULL,
    [EntityType] nvarchar(max) NOT NULL,
    [EntityId] nvarchar(max) NOT NULL,
    [Action] nvarchar(max) NOT NULL,
    [OldData] nvarchar(max) NULL,
    [NewData] nvarchar(max) NULL,
    [CanRevert] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [IpAddress] nvarchar(max) NULL,
    [UserAgent] nvarchar(max) NULL,
    [Endpoint] nvarchar(max) NULL,
    [Method] nvarchar(max) NULL,
    CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [Branches] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(100) NOT NULL,
    [NormalizeName] nvarchar(100) NULL,
    [LogoUrl] nvarchar(255) NULL,
    [Owner] nvarchar(100) NULL,
    CONSTRAINT [PK_Branches] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [Categories] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(100) NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Categories] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [EmailTemplate] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(255) NOT NULL,
    [Subject] nvarchar(255) NOT NULL,
    [BodyContent] nvarchar(max) NOT NULL,
    [TemplateCode] nvarchar(50) NOT NULL,
    [AvailableVariables] nvarchar(max) NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_EmailTemplate] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [Promotion] (
    [Id] int NOT NULL IDENTITY,
    [Code] nvarchar(50) NOT NULL,
    [Name] nvarchar(200) NOT NULL,
    [Type] nvarchar(50) NOT NULL,
    [OwnerType] nvarchar(20) NOT NULL,
    [OwnerId] int NULL,
    [Status] nvarchar(20) NOT NULL,
    [Priority] int NOT NULL,
    [StartAt] datetime2 NOT NULL,
    [EndAt] datetime2 NOT NULL,
    [BudgetTotal] decimal(18,2) NOT NULL,
    [BudgetUsed] decimal(18,2) NOT NULL,
    [ConditionValue] decimal(18,2) NULL,
    [IsStackable] bit NOT NULL,
    [Group] nvarchar(50) NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [CreatedBy] nvarchar(100) NOT NULL,
    CONSTRAINT [PK_Promotion] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [ShippingInfors] (
    [Id] int NOT NULL IDENTITY,
    [Carrier] nvarchar(100) NOT NULL,
    [TrackingNumber] nvarchar(100) NOT NULL,
    [Status] int NOT NULL,
    [EstimatedArrival] datetime2 NULL,
    [StartDate] datetime2 NULL,
    [ArrivalDate] datetime2 NULL,
    [ShipperImage] nvarchar(255) NOT NULL,
    CONSTRAINT [PK_ShippingInfors] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [TrackingLogDedups] (
    [TrackingLogId] uniqueidentifier NOT NULL,
    [FirstSeenAt] datetime2 NOT NULL,
    CONSTRAINT [PK_TrackingLogDedups] PRIMARY KEY ([TrackingLogId])
);
GO


CREATE TABLE [TrackingLogs] (
    [Id] uniqueidentifier NOT NULL,
    [UserId] int NULL,
    [EventType] nvarchar(max) NOT NULL,
    [EntityType] nvarchar(450) NOT NULL,
    [EntityId] nvarchar(max) NULL,
    [Metadata] nvarchar(2000) NULL,
    [Device] nvarchar(max) NULL,
    [IpAddress] nvarchar(max) NULL,
    [SessionId] nvarchar(max) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_TrackingLogs] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [UserActions] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(100) NOT NULL,
    [Weight] float NOT NULL,
    CONSTRAINT [PK_UserActions] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [Users] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(100) NOT NULL,
    [Email] nvarchar(200) NOT NULL,
    [Password] nvarchar(max) NOT NULL,
    [Role] nvarchar(50) NOT NULL,
    [AvatarUrl] nvarchar(max) NOT NULL,
    [Status] int NOT NULL,
    [isTracking] bit NOT NULL,
    [TwoFactorSecret] nvarchar(max) NULL,
    [IsTwoFactorEnabled] bit NOT NULL,
    [RiskScore] int NOT NULL,
    [ApprovedAt] datetime2 NULL,
    [ApprovedBy] int NULL,
    [RejectedAt] datetime2 NULL,
    [RejectedBy] int NULL,
    [RejectReason] nvarchar(255) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Users] PRIMARY KEY ([Id])
);
GO


CREATE TABLE [AuditLogSensitiveDatas] (
    [Id] uniqueidentifier NOT NULL,
    [AuditLogId] uniqueidentifier NOT NULL,
    [FieldName] nvarchar(200) NOT NULL,
    [OldValueProtected] nvarchar(max) NULL,
    [NewValueProtected] nvarchar(max) NULL,
    [StorageMode] nvarchar(50) NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_AuditLogSensitiveDatas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_AuditLogSensitiveDatas_AuditLogs_AuditLogId] FOREIGN KEY ([AuditLogId]) REFERENCES [AuditLogs] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Tags] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(100) NOT NULL,
    [CategoryId] int NOT NULL,
    CONSTRAINT [PK_Tags] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Tags_Categories_CategoryId] FOREIGN KEY ([CategoryId]) REFERENCES [Categories] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [BankAccounts] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [BankName] nvarchar(100) NULL,
    [AccountNumber] nvarchar(50) NULL,
    [AccountHolderName] nvarchar(150) NULL,
    [IsVerified] bit NOT NULL,
    [VerifyCode1] decimal(18,2) NULL,
    [VerifyCode2] decimal(18,2) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_BankAccounts] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_BankAccounts_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Carts] (
    [Id] int NOT NULL IDENTITY,
    [BuyerId] int NOT NULL,
    CONSTRAINT [PK_Carts] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Carts_Users_BuyerId] FOREIGN KEY ([BuyerId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Documents] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [FilePath] nvarchar(255) NULL,
    [Status] int NOT NULL,
    [UploadedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Documents] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Documents_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Feedbacks] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NULL,
    [Rating] int NOT NULL,
    [Topic] int NULL,
    [UserAgent] nvarchar(512) NULL,
    [IpAddress] nvarchar(45) NULL,
    [Comment] nvarchar(2000) NOT NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    CONSTRAINT [PK_Feedbacks] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Feedbacks_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id])
);
GO


CREATE TABLE [IdentityInfos] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [FullName] nvarchar(150) NULL,
    [DOB] datetime2 NULL,
    [Address] nvarchar(255) NULL,
    [Country] nvarchar(100) NULL,
    [IsVerified] bit NOT NULL,
    CONSTRAINT [PK_IdentityInfos] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_IdentityInfos_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Notifications] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [Title] nvarchar(200) NOT NULL,
    [Content] nvarchar(2000) NOT NULL,
    [IsRead] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Notifications] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Notifications_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Orders] (
    [Id] int NOT NULL IDENTITY,
    [Date] datetime2 NOT NULL,
    [Address] nvarchar(255) NOT NULL,
    [Amount] decimal(18,2) NOT NULL,
    [Shipprice] decimal(18,2) NOT NULL,
    [Discout] decimal(18,2) NOT NULL,
    [Total] decimal(18,2) NOT NULL,
    [Status] int NOT NULL,
    [SellerId] int NOT NULL,
    [VoucherApply] nvarchar(50) NOT NULL,
    [BuyerId] int NOT NULL,
    [CommissionFee] decimal(18,2) NULL,
    [CreateAt] datetime2 NOT NULL,
    [EstimatedShipDate] datetime2 NULL,
    [ActualShipDate] datetime2 NULL,
    [EstimatedArrivalDate] datetime2 NULL,
    [ActualArrivalDate] datetime2 NULL,
    [AdminWarnedSellerAt] datetime2 NULL,
    [IsAdminIntervened] bit NOT NULL,
    [IsRelease] bit NOT NULL,
    [CompletedDate] datetime2 NULL,
    [ReleasedDate] datetime2 NULL,
    CONSTRAINT [PK_Orders] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Orders_Users_BuyerId] FOREIGN KEY ([BuyerId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION,
    CONSTRAINT [FK_Orders_Users_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
);
GO


CREATE TABLE [RefreshTokens] (
    [Id] int NOT NULL IDENTITY,
    [Token] nvarchar(max) NULL,
    [ExpireTime] datetime2 NULL,
    [IsEnable] bit NULL,
    [UserId] int NULL,
    [IpLocate] nvarchar(max) NOT NULL,
    CONSTRAINT [PK_RefreshTokens] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_RefreshTokens_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id])
);
GO


CREATE TABLE [SellerAlerts] (
    [Id] int NOT NULL IDENTITY,
    [SellerId] int NOT NULL,
    [Severity] int NOT NULL,
    [Type] nvarchar(50) NOT NULL,
    [Title] nvarchar(200) NOT NULL,
    [Message] nvarchar(2000) NOT NULL,
    [IsRead] bit NOT NULL,
    [TriggerRule] nvarchar(100) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_SellerAlerts] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_SellerAlerts_Users_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [SellerEnforcementCases] (
    [Id] int NOT NULL IDENTITY,
    [SellerId] int NOT NULL,
    [Status] nvarchar(30) NOT NULL,
    [Severity] int NOT NULL,
    [Category] nvarchar(80) NOT NULL,
    [Summary] nvarchar(200) NOT NULL,
    [EvidenceJson] nvarchar(4000) NULL,
    [RecommendedAction] nvarchar(50) NULL,
    [ReviewedByAdminId] int NULL,
    [AdminNote] nvarchar(1000) NULL,
    [HasAppeal] bit NOT NULL,
    [AppealText] nvarchar(2000) NULL,
    [AppealAt] datetime2 NULL,
    [CreatedAt] datetime2 NOT NULL,
    [UpdatedAt] datetime2 NULL,
    CONSTRAINT [PK_SellerEnforcementCases] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_SellerEnforcementCases_Users_ReviewedByAdminId] FOREIGN KEY ([ReviewedByAdminId]) REFERENCES [Users] ([Id]),
    CONSTRAINT [FK_SellerEnforcementCases_Users_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [SellerRiskSnapshots] (
    [Id] int NOT NULL IDENTITY,
    [SellerId] int NOT NULL,
    [WindowDays] int NOT NULL,
    [TotalOrders] int NOT NULL,
    [DisputeCount] int NOT NULL,
    [BuyerRaisedDisputeCount] int NOT NULL,
    [InrCount] int NOT NULL,
    [SnadCount] int NOT NULL,
    [PaymentFailedCount] int NOT NULL,
    [CancelledCount] int NOT NULL,
    [DisputeRate] decimal(18,6) NOT NULL,
    [RiskScore] decimal(18,6) NOT NULL,
    [Reasons] nvarchar(2000) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_SellerRiskSnapshots] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_SellerRiskSnapshots_Users_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Stores] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(200) NOT NULL,
    [AvatarUrl] nvarchar(max) NOT NULL,
    [BackGroundUrl] nvarchar(max) NOT NULL,
    [UserId] int NOT NULL,
    [isOfficial] bit NOT NULL,
    [Revenue] decimal(18,2) NOT NULL,
    [IsTopRated] bit NOT NULL,
    [IsAboveStandard] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Stores] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Stores_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [TaxInfos] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [TaxNumber] nvarchar(50) NULL,
    [TaxType] nvarchar(20) NULL,
    [IsVerified] bit NOT NULL,
    CONSTRAINT [PK_TaxInfos] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_TaxInfos_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Disputes] (
    [Id] int NOT NULL IDENTITY,
    [OrderId] int NOT NULL,
    [RaisedById] int NOT NULL,
    [Reason] nvarchar(200) NOT NULL,
    [Description] nvarchar(1000) NOT NULL,
    [Status] nvarchar(50) NOT NULL,
    [ProductId] int NULL,
    [DisputeType] nvarchar(50) NOT NULL,
    [AdminDecision] nvarchar(1000) NULL,
    [ResolvedAt] datetime2 NULL,
    [CreateAt] datetime2 NOT NULL,
    [BuyerChoice] nvarchar(50) NULL,
    [SellerTrackingInfo] nvarchar(500) NULL,
    [SellerResponseDeadline] datetime2 NULL,
    [ReturnDeadline] datetime2 NULL,
    [EscalatedToAdmin] bit NOT NULL,
    [BuyerEscalationChoice] nvarchar(50) NULL,
    CONSTRAINT [PK_Disputes] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Disputes_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Disputes_Users_RaisedById] FOREIGN KEY ([RaisedById]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Payments] (
    [Id] int NOT NULL IDENTITY,
    [OrderId] int NOT NULL,
    [Status] nvarchar(50) NOT NULL,
    [Amount] decimal(18,2) NOT NULL,
    [PaidAt] datetime2 NULL,
    [Method] nvarchar(50) NOT NULL,
    CONSTRAINT [PK_Payments] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Payments_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [Products] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(200) NOT NULL,
    [Description] nvarchar(max) NULL,
    [Tags] nvarchar(max) NULL,
    [CategoryId] int NOT NULL,
    [StoreId] int NOT NULL,
    [IsAuction] bit NOT NULL,
    [AuctionTime] datetime2 NULL,
    [Images] nvarchar(max) NULL,
    [Video] nvarchar(max) NULL,
    [BranchId] int NOT NULL,
    [Origin] nvarchar(100) NULL,
    [Material] nvarchar(100) NULL,
    [Gender] nvarchar(20) NULL,
    [MinOrderQuantity] int NOT NULL,
    [MaxOrderQuantity] int NOT NULL,
    [StockQuantity] int NOT NULL,
    [HasSizeConversion] bit NOT NULL,
    [Price] decimal(18,2) NOT NULL,
    [SalePrice] decimal(18,2) NULL,
    [HasMultiplePriceRanges] bit NOT NULL,
    [Weight] float NOT NULL,
    [Dimensions] nvarchar(100) NULL,
    [IsPreOrder] bit NOT NULL,
    [ApprovalStatus] int NOT NULL,
    [RejectReason] nvarchar(max) NULL,
    [IsVisible] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Products] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Products_Branches_BranchId] FOREIGN KEY ([BranchId]) REFERENCES [Branches] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Products_Categories_CategoryId] FOREIGN KEY ([CategoryId]) REFERENCES [Categories] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Products_Stores_StoreId] FOREIGN KEY ([StoreId]) REFERENCES [Stores] ([Id]) ON DELETE NO ACTION
);
GO


CREATE TABLE [DisputeEvidences] (
    [Id] int NOT NULL IDENTITY,
    [DisputeId] int NOT NULL,
    [FileUrl] nvarchar(500) NOT NULL,
    [FileType] nvarchar(50) NOT NULL,
    [UploadedAt] datetime2 NOT NULL,
    [UploadedById] int NOT NULL,
    CONSTRAINT [PK_DisputeEvidences] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_DisputeEvidences_Disputes_DisputeId] FOREIGN KEY ([DisputeId]) REFERENCES [Disputes] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_DisputeEvidences_Users_UploadedById] FOREIGN KEY ([UploadedById]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
);
GO


CREATE TABLE [DisputeLogs] (
    [Id] int NOT NULL IDENTITY,
    [DisputeId] int NOT NULL,
    [Action] nvarchar(100) NOT NULL,
    [PerformedById] int NOT NULL,
    [Note] nvarchar(max) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_DisputeLogs] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_DisputeLogs_Disputes_DisputeId] FOREIGN KEY ([DisputeId]) REFERENCES [Disputes] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_DisputeLogs_Users_PerformedById] FOREIGN KEY ([PerformedById]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
);
GO


CREATE TABLE [Auctions] (
    [Id] int NOT NULL IDENTITY,
    [ProductId] int NOT NULL,
    [StartPrice] decimal(18,2) NOT NULL,
    [CurrentPrice] decimal(18,2) NOT NULL,
    [StepPrice] decimal(18,2) NOT NULL,
    [StartTime] datetime2 NOT NULL,
    [EndTime] datetime2 NOT NULL,
    [WinnerId] int NULL,
    [Status] int NOT NULL,
    [RowVersion] rowversion NOT NULL,
    CONSTRAINT [PK_Auctions] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Auctions_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Auctions_Users_WinnerId] FOREIGN KEY ([WinnerId]) REFERENCES [Users] ([Id]) ON DELETE SET NULL
);
GO


CREATE TABLE [Interactions] (
    [Id] int NOT NULL IDENTITY,
    [UserId] int NOT NULL,
    [ProductId] int NOT NULL,
    [ActionId] int NOT NULL,
    [Timestamp] datetime2 NOT NULL,
    CONSTRAINT [PK_Interactions] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Interactions_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Interactions_UserActions_ActionId] FOREIGN KEY ([ActionId]) REFERENCES [UserActions] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Interactions_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [ProductReports] (
    [Id] int NOT NULL IDENTITY,
    [ProductId] int NOT NULL,
    [ReporterId] int NOT NULL,
    [Reason] nvarchar(max) NOT NULL,
    [Description] nvarchar(max) NULL,
    [Status] int NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [ResolvedAt] datetime2 NULL,
    [AdminNote] nvarchar(max) NULL,
    [EvidenceImageUrl] nvarchar(max) NULL,
    CONSTRAINT [PK_ProductReports] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ProductReports_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_ProductReports_Users_ReporterId] FOREIGN KEY ([ReporterId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [ProductSearchKeywords] (
    [Keyword] varchar(100) NOT NULL,
    [ProductId] int NOT NULL,
    CONSTRAINT [PK_ProductSearchKeywords] PRIMARY KEY ([Keyword], [ProductId]),
    CONSTRAINT [FK_ProductSearchKeywords_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [ProductVariants] (
    [Id] int NOT NULL IDENTITY,
    [ProductId] int NOT NULL,
    [Name] nvarchar(50) NOT NULL,
    [Price] decimal(18,2) NOT NULL,
    [Quantity] int NOT NULL,
    CONSTRAINT [PK_ProductVariants] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ProductVariants_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [ReputationAction] (
    [Id] int NOT NULL IDENTITY,
    [ProductId] int NOT NULL,
    [Action] nvarchar(max) NOT NULL,
    [ScoreChange] int NOT NULL,
    [Reason] nvarchar(500) NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [CreatedByUserId] int NULL,
    CONSTRAINT [PK_ReputationAction] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ReputationAction_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_ReputationAction_Users_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [Users] ([Id])
);
GO


CREATE TABLE [AuctionBids] (
    [Id] int NOT NULL IDENTITY,
    [AuctionId] int NOT NULL,
    [UserId] int NOT NULL,
    [BidAmount] decimal(18,2) NOT NULL,
    [MaxBidAmount] decimal(18,2) NULL,
    [BidTime] datetime2 NOT NULL,
    CONSTRAINT [PK_AuctionBids] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_AuctionBids_Auctions_AuctionId] FOREIGN KEY ([AuctionId]) REFERENCES [Auctions] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_AuctionBids_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
);
GO


CREATE TABLE [CartItems] (
    [Id] int NOT NULL IDENTITY,
    [CartId] int NOT NULL,
    [ProductVariantId] int NOT NULL,
    [Quantity] int NOT NULL,
    [isActive] bit NOT NULL,
    CONSTRAINT [PK_CartItems] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_CartItems_Carts_CartId] FOREIGN KEY ([CartId]) REFERENCES [Carts] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_CartItems_ProductVariants_ProductVariantId] FOREIGN KEY ([ProductVariantId]) REFERENCES [ProductVariants] ([Id]) ON DELETE CASCADE
);
GO


CREATE TABLE [OrderItems] (
    [Id] int NOT NULL IDENTITY,
    [OrderId] int NOT NULL,
    [ProductId] int NOT NULL,
    [ProductVariantId] int NULL,
    [UnitPriceRoot] decimal(18,2) NOT NULL,
    [UnitPrice] decimal(18,2) NOT NULL,
    [ShipFeeRoot] decimal(18,2) NOT NULL,
    [ShipFee] decimal(18,2) NOT NULL,
    [Quantity] int NOT NULL,
    [ShippingInforId] int NOT NULL,
    [Status] int NOT NULL,
    [Comment] nvarchar(500) NULL,
    CONSTRAINT [PK_OrderItems] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_OrderItems_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_OrderItems_ProductVariants_ProductVariantId] FOREIGN KEY ([ProductVariantId]) REFERENCES [ProductVariants] ([Id]),
    CONSTRAINT [FK_OrderItems_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_OrderItems_ShippingInfors_ShippingInforId] FOREIGN KEY ([ShippingInforId]) REFERENCES [ShippingInfors] ([Id]) ON DELETE CASCADE
);
GO


CREATE INDEX [IX_AuctionBids_AuctionId] ON [AuctionBids] ([AuctionId]);
GO


CREATE INDEX [IX_AuctionBids_UserId] ON [AuctionBids] ([UserId]);
GO


CREATE INDEX [IX_Auctions_ProductId] ON [Auctions] ([ProductId]);
GO


CREATE INDEX [IX_Auctions_WinnerId] ON [Auctions] ([WinnerId]);
GO


CREATE INDEX [IX_AuditLogSensitiveDatas_AuditLogId] ON [AuditLogSensitiveDatas] ([AuditLogId]);
GO


CREATE INDEX [IX_AuditLogSensitiveDatas_AuditLogId_FieldName] ON [AuditLogSensitiveDatas] ([AuditLogId], [FieldName]);
GO


CREATE INDEX [IX_BankAccounts_UserId] ON [BankAccounts] ([UserId]);
GO


CREATE INDEX [IX_CartItems_CartId] ON [CartItems] ([CartId]);
GO


CREATE INDEX [IX_CartItems_ProductVariantId] ON [CartItems] ([ProductVariantId]);
GO


CREATE INDEX [IX_Carts_BuyerId] ON [Carts] ([BuyerId]);
GO


CREATE INDEX [IX_DisputeEvidences_DisputeId] ON [DisputeEvidences] ([DisputeId]);
GO


CREATE INDEX [IX_DisputeEvidences_UploadedById] ON [DisputeEvidences] ([UploadedById]);
GO


CREATE INDEX [IX_DisputeLogs_DisputeId] ON [DisputeLogs] ([DisputeId]);
GO


CREATE INDEX [IX_DisputeLogs_PerformedById] ON [DisputeLogs] ([PerformedById]);
GO


CREATE INDEX [IX_Disputes_OrderId] ON [Disputes] ([OrderId]);
GO


CREATE INDEX [IX_Disputes_RaisedById] ON [Disputes] ([RaisedById]);
GO


CREATE INDEX [IX_Documents_UserId] ON [Documents] ([UserId]);
GO


CREATE INDEX [IX_Feedbacks_UserId] ON [Feedbacks] ([UserId]);
GO


CREATE UNIQUE INDEX [IX_IdentityInfos_UserId] ON [IdentityInfos] ([UserId]);
GO


CREATE INDEX [IX_Interactions_ActionId] ON [Interactions] ([ActionId]);
GO


CREATE INDEX [IX_Interactions_ProductId] ON [Interactions] ([ProductId]);
GO


CREATE INDEX [IX_Interactions_UserId] ON [Interactions] ([UserId]);
GO


CREATE INDEX [IX_Notifications_UserId] ON [Notifications] ([UserId]);
GO


CREATE INDEX [IX_OrderItems_OrderId] ON [OrderItems] ([OrderId]);
GO


CREATE INDEX [IX_OrderItems_ProductId] ON [OrderItems] ([ProductId]);
GO


CREATE INDEX [IX_OrderItems_ProductVariantId] ON [OrderItems] ([ProductVariantId]);
GO


CREATE INDEX [IX_OrderItems_ShippingInforId] ON [OrderItems] ([ShippingInforId]);
GO


CREATE INDEX [IX_Orders_BuyerId] ON [Orders] ([BuyerId]);
GO


CREATE INDEX [IX_Orders_SellerId] ON [Orders] ([SellerId]);
GO


CREATE INDEX [IX_Payments_OrderId] ON [Payments] ([OrderId]);
GO


CREATE INDEX [IX_ProductReports_ProductId] ON [ProductReports] ([ProductId]);
GO


CREATE INDEX [IX_ProductReports_ReporterId] ON [ProductReports] ([ReporterId]);
GO


CREATE INDEX [IX_Products_BranchId] ON [Products] ([BranchId]);
GO


CREATE INDEX [IX_Products_CategoryId] ON [Products] ([CategoryId]);
GO


CREATE INDEX [IX_Products_StoreId] ON [Products] ([StoreId]);
GO


CREATE INDEX [IX_ProductSearchKeywords_ProductId] ON [ProductSearchKeywords] ([ProductId]);
GO


CREATE INDEX [IX_ProductVariants_ProductId] ON [ProductVariants] ([ProductId]);
GO


CREATE INDEX [IX_RefreshTokens_UserId] ON [RefreshTokens] ([UserId]);
GO


CREATE INDEX [IX_ReputationAction_CreatedByUserId] ON [ReputationAction] ([CreatedByUserId]);
GO


CREATE INDEX [IX_ReputationAction_ProductId] ON [ReputationAction] ([ProductId]);
GO


CREATE INDEX [IX_SellerAlerts_SellerId] ON [SellerAlerts] ([SellerId]);
GO


CREATE INDEX [IX_SellerEnforcementCases_ReviewedByAdminId] ON [SellerEnforcementCases] ([ReviewedByAdminId]);
GO


CREATE INDEX [IX_SellerEnforcementCases_SellerId] ON [SellerEnforcementCases] ([SellerId]);
GO


CREATE INDEX [IX_SellerRiskSnapshots_SellerId] ON [SellerRiskSnapshots] ([SellerId]);
GO


CREATE INDEX [IX_Stores_UserId] ON [Stores] ([UserId]);
GO


CREATE INDEX [IX_Tags_CategoryId] ON [Tags] ([CategoryId]);
GO


CREATE UNIQUE INDEX [IX_TaxInfos_UserId] ON [TaxInfos] ([UserId]);
GO


CREATE INDEX [IX_TrackingLogDedups_FirstSeenAt] ON [TrackingLogDedups] ([FirstSeenAt]);
GO


CREATE INDEX [IX_TrackingLogs_EntityType_UserId] ON [TrackingLogs] ([EntityType], [UserId]);
GO


