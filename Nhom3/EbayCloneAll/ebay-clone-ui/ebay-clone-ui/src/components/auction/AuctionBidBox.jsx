import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, CircularProgress, Paper, Typography } from "@mui/material";
import * as signalR from "@microsoft/signalr";
import BidDialog from "./BidDialog";
import { getAuctionDetail, placeBid } from "../../apis/auctionApi";

const formatMoneyUSD = (n) => {
  if (n === null || n === undefined) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(n));
};

const getField = (obj, camel, pascal) => {
  if (!obj) return undefined;
  return obj[camel] !== undefined ? obj[camel] : obj[pascal];
};

const getFirstNumber = (...values) => {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
};

const getCurrentUserId = () => {
  try {
    const localUserId = JSON.parse(localStorage.getItem("user") || "{}")?.id;
    const parsed = Number(localUserId);
    if (!Number.isNaN(parsed)) return parsed;
  } catch {
    // Ignore malformed local user cache and continue to token fallback.
  }

  try {
    const token = localStorage.getItem("accessToken");
    if (!token) return null;

    const payload = JSON.parse(atob(token.split(".")[1]));
    const tokenUserId =
      payload?.nameid ??
      payload?.nameidentifier ??
      payload?.sub ??
      payload?.userId ??
      payload?.id ??
      payload?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"];

    const parsed = Number(tokenUserId);
    return Number.isNaN(parsed) ? null : parsed;
  } catch {
    return null;
  }
};

const getAuctionOwnerId = (auction, product) =>
  getFirstNumber(
    getField(auction, "sellerId", "SellerId"),
    getField(auction, "ownerId", "OwnerId"),
    getField(auction, "createdById", "CreatedById"),
    getField(auction, "creatorId", "CreatorId"),
    getField(auction, "userId", "UserId"),
    getField(auction, "sellerUserId", "SellerUserId"),
    getField(auction?.seller, "id", "Id"),
    getField(auction?.owner, "id", "Id"),
    getField(auction?.creator, "id", "Id"),
    getField(product, "sellerId", "SellerId"),
    getField(product, "ownerId", "OwnerId"),
    getField(product, "createdById", "CreatedById"),
    getField(product, "creatorId", "CreatorId"),
    getField(product, "userId", "UserId"),
    getField(product, "sellerUserId", "SellerUserId")
  );

const calcMsLeft = (endTime) => {
  if (!endTime) return 0;

  const utcTime = endTime.endsWith("Z") ? endTime : `${endTime}Z`;
  const end = new Date(utcTime).getTime();
  const now = Date.now();

  return Math.max(0, end - now);
};

const formatCountdown = (ms) => {
  const total = Math.floor(ms / 1000);
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600) % 24;
  const d = Math.floor(total / 86400);

  const pad = (x) => String(x).padStart(2, "0");

  if (d > 0) return `${d}d ${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

const isPayloadForCurrentAuction = (payload, auction, productId) => {
  if (!payload) return true;

  const raw = payload?.data ?? payload;

  const payloadProductId = getFirstNumber(
    getField(raw, "productId", "ProductId"),
    getField(raw?.auction, "productId", "ProductId"),
    getField(raw?.product, "id", "Id")
  );

  const payloadAuctionId = getFirstNumber(
    getField(raw, "auctionId", "AuctionId"),
    getField(raw?.auction, "id", "Id")
  );

  const currentAuctionId = getFirstNumber(
    getField(auction, "id", "Id"),
    getField(auction, "auctionId", "AuctionId")
  );

  if (payloadProductId !== null) {
    return Number(payloadProductId) === Number(productId);
  }

  if (payloadAuctionId !== null && currentAuctionId !== null) {
    return Number(payloadAuctionId) === Number(currentAuctionId);
  }

  return true;
};

export default function AuctionBidBox({ product, onAuctionChange }) {
  const productId = product?.id;
  const currentUserId = useMemo(() => getCurrentUserId(), []);

  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [realtimeErr, setRealtimeErr] = useState("");
  const [usingPollingFallback, setUsingPollingFallback] = useState(false);
  const [openBid, setOpenBid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionErr, setActionErr] = useState("");
  const [actionOk, setActionOk] = useState("");
  const [msLeft, setMsLeft] = useState(0);

  const aliveRef = useRef(true);
  const auctionRef = useRef(null);
  const onAuctionChangeRef = useRef(onAuctionChange);

  useEffect(() => {
    auctionRef.current = auction;
  }, [auction]);

  useEffect(() => {
    onAuctionChangeRef.current = onAuctionChange;
  }, [onAuctionChange]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const fetchAuction = useCallback(async () => {
    if (!productId) return;

    try {
      const res = await getAuctionDetail(productId);
      const nextAuction = res?.data?.data || null;

      if (!aliveRef.current) return;

      setAuction(nextAuction);
      onAuctionChangeRef.current?.(nextAuction);
      setRealtimeErr("");

      const endTime = getField(nextAuction, "endTime", "EndTime");
      setMsLeft(calcMsLeft(endTime || ""));
    } catch {
      if (aliveRef.current) {
        setRealtimeErr("Khong the cap nhat du lieu auction.");
      }
    } finally {
      if (aliveRef.current) {
        setLoading(false);
      }
    }
  }, [productId]);

  useEffect(() => {
    if (!productId) return undefined;

    fetchAuction();

    const pollId = setInterval(() => {
      if (usingPollingFallback) {
        fetchAuction();
      }
    }, 2000);

    const tickId = setInterval(() => {
      setMsLeft((prev) => Math.max(0, prev - 1000));
    }, 1000);

    return () => {
      clearInterval(pollId);
      clearInterval(tickId);
    };
  }, [fetchAuction, productId, usingPollingFallback]);

  useEffect(() => {
    if (!productId) return undefined;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl("/hubs/auction", {
        accessTokenFactory: () => localStorage.getItem("accessToken") || "",
      })
      .withAutomaticReconnect()
      .build();

    let disposed = false;

    const refreshIfMatched = (payload) => {
      if (!aliveRef.current) return;
      if (!isPayloadForCurrentAuction(payload, auctionRef.current, productId)) return;
      fetchAuction();
    };

    const joinGroup = async () => {
      const candidates = [
        ["JoinAuctionGroup", String(productId)],
        ["JoinAuctionGroup", Number(productId)],
        ["JoinProductGroup", String(productId)],
        ["JoinProductAuctionGroup", String(productId)],
      ];

      for (const [method, arg] of candidates) {
        try {
          await connection.invoke(method, arg);
          return;
        } catch {
          // Ignore unknown hub method names and try the next convention.
        }
      }
    };

    const leaveGroup = async () => {
      const candidates = [
        ["LeaveAuctionGroup", String(productId)],
        ["LeaveAuctionGroup", Number(productId)],
        ["LeaveProductGroup", String(productId)],
        ["LeaveProductAuctionGroup", String(productId)],
      ];

      for (const [method, arg] of candidates) {
        try {
          await connection.invoke(method, arg);
          return;
        } catch {
          // Ignore unknown hub method names and try the next convention.
        }
      }
    };

    const eventNames = [
      "ReceiveAuctionUpdated",
      "ReceiveAuctionChanged",
      "ReceiveAuctionDetailUpdated",
      "ReceiveAuctionBidPlaced",
      "ReceiveBidPlaced",
      "ReceiveOutBid",
    ];

    eventNames.forEach((eventName) => {
      connection.on(eventName, refreshIfMatched);
    });

    connection.onreconnected(async () => {
      await joinGroup();
      fetchAuction();
    });

    connection
      .start()
      .then(async () => {
        if (disposed) return;
        setUsingPollingFallback(false);
        setRealtimeErr("");
        await joinGroup();
        fetchAuction();
      })
      .catch((err) => {
        if (!disposed && aliveRef.current) {
          setUsingPollingFallback(true);
          const statusCode = err?.message?.includes("405") ? "405" : "";
          setRealtimeErr(
            statusCode
              ? "Hub auction tra ve 405, nen frontend dang chuyen sang auto-refresh moi 2 giay."
              : "Khong ket noi duoc hub auction. Frontend dang chuyen sang auto-refresh moi 2 giay."
          );
        }
      });

    return () => {
      disposed = true;
      eventNames.forEach((eventName) => {
        connection.off(eventName, refreshIfMatched);
      });

      leaveGroup()
        .catch(() => {})
        .finally(() => {
          connection.stop().catch(() => {});
        });
    };
  }, [fetchAuction, productId]);

  const currentPrice = useMemo(
    () => getField(auction, "currentPrice", "CurrentPrice") ?? product?.currentPrice ?? 0,
    [auction, product]
  );

  const stepPrice = useMemo(
    () => Number(getField(auction, "stepPrice", "StepPrice") ?? 1),
    [auction]
  );

  const minBid = useMemo(
    () => currentPrice + stepPrice,
    [currentPrice, stepPrice]
  );

  const isEnded = useMemo(() => {
    const status = String(getField(auction, "status", "Status") || "").toUpperCase();
    return (status !== "ACTIVE" && status !== "") || msLeft <= 0;
  }, [auction, msLeft]);

  const ownerId = useMemo(
    () => getAuctionOwnerId(auction, product),
    [auction, product]
  );

  const isOwnerBidder = useMemo(() => {
    if (ownerId === null || currentUserId === null) return false;
    return Number(ownerId) === Number(currentUserId);
  }, [ownerId, currentUserId]);

  const bidDisabled = isEnded;

  const handleSubmitBid = async (payload) => {
    if (isOwnerBidder) {
      setActionErr("Nguoi tao auction khong duoc phep dat gia.");
      setActionOk("");
      setOpenBid(false);
      return;
    }

    setSubmitting(true);
    setActionErr("");
    setActionOk("");

    try {
      const res = await placeBid(productId, payload);

      if (res?.data?.data) {
        setActionOk("Dat bid thanh cong!");
        setOpenBid(false);
        fetchAuction();
      } else {
        setActionErr(res?.data?.status || "Dat bid that bai");
      }
    } catch (e) {
      setActionErr(e?.response?.data?.status || "Loi ket noi");
    } finally {
      setSubmitting(false);
    }
  };

  if (!productId) {
    return <CircularProgress size={20} sx={{ m: 2 }} />;
  }

  return (
    <Paper elevation={3} sx={{ p: 2, borderRadius: 2, mb: 2 }}>
      <Typography variant="subtitle2" color="text.secondary">
        Auction
      </Typography>

      <Typography variant="h5" fontWeight={900}>
        {formatMoneyUSD(currentPrice)}
      </Typography>

      <Typography variant="body2" color="text.secondary">
        Min bid: <b>{formatMoneyUSD(minBid)}</b>
      </Typography>

      <Typography
        variant="body2"
        color={isEnded ? "error.main" : "primary.main"}
        sx={{ mt: 1, fontWeight: "bold" }}
      >
        {isEnded ? "Da ket thuc" : `Con lai: ${formatCountdown(msLeft)}`}
      </Typography>

      <Button
        fullWidth
        variant="contained"
        sx={{ mt: 2 }}
        disabled={bidDisabled}
        onClick={() => setOpenBid(true)}
      >
        Place bid
      </Button>

      {loading && <CircularProgress size={20} sx={{ mt: 1 }} />}
      {isOwnerBidder && (
        <Alert severity="info" sx={{ mt: 1 }}>
          Nguoi tao auction khong duoc phep dat gia tren chinh auction nay.
        </Alert>
      )}
      {realtimeErr && <Alert severity="warning" sx={{ mt: 1 }}>{realtimeErr}</Alert>}
      {actionErr && <Alert severity="error" sx={{ mt: 1 }}>{actionErr}</Alert>}
      {actionOk && <Alert severity="success" sx={{ mt: 1 }}>{actionOk}</Alert>}

      <BidDialog
        open={openBid}
        onClose={() => setOpenBid(false)}
        auction={auction}
        currentPrice={currentPrice}
        minBid={minBid}
        stepPrice={stepPrice}
        isOwnerBidder={isOwnerBidder}
        onSubmitBid={handleSubmitBid}
        submitting={submitting}
      />
    </Paper>
  );
}
